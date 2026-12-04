// ===== 独立浮层（不随主界面重绘而消失）：设置、反馈、调试面板 =====
const Layer = (() => {
  let host = null;
  function root() {
    if (!host) {
      host = document.createElement("div");
      host.id = "ext-layer";
      document.body.appendChild(host);
    }
    return host;
  }
  function open(id, html, opts = {}) {
    close(id);
    const el = document.createElement("div");
    el.className = "ext-overlay " + (opts.className ?? "");
    el.dataset.layer = id;
    el.innerHTML = html;
    if (opts.dismiss !== false)
      el.addEventListener("click", (ev) => {
        if (ev.target === el) close(id);
      });
    root().appendChild(el);
    return el;
  }
  function close(id) {
    root().querySelectorAll(id ? `[data-layer="${id}"]` : "[data-layer]").forEach((el) => {
      el.dispatchEvent(new CustomEvent("layerclose"));
      el.remove();
    });
  }
  function isOpen(id) {
    return !!root().querySelector(`[data-layer="${id}"]`);
  }
  return { open, close, isOpen, root };
})();

function copyText(text, button) {
  const done = () => button && (button.textContent = "已复制");
  const fallback = () => {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.cssText = "position:fixed;left:-9999px;top:0";
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {}
    ta.remove();
    if (ok) done();
    return ok;
  };
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(done, fallback);
  else fallback();
}
function downloadText(name, text) {
  try {
    const blob = new Blob([text], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => (URL.revokeObjectURL(a.href), a.remove()), 1000);
  } catch {}
}

// ---------- 设置 ----------
const Settings = {
  open(app) {
    const s = app.save.settings;
    const el = Layer.open(
      "settings",
      `<div class="ext-panel settings-panel" role="dialog" aria-label="设置">
        <header><h2>设置</h2><button type="button" class="linkish" data-x="close">关闭</button></header>
        <div class="set-row lord-set">
          <label>领主之名</label>
          <input data-x="lord" maxlength="${LORD_MAX}" value="${P(displayLord(app.save))}" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="领主名字" />
          <button type="button" class="btn ghost" data-x="lord-roll" aria-label="随机取名">🎲</button>
          <button type="button" class="btn gold" data-x="lord-save">更名</button>
        </div>
        <p class="set-hint lord-hint">2–8 个字，可用中文、英文或数字</p>
        <div class="set-row lang-set"><label>语言 / Language</label><div class="lang-seg" role="group" aria-label="语言 / Language"><button type="button" class="${Lang.cur === "zh" ? "on" : ""}" data-x="lang" data-lang="zh" lang="zh" aria-pressed="${Lang.cur === "zh"}">中文</button><button type="button" class="${Lang.cur === "en" ? "on" : ""}" data-x="lang" data-lang="en" lang="en" aria-pressed="${Lang.cur === "en"}">English</button></div></div>
        <div class="set-row"><label><input type="checkbox" data-x="master" ${app.save.muted ? "" : "checked"}> 声音总开关</label></div>
        <div class="set-row"><label><input type="checkbox" data-x="sfxOn" ${s.sfxOn ? "checked" : ""}> 音效</label><input type="range" min="0" max="100" value="${Math.round(s.sfx * 100)}" data-x="sfx" aria-label="音效音量"></div>
        <div class="set-row"><label><input type="checkbox" data-x="bgmOn" ${s.bgmOn ? "checked" : ""}> 音乐</label><input type="range" min="0" max="100" value="${Math.round(s.bgm * 100)}" data-x="bgm" aria-label="音乐音量"></div>
        <div class="set-actions">
          <button type="button" class="btn gold" data-x="feedback">意见反馈</button>
          <button type="button" class="btn ghost" data-x="tutorial">重看新手引导</button>
          <button type="button" class="btn ghost" data-x="reset">重开纪元</button>
        </div>
        <p class="set-foot">版本 ${GAME_BUILD}${window.__CANGLAN_BUILD__ ? " · " + window.__CANGLAN_BUILD__ : ""} · 进度保存在这台设备</p>
      </div>`,
    );
    const sync = () => {
      app.save.muted = !el.querySelector('[data-x="master"]').checked;
      app.save.settings = normalizeSettings({
        sfxOn: el.querySelector('[data-x="sfxOn"]').checked,
        bgmOn: el.querySelector('[data-x="bgmOn"]').checked,
        sfx: Number(el.querySelector('[data-x="sfx"]').value) / 100,
        bgm: Number(el.querySelector('[data-x="bgm"]').value) / 100,
      });
      Sound.configure(app.save.settings);
      app.persistSave();
    };
    el.addEventListener("input", (ev) => ev.target.dataset.x !== "lord" && sync());
    el.addEventListener("change", () => {
      sync();
      Sound.sfx.click();
      Analytics.track("settings", { muted: app.save.muted, ...app.save.settings });
    });
    el.addEventListener("click", (ev) => {
      const x = ev.target.closest("[data-x]")?.dataset.x;
      if (!x || ev.target.matches("input")) return;
      Sound.unlock();
      Sound.sfx.click();
      if (x === "close") Layer.close("settings");
      else if (x === "lang") {
        const lang = ev.target.closest("[data-lang]")?.dataset.lang;
        if (lang && lang !== Lang.cur) {
          el.querySelectorAll('[data-x="lang"]').forEach((b) => b.classList.toggle("on", b.dataset.lang === lang));
          Lang.choose(app, lang, "settings");
        }
        return;
      } else if (x === "lord-roll") {
        const input = el.querySelector('[data-x="lord"]');
        input.value = randomLordName();
        input.focus();
        return;
      } else if (x === "lord-save") {
        const input = el.querySelector('[data-x="lord"]');
        const hint = el.querySelector(".lord-hint");
        const name = sanitizeLord(input.value);
        if (!validLord(name)) {
          hint.textContent = name.length < 2 ? "名字至少 2 个字" : "只用中文、英文或数字，2–8 个字";
          hint.classList.add("bad");
          input.focus();
          return;
        }
        app.save.lord = name;
        app.save.lordNamed = true;
        app.persistSave();
        Sound.sfx.decree();
        Layer.close("settings");
        app.render();
        return;
      } else if (x === "feedback") (Layer.close("settings"), Feedback.open(app));
      else if (x === "tutorial") {
        Layer.close("settings");
        Tutorial.restart(app);
      } else if (x === "reset") {
        Layer.close("settings");
        app.goto({ id: "menu" });
        app.root.querySelector('[data-action="reset-ask"]')?.click();
      }
    });
  },
};

// ---------- 反馈 ----------
const FeedbackStore = {
  KEY: "canglan-feedback-v1",
  list() {
    try {
      const v = JSON.parse(localStorage.getItem(this.KEY));
      return Array.isArray(v) ? v : [];
    } catch {
      return [];
    }
  },
  add(entry) {
    const all = this.list();
    all.push(entry);
    while (all.length > 100) all.shift();
    try {
      localStorage.setItem(this.KEY, JSON.stringify(all));
    } catch {}
  },
  mark(id, patch) {
    const all = this.list().map((e) => (e.id === id ? { ...e, ...patch } : e));
    try {
      localStorage.setItem(this.KEY, JSON.stringify(all));
    } catch {}
  },
};
const FEEDBACK_CATEGORIES = [
  ["bug", "Bug / 卡住"],
  ["balance", "难度 / 数值"],
  ["visual", "画面 / 音效"],
  ["idea", "建议 / 想要的玩法"],
  ["other", "其他"],
];
const Feedback = {
  open(app) {
    Analytics.track("feedback_open", { screen: app.screen.id });
    const group =
      FEEDBACK_GROUP_TEXT || FEEDBACK_QR_URL
        ? `<div class="fb-group">${FEEDBACK_QR_URL ? `<img src="${P(FEEDBACK_QR_URL)}" alt="玩家群二维码">` : ""}<p>${P(FEEDBACK_GROUP_TEXT || "扫码加入玩家群")}</p></div>`
        : `<div class="fb-group fb-group-empty" hidden></div>`;
    const el = Layer.open(
      "feedback",
      `<form class="ext-panel feedback-panel" role="dialog" aria-label="意见反馈" novalidate>
        <header><h2>意见反馈</h2><button type="button" class="linkish" data-x="close">关闭</button></header>
        <div class="fb-body">
          <div class="fb-main">
            <div class="fb-cats" role="radiogroup" aria-label="反馈类型">
              ${FEEDBACK_CATEGORIES.map(([id, label], i) => `<label class="fb-cat"><input type="radio" name="cat" value="${id}" ${i === 0 ? "checked" : ""}><span>${label}</span></label>`).join("")}
            </div>
            <textarea name="text" maxlength="1000" rows="4" placeholder="遇到了什么问题，或者希望加点什么？越具体越好，比如“第 7 关打不过”" required></textarea>
            <input name="contact" maxlength="80" placeholder="联系方式（选填：微信 / QQ / 邮箱）" autocomplete="off">
          </div>
          ${group}
        </div>
        <p class="fb-status" role="status"></p>
        <div class="row-btns">
          <button type="submit" class="btn seal">提交反馈</button>
          <button type="button" class="btn ghost" data-x="copy" hidden>复制反馈内容</button>
        </div>
        <p class="set-foot">会自动附上：当前界面、关卡进度、机型屏幕尺寸。${FEEDBACK_ENDPOINT ? "" : "目前反馈保存在本机，可复制后发给开发者。"}</p>
      </form>`,
    );
    const form = el.querySelector("form");
    const status = el.querySelector(".fb-status");
    const copyBtn = el.querySelector('[data-x="copy"]');
    let lastEntry = null;
    el.addEventListener("click", (ev) => {
      const x = ev.target.closest("[data-x]")?.dataset.x;
      if (x === "close") Layer.close("feedback");
      else if (x === "copy" && lastEntry) copyText(feedbackText(lastEntry), copyBtn);
    });
    form.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const data = new FormData(form);
      const text = String(data.get("text") || "").trim();
      if (text.length < 2) {
        status.textContent = "请先写几句反馈内容。";
        form.querySelector("textarea").focus();
        return;
      }
      const entry = {
        id: "fb-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        at: new Date().toISOString(),
        device: Analytics.installId(),
        category: String(data.get("cat") || "other"),
        text,
        contact: String(data.get("contact") || "").trim(),
        context: {
          build: GAME_BUILD,
          screen: app.screen.id,
          stage: app.screen.stageId ?? null,
          cleared: Le(app.save),
          heroes: app.save.heroes.length,
          gold: app.save.gold,
          gems: app.save.gems,
          tower: app.save.tower?.best ?? 0,
          viewport: innerWidth + "x" + innerHeight + "@" + (devicePixelRatio || 1),
          ua: navigator.userAgent.slice(0, 200),
        },
        sent: false,
      };
      FeedbackStore.add(entry);
      lastEntry = entry;
      Analytics.track("feedback_submit", { category: entry.category, length: text.length, hasContact: !!entry.contact });
      form.querySelector('[type="submit"]').disabled = true;
      let sent = false;
      if (FEEDBACK_ENDPOINT && !(typeof canglanIsTestClient === "function" && canglanIsTestClient())) {
        status.textContent = "正在发送……";
        try {
          const res = await fetch(FEEDBACK_ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ app: "canglan-junji", ...entry }) });
          sent = res.ok;
        } catch {}
        if (sent) FeedbackStore.mark(entry.id, { sent: true });
      }
      Sound.sfx.gem();
      status.textContent = sent
        ? "收到了，谢谢你的反馈！"
        : FEEDBACK_ENDPOINT
          ? "暂时发不出去，已存在本机，下次会再试。也可以复制内容直接发给开发者。"
          : "已保存在本机。点“复制反馈内容”可以粘贴给开发者。";
      copyBtn.hidden = sent;
      if (!sent) copyBtn.focus();
    });
    setTimeout(() => form.querySelector("textarea")?.focus({ preventScroll: true }), 60);
  },
  // 有上报地址时，补发之前没发出去的反馈
  async retry() {
    if (!FEEDBACK_ENDPOINT || (typeof canglanIsTestClient === "function" && canglanIsTestClient())) return;
    for (const entry of FeedbackStore.list().filter((e) => !e.sent).slice(0, 5)) {
      try {
        const res = await fetch(FEEDBACK_ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ app: "canglan-junji", ...entry }) });
        if (res.ok) FeedbackStore.mark(entry.id, { sent: true });
      } catch {
        return;
      }
    }
  },
};
function feedbackText(e) {
  const cat = FEEDBACK_CATEGORIES.find(([id]) => id === e.category)?.[1] ?? e.category;
  return `【苍岚军纪反馈】${cat}\n${e.text}\n联系方式：${e.contact || "未填"}\n界面：${e.context.screen} · 通关 ${e.context.cleared} · 英雄 ${e.context.heroes} · 试炼塔 ${e.context.tower} 层\n设备：${e.context.viewport}\n${e.at} · ${e.context.build}`;
}

// ---------- 调试面板（首页连点标题 5 次） ----------
const DebugPanel = {
  taps: [],
  tap(app) {
    const t = performance.now();
    this.taps = this.taps.filter((x) => t - x < 2500);
    this.taps.push(t);
    if (this.taps.length >= 5) {
      this.taps = [];
      this.open(app);
    }
  },
  open(app) {
    const s = Analytics.summary() ?? {};
    const stages = Object.entries(s.stages ?? {})
      .sort((a, b) => Number(a[0]) - Number(b[0]))
      .map(([id, v]) => `<tr><td>${id}</td><td>${v.start}</td><td>${v.win}</td><td>${v.lose}</td><td>${"★".repeat(v.best)}</td></tr>`)
      .join("");
    const fb = FeedbackStore.list().slice(-5).reverse().map((e) => `<li><b>${P(FEEDBACK_CATEGORIES.find(([id]) => id === e.category)?.[1] ?? e.category)}</b> ${P(e.text.slice(0, 60))}${e.sent ? " ✓" : ""}</li>`).join("");
    const el = Layer.open(
      "debug",
      `<div class="ext-panel debug-panel" role="dialog" aria-label="测试数据面板">
        <header><h2>测试数据面板</h2><button type="button" class="linkish" data-x="close">关闭</button></header>
        <div class="dbg-grid">
          <span>安装 ID<b>${P(String(s.installId ?? "-")).slice(0, 13)}</b></span>
          <span>首次打开<b>${P(String(s.firstOpen ?? "-"))}</b></span>
          <span>启动次数<b>${s.sessions ?? 0}</b></span>
          <span>累计时长<b>${s.totalMinutes ?? 0} 分钟</b></span>
          <span>平均单次<b>${s.avgSessionSeconds ?? 0} 秒</b></span>
          <span>活跃天数<b>${s.activeDays ?? 0}</b></span>
          <span>次日后回访<b>${(s.returnDays ?? []).map((d) => "D" + d).join(" ") || "无"}</b></span>
          <span>新手引导<b>${s.tutorialDone ? "完成" : s.tutorialSkipped ? "跳过" : (s.tutorialSteps ?? []).at(-1) ?? "未开始"}</b></span>
          <span>招募次数<b>${s.recruits ?? 0}（五星 ${s.fiveStars ?? 0}）</b></span>
          <span>练兵次数<b>${s.trains ?? 0}</b></span>
          <span>试炼塔最高<b>${s.towerBest ?? 0} 层</b></span>
          <span>事件数<b>${s.events ?? 0}${s.unsent ? `（待发 ${s.unsent}）` : ""}</b></span>
        </div>
        <p class="set-foot">上报地址：${P(String(s.endpoint ?? ""))}</p>
        <div class="dbg-cols">
          <table><thead><tr><th>关</th><th>开打</th><th>胜</th><th>负</th><th>最佳</th></tr></thead><tbody>${stages || '<tr><td colspan="5">还没有关卡数据</td></tr>'}</tbody></table>
          <div><h3>最近反馈</h3><ul>${fb || "<li>暂无</li>"}</ul></div>
        </div>
        <div class="row-btns">
          <button type="button" class="btn gold" data-x="export">导出 JSON</button>
          <button type="button" class="btn ghost" data-x="copy">复制 JSON</button>
          <button type="button" class="btn ghost" data-x="clear">清空统计</button>
        </div>
      </div>`,
    );
    el.addEventListener("click", (ev) => {
      const x = ev.target.closest("[data-x]")?.dataset.x;
      if (x === "close") Layer.close("debug");
      else if (x === "export") downloadText(`canglan-stats-${Date.now()}.json`, Analytics.exportJson());
      else if (x === "copy") copyText(Analytics.exportJson(), ev.target);
      else if (x === "clear") {
        Analytics.clear();
        Layer.close("debug");
        this.open(app);
      }
    });
  },
};
