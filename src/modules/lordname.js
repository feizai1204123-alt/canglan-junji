// ===== 领主之名：校验、随机取名、开场落款，以及共用的场景底图 =====
const DEFAULT_LORD = "艾德里安";
// 新输入的上限：中文 8 字、英文 12 字；已存的名字（可能在切换语言前取的）最多按 12 保留，避免切语言时被截断
const LORD_MAX = __LANG === "en" ? 12 : 8;
const LORD_STORE_MAX = 12;
const LORD_CHAR = /[\u3400-\u9FFF\uF900-\uFAFFa-zA-Z0-9]/;
const LORD_FULL = new RegExp("^[\\u3400-\\u9FFF\\uF900-\\uFAFFa-zA-Z0-9]{2," + LORD_STORE_MAX + "}$");

function sanitizeLord(raw) {
  return Array.from(String(raw ?? "").replace(/\s+/g, ""))
    .filter((ch) => LORD_CHAR.test(ch))
    .join("")
    .slice(0, LORD_STORE_MAX);
}
function validLord(name) {
  return LORD_FULL.test(name);
}
function normalizeLordState(e) {
  const cleaned = sanitizeLord(e?.lord);
  if (e?.lordNamed === true && validLord(cleaned)) return { lord: cleaned, lordNamed: true };
  // 已有自定义名字的旧档：视为已经取过名，不再弹窗
  if (validLord(cleaned) && cleaned !== DEFAULT_LORD) return { lord: cleaned, lordNamed: true };
  return { lord: cleaned, lordNamed: false };
}
function displayLord(save) {
  const name = sanitizeLord(save?.lord);
  return validLord(name) ? name : "领主";
}
function needsLordName(save) {
  return !save?.lordNamed;
}
function lordRank(save) {
  const n = typeof Le === "function" ? Le(save) : 0;
  const title = n >= 30 ? "王城征服者" : n >= 20 ? "苍岚将军" : n >= 10 ? "北境校尉" : n >= 5 ? "边关校尉" : "见习领主";
  return { level: Math.max(1, n || 1), title, cleared: n };
}
function leadHero(save) {
  const pick = (uid) => {
    const h = uid && save?.heroes?.find((x) => x.uid === uid);
    return h && C(h.defId) ? { hero: h, def: C(h.defId) } : null;
  };
  for (const uid of save?.formation || []) {
    const hit = pick(uid);
    if (hit) return hit;
  }
  const best = [...(save?.heroes || [])].sort((a, b) => (C(b.defId)?.stars || 0) - (C(a.defId)?.stars || 0) || b.level - a.level)[0];
  if (best && C(best.defId)) return { hero: best, def: C(best.defId) };
  const d = typeof G !== "undefined" ? G[0] : null;
  return { hero: null, def: d };
}

const NAME_PLACE = ["苍岚", "北境", "霜原", "鸦谷", "冰冠", "银月", "王城", "铁棘", "雪松", "青锋", "赤旌", "暮角"];
const NAME_TITLE = ["伯爵", "之狼", "之鹰", "骑士", "祭司", "盾卫", "猎手", "领主", "司马", "校尉", "行者", "剑客", "旅人", "守将", "旗手", "游侠"];
const NAME_GIVEN = ["苍澜", "霜羽", "夜枭", "青锋", "赤旌", "墨骑", "寒川", "金戈", "云舟", "月刃", "长歌", "归雁", "听潮", "枕戈", "饮雪", "折戟", "白羽", "铁衣", "石卫", "星旗", "暮角", "晨辉", "雪松", "风廊"];
const EN_PLACE = ["Iron", "Storm", "Raven", "Frost", "Ash", "Dusk", "Wolf", "Thorn", "Silver", "Ember", "Grey", "Stone", "Hawk", "Oak", "Crow", "Dawn", "Blue", "Red"];
const EN_TAIL = ["wood", "mere", "gard", "hollow", "ford", "vale", "crest", "mont", "brand", "helm", "wick", "moor", "fell", "ridge", "stead", "ward"];
const EN_GIVEN = ["Aldric", "Berengar", "Caldwyn", "Darian", "Eadric", "Fenwick", "Gareth", "Halvard", "Isolde", "Jorund", "Kaelen", "Lysander", "Maelis", "Norwin", "Orsin", "Percival", "Rowan", "Sigrid", "Tamsin", "Ulric", "Wystan", "Yorick", "Brannoch", "Elowen", "Thorne", "Cassian", "Rhiannon", "Aldwin"];
const EN_EPI = ["Bold", "Grey", "Wolf", "Hawk", "Iron", "Fox", "Bear", "Storm", "Ash", "Dawn"];
function randomEnglishLordName() {
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];
  const roll = Math.random();
  let name = roll < 0.4 ? pick(EN_PLACE) + pick(EN_TAIL) : roll < 0.75 ? pick(EN_GIVEN) : pick(EN_GIVEN) + pick(EN_EPI);
  name = name.charAt(0).toUpperCase() + name.slice(1);
  if (!validLord(name)) name = sanitizeLord(name);
  if (!validLord(name)) name = "Ravenmoor";
  return name;
}
function randomLordName() {
  if (__LANG === "en") return randomEnglishLordName();
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];
  const roll = Math.random();
  let name = roll < 0.5 ? pick(NAME_PLACE) + pick(NAME_TITLE) : roll < 0.8 ? pick(NAME_GIVEN) + pick(NAME_TITLE) : pick(NAME_GIVEN);
  if (!validLord(name)) name = sanitizeLord(name).slice(0, 8);
  if (!validLord(name)) name = "苍岚伯爵";
  return name;
}

function sceneArt(kind = "home") {
  const n = kind === "lite" ? 8 : kind === "home" ? 22 : 16;
  const sparks = Array.from({ length: n }, (_, i) => `<i class="${i % 3 === 0 ? "fly" : "ember"}" style="--i:${i}"></i>`).join("");
  const stars = Array.from({ length: kind === "home" ? 18 : 12 }, (_, i) => {
    const x = (i * 37 + 11) % 94 + 3;
    const y = (i * 19 + 7) % 44 + 3;
    return `<i style="--s:${i};left:${x}%;top:${y}%"></i>`;
  }).join("");
  const shade = kind === "home" ? '<div class="scene-ui-shade"></div>' : "";
  return `<div class="scene scene-${kind}" aria-hidden="true">
    <div class="scene-sky" data-px="0.15"></div>
    <div class="scene-stars">${stars}</div>
    <div class="scene-aurora" data-px="0.45"><div class="layer-inner"></div></div>
    <div class="scene-rays" data-px="0.3"><div class="layer-inner"></div></div>
    <div class="scene-moon" data-px="0.4"><div class="layer-inner moon-core"></div></div>
    <div class="scene-clouds c-far" data-px="0.7"><div class="layer-inner drift-a"><i class="cl a"></i><i class="cl b"></i></div></div>
    <div class="scene-clouds c-mid" data-px="1.15"><div class="layer-inner drift-b"><i class="cl c"></i><i class="cl d"></i></div></div>
    <svg class="scene-mounts far" data-px="1.4" viewBox="0 0 800 200" preserveAspectRatio="none">
      <path fill="#24364c" d="M0 200L0 128L60 96L140 136L210 70L300 118L390 58L500 108L590 72L690 114L800 84L800 200Z"/>
    </svg>
    <svg class="scene-mounts mid" data-px="2.05" viewBox="0 0 800 200" preserveAspectRatio="none">
      <path fill="#182636" d="M0 200L0 140L80 108L170 148L260 96L370 140L470 86L580 132L700 100L800 124L800 200Z"/>
    </svg>
    <svg class="scene-mounts near" data-px="2.7" viewBox="0 0 800 200" preserveAspectRatio="none">
      <path fill="#101820" d="M0 200L0 156L90 118L200 154L310 104L440 146L540 96L660 138L800 114L800 200Z"/>
    </svg>
    <div class="scene-castle-wrap" data-px="3.15">
      <svg class="scene-castle" viewBox="0 0 440 260" preserveAspectRatio="xMidYMax meet">
        <path class="stone back" d="M36 260V132l26-38v36h34V100l22-32 22 32v44h42V132l14-18 14 18v44h38V116l20-30 20 30v144H36Z"/>
        <path class="stone front" d="M70 260V126l24-34v30h30V106l18-26 18 26v44h34V134l12-16 12 16v36h32V118l18-28 18 28v144H70Z"/>
        <path class="rim" d="M94 92h30M176 80h36M270 90h34"/>
        <path class="gate" d="M126 260v-44c0-16 12-28 26-28s26 12 26 28v44Z"/>
        <path class="door" d="M142 226h20v34h-20Z"/>
        <g class="wins">
          <rect class="win" x="86" y="148" width="7" height="11" rx="1"/>
          <rect class="win w2" x="132" y="156" width="7" height="11" rx="1"/>
          <rect class="win w3" x="202" y="150" width="7" height="11" rx="1"/>
          <rect class="win w4" x="248" y="138" width="7" height="11" rx="1"/>
          <rect class="win w5" x="186" y="188" width="8" height="12" rx="1"/>
        </g>
        <g class="torches">
          <circle class="torch" cx="122" cy="200" r="3.6"/>
          <circle class="torch t2" cx="182" cy="200" r="3.6"/>
        </g>
      </svg>
      <div class="scene-flags"><span class="flag a"></span><span class="flag b"></span><span class="flag c"></span></div>
    </div>
    <div class="scene-mist" data-px="2.3"><div class="layer-inner"></div></div>
    <div class="scene-ground"></div>
    <div class="scene-sparks">${sparks}</div>
    <div class="scene-vignette"></div>
    ${shade}
  </div>`;
}

const Scene = {
  _subs: [],
  bind(root) {
    this.unbind(root);
    if (!root) return;
    const layers = [...root.querySelectorAll("[data-px]")];
    if (!layers.length) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    let px = 0, py = 0, tx = 0, ty = 0, usingPointer = false, lastPtr = 0, raf = 0;
    const onMove = (ev) => {
      const r = root.getBoundingClientRect();
      if (!r.width || !r.height) return;
      usingPointer = ev.pointerType !== "touch";
      lastPtr = performance.now();
      tx = ((ev.clientX - r.left) / r.width - 0.5) * 14;
      ty = ((ev.clientY - r.top) / r.height - 0.5) * 8;
    };
    const tick = (now) => {
      const t = now / 1000;
      if (usingPointer && now - lastPtr > 1800) usingPointer = false;
      const gx = usingPointer ? tx : Math.sin(t * 0.23) * 5.5;
      const gy = usingPointer ? ty : Math.cos(t * 0.17) * 3;
      px += (gx - px) * 0.06;
      py += (gy - py) * 0.06;
      for (const el of layers) {
        const d = Number(el.dataset.px) || 0;
        el.style.transform = `translate(${(px * d).toFixed(2)}px, ${(py * d * 0.55).toFixed(2)}px)`;
      }
      raf = requestAnimationFrame(tick);
      sub.raf = raf;
    };
    root.addEventListener("pointermove", onMove, { passive: true });
    const sub = { root, raf: 0, off: null };
    sub.off = () => {
      root.removeEventListener("pointermove", onMove);
      if (sub.raf) cancelAnimationFrame(sub.raf);
      sub.raf = 0;
    };
    raf = requestAnimationFrame(tick);
    sub.raf = raf;
    this._subs.push(sub);
  },
  unbind(root) {
    this._subs = this._subs.filter((s) => {
      if (!root || s.root === root) {
        s.off?.();
        return false;
      }
      return true;
    });
  },
};

const LordName = {
  el: null,
  offKb: null,
  randomUsed: false,
  typed: false,
  show(app, opts) {
    if (this.el) return;
    this.randomUsed = false;
    this.typed = false;
    this.after = opts?.after || null;
    this.onboard = !!opts?.suggest;
    this.shownAt = performance.now();
    let seed = validLord(sanitizeLord(app.save.lord)) && app.save.lord !== DEFAULT_LORD ? sanitizeLord(app.save.lord) : "";
    // 首战流程：先放一个随机好名字，一键就能确认
    if (!seed && opts?.suggest) {
      seed = randomLordName();
      this.randomUsed = true;
    }
    const el = document.createElement("div");
    el.id = "lord-layer";
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-labelledby", "lord-title");
    el.innerHTML = `${sceneArt("name")}
      <form class="lord-card ornate-panel" autocomplete="off">
        <div class="lord-seal" aria-hidden="true">岚</div>
        <h1 id="lord-title">${opts?.suggest ? "胜利！你的领主之名是？" : "请留下你的领主之名"}</h1>
        <p class="lord-lead">${opts?.suggest ? "已为你取好一个名字，可以直接确认，也可以改。" : "军旗将以此名出征。二字起，八字止。"}</p>
        <div class="lord-row">
          <input id="lord-input" name="lord" type="text" maxlength="${LORD_MAX}" inputmode="text" enterkeyhint="done"
            autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"
            placeholder="例如：苍岚伯爵" aria-label="领主名字" value="${P(seed)}" />
          <button type="button" class="lord-dice" data-lord="roll" aria-label="随机取名" title="随机取名">🎲</button>
        </div>
        <p class="lord-hint" id="lord-hint">2–8 个字，可用中文、英文或数字</p>
        <button type="submit" class="btn seal lord-go" data-lord="ok" disabled>以此之名出征</button>
      </form>`;
    document.body.appendChild(el);
    this.el = el;
    Scene.bind(el);
    const input = el.querySelector("#lord-input");
    const hint = el.querySelector("#lord-hint");
    const go = el.querySelector(".lord-go");
    const form = el.querySelector("form");
    const sync = () => {
      const name = sanitizeLord(input.value);
      const ok = validLord(name);
      go.disabled = !ok;
      if (!input.value.trim()) hint.textContent = "2–8 个字，可用中文、英文或数字";
      else if (!ok && name.length < 2) hint.textContent = "再写一个字即可";
      else if (!ok) hint.textContent = "只用中文、英文或数字，不要空格或符号";
      else hint.textContent = "好名字。点下方确认，开始你的纪元。";
      hint.classList.toggle("ok", ok);
    };
    input.addEventListener("input", () => {
      this.typed = true;
      this.randomUsed = false;
      const caret = input.selectionStart;
      const cleaned = sanitizeLord(input.value);
      if (cleaned !== input.value) {
        input.value = cleaned;
        try { input.setSelectionRange(caret, caret); } catch {}
      }
      sync();
    });
    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      this.confirm(app);
    });
    el.addEventListener("click", (ev) => {
      const act = ev.target.closest("[data-lord]")?.dataset.lord;
      if (act === "roll") {
        Sound.unlock?.();
        Sound.sfx.click();
        input.value = randomLordName();
        this.randomUsed = true;
        this.typed = false;
        sync();
        input.focus();
      }
    });
    this.bindKeyboard(el, form, input);
    sync();
    Analytics.track("lord_name_shown", opts?.suggest ? { onboard: true } : {});
    if (!opts?.suggest && !window.matchMedia("(pointer: coarse)").matches) setTimeout(() => input.focus(), 240);
    if (opts?.suggest) setTimeout(() => go.focus?.({ preventScroll: true }), 240);
  },
  bindKeyboard(overlay, card, input) {
    const vv = window.visualViewport;
    const apply = () => {
      const h = vv ? vv.height : innerHeight;
      const top = vv ? vv.offsetTop : 0;
      overlay.style.setProperty("--vv-h", h + "px");
      overlay.style.setProperty("--vv-top", top + "px");
      const open = !!(vv && vv.height < innerHeight * 0.86);
      overlay.classList.toggle("kb-open", open);
      if (document.activeElement === input) {
        try { input.scrollIntoView({ block: "center", inline: "nearest", behavior: "smooth" }); } catch {}
        const r = card.getBoundingClientRect();
        if (r.bottom > top + h - 8) card.style.transform = `translateY(${Math.min(0, top + h - 12 - r.bottom)}px)`;
        else if (!open) card.style.transform = "";
      } else if (!open) card.style.transform = "";
    };
    const onFocus = () => setTimeout(apply, 50);
    vv?.addEventListener("resize", apply);
    vv?.addEventListener("scroll", apply);
    input.addEventListener("focus", onFocus);
    addEventListener("resize", apply);
    apply();
    this.offKb = () => {
      vv?.removeEventListener("resize", apply);
      vv?.removeEventListener("scroll", apply);
      input.removeEventListener("focus", onFocus);
      removeEventListener("resize", apply);
    };
  },
  confirm(app) {
    if (!this.el) return;
    const input = this.el.querySelector("#lord-input");
    const name = sanitizeLord(input.value);
    if (!validLord(name)) {
      this.el.querySelector("#lord-hint").textContent = "请先写下 2–8 个字的名字";
      input.focus();
      return;
    }
    Sound.unlock?.();
    Sound.sfx.decree();
    app.save.lord = name;
    app.save.lordNamed = true;
    app.persistSave();
    Analytics.track("lord_name_set", { length: Array.from(name).length, random_used: !!(this.randomUsed && !this.typed) });
    Analytics.track("name_confirmed", { onboard: !!this.onboard, random_used: !!(this.randomUsed && !this.typed), typed: !!this.typed, seconds: Math.round((performance.now() - (this.shownAt || 0)) / 100) / 10 });
    this.el.classList.add("leaving");
    const after = this.after;
    this.after = null;
    const done = () => {
      this.hide();
      app.render();
      if (after) after();
    };
    setTimeout(done, 560);
  },
  hide() {
    this.offKb?.();
    this.offKb = null;
    Scene.unbind(this.el);
    this.el?.remove();
    this.el = null;
  },
  isOpen() {
    return !!this.el || LangPick.isOpen();
  },
};
