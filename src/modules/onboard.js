// ===== 首次启动（v2）：目标卡 → 首战分步引导（技能、加速，都停住等玩家点；首战不会输）→ 胜利领奖 → 取名 → 新手十连 → 持续目标提示到第 3 关
// ===== 原流程：先打一仗 → 胜利结算 → 取名（默认随机名，一键确认）→ 新手十连 → 简短可跳过的提示 =====
// 只对“全新存档”生效（没取过名、没通关、只有初始英雄、没领过十连、引导停在第一步）。老存档完全不受影响。
// 存档里的引导步骤：onboard（首战中）→ onboard-name（取名）→ onboard-gift（十连）→ after（可跳过的提示）→ done
const Onboard = (() => {
  let app = null;
  let timer = 0;
  let bootAt = 0;
  let battleAt = 0;
  let winSent = false;
  let pointer = null;
  let toastQueue = [];
  // v2：首战内的分步引导（目标卡 → 技能 → 加速），每一步都“停住等玩家点”
  let bphase = "";
  let phaseAt = 0;
  let spot = null;
  let spotTarget = null;
  let objTimer = 0;
  let objEl = null;
  const OBJ_KEY = "canglan-onb2";
  const objFlag = () => { try { return localStorage.getItem(OBJ_KEY) || ""; } catch { return ""; } };
  const setObjFlag = (v) => { try { localStorage.setItem(OBJ_KEY, v); } catch {} };
  const ctl = () => (typeof window !== "undefined" ? window.__obBattle : null);
  const step = () => app?.save?.tutorial?.step || "";
  const inFlow = () => !!app && !app.save.tutorial?.done && String(step()).startsWith("onboard");
  function pristine(save) {
    if (!save || save.lordNamed || save.newbieGift) return false;
    const t = save.tutorial;
    if (!t || t.done || t.step !== "recruit") return false;
    if (save.clears && Object.values(save.clears).some((v) => v > 0)) return false;
    if (!Array.isArray(save.heroes) || save.heroes.some((h) => !String(h?.uid || "").startsWith("starter-"))) return false;
    return true;
  }
  function setStep(s) {
    app.save.tutorial.step = s;
    app.persistSave();
  }
  function secs(from) {
    return Math.round((performance.now() - from) / 100) / 10;
  }
  // 战斗中不要因为提示条重绘整个界面（会把战斗重开）：排队到结算后再显示
  function guardToast() {
    if (app.__onbToast) return;
    app.__onbToast = true;
    const orig = app.showToast.bind(app);
    app.showToast = (t) => {
      const res = app.root?.querySelector("#result-layer");
      if (app.screen?.id === "battle" && step() === "onboard" && !(res && !res.classList.contains("hidden"))) {
        toastQueue.push(t);
        return;
      }
      orig(t);
    };
    app.__onbFlushToasts = () => {
      const q = toastQueue;
      toastQueue = [];
      if (q.length) setTimeout(() => orig(q[q.length - 1]), 400);
    };
  }
  function showPointer(el) {
    if (!el) {
      pointer?.remove();
      pointer = null;
      return;
    }
    if (!pointer) {
      pointer = document.createElement("div");
      pointer.className = "onb-pointer";
      pointer.setAttribute("aria-hidden", "true");
      pointer.textContent = "👆";
      document.body.appendChild(pointer);
    }
    const r = el.getBoundingClientRect();
    pointer.style.left = r.left + r.width * 0.15 - 30 + "px";
    pointer.style.top = r.top + r.height * 0.55 + "px";
  }
  // ---- 首战引导 v2 ----
  function battleReset() {
    bphase = "";
    phaseAt = 0;
    hideSpot();
    Layer.close("onb-goal");
    document.body.classList.remove("onb2-battle");
    app?.root?.querySelector(".onb-objective-chip")?.remove();
  }
  function showGoal() {
    bphase = "goal";
    phaseAt = performance.now();
    ctl()?.hold(true);
    document.body.classList.add("onb2-battle");
    const el = Layer.open(
      "onb-goal",
      `<div class="ext-panel onb-goal" role="dialog" aria-labelledby="onb-goal-title">
        <h2 id="onb-goal-title">率领你的军队，击溃敌军防线！</h2>
        <ul class="onb-goal-steps">
          <li><b aria-hidden="true">⚔️</b><span>士兵会自动冲锋作战</span></li>
          <li><b aria-hidden="true">✨</b><span>英雄头像发光时，点它放技能</span></li>
          <li><b aria-hidden="true">🏆</b><span>打赢就能招募新英雄</span></li>
        </ul>
        <button type="button" class="btn seal onb-goal-btn" data-x="go">⚔️ 开战！</button>
      </div>`,
      { dismiss: false, className: "onb-goal-layer" },
    );
    Analytics.track("onb2_goal_shown", { since_boot: secs(bootAt) });
    const go = el.querySelector('[data-x="go"]');
    go.addEventListener("click", (ev) => {
      ev.stopPropagation();
      Sound.unlock?.();
      Sound.sfx.click();
      Layer.close("onb-goal");
      Analytics.track("onb2_goal_start", { wait: secs(phaseAt) });
      bphase = "fight";
      phaseAt = performance.now();
      battleAt = performance.now();
      ctl()?.hold(false);
      objectiveChip();
    });
    setTimeout(() => go.focus?.({ preventScroll: true }), 50);
  }
  function objectiveChip() {
    const top = app.root.querySelector(".battle-screen");
    if (!top || top.querySelector(".onb-objective-chip")) return;
    const c = document.createElement("div");
    c.className = "onb-objective-chip";
    c.setAttribute("role", "status");
    c.textContent = "🎯 目标：击溃所有敌军";
    top.appendChild(c);
  }
  // 遮罩 + 高亮 + 气泡；只有点中高亮处才生效（其余点击被吃掉）
  function showSpot(el, text, kind) {
    if (!spot) {
      spot = document.createElement("div");
      spot.className = "onb-spot";
      spot.innerHTML = `<div class="onb-spot-hole"></div><div class="onb-spot-hand" aria-hidden="true">👆</div><div class="onb-spot-bubble" role="status"></div>`;
      spot.addEventListener("click", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        const t = spotTarget;
        if (!t) return;
        const r = t.getBoundingClientRect();
        const pad = 26;
        const hit = ev.clientX >= r.left - pad && ev.clientX <= r.right + pad && ev.clientY >= r.top - pad && ev.clientY <= r.bottom + pad;
        if (hit) t.click();
        else {
          const b = spot.querySelector(".onb-spot-bubble");
          b.classList.remove("nudge");
          void b.offsetWidth;
          b.classList.add("nudge");
        }
      });
      document.body.appendChild(spot);
    }
    spotTarget = el;
    spot.dataset.kind = kind || "";
    spot.querySelector(".onb-spot-bubble").textContent = text;
    placeSpot();
  }
  function placeSpot() {
    if (!spot || !spotTarget) return;
    const r = spotTarget.getBoundingClientRect();
    const pad = 6;
    Object.assign(spot.querySelector(".onb-spot-hole").style, { left: r.left - pad + "px", top: r.top - pad + "px", width: r.width + pad * 2 + "px", height: r.height + pad * 2 + "px" });
    Object.assign(spot.querySelector(".onb-spot-hand").style, { left: r.left + r.width * 0.45 + "px", top: r.top + r.height * 0.55 + "px" });
    const b = spot.querySelector(".onb-spot-bubble");
    const bw = Math.min(340, innerWidth - 24);
    b.style.width = bw + "px";
    const bh = b.offsetHeight || 70;
    let left = r.left - bw - 22, top = r.top + r.height / 2 - bh / 2;
    if (left < 10) {
      left = r.left + r.width / 2 - bw / 2;
      top = r.bottom + 16 + bh < innerHeight ? r.bottom + 16 : r.top - bh - 16;
    }
    b.style.left = Math.max(10, Math.min(innerWidth - bw - 10, left)) + "px";
    b.style.top = Math.max(8, Math.min(innerHeight - bh - 8, top)) + "px";
  }
  function hideSpot() {
    spot?.remove();
    spot = null;
    spotTarget = null;
  }
  function battleGuide() {
    const c = ctl();
    if (!c) return;
    const root = app.root;
    if (!bphase) return showGoal();
    if (bphase === "goal") {
      if (!Layer.isOpen("onb-goal")) showGoal();
      return;
    }
    if (c.result()) {
      if (bphase !== "end") {
        bphase = "end";
        hideSpot();
        c.hold(false);
        root.querySelector(".onb-objective-chip")?.remove();
      }
      return;
    }
    const since = performance.now() - phaseAt;
    if (bphase === "fight") {
      const ready = root.querySelector(".skill-btn.tutorial-ready") || root.querySelector(".skill-btn.ready");
      if (ready && !app.save.firstSkillLearned) {
        bphase = "skill";
        phaseAt = performance.now();
        c.hold(true);
        showSpot(ready, "箭雨准备好了！点发光的英雄头像，向敌军放箭。", "skill");
        Analytics.track("onb2_skill_prompt", { t: Math.round(c.time() * 10) / 10 });
        return;
      }
      // 没等到技能（极少见）：直接教加速
      if (since > 9000 || app.save.firstSkillLearned) toSpeedSoon(0);
      return;
    }
    if (bphase === "skill") {
      const btn = spotTarget;
      if (btn && btn.isConnected) placeSpot();
      if (app.save.firstSkillLearned || (btn && !btn.classList.contains("ready"))) {
        Analytics.track("onb2_skill_cast", { wait: secs(phaseAt) });
        hideSpot();
        c.hold(false);
        toSpeedSoon(1600);
      } else if (btn && !btn.isConnected) {
        hideSpot();
        c.hold(false);
        bphase = "fight";
      }
      return;
    }
    if (bphase === "speed-wait") {
      if (performance.now() >= phaseAt) {
        const sp = root.querySelector("#speed-btn");
        if (!sp || c.speed() > 1) return (bphase = "free");
        bphase = "speed";
        phaseAt = performance.now();
        c.hold(true);
        showSpot(sp, "干得漂亮！点这里加速战斗。", "speed");
        Analytics.track("onb2_speed_prompt", { t: Math.round(c.time() * 10) / 10 });
      }
      return;
    }
    if (bphase === "speed") {
      placeSpot();
      if (c.speed() > 1) {
        Analytics.track("onb2_speed_tap", { wait: secs(phaseAt) });
        hideSpot();
        c.hold(false);
        bphase = "free";
      }
    }
  }
  function toSpeedSoon(ms) {
    bphase = "speed-wait";
    phaseAt = performance.now() + ms;
  }
  // ---- 持续目标提示：直到第 3 关打通 ----
  function nextStageId(save) {
    for (let i = 1; i <= 3; i++) if (!(save.clears?.[i] > 0)) return i;
    return 0;
  }
  function objectiveTick() {
    if (!app) return;
    const flag = objFlag();
    if (!flag || flag === "done") return clearObjective();
    const save = app.save;
    const next = nextStageId(save);
    if (!next) {
      setObjFlag("done");
      Analytics.track("onb2_stage3_clear", { since_boot: secs(bootAt) });
      return clearObjective();
    }
    const scr = app.screen?.id;
    const blocked = inFlow() || (typeof LordName !== "undefined" && LordName.isOpen()) || Layer.isOpen("reveal") || Layer.isOpen("onb-gift") || Layer.isOpen("tut-gift");
    const root = app.root;
    root.querySelectorAll(".onb-pulse").forEach((x) => x.classList.remove("onb-pulse"));
    if (blocked) return clearObjective(true);
    if (scr === "battle") {
      const res = root.querySelector("#result-layer");
      if (res && !res.classList.contains("hidden")) root.querySelector('#result-layer [data-battle="next"]')?.classList.add("onb-pulse");
      return clearObjective(true);
    }
    if (scr === "menu") root.querySelector('[data-action="continue-campaign"]')?.classList.add("onb-pulse");
    else if (scr === "campaign") {
      if (app.sheet) root.querySelector('[data-action="to-formation"]')?.classList.add("onb-pulse");
      else root.querySelector(`.node[data-id="${next}"]`)?.classList.add("onb-pulse");
    } else if (scr === "formation") root.querySelector('[data-action="start-battle"]')?.classList.add("onb-pulse");
    if (scr !== "menu" && scr !== "campaign") return clearObjective(true);
    if (!objEl) {
      objEl = document.createElement("button");
      objEl.type = "button";
      objEl.className = "onb-objective";
      objEl.addEventListener("click", (ev) => {
        ev.stopPropagation();
        Sound.unlock?.();
        Sound.sfx.click();
        const n = nextStageId(app.save);
        Analytics.track("onb2_objective_tap", { stage: n, screen: app.screen?.id });
        if (n) app.goto({ id: "formation", stageId: n });
      });
      document.body.appendChild(objEl);
    }
    if (objEl.dataset.n !== String(next)) {
      objEl.dataset.n = String(next);
      objEl.innerHTML = `<span class="onb-objective-k">🎯 下一步</span><span class="onb-objective-t">${"打下第 " + next + " 关"}</span><span class="onb-objective-go">出征 ▶</span>`;
    }
    objEl.hidden = false;
  }
  // 竖屏提示（请把手机横过来）停留多久：看有没有人卡在这一步
  let rotShownAt = 0;
  function rotateTick() {
    const portrait = matchMedia("(orientation: portrait) and (pointer: coarse)").matches;
    if (portrait && !rotShownAt) {
      rotShownAt = performance.now();
      Analytics.track("rotate_gate_shown", { since_boot: secs(bootAt), step: step() });
    } else if (!portrait && rotShownAt) {
      Analytics.track("rotate_gate_done", { seconds: secs(rotShownAt), step: step() });
      rotShownAt = 0;
    }
  }
  function clearObjective(keep) {
    if (!objEl) return;
    if (keep) objEl.hidden = true;
    else {
      objEl.remove();
      objEl = null;
    }
  }
  function tick() {
    if (!app) return;
    const s = step();
    if (s === "onboard") {
      if (app.screen.id !== "battle") {
        // 中途撤退或离开：直接进入取名 + 十连，别让新玩家卡住
        Analytics.track("onboard_battle_leave", { seconds: battleAt ? secs(battleAt) : 0, phase: bphase });
        battleReset();
        return toName();
      }
      const root = app.root;
      const result = root.querySelector("#result-layer");
      const open = result && !result.classList.contains("hidden");
      if (!open) {
        battleGuide();
        return;
      }
      battleGuide();
      showPointer(null);
      const win = !!result.querySelector(".modal.win");
      if (result.dataset.onb === "1") return;
      result.dataset.onb = "1";
      if (win) {
        if (!winSent) {
          winSent = true;
          Analytics.track("onboard_battle_win", { seconds: battleAt ? secs(battleAt) : 0, since_boot: secs(bootAt), skill_used: !!app.save.firstSkillLearned });
        }
        app.__onbFlushToasts?.();
        // 还没取名：不显示“领主 领主”
        result.querySelectorAll(".result-lord, .lord-tag").forEach((x) => (x.style.display = "none"));
        const modal = result.querySelector(".modal.win");
        modal?.classList.add("onb-win");
        const h2 = modal?.querySelector("h2");
        if (h2 && !modal.querySelector(".onb-win-sub")) {
          h2.textContent = "🏆 胜利！";
          const sub = document.createElement("p");
          sub.className = "onb-win-sub";
          sub.textContent = "你击溃了敌军防线！奖励已到账：";
          h2.after(sub);
        }
        Sound.sfx.gold?.();
        const row = result.querySelector(".row-btns");
        if (row) {
          row.querySelectorAll("button").forEach((b) => (b.style.display = "none"));
          const go = document.createElement("button");
          go.type = "button";
          go.className = "btn seal onb-continue";
          go.textContent = "🎁 领取新手奖励";
          go.addEventListener("click", (ev) => {
            ev.stopPropagation();
            Sound.unlock?.();
            Sound.sfx.click();
            Analytics.track("onboard_continue", { seconds: battleAt ? secs(battleAt) : 0, v: 2 });
            battleReset();
            toName();
          });
          row.prepend(go);
          setTimeout(() => go.focus?.({ preventScroll: true }), 50);
        }
      } else {
        Analytics.track("onboard_battle_lose", { seconds: battleAt ? secs(battleAt) : 0 });
        // 只留“再战”，别把新玩家放进复杂的菜单
        result.querySelectorAll(".result-lord, .lord-tag").forEach((x) => (x.style.display = "none"));
        result.querySelectorAll(".row-btns button").forEach((b) => b.dataset.battle !== "retry" && (b.style.display = "none"));
      }
    } else {
      showPointer(null);
    }
  }
  function toName() {
    setStep("onboard-name");
    showPointer(null);
    app.goto({ id: "menu" });
    if (needsLordName(app.save)) {
      LordName.show(app, { suggest: true, after: () => toGift() });
    } else toGift();
  }
  function toGift() {
    if (app.save.newbieGift) return finishFlow();
    setStep("onboard-gift");
    Tutorial.sync();
    const el = Layer.open(
      "onb-gift",
      `<div class="ext-panel gift-panel onb-gift">
        <p class="eyebrow">首战告捷 · 新手礼</p>
        <h2>免费十连招募</h2>
        <p class="onb-gift-sub">必出一名五星英雄，至少一名四星</p>
        <button type="button" class="btn seal onb-gift-btn" data-x="claim">🎁 免费十连</button>
      </div>`,
      { dismiss: false, className: "onb-gift-layer" },
    );
    Analytics.track("newbie_pull_shown", { since_boot: secs(bootAt) });
    el.querySelector('[data-x="claim"]').addEventListener("click", () => {
      Sound.unlock?.();
      Sound.sfx.click();
      Layer.close("onb-gift");
      pull();
    });
  }
  function pull() {
    if (app.save.newbieGift) return finishFlow();
    const results = newbieTenPull(app.save);
    app.save.newbieGift = true;
    for (const r of results) Analytics.track("recruit", { source: "newbie10", stars: r.def.stars, hero: r.def.id, dup: r.duplicate });
    const best = Math.max(...results.map((r) => r.def.stars));
    Analytics.track("newbie_pull_done", { best, five: results.filter((r) => r.def.stars >= 5).length, since_boot: secs(bootAt) });
    setStep("after");
    app.persistSave();
    Reveal.ten(app, results, () => finishFlow());
  }
  function finishFlow() {
    const t = app.save.tutorial;
    if (t && !t.done && String(t.step).startsWith("onboard")) setStep("after");
    Analytics.track("onboard_done", { since_boot: secs(bootAt) });
    app.goto({ id: "menu" });
  }
  return {
    pristine,
    inFlow,
    // 启动时决定第一屏：全新存档 → 直接进第一关战斗
    route(a, r) {
      app = a;
      bootAt = performance.now();
      clearInterval(objTimer);
      objTimer = setInterval(() => { try { objectiveTick(); rotateTick(); } catch {} }, 300);
      try {
        if (!a.persist || !a.save?.tutorial) return r;
        if (r?.id === "menu" && pristine(a.save) && !LangPick.isOpen()) {
          a.save.tutorial.step = "onboard";
          a.persistSave();
          setObjFlag("1");
          Analytics.track("onboard_flow", { v: 2 });
        }
        const s = step();
        if (a.save.tutorial.done || !String(s).startsWith("onboard") && s !== "after") return r;
        guardToast();
        clearInterval(timer);
        timer = setInterval(tick, 200);
        if (s === "onboard" && r?.id === "menu") {
          battleAt = performance.now();
          Analytics.track("onboard_battle_start", { since_boot: 0, w: innerWidth, h: innerHeight, embedded: (() => { try { return window.top !== window.self; } catch { return true; } })() });
          battleReset();
          return { id: "battle", stageId: 1, onboard: true };
        }
        if (s === "onboard-name") setTimeout(() => toName(), 0);
        else if (s === "onboard-gift") setTimeout(() => toGift(), 0);
      } catch (e) {
        try { console.warn("onboard", e); } catch {}
      }
      return r;
    },
    // Ext.boot 用：这个存档由首战流程接管（不在启动时弹取名）
    owns(save, persist) {
      if (!persist || !save?.tutorial || save.tutorial.done) return false;
      return pristine(save) || String(save.tutorial.step).startsWith("onboard");
    },
  };
})();
