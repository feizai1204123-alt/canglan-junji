// ===== 分享与邀请：Web Share / 复制链接，带 ?ref= 邀请码；新玩家欢迎礼；邀请人宝石奖励 =====
const CANGLAN_PUBLIC_URL = "https://feizai1204123-alt.github.io/canglan-junji/";
const INVITE_WELCOME_GEMS = 100;
const INVITE_ALPHA = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
const ATTR_KEY = "canglan-attr-v1";

function attrClean(v, n) {
  return String(v || "").trim().slice(0, n);
}
function readQueryAttr() {
  try {
    const q = new URLSearchParams(location.search || "");
    const src = attrClean(q.get("src") || q.get("utm_source"), 40).replace(/[^\w.-]/g, "");
    const medium = attrClean(q.get("utm_medium"), 40).replace(/[^\w.-]/g, "");
    const campaign = attrClean(q.get("utm_campaign"), 40).replace(/[^\w.-]/g, "");
    const ref = attrClean(q.get("ref"), 8).toUpperCase().replace(/[^2-9A-HJ-NP-Z]/g, "");
    return { src, medium, campaign, ref };
  } catch {
    return { src: "", medium: "", campaign: "", ref: "" };
  }
}
function firstTouch(forceQuery) {
  try {
    const saved = JSON.parse(localStorage.getItem(ATTR_KEY));
    if (saved && saved.v === 1 && !forceQuery) return saved;
  } catch {}
  const q = readQueryAttr();
  const rec = { v: 1, src: q.src, medium: q.medium, campaign: q.campaign, ref: q.ref, at: Date.now() };
  try {
    localStorage.setItem(ATTR_KEY, JSON.stringify(rec));
  } catch {}
  return rec;
}

function hashCode(seed) {
  const t = "canglan-ref:" + String(seed || "");
  let h = 2166136261;
  for (let i = 0; i < t.length; i++) {
    h ^= t.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h = h >>> 0;
  let out = "";
  for (let i = 0; i < 6; i++) {
    out += INVITE_ALPHA[h % 31];
    h = (Math.imul(h, 1103515245) + 12345) >>> 0;
  }
  return out;
}

const Share = {
  firstTouch,
  readQueryAttr,
  publicUrl() {
    return CANGLAN_PUBLIC_URL;
  },
  ownCode() {
    const id = typeof Analytics !== "undefined" ? Analytics.installId() : "";
    return id ? hashCode(id) : "";
  },
  shareUrl(opts = {}) {
    const u = new URL(CANGLAN_PUBLIC_URL);
    if (opts.src) u.searchParams.set("src", String(opts.src).slice(0, 40));
    const withRef = opts.withRef !== false;
    const code = opts.ref || (withRef ? this.ownCode() : "");
    if (code) u.searchParams.set("ref", code);
    return u.toString();
  },
  defaultText() {
    const en = typeof Lang !== "undefined" && Lang.cur === "en";
    return en
      ? "I'm playing Azure Banners, a free landscape strategy game in your phone browser. No download — recruit heroes, deploy your troops, and jump in:"
      : "我在玩《苍岚军纪》，一款手机浏览器就能玩的横版策略游戏，免费不用下载。招募英雄、排兵布阵，欢迎来一起玩：";
  },
  victoryText(stage) {
    const en = typeof Lang !== "undefined" && Lang.cur === "en";
    if (stage) {
      return en
        ? `I just cleared stage ${stage} in Azure Banners! Free browser strategy game — come try it:`
        : `我在《苍岚军纪》通关了第 ${stage} 关！免费横版策略，手机浏览器就能玩：`;
    }
    return en
      ? "I just won a battle in Azure Banners! Free browser strategy game — come try it:"
      : "我在《苍岚军纪》打了一场胜仗！免费横版策略，手机浏览器就能玩：";
  },
  gachaText(name) {
    const en = typeof Lang !== "undefined" && Lang.cur === "en";
    if (name) {
      return en
        ? `I just pulled the 5★ hero ${name} in Azure Banners! Come play this free browser strategy game:`
        : `我在《苍岚军纪》抽到了五星英雄「${name}」！免费横版策略，手机浏览器就能玩：`;
    }
    return en
      ? "I just pulled a 5★ hero in Azure Banners! Come play this free browser strategy game:"
      : "我在《苍岚军纪》抽到了五星英雄！免费横版策略，手机浏览器就能玩：";
  },
  toolButton() {
    return `<button type="button" class="tool-btn" data-action="share-game" aria-label="分享">分享</button>`;
  },
  copy(text, done) {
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
      if (ok) done?.();
      return ok;
    };
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(() => done?.(), fallback);
    else fallback();
  },
  async share(opts = {}) {
    const url = this.shareUrl(opts);
    const title = typeof Lang !== "undefined" && Lang.cur === "en" ? "Azure Banners" : "苍岚军纪";
    const text = opts.text || this.defaultText();
    const message = text + "\n" + url;
    const kind = opts.kind || "home";
    let via = "copy";
    if (navigator.share) {
      try {
        await navigator.share({ title, text, url });
        via = "native";
        Analytics.track("share", { via, kind });
        this.register();
        return "shared";
      } catch (err) {
        if (err && err.name === "AbortError") {
          Analytics.track("share", { via: "abort", kind });
          return "abort";
        }
      }
    }
    this.copy(message, () => {
      const app = opts.app || (typeof ACTIVE_APP !== "undefined" ? ACTIVE_APP : null);
      app?.showToast?.("链接已复制，去发给朋友吧");
    });
    Analytics.track("share", { via, kind });
    this.register();
    return "copied";
  },
  creds() {
    try {
      if (typeof Arena !== "undefined" && Arena.creds) {
        const c = Arena.creds();
        const device = typeof Analytics !== "undefined" ? Analytics.installId() : "";
        const secret = c?.p_secret || "";
        if (device && secret) return { p_device: device, p_secret: secret };
      }
    } catch {}
    return null;
  },
  async rpc(fn, body) {
    if (typeof canglanIsTestClient === "function" && canglanIsTestClient()) return null;
    if (typeof SUPABASE_URL === "undefined" || !SUPABASE_URL || !SUPABASE_KEY) return null;
    const ctl = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = ctl ? setTimeout(() => ctl.abort(), 12000) : 0;
    try {
      const res = await fetch(SUPABASE_URL + "/rest/v1/rpc/canglan_invite_" + fn, {
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: SUPABASE_KEY },
        body: JSON.stringify(body || {}),
        signal: ctl?.signal,
      });
      let data = null;
      try {
        data = await res.json();
      } catch {}
      if (!res.ok) return null;
      return data;
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  },
  register() {
    const creds = this.creds();
    const code = this.ownCode();
    if (!creds || !code) return;
    this.rpc("register", { ...creds, p_code: code });
  },
  isFreshSave(save) {
    if (!save || save.inviteGift) return false;
    const cleared = save.clears && Object.values(save.clears).some((v) => v > 0);
    const extra = Array.isArray(save.heroes) && save.heroes.some((h) => h && !String(h.uid || "").startsWith("starter-"));
    return !cleared && !extra;
  },
  applyWelcome(app) {
    if (!app?.save) return false;
    const q = readQueryAttr();
    const touch = firstTouch();
    const ref = q.ref || touch.ref || "";
    if (!ref || ref.length < 6) return false;
    if (ref === this.ownCode()) return false;
    if (!this.isFreshSave(app.save)) return false;
    app.save.inviteGift = true;
    app.save.gems = (app.save.gems || 0) + INVITE_WELCOME_GEMS;
    try {
      app.persistSave();
    } catch {}
    Analytics.track("ref_arrival", { ref, src: q.src || touch.src || "", gems: INVITE_WELCOME_GEMS });
    const creds = this.creds();
    if (creds) this.rpc("arrive", { ...creds, p_ref: ref });
    setTimeout(() => app.showToast?.("欢迎礼：获得 100 宝石"), 600);
    return true;
  },
  async claimRewards(app) {
    if (!app?.save) return;
    const creds = this.creds();
    if (!creds) return;
    const data = await this.rpc("claim", creds);
    const gems = Number(data?.gems) || 0;
    const n = Number(data?.count) || 0;
    if (!data?.ok || gems <= 0 || n <= 0) return;
    app.save.inviteClaims = (app.save.inviteClaims || 0) + n;
    app.save.gems = (app.save.gems || 0) + gems;
    try {
      app.persistSave();
    } catch {}
    Analytics.track("invite_reward", { count: n, gems });
    app.showToast?.(`好友通过你的邀请来玩了，宝石 +${gems}`);
    try {
      if (app.screen?.id === "menu") app.render();
    } catch {}
  },
  onBoot(app, persist) {
    if (!persist || !app) return;
    this.applyWelcome(app);
    this.register();
    this.claimRewards(app);
  },
};
