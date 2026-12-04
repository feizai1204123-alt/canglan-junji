// ===== 存档新字段的规范化与旧档迁移 =====
const TUTORIAL_STEPS = ["recruit", "reveal", "campaign", "formation", "battle", "skill", "speed", "finish", "gift", "done"];
function normalizeChests(chests) {
  const out = {};
  if (chests && typeof chests === "object")
    for (const [key, value] of Object.entries(chests)) if (/^[1-3]-[0-2]$/.test(key) && value === true) out[key] = true;
  return out;
}
function normalizeSettings(s) {
  const vol = (v, d) => (typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : d);
  return {
    sfx: vol(s?.sfx, 0.8),
    bgm: vol(s?.bgm, 0.5),
    sfxOn: s?.sfxOn !== false,
    bgmOn: s?.bgmOn !== false,
  };
}
function normalizeTutorial(save) {
  const t = save?.tutorial;
  if (t && typeof t === "object") {
    const step = TUTORIAL_STEPS.includes(t.step) ? t.step : "recruit";
    return { done: t.done === true || step === "done", step: t.done === true ? "done" : step, heroUid: typeof t.heroUid === "string" ? t.heroUid : null };
  }
  // 旧存档：已经玩过（有通关或招募过）的玩家不再强制引导，但仍可领新手十连。
  const played =
    (save?.clears && Object.values(save.clears).some((v) => v > 0)) ||
    (Array.isArray(save?.heroes) && save.heroes.length > 4);
  return played ? { done: true, step: "done", heroUid: null } : { done: false, step: "recruit", heroUid: null };
}

function normalizeStats(s) {
  const n = (v) => (Number.isFinite(v) ? Math.max(0, Math.min(1e9, Math.floor(v))) : 0);
  return {
    recruits: n(s?.recruits),
    wins: n(s?.wins),
    levelUps: n(s?.levelUps),
    trains: n(s?.trains),
    dbossRuns: n(s?.dbossRuns),
    dbossKills: n(s?.dbossKills),
    dbossBest: Math.min(200, n(s?.dbossBest)),
  };
}
function normalizeAch(a) {
  const pick = (o) => {
    const out = {};
    if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) if (/^[A-Za-z0-9_]{1,24}$/.test(k) && v === true) out[k] = true;
    return out;
  };
  return { claimed: pick(a?.claimed), seen: pick(a?.seen) };
}
function normalizeDboss(d) {
  const num = (v, max) => (Number.isFinite(v) ? Math.max(0, Math.min(max, v)) : 0);
  const claimed = Array.isArray(d?.claimed) ? d.claimed : [];
  return {
    day: savedDailyDate(d?.day),
    used: Math.floor(num(d?.used, 99)),
    dmg: num(d?.dmg, 99),
    best: num(d?.best, 2),
    claimed: DBOSS_MILESTONES.map((_m, i) => claimed[i] === true),
  };
}
