// ===== 无尽试炼塔：每天从第 1 层重新攀登，敌军阵容按日期变化，按当日最高层领奖 =====
const TOWER_ID_BASE = 1000;
const TOWER_TROOPS = ["infantry", "archer", "crossbow", "cavalry", "horseArcher", "priest", "barbarian"];
const TOWER_THEMES = ["field", "forest", "canyon", "snow", "dusk", "storm"];
const TOWER_NAMES = {
  infantry: ["塔卫", "石阶盾卫", "守塔步卒"],
  archer: ["塔窗射手", "回廊弓手", "高台弓手"],
  crossbow: ["机关弩手", "塔顶弩手", "铁弦弩手"],
  cavalry: ["幻影枪骑", "回旋枪骑", "塔底骑卫"],
  horseArcher: ["游廊骑射", "风廊骑射", "幻影骑射"],
  priest: ["守灯祭司", "塔心祭司", "烛火祭司"],
  barbarian: ["锁链蛮兵", "塔牢斧手", "狂斧众"],
};
function towerToday(now = new Date()) {
  return localDailyDate(now);
}
function normalizeTower(t) {
  const n = (v, max = 9999) => (Number.isInteger(v) ? Math.max(0, Math.min(max, v)) : 0);
  return {
    best: n(t?.best),
    day: savedDailyDate(t?.day),
    dayBest: n(t?.dayBest),
    claimedDay: savedDailyDate(t?.claimedDay),
    claims: n(t?.claims, 1e6),
  };
}
function towerStatus(save, now = new Date()) {
  const tower = normalizeTower(save.tower);
  const today = towerToday(now);
  const dayBest = tower.day === today ? tower.dayBest : 0;
  const claimed = tower.claimedDay === today;
  return { ...tower, today, dayBest, next: dayBest + 1, claimed, reward: towerDailyReward(dayBest) };
}
function towerDailyReward(floor) {
  if (floor <= 0) return null;
  const f = Math.min(floor, 40);
  return { gold: 60 + f * 30, gems: 5 + f * 2 };
}
function towerFloorReward(floor, record) {
  return record
    ? { gold: 40 + floor * 12, gems: floor % 5 === 0 ? 10 + floor : 0 }
    : { gold: 15 + floor * 4, gems: 0 };
}
function towerRandom(seedText) {
  let value = 2166136261;
  for (const char of seedText) value = Math.imul(value ^ char.charCodeAt(0), 16777619);
  return () => {
    value = (value + 0x6d2b79f5) | 0;
    let mixed = Math.imul(value ^ (value >>> 15), value | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}
// 每层敌军强度倍率（sim_progress.mjs --calibrate 校准）；超出表格的楼层按每层 +4.5% 外推
const TOWER_TUNE = [3.5, 3.8, 4.4, 4.2, 4.4, 6.5, 6.7, 6.4, 6.3, 6.4, 6.6, 6.4, 6.2, 6.2];
function towerPw(floor) {
  if (!TOWER_TUNE.length) return 1;
  if (floor <= TOWER_TUNE.length) return TOWER_TUNE[floor - 1] || 1;
  return (TOWER_TUNE[TOWER_TUNE.length - 1] || 1) * Math.pow(1.045, floor - TOWER_TUNE.length);
}
const towerCache = new Map();
function towerStage(floor, day = towerToday()) {
  const key = day + ":" + floor;
  if (towerCache.has(key)) return towerCache.get(key);
  const rand = towerRandom("tower:" + key);
  const count = Math.min(6, 2 + Math.floor(floor / 2));
  const level = Math.max(1, Math.round(1 + floor * 0.62));
  const pw = towerPw(floor);
  const isBoss = floor % 5 === 0;
  const front = ["infantry", "barbarian", "cavalry"];
  const back = ["archer", "crossbow", "horseArcher", "priest"];
  const slots = [0, 3, 1, 4, 2, 5].slice(0, count);
  const enemies = slots.map((slot, index) => {
    const pool = ae[slot].rank === 0 ? front : back;
    const troop = floor > 6 && rand() < 0.25 ? TOWER_TROOPS[Math.floor(rand() * TOWER_TROOPS.length)] : pool[Math.floor(rand() * pool.length)];
    const names = TOWER_NAMES[troop];
    const lv = level - (index >= 4 ? 1 : 0);
    if (isBoss && index === 0)
      return m(`第${floor}层守关者`, troop, slot, level + 1, { stars: floor >= 20 ? 5 : 4, boss: true, skill: Lt[troop], pw });
    return m(names[Math.floor(rand() * names.length)], troop, slot, Math.max(1, lv), floor <= 2 ? { ai: false, pw } : { pw });
  });
  const stage = {
    id: TOWER_ID_BASE + floor,
    name: `试炼塔 · 第 ${floor} 层`,
    desc: isBoss ? "守关者坐镇此层。" : "塔里的守军每天都会换一批。",
    theme: TOWER_THEMES[Math.floor(floor / 5) % TOWER_THEMES.length],
    gold: 0,
    gems: 0,
    replayGold: 0,
    replayGems: 0,
    enemies,
    tower: floor,
  };
  towerCache.set(key, stage);
  if (towerCache.size > 80) towerCache.delete(towerCache.keys().next().value);
  return stage;
}
function settleTower(save, floor) {
  const status = towerStatus(save);
  const record = floor > status.best;
  const fresh = floor > status.dayBest;
  const reward = fresh ? towerFloorReward(floor, record) : { gold: 0, gems: 0 };
  save.gold += reward.gold;
  save.gems += reward.gems;
  save.tower = {
    ...normalizeTower(save.tower),
    best: Math.max(status.best, floor),
    day: status.today,
    dayBest: Math.max(status.dayBest, floor),
  };
  return { gold: reward.gold, gems: reward.gems, first: record };
}
function claimTowerDaily(save) {
  const status = towerStatus(save);
  if (status.claimed || !status.reward) return null;
  save.gold += status.reward.gold;
  save.gems += status.reward.gems;
  save.tower = { ...normalizeTower(save.tower), claimedDay: status.today, claims: status.claims + 1 };
  return status.reward;
}
