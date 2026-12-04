// ===== 每日首领：每天一位轮换首领，每天 3 次机会，按累计伤害领奖励（无挂机、无离线收益） =====
const DBOSS_ID_BASE = 2000;
let ACTIVE_APP = null; // fe() 需要读当前存档（每日首领按进度出等级）
const DBOSS_ATTEMPTS = 3;
const DBOSS_TIME_LIMIT = 60;
const DBOSS_UNLOCK = 5; // 通过第 5 关后开放
const DBOSS_HP_MULT = 11; // 首领生命倍率（让单次打不死，按伤害比例领奖）
const DBOSS_ATK_MULT = 1;
// 累计伤害达到首领生命的比例 → 奖励（金币会随征程进度放大，宝石固定）
const DBOSS_MILESTONES = [
  { at: 0.25, gold: 200, gems: 6 },
  { at: 0.6, gold: 350, gems: 10 },
  { at: 1.0, gold: 550, gems: 16 },
  { at: 1.6, gold: 800, gems: 24 },
];
const DBOSS_ROSTER = [
  { key: "thorn", name: "铁棘守将", troop: "infantry", skill: "stun", theme: "forest", guards: ["barbarian", "infantry"], desc: "铁棘堡的守将，盾墙越打越厚。" },
  { key: "wolf", name: "霜狼可汗", troop: "barbarian", skill: "stomp", theme: "snow", guards: ["infantry", "barbarian"], desc: "带着狼皮鼓巡游北境的可汗，一脚能踩裂冰面。" },
  { key: "frost", name: "冰冠术士", troop: "crossbow", skill: "lightning", theme: "snow", guards: ["infantry", "infantry"], desc: "站在极光下引雷的术士，别让他放出第二道雷。" },
  { key: "wing", name: "黑鹫双翼", troop: "horseArcher", skill: "polymorph", theme: "storm", guards: ["infantry", "barbarian"], desc: "骑射能把人变成绵羊，近身比远打更安全。" },
  { key: "cloud", name: "黑云统领", troop: "cavalry", skill: "charge", theme: "dusk", guards: ["barbarian", "barbarian"], desc: "黑云枪骑的头领，冲锋时地面都在抖。" },
  { key: "priest", name: "红袍祭主", troop: "priest", skill: "heal", theme: "field", guards: ["infantry", "barbarian"], desc: "会不停治疗同伴，集中火力才打得动。" },
  { key: "regent", name: "摄政残影", troop: "cavalry", skill: "charge", theme: "storm", guards: ["infantry", "infantry"], desc: "黑鹫摄政留在王城裂门的影子，每天都会回来。" },
];
const dbossCache = new Map();
function dbossToday(now = new Date()) {
  return localDailyDate(now);
}
function dbossDayIndex(day) {
  const [y, mo, d] = day.split("-").map(Number);
  return Math.floor(Date.UTC(y, mo - 1, d) / 864e5);
}
function dbossDef(day = dbossToday()) {
  return DBOSS_ROSTER[dbossDayIndex(day) % DBOSS_ROSTER.length];
}
function dbossUnlocked(save) {
  return Le(save) >= DBOSS_UNLOCK;
}
// 首领等级跟着玩家进度走：参考已通关的最高一关，再高 2 级
function dbossLevel(save) {
  const ref = Mt[Math.min(Math.max(DBOSS_UNLOCK, Le(save)), STAGE_COUNT) - 1];
  const avg = ref.enemies.reduce((a, e) => a + e.level, 0) / ref.enemies.length;
  return Math.max(6, Math.round(avg) + 2);
}
function dbossGoldScale(save) {
  return 1 + Math.min(STAGE_COUNT, Le(save)) / 15;
}
function dailyBossStage(day, level) {
  const key = day + ":" + level;
  if (dbossCache.has(key)) return dbossCache.get(key);
  const def = dbossDef(day);
  const backBoss = ["archer", "crossbow", "horseArcher", "priest"].includes(def.troop);
  const bossSlot = backBoss ? 4 : 1;
  const enemies = [
    m(def.name, def.troop, bossSlot, level, { stars: 5, boss: true, skill: Lt[def.troop], hpw: DBOSS_HP_MULT, atkw: DBOSS_ATK_MULT }),
    m("首领亲卫", def.guards[0], 0, Math.max(1, level - 2), {}),
    m("首领亲卫", def.guards[1], 2, Math.max(1, level - 2), {}),
  ];
  if (backBoss) enemies.push(m("首领侍从", "archer", 3, Math.max(1, level - 3), {}));
  const stage = {
    id: DBOSS_ID_BASE,
    name: "每日首领 · " + def.name,
    desc: def.desc,
    theme: def.theme,
    gold: 0,
    gems: 0,
    replayGold: 0,
    replayGems: 0,
    enemies,
    dboss: { day, key: def.key, level },
  };
  dbossCache.set(key, stage);
  if (dbossCache.size > 40) dbossCache.delete(dbossCache.keys().next().value);
  return stage;
}
function currentDailyBoss(save, now = new Date()) {
  return dailyBossStage(dbossToday(now), dbossLevel(save));
}
function dbossStatus(save, now = new Date()) {
  const today = dbossToday(now);
  const d = normalizeDboss(save.dboss);
  const fresh = d.day === today;
  const used = fresh ? d.used : 0;
  const dmg = fresh ? d.dmg : 0;
  const claimed = fresh ? d.claimed : DBOSS_MILESTONES.map(() => false);
  return { today, used, left: Math.max(0, DBOSS_ATTEMPTS - used), dmg, claimed, best: fresh ? d.best : 0, def: dbossDef(today), unlocked: dbossUnlocked(save), life: d };
}
function dbossMilestoneReward(save, idx) {
  const ms = DBOSS_MILESTONES[idx];
  return { gold: Math.round((ms.gold * dbossGoldScale(save)) / 10) * 10, gems: ms.gems };
}
// 战斗结束时结算：battle 是战斗对象，boss 小队的 hurt 是累计造成的有效伤害
function settleDboss(save, battle) {
  const status = dbossStatus(save);
  const boss = battle.squads.find((s) => s.side === "enemy" && s.boss);
  const killed = !!boss && !boss.alive;
  const raw = boss ? (boss.hurt ?? 0) / Math.max(1, boss.maxHp) : 0;
  const frac = Math.min(2, killed ? Math.max(1, raw) : raw);
  const dmg = status.dmg + frac;
  const claimed = status.claimed.slice();
  let gold = 0;
  let gems = 0;
  const got = [];
  DBOSS_MILESTONES.forEach((ms, idx) => {
    if (!claimed[idx] && dmg >= ms.at) {
      claimed[idx] = true;
      const r = dbossMilestoneReward(save, idx);
      gold += r.gold;
      gems += r.gems;
      got.push(idx);
    }
  });
  save.gold += gold;
  save.gems += gems;
  const stats = (save.stats = normalizeStats(save.stats));
  stats.dbossRuns += 1;
  if (killed) stats.dbossKills += 1;
  stats.dbossBest = Math.max(stats.dbossBest, Math.round(frac * 100));
  // 开战时已经扣过一次机会（startDboss），这里只记录伤害
  save.dboss = { day: status.today, used: status.used, dmg, claimed, best: Math.max(status.best, frac) };
  return { frac, total: dmg, gold, gems, got, killed, left: Math.max(0, DBOSS_ATTEMPTS - status.used), best: Math.max(status.best, frac) };
}
// 战斗中的实时伤害（用于 HUD）
function dbossLiveDamage(battle) {
  const boss = battle.squads.find((s) => s.side === "enemy" && s.boss);
  if (!boss) return 0;
  return Math.min(2, (boss.hurt ?? 0) / Math.max(1, boss.maxHp));
}
function dbossLootHtml(r) {
  if (!r) return "";
  const pct = Math.round(r.frac * 100);
  const total = Math.round(r.total * 100);
  const rewards = r.gold || r.gems ? `<div class="loot"><span>金币 +${r.gold}</span>${r.gems ? `<span>宝石 +${r.gems}</span>` : ""}<em>伤害奖励</em></div>` : '<p class="note">本次没有达到新的伤害档位。</p>';
  return `<p class="dboss-result">本次伤害 <b>${pct}%</b> · 今日累计 <b>${total}%</b>${r.killed ? " · 击败首领！" : ""}</p>${rewards}<p class="note">今日剩余 ${r.left} 次机会</p>`;
}
