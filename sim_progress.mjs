// 进度模拟：开局 → 新手十连 → 每天签到/军令/塔/每日首领/主线/刷关/升级/成就，估算每一关的胜率和卡关天数。
// 用法: node sim_progress.mjs [seeds=4] [normal|casual] [--json=out.json]
//       node sim_progress.mjs 2 normal --calibrate   # 按目标节奏反推每关/每层的敌军强度，输出 STAGE_TUNE / TOWER_TUNE
//       node sim_progress.mjs 3 normal --dboss       # 每日首领：每天的伤害比例
// 环境变量: SIM_H（玩家操作系数，默认 0.9 = 普通玩家比“最优选阵+最优放技能”弱 10%）
import fs from 'node:fs';
globalThis.window = { devicePixelRatio: 1, matchMedia: () => ({ matches: false }), addEventListener() {} };
globalThis.localStorage = { getItem: () => null, setItem() {} };
let src = fs.readFileSync(process.env.SIM_BUNDLE ?? 'src/.bundle.debug.js', 'utf8');
const names = 'Pt,Tt,ye,Mt,G,q,_,W,fe,ae,ha,fa,ca,ua,ut,mt,Ie,Ae,X,da,ma,we,ue,x,ht,Oe,newbieTenPull,towerStage,towerFloorReward,towerDailyReward,claimChest,chapterStars,CHAPTERS,CHEST_TIERS,DAILY_SIGN_REWARDS,DAILY_ORDER_REWARD,STAGE_COUNT,grantHero,heroOfStars,applyStageTune,STAGE_TUNE,TOWER_TUNE,towerCache,dailyBossStage,dbossLevel,DBOSS_TIME_LIMIT,DBOSS_MILESTONES,dbossMilestoneReward,DBOSS_ATTEMPTS,DBOSS_UNLOCK,Achv,bumpStat,normalizeStats,normalizeAch,Le';
src = src.slice(0, src.lastIndexOf('ja();')) + `\nexport const __SIM = {}; ${names.split(',').map((n) => `try{__SIM.${n}=${n}}catch{}`).join(';')};\n`;
fs.writeFileSync('/tmp/simprog.mjs', src);
const M = (await import('/tmp/simprog.mjs?' + Date.now())).__SIM;
M.bumpStat ??= () => {}; M.Achv ??= { claimAll() {} }; M.DBOSS_MILESTONES ??= []; M.DBOSS_UNLOCK ??= 999; M.TOWER_TUNE ??= []; M.towerCache ??= new Map(); M.normalizeStats ??= (x) => x;
const { Pt, Tt, ye, Mt, G, q, _, W, ha, fa, ca, ua, ut, mt, Ie, Ae, X, da, ma, we, x: LV_CAP, ht: EQ_CAP } = M;

const flags = process.argv.slice(2).filter((a) => a.startsWith('--'));
const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const SEEDS = Number(args[0] ?? 4);
const PROFILE = args[1] ?? 'normal';
const H = Number(process.env.SIM_H ?? 0.9);
const DAYS = Number(process.env.SIM_DAYS ?? 80);
const PROFILES = {
  // battles: 每天主线/刷关战斗次数；towerCap: 每天最多爬几层；boss: 每日首领次数
  normal: { battles: 14, towerCap: 12, smart: 'full', boss: 3 },
  casual: { battles: 8, towerCap: 6, smart: 'full', boss: 2 },
  levelonly: { battles: 8, towerCap: 6, smart: 'gold', boss: 2 }, // 只升级 + 装备，不做操练/扩编
};
const P = PROFILES[PROFILE];
// 目标节奏（普通玩家）：第几天开始挑战第 k 关
const SCHEDULE = [1,1,1,1,1, 2,2,2,2,2, 3,3,3, 4,4, 5,5,5, 6,6, 7,7, 8,8,8, 9,9, 10,10, 12];
const TOWER_TARGET = (d) => Math.min(14, Math.round(3 + 1.2 * d)); // 第 d 天普通玩家大约能爬到的层
function pTarget(stage) {
  // 目标：普通关基本一次过（队伍比敌军强约 20%），首领关有点压力，终关需要准备
  const id = stage.id;
  if (id === 30) return 0.6;
  if (id % 5 === 0) return 0.72;
  if (id <= 5) return 0.97;
  if (stage.enemies.some((e) => e.boss)) return 0.85;
  return 0.95;
}
const FREE_STAGES = 3; // 第 1-3 关是教学关，不调

function seedRandom(seed) {
  let a = seed * 2654435761 >>> 0;
  Math.random = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const FRONT = new Set(['infantry', 'barbarian', 'cavalry']);
const def = (h) => G.find((d) => d.id === h.defId);
const heroPower = (h) => { const d = def(h); return X(_(d, h, W[d.troop])); };
function autoFormation(save) {
  const sorted = save.heroes.slice().sort((a, b) => heroPower(b) - heroPower(a));
  const front = sorted.filter((h) => FRONT.has(def(h).troop)).slice(0, 3);
  const used = new Set(front.map((h) => h.uid));
  const rest = sorted.filter((h) => !used.has(h.uid) && !FRONT.has(def(h).troop));
  const priest = rest.find((h) => def(h).troop === 'priest');
  const back = [];
  if (priest) back.push(priest);
  for (const h of rest) { if (back.length >= 3) break; if (!back.includes(h)) back.push(h); }
  const fill = sorted.filter((h) => !front.includes(h) && !back.includes(h));
  while (front.length < 3 && fill.length) front.push(fill.shift());
  save.formation = [front[0]?.uid ?? null, front[1]?.uid ?? null, front[2]?.uid ?? null, back[0]?.uid ?? null, back[1]?.uid ?? null, back[2]?.uid ?? null];
  return [...front, ...back].filter(Boolean);
}
function buildBattle(save, stage) {
  const b = Pt(save, stage);
  for (const s of b.squads) if (s.side === 'player') { s.hp *= H; s.maxHp *= H; s.atk *= H; }
  return b;
}
function runBattle(b, limit = 200) {
  let t = 0;
  while (!b.result && t < limit) {
    Tt(b, 1 / 30); t += 1 / 30;
    for (const s of b.squads) if (s.side === 'player' && s.morale >= 100) ye(b, s.id);
  }
  return t;
}
function fightBattle(save, stage) {
  const b = buildBattle(save, stage);
  const t = runBattle(b);
  const sq = b.squads.filter((s) => s.side === 'player');
  const heroes = sq.filter((s) => s.heroAlive).length;
  const soldiers = sq.reduce((a, s) => a + s.soldiersAlive, 0);
  const total = sq.reduce((a, s) => a + s.soldierMax, 0);
  const win = b.result === 'win';
  const stars = win ? 1 + Number(heroes === sq.length) + Number(heroes === sq.length && soldiers * 2 >= total) : 0;
  return { win, stars, seconds: t };
}
function bossFraction(save, day) {
  const stage = M.dailyBossStage('2026-12-' + String((day % 28) + 1).padStart(2, '0'), M.dbossLevel(save));
  const b = buildBattle(save, stage);
  runBattle(b, M.DBOSS_TIME_LIMIT);
  const boss = b.squads.find((s) => s.side === 'enemy' && s.boss);
  const killed = !boss.alive;
  return Math.min(2, killed ? Math.max(1, boss.hurt / boss.maxHp) : boss.hurt / boss.maxHp);
}
function winP(save, stage, n = 10) { let w = 0; for (let i = 0; i < n; i++) if (fightBattle(save, stage).win) w++; return w / n; }
function enemyPower(stage) {
  let total = 0;
  for (const o of stage.enemies) {
    const d = { id: 'x', stars: o.stars, troop: o.troop };
    const h = { level: o.level, weapon: o.boss ? 2 : Math.floor(o.level / 4), armor: Math.floor(o.level / 5), trinket: 0, drill: 0, extra: 0 };
    const s = _(d, h, W[o.troop], !!o.boss);
    const pw = (o.pw || 1);
    s.hp *= pw * (o.hpw || 1); s.atk *= pw * (o.atkw || 1);
    total += X(s);
  }
  return total;
}
function teamStats(save) {
  const team = autoFormation(save);
  return { power: team.reduce((a, h) => a + heroPower(h), 0), lv: team.reduce((a, h) => a + h.level, 0) / Math.max(1, team.length) };
}
const GEM_VALUE = 4;
function spend(save, smart) {
  const team = autoFormation(save);
  for (let guard = 0; guard < 400; guard++) {
    let best = null;
    for (const h of team) {
      const d = def(h);
      const base = X(_(d, h, W[d.troop]));
      const opts = [];
      if (h.level < LV_CAP) opts.push({ k: 'level', cost: { gold: Ie(h.level), gems: 0 }, next: { ...h, level: h.level + 1 } });
      if (smart) {
        for (const slot of ['weapon', 'armor', 'trinket']) if (h[slot] < EQ_CAP) opts.push({ k: slot, cost: { gold: Ae(h[slot]), gems: 0 }, next: { ...h, [slot]: h[slot] + 1 } });
        if (smart === 'full') {
          const dc = mt(h.drill); if (dc) opts.push({ k: 'drill', cost: dc, next: { ...h, drill: h.drill + 1 } });
          const ec = ut(h.extra, W[d.troop].soldiers, we(d.stars)); if (ec) opts.push({ k: 'extra', cost: ec, next: { ...h, extra: h.extra + 1 } });
        }
      }
      for (const o of opts) {
        if (save.gold < o.cost.gold || save.gems < o.cost.gems) continue;
        const gain = X(_(d, o.next, W[d.troop])) - base;
        const ratio = gain / (o.cost.gold + GEM_VALUE * o.cost.gems);
        if (!best || ratio > best.ratio) best = { h, o, ratio };
      }
    }
    if (!best) break;
    const { h, o } = best;
    if (o.k === 'level') { ha(save, h); M.bumpStat(save, 'levelUps'); }
    else { M.bumpStat(save, 'trains'); if (o.k === 'drill') ua(save, h); else if (o.k === 'extra') ca(save, h); else fa(save, h, o.k); }
  }
}
function recruitGems(save) {
  while (save.gems >= 80) { const r = da(save, 'gems'); if (r === 'poor') break; M.bumpStat(save, 'recruits'); }
}
function claimChests(save) { for (const c of M.CHAPTERS) for (let t = 0; t < 3; t++) M.claimChest(save, c.id, t); }
function dailyMisc(save, day, wonToday) {
  // 成就：每天结算一次可领的
  M.Achv.claimAll(save);
}
function grantSign(save, day) {
  const sign = M.DAILY_SIGN_REWARDS[(day - 1) % 7];
  if (sign.gold) save.gold += sign.gold;
  if (sign.gems) save.gems += sign.gems;
  if (sign.heroId) {
    if (save.heroes.some((h) => h.defId === sign.heroId)) save.gems += sign.duplicateGems;
    else M.grantHero(save, G.find((d) => d.id === sign.heroId));
  }
}
function bisectPw(save, stageOrFn, apply, target, n = 14, iters = 8) {
  let lo = Math.log(0.12), hi = Math.log(40);
  for (let i = 0; i < iters; i++) {
    const mid = (lo + hi) / 2;
    const stage = apply(Math.exp(mid));
    const pr = winP(save, stage, n);
    if (pr > target) lo = mid; else hi = mid;
  }
  const pw = Math.exp((lo + hi) / 2);
  apply(pw);
  return pw;
}

function runPlayer(seed, opts = {}) {
  seedRandom(seed);
  const save = q();
  da(save, 'gold');
  save.tutorial = { done: true, step: 'done', heroUid: null };
  const log = { stage: {}, tower: [], days: [], boss: [], towerFound: {} };
  let cleared = 0, newbieDone = false, towerBest = 0, towerCal = 0;
  for (let day = 1; day <= DAYS; day++) {
    grantSign(save, day);
    let budget = P.battles, wonToday = false, losses = 0;
    const win1 = () => { if (!wonToday) { save.gold += M.DAILY_ORDER_REWARD.gold; save.gems += M.DAILY_ORDER_REWARD.gems; wonToday = true; } };
    const afterClear = () => { if (!newbieDone) { newbieDone = true; M.newbieTenPull(save); } claimChests(save); spend(save, P.smart); recruitGems(save); };
    if (opts.forced) {
      while (cleared < M.STAGE_COUNT && SCHEDULE[cleared] === day) {
        const stage = Mt[cleared];
        autoFormation(save);
        const ts = teamStats(save);
        const rec = (log.stage[stage.id] ??= {});
        rec.lv = ts.lv; rec.power = ts.power;
        rec.found = stage.id <= FREE_STAGES ? 1 : opts.calibrate(stage, save);
        if (process.env.SIM_DEBUG && stage.id <= 8) console.log('F', stage.id, 'day', day, 'power', Math.round(ts.power), 'lv', ts.lv.toFixed(1), 'pw', rec.found.toFixed(2), 'ePower', Math.round(enemyPower(stage)), 'p30', winP(save, stage, 30));
        const r = Math.random(); const stars = r < 0.55 ? 3 : r < 0.85 ? 2 : 1;
        ma(save, stage); save.stageStars[stage.id] = Math.max(save.stageStars[stage.id] ?? 0, stars); M.bumpStat(save, 'wins');
        win1(); cleared++; budget--; afterClear();
      }
    }
    while (!opts.forced && budget > 0 && cleared < M.STAGE_COUNT) {
      const stage = Mt[cleared];
      autoFormation(save);
      const first = !log.stage[stage.id];
      let p = null, ts = null;
      if (first) { ts = teamStats(save); p = winP(save, stage, 10); }
      if (first && process.env.SIM_DEBUG && stage.id <= 8) console.log('R', stage.id, 'day', day, 'power', Math.round(ts.power), 'lv', ts.lv.toFixed(1), 'ePower', Math.round(enemyPower(stage)), 'p', p, 'pw', stage.enemies[0].pw);
      const r = fightBattle(save, stage); budget--;
      const rec = (log.stage[stage.id] ??= { attempts: 0, firstDay: day, p, power: ts?.power, lv: ts?.lv, ePower: enemyPower(stage) });
      rec.attempts++;
      if (r.win) {
        ma(save, stage); save.stageStars[stage.id] = Math.max(save.stageStars[stage.id] ?? 0, r.stars); M.bumpStat(save, 'wins');
        win1(); cleared++; rec.clearDay = day; losses = 0; afterClear();
      } else { losses++; spend(save, P.smart); recruitGems(save); if (losses >= 2) break; }
    }
    // 试炼塔：每天从第 1 层爬
    autoFormation(save);
    let dayBest = 0;
    if (opts.forced) {
      const target = TOWER_TARGET(day);
      while (towerCal < target) {
        const f = towerCal + 1;
        const key = 'cal-' + seed + '-' + day;
        const p = f % 5 === 0 ? 0.5 : 0.6;
        const pw = bisectPw(save, null, (v) => { M.TOWER_TUNE[f - 1] = v; M.towerCache.clear(); return M.towerStage(f, key); }, p);
        (log.towerFound[f] ??= []).push(pw);
        towerCal = f;
      }
      dayBest = Math.min(target, P.towerCap);
      for (let f = 1; f <= dayBest; f++) { const rw = M.towerFloorReward(f, f > towerBest); save.gold += rw.gold; save.gems += rw.gems; towerBest = Math.max(towerBest, f); }
    } else {
      while (dayBest < P.towerCap) {
        const f = dayBest + 1;
        if (!fightBattle(save, M.towerStage(f, 'sim-' + seed + '-' + day)).win) break;
        const rw = M.towerFloorReward(f, f > towerBest); save.gold += rw.gold; save.gems += rw.gems; towerBest = Math.max(towerBest, f); dayBest = f;
      }
    }
    save.tower = { ...(save.tower ?? {}), best: towerBest };
    if (dayBest) { const dr = M.towerDailyReward(dayBest); save.gold += dr.gold; save.gems += dr.gems; }
    log.tower.push(dayBest);
    // 每日首领
    let bossDay = 0;
    if (cleared >= M.DBOSS_UNLOCK) {
      const claimed = M.DBOSS_MILESTONES.map(() => false);
      for (let a = 0; a < P.boss; a++) {
        const frac = bossFraction(save, day);
        bossDay += frac;
        M.bumpStat(save, 'dbossRuns'); if (frac >= 1) M.bumpStat(save, 'dbossKills');
        M.DBOSS_MILESTONES.forEach((ms, i) => { if (!claimed[i] && bossDay >= ms.at) { claimed[i] = true; const rw = M.dbossMilestoneReward(save, i); save.gold += rw.gold; save.gems += rw.gems; } });
      }
      log.boss.push(bossDay / P.boss);
    } else log.boss.push(null);
    // 刷关
    if (budget > 0 && cleared > 0) {
      autoFormation(save);
      let farm = Mt[Math.max(0, cleared - 1)];
      for (let k = cleared - 1; k >= Math.max(0, cleared - 4); k--) { if (fightBattle(save, Mt[k]).win) { farm = Mt[k]; break; } farm = Mt[Math.max(0, k - 1)]; }
      const n = Math.min(budget, 6 + (P.smart === 'full' ? 4 : 0));
      for (let i = 0; i < n; i++) { save.gold += farm.replayGold; save.gems += farm.replayGems; budget--; win1(); }
    }
    dailyMisc(save, day);
    spend(save, P.smart); recruitGems(save);
    const ts = teamStats(save);
    log.days.push({ day, cleared, power: ts.power, lv: ts.lv, gold: save.gold, gems: save.gems, heroes: save.heroes.length, fives: save.heroes.filter((h) => def(h).stars === 5).length });
    if (opts.forced && cleared >= M.STAGE_COUNT && towerCal >= TOWER_TARGET(day) && day >= SCHEDULE[M.STAGE_COUNT - 1]) break;
    if (!opts.forced && cleared >= M.STAGE_COUNT && day > (log.stage[M.STAGE_COUNT]?.clearDay ?? 0) + 6) break;
  }
  log.save = save;
  return log;
}

const avg = (a) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
const gmean = (a) => Math.exp(avg(a.map(Math.log)));

if (flags.includes('--refine')) {
  // 闭环微调：直接跑“自由推进”的模拟，根据每关首战胜率反推 pw（卡关的放松、过于轻松的收紧）
  const tbl = JSON.parse(fs.readFileSync('balance/stage_tune.json', 'utf8'));
  const cur = {};
  for (const st of Mt) cur[st.id] = M.STAGE_TUNE[st.id] ?? [0, 1];
  const target = (st) => (st.id === 30 || st.id % 5 === 0 ? 0.65 : st.enemies.some((e) => e.boss) ? 0.7 : 0.82);
  const ROUNDS = Number(process.env.REFINE_ROUNDS ?? 4);
  for (let round = 1; round <= ROUNDS; round++) {
    const ps = {};
    for (let sd = 1; sd <= SEEDS; sd++) {
      for (const st of Mt) M.applyStageTune(st, cur[st.id][0], cur[st.id][1]);
      const log = runPlayer(sd, {});
      for (const [id, r] of Object.entries(log.stage)) if (r.p != null) (ps[id] ??= []).push(r.p);
    }
    let line = [];
    for (const st of Mt) {
      if (st.id <= FREE_STAGES || !ps[st.id]) continue;
      const pm = avg(ps[st.id]);
      const f = Math.min(1.2, Math.max(0.8, Math.exp(0.5 * (pm - target(st)))));
      cur[st.id] = [cur[st.id][0], Math.round(cur[st.id][1] * f * 100) / 100];
      line.push(st.id + ':' + pm.toFixed(2) + '→' + cur[st.id][1]);
    }
    console.log('refine round', round, line.join(' '));
    fs.writeFileSync('balance/stage_tune_refined.json', JSON.stringify(cur));
  }
  console.log('STAGE_TUNE =', JSON.stringify(cur).replace(/"/g, ''));
  process.exit(0);
}
if (flags.includes('--final')) {
  // 终关校准：用养成基本到顶（约第 16 天）的队伍，把第 30 关调到 70% 胜率
  const st = Mt[29], found = [];
  for (let sd = 1; sd <= SEEDS; sd++) {
    const log = runPlayer(sd, {});
    const pw = bisectPw(log.save, null, (v) => { M.applyStageTune(st, M.STAGE_TUNE[30]?.[0] ?? 0, v); return st; }, 0.7, 16, 9);
    const ts = teamStats(log.save);
    console.log('seed', sd, 'power', Math.round(ts.power), 'pw30', pw.toFixed(2), 'ePower@pw', Math.round(enemyPower(st)));
    found.push(pw);
  }
  console.log('FINAL pw30 gmean', gmean(found).toFixed(2), 'min', Math.min(...found).toFixed(2));
  process.exit(0);
}
if (flags.includes('--calibrate')) {
  const perLevel = (lv) => (lv < 4 ? 1.12 : lv < 10 ? 1.07 : 1.05);
  const initFile = 'balance/stage_tune.json';
  // 敌军等级上限：玩家最高 20 级，敌军别显示成 50 级；超出的强度用战力倍率 pw 补
  const MAX_ENEMY_LV = 26;
  const capShift = (st) => MAX_ENEMY_LV - Math.max(...st.rawEnemies.map((e) => e.level));
  let shifts = {};
  if (fs.existsSync(initFile) && !flags.includes('--fresh')) { const t = JSON.parse(fs.readFileSync(initFile, 'utf8')); for (const [id, v] of Object.entries(t)) shifts[id] = Number(id) <= FREE_STAGES ? 0 : Math.min(v[0], capShift(Mt.find((x) => x.id === Number(id)))); }
  async function pass() {
    const found = {}, foundT = {};
    for (let sd = 1; sd <= SEEDS; sd++) {
      for (const st of Mt) M.applyStageTune(st, shifts[st.id] ?? 0, 1);
      const log = runPlayer(sd, { forced: true, calibrate(stage, save) {
        const pw = bisectPw(save, null, (v) => { M.applyStageTune(stage, shifts[stage.id] ?? 0, v); return stage; }, pTarget(stage));
        (found[stage.id] ??= []).push(pw);
        return pw;
      } });
      for (const [f, a] of Object.entries(log.towerFound)) (foundT[f] ??= []).push(...a);
    }
    const med = {}; for (const id of Object.keys(found)) med[id] = gmean(found[id]);
    const medT = {}; for (const f of Object.keys(foundT)) medT[f] = gmean(foundT[f]);
    return { med, medT };
  }
  let result;
  for (let round = 1; round <= 4; round++) {
    result = await pass();
    let changed = 0;
    for (const st of Mt) {
      if (st.id <= FREE_STAGES) continue;
      const pw = result.med[st.id];
      if (Math.abs(Math.log(pw)) > 0.09) {
        const lvAvg = st.rawEnemies.reduce((a, e) => a + Math.max(1, e.level + (shifts[st.id] ?? 0)), 0) / st.rawEnemies.length;
        const d = Math.round(Math.log(pw) / Math.log(perLevel(lvAvg)));
        const nv = Math.min(capShift(st), (shifts[st.id] ?? 0) + d);
        if (nv !== (shifts[st.id] ?? 0)) { shifts[st.id] = nv; changed++; }
      }
    }
    console.log('tower raw', Object.entries(result.medT).map(([k, v]) => k + ':' + v.toFixed(2)).join(' '));
    console.log(`round ${round}: pw=`, Object.entries(result.med).map(([k, v]) => k + ':' + v.toFixed(2)).join(' '), ' changed', changed);
    if (!changed) break;
    if (round === 4) result = await pass();
  }
  const table = {};
  for (const st of Mt) table[st.id] = [st.id <= FREE_STAGES ? 0 : (shifts[st.id] ?? 0), st.id <= FREE_STAGES ? 1 : Math.round((result.med[st.id] ?? 1) * 100) / 100];
  // 塔：取每层校准值，做“只增不减”的平滑
  const tower = [];
  let run = 0;
  for (let f = 1; f <= TOWER_TARGET(40); f++) { const v = result.medT[f]; if (v && f > 2) run = Math.max(run, v); tower.push(Math.round((f <= 2 ? Math.min(v ?? 1, result.medT[3] ?? 1) : run) * 100) / 100); }
  console.log('STAGE_TUNE =', JSON.stringify(table).replace(/"/g, ''));
  console.log('TOWER_TUNE =', JSON.stringify(tower));
  fs.writeFileSync('balance/stage_tune.json', JSON.stringify(table));
  fs.writeFileSync('balance/tower_tune.json', JSON.stringify(tower));
  process.exit(0);
}

const logs = [];
for (let s = 1; s <= SEEDS; s++) logs.push(runPlayer(s));

if (flags.includes('--dboss')) {
  console.log('day\tteamLv\tboss伤害比例(每次均值)\t累计(日)');
  for (const d of [3, 5, 7, 10, 14, 21, 30, 45]) {
    const v = logs.map((l) => l.boss[Math.min(d, l.boss.length) - 1]).filter((x) => x != null);
    console.log([d, avg(logs.map((l) => l.days[Math.min(d, l.days.length) - 1].lv)).toFixed(1), v.length ? avg(v).toFixed(2) : '-', v.length ? (avg(v) * P.boss).toFixed(2) : '-'].join('\t'));
  }
}
const rows = [];
for (const st of Mt) {
  const rs = logs.map((l) => l.stage[st.id]).filter(Boolean);
  const cleared = rs.filter((r) => r.clearDay);
  rows.push({
    id: st.id, boss: st.enemies.some((e) => e.boss),
    reached: rs.length, p: avg(rs.map((r) => r.p ?? 0)),
    attempts: avg(rs.map((r) => r.attempts)),
    clearDay: cleared.length ? avg(cleared.map((r) => r.clearDay)) : null,
    stuck: avg(rs.map((r) => (r.clearDay ?? DAYS) - r.firstDay)),
    lv: avg(rs.map((r) => r.lv)), power: avg(rs.map((r) => r.power)), ePower: avg(rs.map((r) => r.ePower)),
  });
}
console.log(`profile=${PROFILE} seeds=${SEEDS} H=${H}`);
console.log('关 首领 到达 首战胜率 平均尝试 通关日 卡关天 队均级 队战力 敌战力 比值');
for (const r of rows) console.log([String(r.id).padStart(2), r.boss ? '★' : ' ', r.reached, (r.p * 100).toFixed(0).padStart(3) + '%', r.attempts.toFixed(1), r.clearDay?.toFixed(1) ?? '-', r.stuck.toFixed(1), r.lv.toFixed(1), Math.round(r.power), Math.round(r.ePower), (r.power / r.ePower).toFixed(2)].join('\t'));
const checkpoints = [1, 3, 7, 14, 21, 30, 45, 60];
console.log('day\tcleared\tteamLv\tpower\theroes\t5★\ttowerBest(avg)\tgold\tgems');
for (const d of checkpoints) {
  const ds = logs.map((l) => l.days[Math.min(d, l.days.length) - 1]);
  const tw = logs.map((l) => l.tower[Math.min(d, l.tower.length) - 1] ?? 0);
  console.log([d, avg(ds.map((x) => x.cleared)).toFixed(1), avg(ds.map((x) => x.lv)).toFixed(1), Math.round(avg(ds.map((x) => x.power))), avg(ds.map((x) => x.heroes)).toFixed(1), avg(ds.map((x) => x.fives)).toFixed(1), avg(tw).toFixed(1), Math.round(avg(ds.map((x) => x.gold))), Math.round(avg(ds.map((x) => x.gems)))].join('\t'));
}
const finish = logs.map((l) => l.stage[M.STAGE_COUNT]?.clearDay ?? null);
console.log('通关第30关的天数:', finish.map((v) => v ?? '未通关').join(', '));
const jf = flags.find((a) => a.startsWith('--json='));
if (jf) fs.writeFileSync(jf.slice(7), JSON.stringify({ profile: PROFILE, H, rows, finish, days: logs[0].days.slice(0, 40), tower: logs.map((l) => l.tower.slice(0, 30)), boss: logs.map((l) => l.boss.slice(0, 30)) }, null, 1));
