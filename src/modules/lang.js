// ===== 语言：中文 / English =====
// __LANG 在包的最前面（构建注入）根据本机键 canglan-lang 决定；存档里也存一份（云存档会带上），两者保持一致。
// 切换语言 = 写键 + 写存档 + 重新载入页面（所有文案表在载入时按语言取值）。
const LANG_KEY = "canglan-lang";
function normalizeLang(v) {
  return v === "en" || v === "zh" ? v : "";
}
const Lang = {
  cur: __LANG,
  stored() {
    try {
      return normalizeLang(localStorage.getItem(LANG_KEY));
    } catch {
      return "";
    }
  },
  chosen() {
    return !!this.stored();
  },
  suggest() {
    const l = String((navigator.languages && navigator.languages[0]) || navigator.language || "").toLowerCase();
    return l.startsWith("zh") ? "zh" : "en";
  },
  write(lang) {
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch {}
  },
  // 启动时对齐：存档里有语言 → 以存档为准（云恢复、清缓存后）；存档没有 → 用本机键补上
  sync(app) {
    const st = this.stored();
    const sv = normalizeLang(app.save.lang);
    if (sv) {
      if (sv !== st) this.write(sv);
      if (sv !== this.cur) {
        location.reload();
        return true;
      }
      return false;
    }
    if (st && app.save.lang !== st) {
      app.save.lang = st;
      app.persistSave();
    }
    return false;
  },
  choose(app, lang, source, extra) {
    lang = normalizeLang(lang);
    if (!lang) return;
    const props = { lang, source: source || "", suggested: this.suggest() };
    if (extra && extra.auto) props.auto = true;
    Analytics.track("lang_select", props);
    this.write(lang);
    app.save.lang = lang;
    app.persistSave();
    try {
      Analytics.flush?.();
    } catch {}
    if (lang === this.cur) return false;
    setTimeout(() => location.reload(), 180);
    return true;
  },
};

// 竞技场里的“守军”机器人名字来自服务器（中文），英文版在本地换成英文名
function botName(n) {
  return __LANG === "en" && __BOTS.has(n) ? __EN[n] : n;
}

const LangPick = {
  el: null,
  show(app) {
    if (this.el) return;
    const sug = Lang.suggest();
    const btn = (lang, name, sub) =>
      `<button type="button" class="btn lang-btn ${lang === sug ? "seal sug" : "gold"}" data-lang="${lang}" lang="${lang}"><b>${name}</b><small>${sub}</small>${lang === sug ? '<i class="lang-sug">★</i>' : ""}</button>`;
    const el = document.createElement("div");
    el.id = "lord-layer";
    el.className = "lang-layer";
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-labelledby", "lang-title");
    el.innerHTML = `${sceneArt("name")}
      <div class="lord-card ornate-panel lang-card">
        <div class="lord-seal" aria-hidden="true">岚</div>
        <h1 id="lang-title">选择语言 · Choose your language</h1>
        <div class="lang-row">
          ${btn("zh", "中文", "简体中文")}
          ${btn("en", "English", "English")}
        </div>
        <p class="lord-hint lang-note">之后可在 ⚙ 设置里更改 · You can change this later in ⚙ Settings</p>
      </div>`;
    document.body.appendChild(el);
    this.el = el;
    Scene.bind(el);
    Analytics.track("lang_screen_shown", { suggested: sug });
    el.addEventListener("click", (ev) => {
      const lang = ev.target.closest("[data-lang]")?.dataset.lang;
      if (!lang || el.classList.contains("leaving")) return;
      Sound.unlock?.();
      Sound.sfx.click();
      el.classList.add("leaving");
      Lang.choose(app, lang, "first_launch");
      if (lang === Lang.cur) setTimeout(() => this.finish(app), 420);
    });
  },
  finish(app) {
    this.hide();
    if (needsLordName(app.save)) LordName.show(app);
    app.render();
  },
  hide() {
    Scene.unbind(this.el);
    this.el?.remove();
    this.el = null;
  },
  isOpen() {
    return !!this.el;
  },
};
