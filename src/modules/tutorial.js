// ===== 新手引导：招募 → 布阵 → 开战 → 放技能 → 加速 → 新手十连 =====
const Tutorial = (() => {
  let app = null;
  let layer = null, hole = null, bubble = null, hand = null;
  let timer = 0;
  let startedAt = 0;
  let finishShownAt = 0;
  let lastKey = "";
  const st = () => app?.save.tutorial;
  const active = () => !!app && st() && !st().done;
  function setStep(step, extra) {
    const t = st();
    if (!t || t.step === step) return;
    t.step = step;
    if (extra) Object.assign(t, extra);
    if (step === "done") t.done = true;
    app.persistSave();
    Analytics.track("tutorial_step", { step, seconds: Math.round((performance.now() - startedAt) / 1000) });
    if (step === "finish") finishShownAt = performance.now();
    sync();
  }
  function ensureLayer() {
    if (layer) return;
    layer = document.createElement("div");
    layer.id = "tut-layer";
    layer.innerHTML = `<div class="tut-hole" hidden></div><div class="tut-hand" hidden>👆</div>
      <div class="tut-bubble" hidden role="status"><p class="tut-text"></p><div class="tut-btns"><button type="button" class="tut-go" hidden>带我去</button><button type="button" class="tut-skip">跳过引导</button></div></div>`;
    document.body.appendChild(layer);
    hole = layer.querySelector(".tut-hole");
    bubble = layer.querySelector(".tut-bubble");
    hand = layer.querySelector(".tut-hand");
    bubble.querySelector(".tut-skip").addEventListener("click", (ev) => {
      ev.stopPropagation();
      Sound.sfx.click();
      skip();
    });
    bubble.querySelector(".tut-go").addEventListener("click", (ev) => {
      ev.stopPropagation();
      Sound.sfx.click();
      const go = bubble.querySelector(".tut-go").dataset.go;
      if (go === "gift") return openGift();
      if (go) app.goto(JSON.parse(go));
    });
  }
  function hide() {
    if (!layer) return;
    hole.hidden = true;
    hand.hidden = true;
    bubble.hidden = true;
    document.body.classList.remove("tut-active");
    lastKey = "";
  }
  function visible(el) {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) return null;
    if (r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) return null;
    return r;
  }
  function q(sel) {
    return app.root.querySelector(sel);
  }
  // 依据当前步骤和界面，决定要高亮的元素与提示
  function plan() {
    const t = st();
    const screen = app.screen.id;
    const step = t.step;
    const navTo = (action, label) => q(`.nav [data-action="${action}"]`) && { el: q(`.nav [data-action="${action}"]`), text: label };
    if (step === "after") return afterPlan(screen);
    if (step === "recruit" || step === "reveal") {
      if (Layer.isOpen("reveal")) return null;
      if (app.save.gold < pe && screen !== "tavern") return setStep("campaign"), null;
      if (screen === "menu") return { el: q('[data-action="go-tavern"]'), text: `欢迎你，${displayLord(app.save)}！先去酒馆招募第一位英雄。` };
      if (screen === "tavern") {
        if (app.save.gold < pe) return setStep("campaign"), null;
        return { el: q('[data-action="recruit-gold"]'), text: "花 400 金币招募一名英雄。卡背光越亮，星级越高！" };
      }
      return navTo("go-tavern", "先去酒馆招募英雄。") ?? { text: "先去酒馆招募英雄。", go: { id: "tavern" } };
    }
    if (step === "campaign" || ((step === "battle" || step === "skill" || step === "speed" || step === "finish") && screen !== "battle")) {
      if (Layer.isOpen("reveal")) return null;
      if (screen === "formation") return step === "campaign" ? (setStep("formation"), null) : formationPlan();
      if (screen === "menu") return { el: q('[data-action="continue-campaign"]'), text: "英雄到齐了，去打第一仗！" };
      if (screen === "campaign") {
        if (app.sheet) return { el: q('[data-action="to-formation"]'), text: "看看敌军阵容，然后进入布阵。" };
        return { el: q('.node[data-id="1"]') ?? q(".node.current"), text: "点第 1 关「暮色农庄」。" };
      }
      return navTo("go-campaign", "去征程地图出征。") ?? { text: "去征程地图出征。", go: { id: "campaign" } };
    }
    if (step === "formation") {
      if (screen === "battle") return setStep("battle"), null;
      if (screen !== "formation") return { text: "回到第 1 关布阵。", go: { id: "formation", stageId: 1 } };
      return formationPlan();
    }
    if (screen !== "battle") return null;
    const resultOpen = !q("#result-layer")?.classList.contains("hidden");
    if (resultOpen) {
      if (step !== "gift") setStep("gift");
      return null;
    }
    if (step === "battle" || step === "skill") {
      const ready = q(".skill-btn.tutorial-ready") ?? q(".skill-btn.ready");
      if (ready) {
        if (step !== "skill") setStep("skill");
        return { el: ready, text: "英雄头像亮了！点它释放技能。", noDim: false };
      }
      return { el: q("#skill-bar"), text: "军队会自己冲锋作战。右边英雄头像转满一圈后，就能点它放技能。", noDim: true };
    }
    if (step === "speed") return { el: q("#speed-btn"), text: "打得好！点这里切换 ×2 / ×3 加速。" };
    if (step === "finish") {
      if (performance.now() - finishShownAt > 3500) return null;
      return { text: "很好！看他们打完这一仗。", noDim: true };
    }
    return null;
  }
  // 首战流程之后：只剩几句可跳过的提示，进入下一场战斗即结束
  function afterPlan(screen) {
    if (Layer.isOpen("reveal") || Layer.isOpen("onb-gift")) return null;
    if (screen === "battle") return complete(), null;
    if (screen === "menu") return { el: q('[data-action="continue-campaign"]'), text: "新英雄已入营！点「出征」继续征程。" };
    if (screen === "campaign") {
      if (app.sheet) return { el: q('[data-action="to-formation"]'), text: "看看敌军，然后进入布阵。" };
      return { el: q(".node.current") ?? q('.node[data-id="2"]'), text: "点亮着的关卡出征。" };
    }
    if (screen === "formation") return { el: q('[data-action="start-battle"]'), text: "可以先点新英雄、再点阵位把他换上场。排好后点「开战」。" };
    return { text: "继续征程，打下一关。", go: { id: "campaign" } };
  }
  function formationPlan() {
    const t = st();
    const uid = t.heroUid;
    const placed = uid && app.save.formation.includes(uid);
    if (uid && !placed && app.save.heroes.some((h) => h.uid === uid)) {
      if (app.picked === uid) {
        const empty = [...app.root.querySelectorAll('.slot')].find((s) => s.querySelector(".dim"));
        return { el: empty ?? q(".slot"), text: "再点一个空阵位放进去。前排挡刀，后排射箭。" };
      }
      return { el: q(`.pick[data-uid="${uid}"]`), text: "点刚招募的英雄……" };
    }
    return { el: q('[data-action="start-battle"]'), text: "阵容排好了，点「开战」！" };
  }
  function place(p) {
    ensureLayer();
    const r = p.el ? visible(p.el) : null;
    if (p.el && !r) p.el.scrollIntoView?.({ block: "center", inline: "center" });
    document.body.classList.add("tut-active");
    bubble.hidden = false;
    bubble.querySelector(".tut-text").textContent = p.text;
    const go = bubble.querySelector(".tut-go");
    go.hidden = !p.go;
    go.dataset.go = p.go ? (p.go === "gift" ? "gift" : JSON.stringify(p.go)) : "";
    go.textContent = p.go === "gift" ? "领取" : "带我去";
    const pad = 6;
    if (r) {
      hole.hidden = false;
      hole.classList.toggle("no-dim", !!p.noDim);
      Object.assign(hole.style, { left: r.left - pad + "px", top: r.top - pad + "px", width: r.width + pad * 2 + "px", height: r.height + pad * 2 + "px" });
      hand.hidden = !!p.noDim;
      Object.assign(hand.style, { left: r.left + r.width * 0.5 + "px", top: r.top + r.height * 0.6 + "px" });
    } else {
      hole.hidden = true;
      hand.hidden = true;
    }
    // 气泡位置：放在目标的上方/下方/侧边，留在屏幕内
    const bw = Math.min(300, innerWidth - 24);
    bubble.style.width = bw + "px";
    const bh = bubble.offsetHeight || 80;
    let left, top;
    if (!r) {
      left = (innerWidth - bw) / 2;
      top = app.screen.id === "battle" ? 56 : innerHeight * 0.5 - bh / 2;
    } else {
      const below = innerHeight - r.bottom, above = r.top, right = innerWidth - r.right, leftSpace = r.left;
      if (below >= bh + 18) (top = r.bottom + 14), (left = r.left + r.width / 2 - bw / 2);
      else if (above >= bh + 18) (top = r.top - bh - 14), (left = r.left + r.width / 2 - bw / 2);
      else if (leftSpace >= bw + 18) (left = r.left - bw - 14), (top = r.top + r.height / 2 - bh / 2);
      else if (right >= bw + 18) (left = r.right + 14), (top = r.top + r.height / 2 - bh / 2);
      else (left = (innerWidth - bw) / 2), (top = 10);
    }
    bubble.style.left = Math.max(10, Math.min(innerWidth - bw - 10, left)) + "px";
    bubble.style.top = Math.max(8, Math.min(innerHeight - bh - 8, top)) + "px";
  }
  function sync() {
    if (typeof LordName !== "undefined" && LordName.isOpen()) {
      hide();
      return;
    }
    if (!active()) {
      hide();
      return;
    }
    if (String(st().step).startsWith("onboard")) return hide();
    if (st().step === "gift") {
      const inBattle = app.screen.id === "battle";
      const resultOpen = inBattle && !q("#result-layer")?.classList.contains("hidden");
      if (Layer.isOpen("tut-gift") || Layer.isOpen("reveal")) return hide();
      if (!inBattle || resultOpen) return void (giftPrompt());
      return hide();
    }
    const p = plan();
    if (!p || !active()) return hide();
    place(p);
  }
  function giftPrompt() {
    hide();
    if (app.save.newbieGift) {
      complete();
      return;
    }
    const el = Layer.open(
      "tut-gift",
      `<div class="ext-panel gift-panel">
        <p class="eyebrow">首战告捷</p>
        <h2>新手十连 · 必出一名五星</h2>
        <p>你已经学会了招募、布阵、放技能和加速。送你一次免费十连招募，必出一名五星，并至少有一名四星。</p>
        <button type="button" class="btn seal" data-x="claim">立即领取</button>
      </div>`,
      { dismiss: false },
    );
    el.querySelector('[data-x="claim"]').addEventListener("click", () => {
      Sound.sfx.click();
      Layer.close("tut-gift");
      openGift();
    });
  }
  function openGift() {
    if (app.save.newbieGift) return;
    const results = newbieTenPull(app.save);
    app.save.newbieGift = true;
    for (const r of results) Analytics.track("recruit", { source: "newbie10", stars: r.def.stars, hero: r.def.id, dup: r.duplicate });
    app.persistSave();
    Reveal.ten(app, results, () => {
      if (active()) complete();
      if (app.screen.id !== "battle") app.render();
    });
  }
  function complete() {
    const t = st();
    if (!t || t.done) return;
    t.done = true;
    t.step = "done";
    app.persistSave();
    Analytics.track("tutorial_complete", { seconds: Math.round((performance.now() - startedAt) / 1000) });
    hide();
  }
  function skip() {
    const t = st();
    if (!t) return;
    Analytics.track("tutorial_skip", { step: t.step });
    t.done = true;
    t.step = "done";
    app.persistSave();
    hide();
    Layer.close("tut-gift");
    if (app.screen.id === "menu") app.render();
    app.showToast(app.save.newbieGift ? "已跳过引导" : "已跳过引导，首页可以领取新手十连");
  }
  return {
    init(a) {
      app = a;
      startedAt = performance.now();
      if (active()) Analytics.track("tutorial_step", { step: st().step, seconds: 0, resume: true });
      clearInterval(timer);
      timer = setInterval(sync, 220);
      addEventListener("resize", () => setTimeout(sync, 60));
    },
    sync,
    active,
    event(name, data) {
      if (!active()) return;
      const step = st().step;
      if (name === "recruit" && (step === "recruit" || step === "reveal")) setStep("campaign", { heroUid: data?.duplicate ? null : data?.uid ?? null });
      else if (name === "skill" && (step === "battle" || step === "skill")) setStep("speed");
      else if (name === "speed" && step === "speed") setStep("finish");
      else if (name === "battle-end" && ["battle", "skill", "speed", "finish", "formation"].includes(step)) setStep("gift");
    },
    restart(a) {
      app = a;
      app.save.tutorial = { done: false, step: app.save.gold >= pe ? "recruit" : "campaign", heroUid: null };
      app.persistSave();
      startedAt = performance.now();
      Analytics.track("tutorial_restart", {});
      app.goto({ id: "menu" });
    },
    openGift(a) {
      app = a;
      openGift();
    },
  };
})();
