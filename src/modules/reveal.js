// ===== 招募演出：卡背蓄光 → 翻牌 → 光柱/震屏/粒子；新手十连 =====
function heroOfStars(save, stars, preferNew) {
  const pool = G.filter((d) => d.stars === stars);
  const unowned = pool.filter((d) => !save.heroes.some((h) => h.defId === d.id));
  const from = preferNew && unowned.length ? unowned : pool;
  return from[Math.floor(Math.random() * from.length)];
}
function grantHero(save, def) {
  const owned = save.heroes.find((d) => d.defId === def.id);
  if (owned) {
    const goldGain = qt(def.stars);
    save.gold += goldGain;
    const leveled = def.stars >= 3 && owned.level < x;
    if (leveled) owned.level += 1;
    return { def, duplicate: true, goldGain, leveled, uid: owned.uid };
  }
  const uid = rt();
  save.heroes.push({ uid, defId: def.id, level: 1, weapon: 0, armor: 0, trinket: 0, drill: 0, extra: 0 });
  return { def, duplicate: false, goldGain: 0, leveled: false, uid };
}
// 新手十连：按宝石概率抽十次，恰好一名五星、至少一名四星。多出的五星按 1–4 星权重重抽。
function rollStarNoFive(table) {
  const cut = table.slice(0, 4);
  const sum = cut.reduce((a, b) => a + b, 0);
  return la(
    cut.map((p) => p / sum),
    0,
    999,
  );
}
function newbieTenPull(save) {
  const stars = [];
  let has5 = false;
  for (let i = 0; i < 10; i++) {
    let s = la(Xt, 0, 999);
    if (s === 5) {
      if (has5) s = rollStarNoFive(Xt);
      else has5 = true;
    }
    stars.push(s);
  }
  if (!has5) stars[Math.floor(Math.random() * 10)] = 5;
  if (!stars.some((s) => s === 4)) {
    let idx = 0;
    for (let i = 1; i < 10; i++) {
      if (stars[i] !== 5 && (stars[idx] === 5 || stars[i] < stars[idx])) idx = i;
    }
    stars[idx] = 4;
  }
  return stars.map((s) => grantHero(save, heroOfStars(save, s, true)));
}
function particleBurst(host, color, count = 26) {
  const box = document.createElement("div");
  box.className = "rv-burst";
  for (let i = 0; i < count; i++) {
    const p = document.createElement("i");
    const a = (i / count) * Math.PI * 2 + Math.random() * 0.4;
    const d = 80 + Math.random() * 140;
    p.style.setProperty("--dx", Math.cos(a) * d + "px");
    p.style.setProperty("--dy", Math.sin(a) * d + "px");
    p.style.setProperty("--c", color);
    p.style.animationDelay = Math.random() * 0.12 + "s";
    box.appendChild(p);
  }
  host.appendChild(box);
  setTimeout(() => box.remove(), 1400);
}
function shakeLayer(el, strong) {
  el.classList.remove("rv-shake", "rv-shake-strong");
  void el.offsetWidth;
  el.classList.add(strong ? "rv-shake-strong" : "rv-shake");
}
function revealCardHtml(r, small) {
  const d = r.def;
  return `<div class="rv-card r${d.stars} ${small ? "rv-small" : ""}" data-stars="${d.stars}">
    <div class="rv-face rv-cover"><span class="rv-seal">岚</span></div>
    <div class="rv-face rv-front">
      <canvas class="portrait r${d.stars}" data-def="${d.id}" data-w="${small ? 64 : 150}" data-h="${small ? 78 : 180}"></canvas>
      <div class="rv-name"><b>${P(d.name)}</b>${J(d.stars)}</div>
      ${small && r.duplicate ? '<em class="rv-dup">重复</em>' : ""}
      ${small && !r.duplicate ? '<em class="rv-new">新</em>' : ""}
    </div>
  </div>`;
}
const Reveal = {
  single(app, r, onClose) {
    const d = r.def;
    const big = d.stars >= 4;
    const el = Layer.open(
      "reveal",
      `<div class="rv-stage rv-s${d.stars}">
        ${big ? '<div class="rv-beams"></div>' : ""}
        <div class="rv-glow"></div>
        <div class="rv-center">${revealCardHtml(r, false)}</div>
        <p class="rv-tap">点击翻开</p>
        <div class="rv-info" hidden>
          <p class="eyebrow">${r.duplicate ? "旧识重逢" : d.stars === 5 ? "传说英雄登场" : "新同伴入伍"}</p>
          <h2>${P(d.name)} ${J(d.stars)}</h2>
          <p>${P(d.title)} · ${N[d.troop]} · 技能「${ne[d.skill].name}」</p>
          <p class="rv-text">${r.duplicate ? `已拥有${P(d.name)}，转化为 ${r.goldGain} 金币${r.leveled ? "，并升了一级" : ""}。` : P(d.blurb)}</p>
          <div class="row-btns">
            ${d.stars >= 5 ? '<button type="button" class="btn ghost" data-x="share">分享这张卡</button>' : ""}
            <button type="button" class="btn seal" data-x="close">收入名册</button>
          </div>
        </div>
      </div>`,
      { className: "rv-layer", dismiss: false },
    );
    app.paintCanvases(el);
    const stage = el.querySelector(".rv-stage");
    const card = el.querySelector(".rv-card");
    let flipped = false;
    if (big) {
      Sound.sfx.rumble();
      shakeLayer(stage, false);
    }
    const flip = () => {
      if (flipped) return;
      flipped = true;
      card.classList.add("flipped");
      stage.classList.add("revealed");
      el.querySelector(".rv-tap").hidden = true;
      Sound.sfx.flip(d.stars);
      if (d.stars === 5) {
        setTimeout(() => {
          Sound.sfx.fanfare5();
          shakeLayer(stage, true);
          particleBurst(el.querySelector(".rv-center"), "#ffe28a", 36);
        }, 160);
      } else if (d.stars === 4) {
        setTimeout(() => {
          Sound.sfx.fanfare4();
          shakeLayer(stage, false);
          particleBurst(el.querySelector(".rv-center"), "#d8b0ff", 24);
        }, 160);
      } else Sound.sfx.recruit();
      setTimeout(() => {
        el.querySelector(".rv-info").hidden = false;
        el.querySelector('[data-x="close"]')?.focus({ preventScroll: true });
      }, d.stars >= 4 ? 700 : 380);
    };
    const auto = setTimeout(flip, big ? 1500 : 650);
    el.addEventListener("click", (ev) => {
      if (ev.target.closest('[data-x="share"]')) {
        Share.share({ app, kind: "gacha", text: Share.gachaText(d?.name) });
        return;
      }
      if (ev.target.closest('[data-x="close"]')) {
        clearTimeout(auto);
        Layer.close("reveal");
        onClose?.();
        return;
      }
      flip();
    });
  },
  ten(app, results, onClose) {
    const best = Math.max(...results.map((r) => r.def.stars));
    const el = Layer.open(
      "reveal",
      `<div class="rv-stage rv-ten rv-s${best}">
        ${best >= 4 ? '<div class="rv-beams"></div>' : ""}
        <h2 class="rv-title">新手十连 · 必出一名五星</h2>
        <div class="rv-grid">${results.map((r) => revealCardHtml(r, true)).join("")}</div>
        <div class="row-btns rv-actions">
          <button type="button" class="btn ghost" data-x="all">全部翻开</button>
          ${best >= 5 ? '<button type="button" class="btn ghost" data-x="share" hidden>分享这张卡</button>' : ""}
          <button type="button" class="btn seal" data-x="close" hidden>收下全部</button>
        </div>
      </div>`,
      { className: "rv-layer", dismiss: false },
    );
    app.paintCanvases(el);
    const stage = el.querySelector(".rv-stage");
    const cards = [...el.querySelectorAll(".rv-card")];
    let i = 0;
    let timer = 0;
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      cards.forEach((c) => c.classList.add("flipped"));
      el.querySelector('[data-x="all"]').hidden = true;
      el.querySelector('[data-x="close"]').hidden = false;
      const shareBtn = el.querySelector('[data-x="share"]');
      if (shareBtn) shareBtn.hidden = false;
      const five = results.find((r) => r.def.stars === 5);
      if (five) {
        setTimeout(() => {
          Sound.sfx.fanfare5();
          shakeLayer(stage, true);
          const card = cards[results.indexOf(five)];
          card.classList.add("rv-hero");
          particleBurst(card, "#ffe28a", 30);
        }, 200);
      }
    };
    const next = () => {
      if (finished) return;
      if (i >= cards.length) return finish();
      const card = cards[i];
      const s = results[i].def.stars;
      card.classList.add("flipped");
      Sound.sfx.flip(s);
      if (s >= 4) {
        shakeLayer(stage, s === 5);
        particleBurst(card, s === 5 ? "#ffe28a" : "#d8b0ff", s === 5 ? 22 : 14);
        if (s === 4) Sound.sfx.fanfare4();
      }
      i++;
      timer = setTimeout(next, s === 5 ? 900 : s === 4 ? 520 : 200);
    };
    Sound.sfx.rumble();
    timer = setTimeout(next, 900);
    el.addEventListener("click", (ev) => {
      const xa = ev.target.closest("[data-x]")?.dataset.x;
      if (xa === "all") finish();
      else if (xa === "share") {
        const five = results.find((r) => r.def.stars === 5);
        Share.share({ app, kind: "gacha", text: Share.gachaText(five?.def?.name) });
      } else if (xa === "close") {
        Layer.close("reveal");
        onClose?.();
      }
    });
  },
};
