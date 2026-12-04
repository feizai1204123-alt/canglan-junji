// ===== 竞技场（异步 PvP）：挑战别的领主存好的防守阵容，由电脑替对方操作 =====
// 后台：Supabase RPC canglan_arena_*（见 supabase/arena.sql）。战斗仍在本机模拟，服务端做阵容校验、战力重算、
// 频率限制、结果合理性检查和积分结算。本模块只放逻辑 / 网络 / 数据，界面在 screens 里。
const ARENA_ID_BASE = 3000;
const ARENA_UNLOCK = 6; // 通过第 6 关后开放
const ARENA_ATTACKS = 5; // 每天免费挑战次数（服务端同样限制）
const ARENA_TIME_LIMIT = 120; // 进攻限时（战斗内秒数），超时算败北
const ARENA_KEY = "canglan-arena-v1";
const ARENA_TIERS = [
  { name: "青铜", min: 0, color: "#b07a4a" },
  { name: "白银", min: 1100, color: "#b8c4cf" },
  { name: "黄金", min: 1300, color: "#e2b84a" },
  { name: "铂金", min: 1500, color: "#7fd6cf" },
  { name: "王者", min: 1700, color: "#e0614a" },
];
const ARENA_ERRORS = {
  auth: "竞技场身份校验失败，请重新进入",
  not_registered: "还没有加入竞技场",
  bad_lineup: "阵容数据异常，请重新设置防守阵容",
  no_defense: "请先设置防守阵容",
  no_attacks: "今天的挑战次数用完了，明天再来",
  bad_opponent: "这位对手暂时无法挑战，换一批试试",
  bad_token: "这场挑战已失效",
  already_settled: "这场挑战已经结算过了",
  already_claimed: "奖励已经领过了",
  need_attack: "今天先完成 1 次挑战再来领取",
  no_season: "上赛季没有成绩",
  flagged: "账号数据异常，暂时无法领取赛季奖励",
  rate_limited: "操作太频繁，请稍后再试",
  network: "网络不太好，请稍后再试",
};
function arenaTier(rating) {
  let t = ARENA_TIERS[0];
  for (const x of ARENA_TIERS) if (rating >= x.min) t = x;
  return t;
}
// 下一段位还差多少分（王者返回 null）
function arenaNextTier(rating) {
  const next = ARENA_TIERS.find((x) => x.min > rating);
  return next ? { ...next, need: next.min - rating } : null;
}
function arenaUnlocked(save) {
  return Le(save) >= ARENA_UNLOCK;
}

const Arena = (() => {
  let local = null; // { secret, name, lastStatus, pendingFinish }
  let statusCache = null;
  let inflight = null;
  function load() {
    if (local) return local;
    try {
      const raw = JSON.parse(localStorage.getItem(ARENA_KEY));
      if (raw && typeof raw.secret === "string" && raw.secret.length >= 32) local = raw;
    } catch {}
    if (!local) {
      let secret = "";
      try {
        const b = new Uint8Array(24);
        crypto.getRandomValues(b);
        secret = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
      } catch {
        secret = (Math.random().toString(36).slice(2) + Date.now().toString(36) + Math.random().toString(36).slice(2)).padEnd(32, "0");
      }
      local = { v: 1, secret, registered: false, pendingFinish: null, statusAt: 0, status: null };
      persist();
    }
    return local;
  }
  function persist() {
    try {
      localStorage.setItem(ARENA_KEY, JSON.stringify(local));
    } catch {}
  }
  function device() {
    const id = typeof Analytics !== "undefined" ? Analytics.installId() : "";
    if (id && id !== "preview") return id;
    const l = load();
    if (!l.device) {
      l.device = "arena-" + l.secret.slice(0, 20);
      persist();
    }
    return l.device;
  }
  function creds() {
    return { p_device: device(), p_secret: load().secret };
  }
  class ArenaError extends Error {
    constructor(code, raw) {
      super(ARENA_ERRORS[code] || raw || "竞技场出错了");
      this.code = code;
    }
  }
  async function rpc(fn, body, { auth = true, timeout = 12000 } = {}) {
    if (typeof canglanIsTestClient === "function" && canglanIsTestClient()) throw new ArenaError("network");
    if (typeof SUPABASE_URL === "undefined" || !SUPABASE_URL) throw new ArenaError("network");
    const ctl = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = ctl ? setTimeout(() => ctl.abort(), timeout) : 0;
    let res;
    try {
      res = await fetch(SUPABASE_URL + "/rest/v1/rpc/canglan_arena_" + fn, {
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: SUPABASE_KEY },
        body: JSON.stringify(auth ? { ...creds(), ...(body || {}) } : body || {}),
        signal: ctl?.signal,
      });
    } catch {
      throw new ArenaError("network");
    } finally {
      clearTimeout(timer);
    }
    let data = null;
    try {
      data = await res.json();
    } catch {}
    if (!res.ok) {
      const msg = (data && data.message) || "";
      const m = /^arena:([a-z_]+)/.exec(msg);
      throw new ArenaError(m ? m[1] : "network", msg);
    }
    return data;
  }
  function remember(status) {
    if (status && status.me) {
      statusCache = status;
      const l = load();
      l.registered = true;
      l.status = status;
      l.statusAt = Date.now();
      persist();
    }
    return status;
  }
  // 进入竞技场：注册（幂等）+ 拿状态；顺便补交上次没交上去的战果
  async function enter(lordName) {
    if (inflight) return inflight;
    inflight = (async () => {
      try {
        const st = remember(await rpc("register", { p_name: lordName || "无名领主" }));
        await retryPending();
        return statusCache || st;
      } finally {
        inflight = null;
      }
    })();
    return inflight;
  }
  async function status() {
    return remember(await rpc("status"));
  }
  async function setDefense(save) {
    const lineup = lineupFromSave(save);
    if (!lineup.length) throw new ArenaError("no_defense");
    const st = remember(await rpc("set_defense", { p_lineup: lineup, p_name: lordNameOf(save) }));
    Analytics.track("arena_defense_set", { heroes: lineup.length, power: st?.me?.power ?? 0 });
    return st;
  }
  async function opponents() {
    const r = await rpc("opponents");
    return r?.opponents ?? [];
  }
  // 开战：服务端扣一次挑战次数，返回战斗令牌和对手完整阵容
  async function attackStart(save, opponentId) {
    const lineup = lineupFromSave(save);
    if (!lineup.length) throw new ArenaError("no_defense");
    const r = await rpc("attack_start", { p_opponent: opponentId, p_lineup: lineup });
    Analytics.track("arena_attack", { opp: r.opponent?.bot ? "bot" : "player", oppRating: r.opponent?.rating ?? 0, oppPower: r.opponent?.power ?? 0, left: r.attacksLeft });
    return r;
  }
  // 结算：网络失败时存到本地，下次进入竞技场再交（服务端 15 分钟内没交会按败北结算）
  async function attackFinish(token, win, seconds) {
    const body = { p_token: token, p_win: !!win, p_seconds: Math.max(0, Math.round(seconds || 0)) };
    try {
      const r = await rpc("attack_finish", body);
      if (r?.status_full) remember(r.status_full);
      const l = load();
      if (l.pendingFinish?.p_token === token) {
        l.pendingFinish = null;
        persist();
      }
      Analytics.track("arena_result", { win: !!win, status: r.status, reason: r.reason ?? "", delta: r.delta, rating: r.rating, tier: r.tier, seconds: body.p_seconds });
      return r;
    } catch (e) {
      if (e.code === "network") {
        const l = load();
        l.pendingFinish = { ...body, at: Date.now() };
        persist();
      }
      throw e;
    }
  }
  async function retryPending() {
    const l = load();
    const p = l.pendingFinish;
    if (!p) return null;
    if (Date.now() - (p.at || 0) > 14 * 60 * 1000) {
      l.pendingFinish = null;
      persist();
      return null;
    }
    try {
      return await attackFinish(p.p_token, p.p_win, p.p_seconds);
    } catch (e) {
      if (e.code !== "network") {
        l.pendingFinish = null;
        persist();
      }
      return null;
    }
  }
  async function log() {
    const r = await rpc("log");
    if (statusCache) statusCache.unreadDefenses = 0;
    return Array.isArray(r) ? r : [];
  }
  async function leaderboard() {
    return await rpc("leaderboard", {}, { auth: false });
  }
  // 领奖：服务端确认后才在本地存档加金币宝石
  async function claimDaily(save) {
    const r = await rpc("claim_daily");
    grant(save, r.reward);
    if (r.status) remember(r.status);
    Analytics.track("arena_claim", { kind: "daily", tier: r.tier, gold: r.reward?.gold ?? 0, gems: r.reward?.gems ?? 0 });
    return r;
  }
  async function claimSeason(save) {
    const r = await rpc("claim_season");
    grant(save, r.reward);
    if (r.status) remember(r.status);
    Analytics.track("arena_claim", { kind: "season", rank: r.rank, gold: r.reward?.gold ?? 0, gems: r.reward?.gems ?? 0 });
    return r;
  }
  function grant(save, reward) {
    if (!reward) return;
    save.gold += Math.max(0, Math.floor(reward.gold || 0));
    save.gems += Math.max(0, Math.floor(reward.gems || 0));
  }
  function cached() {
    return statusCache || load().status || null;
  }
  function needsDefenseSync(save) {
    const st = cached();
    if (!st?.me) return false;
    if (!st.me.hasDefense) return true;
    return Math.abs(formationPower(save) - (st.me.power || 0)) >= 1;
  }
  return { enter, status, setDefense, opponents, attackStart, attackFinish, retryPending, log, leaderboard, claimDaily, claimSeason, cached, needsDefenseSync, device, creds, ArenaError };
})();

function lordNameOf(save) {
  const n = typeof save?.lord === "string" ? save.lord.trim() : "";
  return n || "无名领主";
}
// 当前出战阵容 → 上传格式（服务端会按自己的英雄表重算星级和战力）
function lineupFromSave(save) {
  const out = [];
  (save.formation || []).forEach((uid, slot) => {
    if (!uid) return;
    const h = save.heroes.find((x) => x.uid === uid);
    if (!h || !C(h.defId)) return;
    out.push({ slot, defId: h.defId, level: h.level, weapon: h.weapon | 0, armor: h.armor | 0, trinket: h.trinket | 0, drill: h.drill | 0, extra: h.extra | 0 });
  });
  return out;
}
function formationPower(save) {
  let p = 0;
  for (const uid of save.formation || []) {
    const h = uid && save.heroes.find((x) => x.uid === uid);
    if (h) p += ce(h);
  }
  return p;
}
// 对手的防守阵容 → 战斗关卡（敌方由电脑操作；用真实英雄外观与完整养成数据）
function arenaStage(opp) {
  const enemies = (opp.lineup || [])
    .map((x) => {
      const def = C(x.defId);
      if (!def) return null;
      return m(def.name, def.troop, x.slot, x.level, {
        stars: def.stars,
        skill: def.skill,
        arenaHero: { defId: def.id, weapon: x.weapon | 0, armor: x.armor | 0, trinket: x.trinket | 0, drill: x.drill | 0, extra: x.extra | 0 },
      });
    })
    .filter(Boolean);
  return {
    id: ARENA_ID_BASE,
    name: "竞技场 · " + botName(opp.name),
    desc: `${botName(opp.name)}（${arenaTier(opp.rating).name} · ${opp.rating} 分）的防守阵容，由电脑指挥。`,
    theme: ["field", "forest", "canyon", "snow", "dusk", "storm"][Math.abs(hashStr(opp.id || opp.name)) % 6],
    gold: 0,
    gems: 0,
    replayGold: 0,
    replayGems: 0,
    enemies,
    arena: { opponent: { id: opp.id, name: botName(opp.name), rating: opp.rating, tier: arenaTier(opp.rating).name, power: opp.power, bot: !!opp.bot } },
  };
}
function hashStr(s) {
  let h = 0;
  for (const c of String(s)) h = (Math.imul(h, 31) + c.charCodeAt(0)) | 0;
  return h;
}
// 战斗里用：敌方英雄的养成数据（core 的 Pt() 会读）
function arenaEnemyHero(o, fallback) {
  const a = o && o.arenaHero;
  if (!a) return fallback;
  return { ...fallback, level: o.level, weapon: a.weapon, armor: a.armor, trinket: a.trinket, drill: a.drill, extra: a.extra };
}
function arenaEnemyStyle(o, fallback) {
  const def = o && o.arenaHero && C(o.arenaHero.defId);
  return def ? def.style : fallback;
}
function arenaSeasonLeft(endsAt) {
  const ms = new Date(endsAt).getTime() - Date.now();
  if (!(ms > 0)) return "即将结算";
  const d = Math.floor(ms / 864e5);
  const h = Math.floor((ms % 864e5) / 36e5);
  return d > 0 ? `${d} 天 ${h} 小时` : `${h} 小时 ${Math.floor((ms % 36e5) / 6e4)} 分`;
}
function arenaTimeAgo(at) {
  const s = Math.max(0, (Date.now() - new Date(at).getTime()) / 1000);
  if (s < 60) return "刚刚";
  if (s < 3600) return Math.floor(s / 60) + " 分钟前";
  if (s < 86400) return Math.floor(s / 3600) + " 小时前";
  return Math.floor(s / 86400) + " 天前";
}
