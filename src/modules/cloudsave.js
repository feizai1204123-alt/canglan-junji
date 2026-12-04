// ===== 云存档：自动同步完整存档 + 存档码恢复（后台见 supabase/cloudsave.sql）=====
// 身份沿用竞技场的设备凭据（Analytics.installId + 本机随机密钥），所以换机恢复后竞技场排名也跟着走。
// 本模块不改游戏本体：用包装 persistSave / Ext.boot / Settings.open / LordName.show 挂接。
const CLOUD_KEY = "canglan-cloud-v1";
const CLOUD_SAVE_KEY = "canglan-junji-save-v1";
const CLOUD_MAX_BYTES = 240000;
const CLOUD_DEBOUNCE = 10000; // 存档变动后 10 秒再同步
const CLOUD_MAX_WAIT = 60000; // 持续变动时最长 60 秒必同步一次
const CLOUD_MIN_GAP = 15000;
const CLOUD_PER_HOUR = 100; // 服务端上限 120 次/小时
const CLOUD_ERRORS = {
  bad_credentials: "存档码或恢复密码不对",
  locked: "尝试次数太多，请 1 小时后再试",
  network: "网络不太好，请稍后再试",
  rate_limited: "操作太频繁，请稍后再试",
  bad_save: "存档数据异常，无法上传",
  no_backup: "这份备份已经不在了",
  auth: "云存档身份校验失败",
  not_enabled: "云存档还没有开启",
  device_conflict: "这台设备的身份记录与云端不一致，请清除本站数据后重新打开再试",
};

function cloudProgress(s) {
  const heroes = Array.isArray(s?.heroes) ? s.heroes : [];
  const levelSum = heroes.reduce((n, h) => n + Math.min(20, Math.max(0, Number(h?.level) || 0)), 0);
  const maxClear = Number(typeof Le === "function" && s?.clears ? Le(s) : 0) || 0;
  const towerBest = Number(s?.tower?.best) || 0;
  return { lord: displayLord(s), maxClear, heroes: heroes.length, levelSum, towerBest, progress: maxClear * 1000 + heroes.length * 30 + levelSum * 5 + towerBest * 10 };
}
function cloudSumLine(sm) {
  if (!sm) return "";
  return `第 ${sm.maxClear || 0} 关 · ${sm.heroes || 0} 名英雄${sm.towerBest ? " · 试炼塔 " + sm.towerBest + " 层" : ""}`;
}
function cloudClock(at) {
  const d = new Date(at);
  if (isNaN(d)) return "";
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getMonth() + 1}月${d.getDate()}日 ${p(d.getHours())}:${p(d.getMinutes())}（${arenaTimeAgo(at)}）`;
}

const Cloud = (() => {
  let st = null;
  let app = null;
  let persistOn = false;
  let timer = 0;
  let maxTimer = 0;
  let inflight = null;
  let held = null; // 冲突后暂停同步：{ kind, remote }
  let restoring = false;
  let backoff = 0;
  let lastPush = 0;
  let pushes = [];
  let failStreak = 0;
  let state = { s: "off", msg: "" };
  let promptOpen = false;

  function load() {
    if (st) return st;
    try {
      const raw = JSON.parse(localStorage.getItem(CLOUD_KEY));
      if (raw && typeof raw === "object") st = raw;
    } catch {}
    if (!st) st = { v: 1, code: "", pin: "", rev: 0, at: "", hash: "", shown: false, justRestored: false };
    return st;
  }
  function save() {
    try {
      localStorage.setItem(CLOUD_KEY, JSON.stringify(st));
    } catch {}
  }
  class CloudError extends Error {
    constructor(code, raw) {
      super(CLOUD_ERRORS[code] || raw || "云存档出错了");
      this.code = code;
    }
  }
  async function rpc(fn, body, { auth = true, timeout = 15000, keepalive = false } = {}) {
    if (typeof canglanIsTestClient === "function" && canglanIsTestClient()) throw new CloudError("not_enabled");
    if (typeof SUPABASE_URL === "undefined" || !SUPABASE_URL) throw new CloudError("network");
    const ctl = typeof AbortController !== "undefined" ? new AbortController() : null;
    const t = ctl ? setTimeout(() => ctl.abort(), timeout) : 0;
    let res;
    try {
      const payload = JSON.stringify(auth ? { ...Arena.creds(), ...(body || {}) } : body || {});
      res = await fetch(SUPABASE_URL + "/rest/v1/rpc/canglan_cloud_" + fn, {
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: SUPABASE_KEY },
        body: payload,
        signal: ctl?.signal,
        keepalive: keepalive && payload.length < 60000,
      });
    } catch {
      throw new CloudError("network");
    } finally {
      clearTimeout(t);
    }
    let data = null;
    try {
      data = await res.json();
    } catch {}
    if (!res.ok) {
      const msg = (data && data.message) || "";
      const m = /^(?:cloud|arena):([a-z_]+)/.exec(msg);
      throw new CloudError(m ? m[1] : "network", msg);
    }
    return data;
  }
  const track = (n, d) => {
    try {
      Analytics.track(n, d);
    } catch {}
  };
  function setState(s, msg) {
    state = { s, msg: msg || "", at: Date.now() };
  }
  function hasProgress() {
    return !!app && app.save && app.save.lordNamed === true;
  }

  // ---- 开启（幂等）：第一次得到存档码 + 恢复密码 ----
  async function ensure() {
    load();
    if (st.code) return true;
    try {
      const r = await rpc("enable");
      st.code = r.code;
      if (r.pin) st.pin = r.pin;
      st.rev = r.rev || 0;
      save();
      track("cloud_enable", { existing: !!r.existing });
      return true;
    } catch (e) {
      setState("fail", e.message);
      return false;
    }
  }

  // ---- 上传 ----
  function schedule(delay = CLOUD_DEBOUNCE) {
    if (!persistOn || restoring || held || !hasProgress()) return;
    clearTimeout(timer);
    timer = setTimeout(() => flush("debounce"), Math.max(delay, 0));
    if (!maxTimer) maxTimer = setTimeout(() => ((maxTimer = 0), flush("maxwait")), CLOUD_MAX_WAIT);
  }
  function dirty() {
    if (!persistOn || restoring || held) return;
    schedule(CLOUD_DEBOUNCE);
  }
  async function flush(reason, { force = false, manual = false } = {}) {
    clearTimeout(timer);
    clearTimeout(maxTimer);
    timer = maxTimer = 0;
    if (!persistOn || restoring || !app || !hasProgress()) return null;
    if (held && !force) return null;
    if (inflight) return inflight;
    if (navigator.onLine === false) return null;
    if (app.screen?.id === "battle" && reason !== "hidden" && !manual) return schedule(8000);
    const now = Date.now();
    if (!manual && !force) {
      if (now < backoff) return schedule(backoff - now);
      pushes = pushes.filter((t) => now - t < 3600000);
      if (pushes.length >= CLOUD_PER_HOUR) return schedule(120000);
      if (reason !== "hidden" && now - lastPush < CLOUD_MIN_GAP) return schedule(CLOUD_MIN_GAP - (now - lastPush) + 200);
    }
    inflight = (async () => {
      try {
        if (!(await ensure())) throw new CloudError("network");
        const body = JSON.stringify(app.save);
        if (!force && body === st.hash) return { ok: true, same: true };
        if (body.length > CLOUD_MAX_BYTES) {
          setState("fail", "存档过大，暂不同步");
          track("cloud_save_fail", { reason: "too_big", bytes: body.length });
          return { ok: false };
        }
        const t0 = performance.now();
        lastPush = Date.now();
        pushes.push(lastPush);
        let r = await rpc("push", { p_base_rev: st.rev, p_save: JSON.parse(body), p_force: !!force }, { keepalive: reason === "hidden" });
        if (!r.ok && r.conflict === "rev") {
          // 云端有别的设备传来的更新：本机进度不低于云端就接着本机的版本上传，否则让玩家选
          const mine = cloudProgress(app.save);
          if ((r.summary?.progress ?? 0) <= mine.progress) {
            st.rev = r.rev;
            save();
            r = await rpc("push", { p_base_rev: st.rev, p_save: JSON.parse(body), p_force: false }, { keepalive: reason === "hidden" });
          }
        }
        if (r.ok) {
          st.rev = r.rev;
          st.at = r.at;
          st.hash = body;
          st.sum = r.summary;
          save();
          failStreak = 0;
          backoff = 0;
          setState("ok");
          track("cloud_save_ok", { rev: r.rev, bytes: body.length, ms: Math.round(performance.now() - t0), reason });
          return r;
        }
        held = { kind: r.conflict, remote: { rev: r.rev, at: r.at, summary: r.summary } };
        setState("held", r.conflict === "regress" ? "本机进度比云端少很多，已暂停同步" : "云端有更新的存档，已暂停同步");
        track("cloud_save_fail", { reason: "conflict_" + r.conflict });
        showPrompt(held.kind, held.remote);
        return r;
      } catch (e) {
        failStreak++;
        setState("fail", e.message);
        if (failStreak <= 3 || failStreak % 10 === 0) track("cloud_save_fail", { reason: e.code || "error", n: failStreak });
        if (e.code === "not_enabled") {
          st.code = "";
          save();
        }
        if (e.code === "rate_limited") backoff = Date.now() + 600000;
        else if (e.code !== "auth" && e.code !== "bad_save") backoff = Date.now() + Math.min(600000, 30000 * failStreak);
        if (e.code !== "auth" && e.code !== "bad_save") schedule(Math.max(backoff - Date.now(), 5000));
        return { ok: false, error: e.code };
      } finally {
        inflight = null;
      }
    })();
    return inflight;
  }

  // ---- 恢复：把云端存档写回本机，然后刷新页面让游戏按新存档启动 ----
  function applySave(data, meta) {
    restoring = true;
    clearTimeout(timer);
    clearTimeout(maxTimer);
    if (app) app.persist = false; // 刷新前不让游戏把旧状态再写回去
    try {
      const old = localStorage.getItem(CLOUD_SAVE_KEY);
      if (old) localStorage.setItem(CLOUD_SAVE_KEY + "-prerestore", old);
    } catch {}
    load();
    st.code = meta.code || st.code;
    if (meta.pin) st.pin = meta.pin;
    st.rev = meta.rev;
    st.at = meta.at || "";
    st.hash = "";
    st.shown = true;
    st.justRestored = true;
    held = null;
    save();
    try {
      localStorage.setItem(CLOUD_SAVE_KEY, JSON.stringify(data));
    } catch {
      restoring = false;
      if (app) app.persist = persistOn;
      throw new CloudError("network");
    }
    track("cloud_restore", { via: meta.via, rev: meta.rev, ok: true });
    try {
      Analytics.flush?.();
    } catch {}
    setTimeout(() => location.reload(), 150);
  }
  async function pullRestore(via) {
    const r = await rpc("pull", {});
    applySave(r.save, { rev: r.rev, at: r.at, via });
  }
  async function claimRestore(code, pin, rev) {
    const r = await rpc("restore_claim", { p_code: code, p_pin: pin, p_rev: rev ?? null }, { auth: true });
    if (!r || r.ok === false) throw new CloudError(r?.error || "bad_credentials");
    applySave(r.save, { rev: r.rev, at: r.at, via: "code", code: r.code, pin });
  }

  // ---- 界面小工具 ----
  function openLayer(id, html, opts) {
    const el = Layer.open(id, html, opts);
    const root = Layer.root();
    root.classList.add("cloud-up");
    el.addEventListener("layerclose", () =>
      setTimeout(() => {
        if (!root.querySelector('[data-layer^="cloud"]')) root.classList.remove("cloud-up");
      }, 0),
    );
    return el;
  }
  function ask(title, text, okLabel, cancelLabel = "取消") {
    return new Promise((resolve) => {
      let done = false;
      const el = openLayer(
        "cloud-ask",
        `<div class="ext-panel cloud-panel" role="alertdialog" aria-label="${P(title)}"><header><h2>${P(title)}</h2></header>
          <p class="cloud-lead">${text}</p>
          <div class="cloud-actions"><button type="button" class="btn ghost" data-c="no">${P(cancelLabel)}</button><button type="button" class="btn gold" data-c="yes">${P(okLabel)}</button></div></div>`,
        { dismiss: false },
      );
      el.addEventListener("click", (ev) => {
        const c = ev.target.closest("[data-c]")?.dataset.c;
        if (!c) return;
        done = true;
        Layer.close("cloud-ask");
        resolve(c === "yes");
      });
      el.addEventListener("layerclose", () => !done && resolve(false));
    });
  }
  function codeBlock() {
    load();
    const pin = st.pin ? `<span class="cloud-code">${P(st.pin)}</span>` : `<span class="cloud-stat">创建时已显示过（可在「管理」里重置）</span>`;
    return `<div class="cloud-code-box"><div class="cloud-code-row"><small>存档码</small><span class="cloud-code">${P(st.code)}</span></div>
      <div class="cloud-code-row"><small>恢复密码</small>${pin}</div></div>`;
  }
  function copyPayload() {
    return `苍岚军纪 存档码：${st.code}${st.pin ? "　恢复密码：" + st.pin : ""}`;
  }

  // 首次开启后给玩家看一次：存档码 + 恢复密码，提醒截图
  function showCodeCard() {
    load();
    if (!st.code || Layer.isOpen("cloud-code")) return;
    st.shown = true;
    save();
    const el = openLayer(
      "cloud-code",
      `<div class="ext-panel cloud-panel" role="dialog" aria-label="云存档已开启"><header><h2>云存档已开启</h2></header>
        <p class="cloud-lead">进度会自动保存到云端。换手机、清除浏览器数据或删掉主屏图标后，输入下面的存档码和恢复密码即可找回。</p>
        ${codeBlock()}
        <p class="cloud-note">请截图保存！丢了密码也可以在设置里重置，但丢了存档码就找不回了。</p>
        <div class="cloud-actions"><button type="button" class="btn ghost" data-c="copy">复制</button><button type="button" class="btn gold" data-c="ok">我已保存</button></div></div>`,
      { dismiss: false },
    );
    el.addEventListener("click", (ev) => {
      const c = ev.target.closest("[data-c]")?.dataset.c;
      if (c === "copy") copyText(copyPayload(), ev.target);
      else if (c === "ok") Layer.close("cloud-code");
    });
  }

  // 发现云端更有进度的存档 / 本机进度远少于云端：问玩家，绝不静默覆盖
  function showPrompt(kind, remote) {
    if (promptOpen || !remote) return;
    promptOpen = true;
    const mine = cloudProgress(app.save);
    const sm = remote.summary || {};
    const title = kind === "regress" ? "本机进度比云端少很多" : "发现云端存档，是否恢复？";
    const lead =
      kind === "regress"
        ? "为了保护进度，云端存档不会被这份较少进度的存档覆盖。要恢复云端的吗？"
        : "云端的存档比这台设备上的更新。恢复后本机存档会被替换（原存档会留一份在本机备份里）。";
    const el = openLayer(
      "cloud-prompt",
      `<div class="ext-panel cloud-panel" role="alertdialog" aria-label="${P(title)}"><header><h2>${P(title)}</h2></header>
        <p class="cloud-lead">${lead}</p>
        <div class="cloud-sum">
          <div><b>云端</b><span>${P(sm.lord || "领主")} · ${P(cloudSumLine(sm))}</span></div>
          <div><b>保存时间</b><span>${P(cloudClock(remote.at))}</span></div>
          <div><b>本机</b><span>${P(mine.lord)} · ${P(cloudSumLine(mine))}</span></div>
        </div>
        <p class="cloud-msg" data-c="msg"></p>
        <div class="cloud-actions"><button type="button" class="btn ghost" data-c="later">暂不恢复</button><button type="button" class="btn gold" data-c="restore">恢复云端存档</button></div></div>`,
      { dismiss: false },
    );
    const msg = el.querySelector('[data-c="msg"]');
    el.addEventListener("layerclose", () => (promptOpen = false));
    el.addEventListener("click", async (ev) => {
      const c = ev.target.closest("[data-c]")?.dataset.c;
      if (c === "later") {
        held = held || { kind, remote };
        setState("held", "已暂停同步，可在设置里处理");
        Layer.close("cloud-prompt");
      } else if (c === "restore") {
        ev.target.disabled = true;
        msg.textContent = "正在恢复…";
        try {
          await pullRestore("prompt");
        } catch (e) {
          ev.target.disabled = false;
          msg.textContent = e.message;
        }
      }
    });
  }

  // 输入存档码恢复（开场界面的小链接 / 设置里的按钮）
  function restoreDialog({ prefill } = {}) {
    const el = openLayer(
      "cloud-restore",
      `<form class="ext-panel cloud-panel" role="dialog" aria-label="用存档码恢复" autocomplete="off" novalidate><header><h2>用存档码恢复</h2><button type="button" class="linkish" data-c="close">关闭</button></header>
        <p class="cloud-lead">输入在原设备「设置」里看到的存档码和恢复密码。恢复后，竞技场排名也会一起回来。</p>
        <label class="cloud-field">存档码<input name="code" maxlength="14" inputmode="text" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" placeholder="XXXXX-XXXXX" value="${P(prefill?.code || "")}"></label>
        <label class="cloud-field">恢复密码<input name="pin" maxlength="8" inputmode="text" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" placeholder="6 位" value="${P(prefill?.pin || "")}"></label>
        <div class="cloud-pick" data-c="list" hidden></div>
        <p class="cloud-msg" data-c="msg" role="status"></p>
        <div class="cloud-actions"><button type="submit" class="btn gold" data-c="go">查找存档</button></div></form>`,
      { dismiss: false },
    );
    const form = el.querySelector("form");
    const msg = el.querySelector('[data-c="msg"]');
    const list = el.querySelector('[data-c="list"]');
    const go = el.querySelector('[data-c="go"]');
    const lead = el.querySelector(".cloud-lead");
    let found = null;
    const setMsg = (t, ok) => {
      msg.textContent = t;
      msg.classList.toggle("ok", !!ok);
    };
    el.addEventListener("click", (ev) => {
      if (ev.target.closest('[data-c="close"]')) Layer.close("cloud-restore");
    });
    form.addEventListener("input", () => {
      if (!found) return;
      found = null;
      list.hidden = true;
      lead.hidden = false;
      go.textContent = "查找存档";
    });
    form.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const code = form.code.value.trim();
      const pin = form.pin.value.trim();
      if (code.replace(/[\s-]/g, "").length < 8 || pin.length < 4) return setMsg("请把存档码和恢复密码填完整");
      go.disabled = true;
      try {
        if (!found) {
          setMsg("查找中…", true);
          const r = await rpc("restore_peek", { p_code: code, p_pin: pin }, { auth: false });
          if (!r?.ok) throw new CloudError(r?.error || "bad_credentials");
          found = r;
          list.hidden = false;
          list.innerHTML = r.backups
            .map(
              (b, i) =>
                `<label><input type="radio" name="rev" value="${b.rev}" ${i === 0 ? "checked" : ""}><span>${P(b.summary?.lord || "领主")} · ${P(cloudSumLine(b.summary))}<br><small>${P(cloudClock(b.at))}${i === 0 ? " · 最新" : ""}</small></span></label>`,
            )
            .join("");
          go.textContent = "恢复所选存档";
          lead.hidden = true;
          setMsg("找到了。选一份，点「恢复所选存档」。", true);
          setTimeout(() => go.scrollIntoView({ block: "nearest" }), 0);
        } else {
          const rev = Number(form.querySelector('input[name="rev"]:checked')?.value) || found.rev;
          const chosen = found.backups.find((b) => b.rev === rev);
          const mine = cloudProgress(app?.save || {});
          if (app && hasProgress() && mine.progress > (chosen?.summary?.progress ?? 0)) {
            const okAsk = await ask("确认恢复？", `本机进度（${P(cloudSumLine(mine))}）比所选存档（${P(cloudSumLine(chosen?.summary))}）更高。恢复会替换本机存档，原存档会在本机留一份备份。`, "仍然恢复");
            if (!okAsk) return;
          }
          setMsg("正在恢复…", true);
          await claimRestore(code, pin, rev);
          setMsg("恢复成功，正在重新进入游戏…", true);
          return;
        }
      } catch (e) {
        found = null;
        list.hidden = true;
        lead.hidden = false;
        go.textContent = "查找存档";
        setMsg(e.message);
        track("cloud_restore", { via: "code", ok: false, reason: e.code || "error" });
      } finally {
        if (!restoring) go.disabled = false;
      }
    });
    setTimeout(() => form.code.focus(), 50);
  }

  // ---- 设置里的小区块 + 管理面板 ----
  function statusText() {
    load();
    if (!st.code) return state.s === "fail" ? { t: "未连接云端，稍后自动重试", bad: true } : { t: "尚未开启（取名后自动开启）" };
    if (held) return { t: held.kind === "regress" ? "已暂停：本机进度少于云端" : "已暂停：云端有更新的存档", bad: true };
    if (state.s === "fail") return { t: "同步失败，稍后自动重试", bad: true };
    if (st.at) return { t: `已同步 · ${arenaTimeAgo(st.at)} · 第 ${st.rev} 版` };
    return { t: "等待首次同步" };
  }
  function injectSettings(a) {
    const panel = Layer.root().querySelector('[data-layer="settings"] .settings-panel');
    const anchor = panel?.querySelector(".set-actions");
    if (!panel || !anchor) return;
    load();
    const box = document.createElement("div");
    box.className = "cloud-set";
    const render = () => {
      const s = statusText();
      box.innerHTML = `<div class="cloud-set-top"><b>云存档</b><button type="button" class="btn ghost" data-c="manage">管理</button></div>
        <div class="cloud-stat ${s.bad ? "bad" : ""}">${P(s.t)}</div>
        ${st.code ? `<div class="cloud-code-row"><small>存档码</small><span class="cloud-code">${P(st.code)}</span><button type="button" class="btn ghost" data-c="copy" style="min-height:32px;padding:0 10px">复制</button></div>
        <div class="cloud-code-row"><small>恢复密码</small>${st.pin ? `<span class="cloud-code">${P(st.pin)}</span>` : `<span class="cloud-stat">未保存（管理里可重置）</span>`}</div>
        <p class="cloud-note">请截图保存存档码和恢复密码，换设备时用它们找回进度。</p>` : ""}`;
    };
    render();
    anchor.before(box);
    box.addEventListener("click", (ev) => {
      const c = ev.target.closest("[data-c]")?.dataset.c;
      if (c === "copy") copyText(copyPayload(), ev.target);
      else if (c === "manage") managePanel(a, render);
    });
  }
  function managePanel(a, onChange) {
    load();
    const el = openLayer(
      "cloud-manage",
      `<div class="ext-panel cloud-panel" role="dialog" aria-label="管理云存档"><header><h2>管理云存档</h2><button type="button" class="linkish" data-c="close">关闭</button></header>
        <p class="cloud-stat ${statusText().bad ? "bad" : ""}" data-c="stat">${P(statusText().t)}</p>
        ${st.code ? codeBlock() : ""}
        <p class="cloud-msg" data-c="msg" role="status"></p>
        <div class="cloud-actions">
          <button type="button" class="btn gold" data-c="sync">立即同步</button>
          <button type="button" class="btn ghost" data-c="pull">恢复云端最新存档</button>
          <button type="button" class="btn ghost" data-c="other">用别的存档码恢复</button>
          <button type="button" class="btn ghost" data-c="push">用本机覆盖云端</button>
          <button type="button" class="btn ghost" data-c="pin">重置恢复密码</button>
        </div></div>`,
    );
    const msg = el.querySelector('[data-c="msg"]');
    const stat = el.querySelector('[data-c="stat"]');
    const say = (t, ok) => {
      msg.textContent = t;
      msg.classList.toggle("ok", !!ok);
    };
    const refresh = () => {
      const s = statusText();
      stat.textContent = s.t;
      stat.classList.toggle("bad", !!s.bad);
      onChange?.();
    };
    el.addEventListener("click", async (ev) => {
      const btn = ev.target.closest("[data-c]");
      const c = btn?.dataset.c;
      if (!c) return;
      if (c === "close") return Layer.close("cloud-manage");
      if (c === "other") {
        Layer.close("cloud-manage");
        return restoreDialog();
      }
      btn.disabled = true;
      try {
        if (c === "sync") {
          say("同步中…", true);
          if (held) {
            const r = await rpc("status", {});
            if (r && r.rev) showPrompt(held.kind, { rev: r.rev, at: r.at, summary: r.summary });
            say("云端有不同进度的存档，请先选择如何处理");
          } else {
            const r = await flush("manual", { manual: true });
            if (r?.ok) say(r.same ? "已是最新" : "已同步到云端", true);
            else if (!held) say(state.msg || "同步失败，稍后会自动重试");
          }
        } else if (c === "pull") {
          const r = await rpc("status", {});
          if (!r || !r.rev) throw new CloudError("no_backup");
          const mine = cloudProgress(a.save);
          const ok = await ask("恢复云端最新存档？", `云端：${P(cloudSumLine(r.summary))}（${P(cloudClock(r.at))}）<br>本机：${P(cloudSumLine(mine))}<br>恢复会替换本机存档，原存档会在本机留一份备份。`, "恢复");
          if (ok) await pullRestore("manage");
        } else if (c === "push") {
          const mine = cloudProgress(a.save);
          const r = await rpc("status", {});
          const ok = await ask("用本机覆盖云端？", `云端：${P(cloudSumLine(r.summary))}<br>本机：${P(cloudSumLine(mine))}<br>${(r.summary?.progress ?? 0) > mine.progress ? "<b>云端的进度更高，</b>" : ""}覆盖后云端会保留最近 3 份备份。`, "覆盖云端");
          if (ok) {
            held = null;
            st.rev = r.rev;
            const rr = await flush("manual", { manual: true, force: true });
            say(rr?.ok ? "已用本机存档覆盖云端" : state.msg || "失败了", !!rr?.ok);
          }
        } else if (c === "pin") {
          const ok = await ask("重置恢复密码？", "旧的恢复密码会立刻失效，请记得截图保存新的。", "重置");
          if (ok) {
            const r = await rpc("rotate_pin", {});
            st.pin = r.pin;
            save();
            Layer.close("cloud-manage");
            showCodeCard();
          }
        }
      } catch (e) {
        say(e.message);
      } finally {
        btn.disabled = false;
        refresh();
      }
    });
  }

  // ---- 启动时检查云端 ----
  async function launchCheck() {
    if (!persistOn || restoring || !hasProgress()) return;
    load();
    if (st.justRestored) {
      st.justRestored = false;
      save();
      try {
        Achv.popup("云存档已恢复");
      } catch {}
    }
    if (!(await ensure())) return;
    afterRender(app);
    try {
      const r = await rpc("status", {});
      const mine = cloudProgress(app.save);
      if (r.rev > st.rev) {
        if ((r.summary?.progress ?? 0) > mine.progress) {
          held = { kind: "newer", remote: { rev: r.rev, at: r.at, summary: r.summary } };
          setState("held", "云端有更新的存档");
          showPrompt("newer", held.remote);
          return;
        }
        st.rev = r.rev; // 本机进度不低于云端：沿用本机，下次同步会推上去
        save();
      } else if (r.rev < st.rev) {
        st.rev = r.rev;
        save();
      }
      if (r.summary?.maxClear !== undefined && !st.at) st.at = r.at || "";
      await flush("launch");
    } catch (e) {
      setState("fail", e.message);
      schedule(30000);
    }
  }

  function attach(a, persist) {
    app = a;
    persistOn = !!persist;
    load();
    if (!persistOn) return;
    const orig = a.persistSave.bind(a);
    a.persistSave = (...args) => {
      const r = orig(...args);
      dirty();
      return r;
    };
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") flush("hidden");
      else if (hasProgress() && !held) schedule(CLOUD_MIN_GAP);
    });
    window.addEventListener("pagehide", () => flush("hidden"));
    window.addEventListener("online", () => schedule(2000));
    setTimeout(launchCheck, 1500);
  }
  let lastScreen = "";
  function afterRender(a) {
    const id = a.screen?.id;
    if (lastScreen === "battle" && id !== "battle") schedule(3000); // 打完一场：几秒后同步
    lastScreen = id;
    load();
    if (st.code && !st.shown && id === "menu" && !LordName.isOpen() && !restoring && (a.save.tutorial?.done || cloudProgress(a.save).maxClear >= 1)) setTimeout(showCodeCard, 600);
  }
  try {
    window.__canglanCloud = { flush: (o) => flush("test", o || {}), state: () => ({ ...load(), held, state }), launchCheck };
  } catch {}
  return { attach, afterRender, injectSettings, restoreDialog, flush, state: () => load() };
})();

// ---- 挂接（只包装，不改原逻辑）----
(() => {
  const boot = Ext.boot;
  Ext.boot = function (app, persist) {
    const r = boot.call(this, app, persist);
    Cloud.attach(app, persist);
    return r;
  };
  const after = Ext.afterRender;
  Ext.afterRender = function (app) {
    const r = after.call(this, app);
    try {
      Cloud.afterRender(app);
    } catch {}
    return r;
  };
  const sOpen = Settings.open;
  Settings.open = function (app) {
    const r = sOpen.call(this, app);
    try {
      Cloud.injectSettings(app);
    } catch {}
    return r;
  };
  const lShow = LordName.show;
  LordName.show = function (app, opts) {
    const r = lShow.call(this, app, opts);
    try {
      const card = this.el?.querySelector(".lord-card");
      if (card && !card.querySelector(".cloud-link") && cloudProgress(app.save).maxClear === 0) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "linkish cloud-link";
        b.textContent = "已有存档？输入存档码恢复";
        b.addEventListener("click", () => Cloud.restoreDialog());
        card.appendChild(b);
      }
    } catch {}
    return r;
  };
})();
