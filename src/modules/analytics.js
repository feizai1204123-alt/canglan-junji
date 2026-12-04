// ===== 本地数据统计 =====
// 事件先存进 localStorage；ANALYTICS_ENDPOINT 不为空时，按批次 POST JSON 上报。
const Analytics = (() => {
  const KEY = "canglan-analytics-v1";
  const MAX_EVENTS = 1500;
  const BATCH = 50;
  let state = null;
  let session = null;
  let enabled = true;
  let flushTimer = 0;
  let sending = false;
  const now = () => Date.now();
  const dayStr = (t) => {
    const d = new Date(t);
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  };
  const dayIndex = (from, to) => {
    const a = new Date(from); a.setHours(0, 0, 0, 0);
    const b = new Date(to); b.setHours(0, 0, 0, 0);
    return Math.round((b - a) / 86400000);
  };
  function id() {
    try {
      return crypto.randomUUID();
    } catch {
      return "id-" + Math.random().toString(36).slice(2) + now().toString(36);
    }
  }
  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY));
      if (raw && raw.v === 1 && Array.isArray(raw.events)) return raw;
    } catch {}
    return { v: 1, installId: id(), firstOpen: 0, sessions: 0, totalSeconds: 0, activeDays: [], events: [], sentUpTo: 0, seq: 0 };
  }
  function save() {
    if (!state || !enabled) return;
    if (state.events.length > MAX_EVENTS) {
      const drop = state.events.length - MAX_EVENTS;
      state.events.splice(0, drop);
    }
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {}
  }
  function track(name, data) {
    if (!state) return;
    state.seq += 1;
    const event = { n: state.seq, e: name, t: now(), s: session?.id ?? "", d: data ?? {} };
    state.events.push(event);
    save();
    // 新手漏斗事件尽快上报（很多人十几秒就走了，等 20 秒批量会丢）
    scheduleFlush(/^(onb|onboard|newbie_|stage_|tutorial_|lord_name|name_confirmed|rotate_gate)/.test(name) ? 2500 : 20000);
    return event;
  }
  function start(persist) {
    enabled = persist !== false;
    state = enabled ? load() : { v: 1, installId: "preview", firstOpen: 0, sessions: 0, totalSeconds: 0, activeDays: [], events: [], sentUpTo: 0, seq: 0 };
    const t = now();
    session = { id: id(), start: t, lastBeat: t, counted: 0 };
    const today = dayStr(t);
    if (!state.firstOpen) {
      state.firstOpen = t;
      const attr = typeof Share !== "undefined" && Share.firstTouch ? Share.firstTouch() : {};
      track("first_open", { build: GAME_BUILD, ua: navigator.userAgent.slice(0, 160), w: innerWidth, h: innerHeight, src: attr.src || "", medium: attr.medium || "", campaign: attr.campaign || "", ref: attr.ref || "" });
    }
    state.sessions += 1;
    const dayN = dayIndex(state.firstOpen, t);
    const newDay = !state.activeDays.includes(today);
    if (newDay) {
      state.activeDays.push(today);
      if (state.activeDays.length > 120) state.activeDays.shift();
      track("daily_login", { day: today, dayN });
      if (dayN > 0) track("return_day", { dayN });
    }
    track("session_start", { session: state.sessions, dayN, w: innerWidth, h: innerHeight, standalone: !!(navigator.standalone || matchMedia("(display-mode: standalone)").matches), ua: navigator.userAgent.slice(0, 160) });
    setInterval(heartbeat, 15000);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) endSession("hidden");
      else resumeSession();
    });
    addEventListener("pagehide", () => endSession("pagehide"));
    scheduleFlush(4000);
  }
  function heartbeat() {
    if (!session || document.hidden) return;
    const t = now();
    const add = Math.min(30, (t - session.lastBeat) / 1000);
    session.lastBeat = t;
    session.counted += add;
    state.totalSeconds = Math.round((state.totalSeconds + add) * 10) / 10;
    save();
  }
  function endSession(reason) {
    if (!session || session.ended) return;
    heartbeat();
    session.ended = true;
    track("session_end", { seconds: Math.round(session.counted), reason });
    flush(true);
  }
  function resumeSession() {
    if (!session || !session.ended) return;
    const t = now();
    // 离开超过 30 分钟算新一局。
    if (t - session.lastBeat > 30 * 60000) {
      session = { id: id(), start: t, lastBeat: t, counted: 0 };
      state.sessions += 1;
      const today = dayStr(t);
      if (!state.activeDays.includes(today)) {
        state.activeDays.push(today);
        const dayN = dayIndex(state.firstOpen, t);
        track("daily_login", { day: today, dayN });
        if (dayN > 0) track("return_day", { dayN });
      }
      track("session_start", { session: state.sessions, dayN: dayIndex(state.firstOpen, t), resumed: true, w: innerWidth, h: innerHeight, ua: navigator.userAgent.slice(0, 160) });
    } else {
      session.ended = false;
      session.lastBeat = t;
    }
  }
  let flushDue = 0;
  function scheduleFlush(delay = 20000) {
    if (!ANALYTICS_ENDPOINT) return;
    if (typeof canglanIsTestClient === "function" && canglanIsTestClient()) return;
    const due = now() + delay;
    if (flushTimer) {
      if (due >= flushDue) return;
      clearTimeout(flushTimer);
    }
    flushDue = due;
    flushTimer = setTimeout(() => {
      flushTimer = 0;
      flushDue = 0;
      flush(false);
    }, delay);
  }
  function pending() {
    return state ? state.events.filter((event) => event.n > state.sentUpTo) : [];
  }
  function payload(events) {
    return JSON.stringify({ app: "canglan-junji", build: GAME_BUILD, installId: state.installId, sentAt: now(), events });
  }
  async function flush(unloading) {
    if (!ANALYTICS_ENDPOINT || !state || !enabled || sending) return;
    if (typeof canglanIsTestClient === "function" && canglanIsTestClient()) return;
    const events = pending().slice(0, BATCH);
    if (!events.length) return;
    const body = payload(events);
    const last = events[events.length - 1].n;
    if (unloading && navigator.sendBeacon) {
      try {
        if (navigator.sendBeacon(ANALYTICS_ENDPOINT, new Blob([body], { type: "application/json" }))) {
          state.sentUpTo = last;
          save();
        }
      } catch {}
      return;
    }
    sending = true;
    try {
      const res = await fetch(ANALYTICS_ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true });
      if (res.ok) {
        state.sentUpTo = last;
        save();
        if (pending().length) scheduleFlush(1500);
      }
    } catch {
    } finally {
      sending = false;
    }
  }
  function summary() {
    if (!state) return null;
    const ev = state.events;
    const count = (name, pred) => ev.filter((e) => e.e === name && (!pred || pred(e.d))).length;
    const stages = {};
    for (const e of ev) {
      if (e.e !== "stage_win" && e.e !== "stage_lose" && e.e !== "stage_start") continue;
      const id = e.d.stage;
      stages[id] ??= { start: 0, win: 0, lose: 0, best: 0 };
      if (e.e === "stage_start") stages[id].start++;
      else if (e.e === "stage_win") (stages[id].win++, (stages[id].best = Math.max(stages[id].best, e.d.stars || 0)));
      else stages[id].lose++;
    }
    const tut = ev.filter((e) => e.e === "tutorial_step").map((e) => e.d.step);
    const sessionEnds = ev.filter((e) => e.e === "session_end").map((e) => e.d.seconds || 0);
    const towerBest = ev.filter((e) => e.e === "tower_win").reduce((m, e) => Math.max(m, e.d.floor || 0), 0);
    return {
      installId: state.installId,
      firstOpen: state.firstOpen ? new Date(state.firstOpen).toLocaleString() : "-",
      sessions: state.sessions,
      totalMinutes: Math.round(state.totalSeconds / 6) / 10,
      avgSessionSeconds: sessionEnds.length ? Math.round(sessionEnds.reduce((a, b) => a + b, 0) / sessionEnds.length) : 0,
      activeDays: state.activeDays.length,
      returnDays: [...new Set(ev.filter((e) => e.e === "return_day").map((e) => e.d.dayN))].sort((a, b) => a - b),
      tutorialSteps: [...new Set(tut)],
      tutorialDone: count("tutorial_complete") > 0,
      tutorialSkipped: count("tutorial_skip") > 0,
      recruits: count("recruit"),
      fiveStars: count("recruit", (d) => d.stars === 5),
      trains: count("train"),
      stages,
      towerBest,
      feedback: count("feedback_submit"),
      events: ev.length,
      unsent: ANALYTICS_ENDPOINT ? pending().length : 0,
      endpoint: ANALYTICS_ENDPOINT || "（未配置，只记在本机）",
    };
  }
  function exportJson() {
    return JSON.stringify({ app: "canglan-junji", build: GAME_BUILD, exportedAt: new Date().toISOString(), summary: summary(), analytics: state, feedback: FeedbackStore.list() }, null, 2);
  }
  function clear() {
    if (!state) return;
    state.events = [];
    state.sentUpTo = 0;
    save();
  }
  return { start, track, summary, exportJson, clear, flush, installId: () => state?.installId ?? "" };
})();
