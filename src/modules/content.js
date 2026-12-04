// ===== 内容扩展：30 关 · 3 章 · 每 5 关首领 · 章节星级宝箱 =====
const STAGE_COUNT = 30;
const CHAPTERS = [
  { id: 1, name: "第一章 · 苍岚边境", short: "苍岚边境", from: 1, to: 10 },
  { id: 2, name: "第二章 · 北境霜原", short: "北境霜原", from: 11, to: 20 },
  { id: 3, name: "第三章 · 王城风暴", short: "王城风暴", from: 21, to: 30 },
];
// 每章三档宝箱：累计星数达到要求即可开启。
const CHEST_TIERS = [
  { need: 10, reward: [{ gold: 400, gems: 30 }, { gold: 900, gems: 50 }, { gold: 1500, gems: 80 }] },
  { need: 20, reward: [{ gold: 700, gems: 50 }, { gold: 1400, gems: 80 }, { gold: 2200, gems: 120 }] },
  { need: 30, reward: [{ gold: 1000, gems: 100 }, { gold: 2000, gems: 150 }, { gold: 3200, gems: 220 }] },
];
// 每周残局固定使用旧版鸦鸣谷阵容，避免本次改动影响已有成绩。
const WEEKLY_CANYON_ENEMIES = fe(5).enemies.map((enemy) => ({ ...enemy }));

kt.snow = {
  skyTop: "#7f9cbc", skyMid: "#c4d4e4", skyHor: "#eef3f8", sun: "#fbfdff",
  mountain: "#a9b8c8", mountain2: "#8394a8", tree: "#3d5a52", tree2: "#28403a",
  ground: "#dfe8ee", ground2: "#c2d0da", path: "#b8b2a4", grass: "#9fb4bc",
  cloud: "rgba(255,255,255,0.7)",
};
kt.dusk = {
  skyTop: "#3a2a52", skyMid: "#a0587a", skyHor: "#f0a868", sun: "#ffd8a0",
  mountain: "#5a3e5c", mountain2: "#3e2a44", tree: "#2a2030", tree2: "#1a141e",
  ground: "#5a4a3a", ground2: "#45382c", path: "#9a7e5e", grass: "#3a3024",
  cloud: "rgba(255,200,170,0.35)",
};

function stageDef(id, name, desc, theme, gold, gems, enemies) {
  return { id, name, desc, theme, gold, gems, replayGold: Math.round(gold * 0.36), replayGems: Math.max(3, Math.round(gems * 0.22)), enemies };
}
function bossOf(name, troop, slot, level, stars, skill) {
  return m(name, troop, slot, level, { stars, boss: true, skill: skill ?? Lt[troop] });
}
(function extendCampaign() {
  // 第 5 关、第 10 关改为首领关；第 12 关改为第二章前哨，最终王城留给第 30 关。
  const s5 = fe(5);
  s5.enemies = [
    m("谷地枪骑", "cavalry", 0, 3),
    bossOf("鸦首骑尉", "cavalry", 1, 3, 3, "charge"),
    m("崖上骑射", "horseArcher", 4, 3),
    m("鸦羽弓手", "archer", 3, 3),
  ];
  s5.desc = "峡谷里先听见马蹄，再听见鸦叫。鸦首骑尉在谷口等你。";
  const s10 = fe(10);
  s10.enemies = s10.enemies.map((enemy, index) =>
    index === 1 ? bossOf("黑云统领", "cavalry", 1, 7, 4, "charge") : enemy,
  );
  s10.desc = "黑云统领的枪骑压在岭口，翻过去就是北境雪原。";
  const s11 = fe(11);
  s11.theme = "snow";
  s11.enemies = [
    m("霜喉斧众", "barbarian", 0, 6),
    m("营门步卒", "infantry", 2, 6),
    m("霜喉斧众", "barbarian", 1, 7),
    m("左弦", "horseArcher", 3, 6),
    m("营火祭司", "priest", 5, 6),
  ];
  const s12 = fe(12);
  Object.assign(s12, {
    name: "黑鹫前哨",
    desc: "黑鹫摄政的先锋在雪原关口扎营，旗上的鹫眼盯着南方。",
    theme: "snow",
    enemies: [
      m("前哨步卒", "infantry", 0, 7),
      bossOf("黑鹫先锋", "cavalry", 1, 7, 4, "charge"),
      m("前哨弩手", "crossbow", 3, 7),
      m("前哨祭司", "priest", 4, 6),
      m("雪地骑射", "horseArcher", 5, 7),
    ],
  });
  Mt.push(
    stageDef(13, "冰河渡口", "冰面裂得很响，对岸的弩机比冰还冷。", "snow", 620, 38, [
      m("渡口盾卫", "infantry", 0, 8), m("冰甲斧手", "barbarian", 1, 7),
      m("冰河弩手", "crossbow", 3, 8), m("冰河弩手", "crossbow", 5, 7), m("渡口祭司", "priest", 4, 7),
    ]),
    stageDef(14, "雪松林", "雪落无声，林子里的弓弦一直绷着。", "snow", 660, 40, [
      m("林间步卒", "infantry", 0, 8), m("雪狼骑", "cavalry", 2, 8),
      m("松影弓手", "archer", 3, 8), m("松影弓手", "archer", 4, 8), m("林间骑射", "horseArcher", 5, 8),
    ]),
    stageDef(15, "霜狼王庭", "霜狼可汗坐在冰王座上，脚下是一整面狼皮鼓。", "snow", 760, 48, [
      m("王庭斧卫", "barbarian", 0, 8), bossOf("霜狼可汗", "barbarian", 1, 9, 5, "stomp"),
      m("王庭斧卫", "barbarian", 2, 8), m("鼓手祭司", "priest", 4, 8), m("王庭射手", "archer", 5, 8),
    ]),
    stageDef(16, "白骨隘道", "雪下埋着旧战场的盔甲，风一吹就叮当响。", "snow", 720, 42, [
      m("骨甲步卒", "infantry", 0, 9), m("骨甲步卒", "infantry", 2, 9),
      m("隘道枪骑", "cavalry", 1, 9), m("隘上弩手", "crossbow", 4, 9), m("隘上弓手", "archer", 5, 9),
    ]),
    stageDef(17, "风雪驿站", "驿站的烟囱还冒着烟，里面坐满了雇佣兵。", "snow", 760, 44, [
      m("驿站蛮兵", "barbarian", 0, 9), m("驿站枪骑", "cavalry", 1, 9), m("驿站步卒", "infantry", 2, 9),
      m("驿站骑射", "horseArcher", 3, 9), m("驿站骑射", "horseArcher", 5, 9),
    ]),
    stageDef(18, "寒铁矿坑", "矿工被赶进坑道，守卫在坑口架起了弩。", "storm", 800, 46, [
      m("矿坑盾卫", "infantry", 0, 10), m("矿坑斧手", "barbarian", 1, 10),
      m("坑口弩手", "crossbow", 3, 10), m("坑口弩手", "crossbow", 4, 10), m("矿坑祭司", "priest", 5, 10),
    ]),
    stageDef(19, "冻湖哨塔", "湖心哨塔的灯一夜不灭，塔下巡逻的骑兵从不停步。", "snow", 840, 48, [
      m("哨塔步卒", "infantry", 0, 10), m("巡湖枪骑", "cavalry", 1, 10), m("巡湖枪骑", "cavalry", 2, 10),
      m("塔上弓手", "archer", 3, 10), m("塔上弩手", "crossbow", 4, 10), m("哨塔祭司", "priest", 5, 9),
    ]),
    stageDef(20, "极光城寨", "冰冠术士在城头引来天雷，极光下的雪是紫色的。", "snow", 960, 60, [
      m("城寨盾卫", "infantry", 0, 11), m("城寨斧卫", "barbarian", 2, 11),
      bossOf("冰冠术士", "crossbow", 4, 11, 5, "lightning"),
      m("城寨枪骑", "cavalry", 1, 10), m("城头弓手", "archer", 3, 10), m("城寨祭司", "priest", 5, 10),
    ]),
    stageDef(21, "焦土村", "南下的路上，村子已经烧成了黑炭。", "dusk", 900, 52, [
      m("焦土步卒", "infantry", 0, 11), m("焦土蛮兵", "barbarian", 1, 11), m("焦土枪骑", "cavalry", 2, 11),
      m("焦土弓手", "archer", 4, 11), m("焦土祭司", "priest", 5, 11),
    ]),
    stageDef(22, "黄昏驿道", "驿道两侧的树林里藏着一整队骑射手。", "dusk", 940, 54, [
      m("驿道步卒", "infantry", 0, 12), m("驿道枪骑", "cavalry", 1, 12),
      m("林中骑射", "horseArcher", 3, 12), m("林中骑射", "horseArcher", 4, 12), m("林中骑射", "horseArcher", 5, 11),
    ]),
    stageDef(23, "断桥", "桥被砍断了一半，对岸的弩手在等你半渡。", "storm", 980, 56, [
      m("桥头盾卫", "infantry", 0, 12), m("桥头盾卫", "infantry", 1, 12), m("桥头斧手", "barbarian", 2, 12),
      m("对岸弩手", "crossbow", 3, 12), m("对岸弩手", "crossbow", 5, 12), m("随军祭司", "priest", 4, 11),
    ]),
    stageDef(24, "烽火台", "烽火一旦点燃，整条防线都会醒来。", "dusk", 1020, 58, [
      m("烽台蛮卫", "barbarian", 0, 13), m("烽台枪骑", "cavalry", 1, 13), m("烽台步卒", "infantry", 2, 12),
      m("烽台弓手", "archer", 3, 13), m("烽台弓手", "archer", 4, 12), m("烽台祭司", "priest", 5, 12),
    ]),
    stageDef(25, "鹫巢要塞", "黑鹫双翼守着要塞，她的骑射能把人变成羊。", "storm", 1150, 70, [
      m("要塞步卒", "infantry", 0, 13), m("要塞枪骑", "cavalry", 1, 13), m("要塞斧卫", "barbarian", 2, 13),
      bossOf("黑鹫双翼", "horseArcher", 4, 14, 5, "polymorph"),
      m("要塞弩手", "crossbow", 3, 13), m("要塞祭司", "priest", 5, 13),
    ]),
    stageDef(26, "王城外郭", "外郭的巷子很窄，屋顶上都是弓手。", "dusk", 1100, 62, [
      m("巷战步卒", "infantry", 0, 14), m("巷战步卒", "infantry", 1, 14), m("巷战斧手", "barbarian", 2, 14),
      m("屋顶弓手", "archer", 3, 14), m("屋顶弓手", "archer", 4, 14), m("巷口祭司", "priest", 5, 13),
    ]),
    stageDef(27, "血旗营", "血旗营是摄政的私兵，冲锋时只认旗不认人。", "storm", 1150, 64, [
      m("血旗枪骑", "cavalry", 0, 14), m("血旗枪骑", "cavalry", 1, 14), m("血旗斧卫", "barbarian", 2, 14),
      m("血旗骑射", "horseArcher", 3, 14), m("血旗弩手", "crossbow", 4, 14), m("血旗祭司", "priest", 5, 14),
    ]),
    stageDef(28, "皇家马厩", "王城最好的战马都在这里，骑手也一样。", "dusk", 1200, 66, [
      m("马厩守卫", "infantry", 0, 15), m("皇家枪骑", "cavalry", 1, 15), m("皇家枪骑", "cavalry", 2, 15),
      m("皇家骑射", "horseArcher", 3, 15), m("皇家骑射", "horseArcher", 4, 15), m("马厩祭司", "priest", 5, 14),
    ]),
    stageDef(29, "王城长阶", "九十九级长阶，每一级上都站着一个盾卫。", "storm", 1260, 70, [
      m("长阶盾卫", "infantry", 0, 15), m("长阶盾卫", "infantry", 1, 15), m("长阶斧卫", "barbarian", 2, 15),
      m("阶上弩手", "crossbow", 3, 15), m("阶上弓手", "archer", 4, 15), m("长阶祭司", "priest", 5, 15),
    ]),
    stageDef(30, "王城裂门", "黑鹫摄政关上了最后的城门。门后就是王旗。", "storm", 1600, 120, [
      m("城门步卒", "infantry", 0, 16), bossOf("黑鹫摄政", "cavalry", 1, 17, 5, "charge"),
      m("裂门蛮卫", "barbarian", 2, 16), m("城头弩手", "crossbow", 3, 16),
      m("宫中祭司", "priest", 4, 16), m("城头骑射", "horseArcher", 5, 16),
    ]),
  );
})();

// 平衡调整：按进度模拟（sim_progress.mjs --calibrate）逐关校准。[等级偏移, 战力倍率]
const STAGE_TUNE = {4: [23, 0.78], 5: [13, 0.81], 6: [17, 0.5], 7: [15, 0.56], 8: [11, 0.61], 9: [13, 0.61], 10: [11, 0.75], 11: [19, 0.64], 12: [18, 0.55], 13: [18, 0.77], 14: [18, 0.95], 15: [16, 0.82], 16: [17, 1.36], 17: [17, 1.14], 18: [16, 1.62], 19: [16, 1.1], 20: [15, 1.23], 21: [15, 1.47], 22: [14, 1.83], 23: [14, 1.34], 24: [13, 1.64], 25: [12, 1.5], 26: [12, 1.84], 27: [12, 1.56], 28: [11, 1.62], 29: [11, 2.18], 30: [9, 1.78]};
function enemyScale(stats, enemy) {
  if (enemy) {
    const pw = enemy.pw || 1;
    stats.hp *= pw * (enemy.hpw || 1);
    stats.atk *= pw * (enemy.atkw || 1);
  }
  return stats;
}
function enemyHero(o) {
  return { level: o.level, weapon: o.boss ? 2 : Math.floor(o.level / 4), armor: Math.floor(o.level / 5), trinket: 0, drill: 0, extra: 0 };
}
function applyStageTune(stage, shift, pw) {
  stage.enemies = stage.rawEnemies.map((enemy) => ({ ...enemy, level: Math.max(1, enemy.level + shift), ...(pw && pw !== 1 ? { pw } : {}) }));
}
for (const stage of Mt) {
  stage.rawEnemies = stage.enemies.map((enemy) => ({ ...enemy }));
  const tune = STAGE_TUNE[stage.id];
  if (tune) applyStageTune(stage, tune[0], tune[1]);
}

function chapterOf(stageId) {
  return CHAPTERS.find((chapter) => stageId >= chapter.from && stageId <= chapter.to) ?? CHAPTERS[0];
}
function chapterStars(save, chapter) {
  let total = 0;
  for (let id = chapter.from; id <= chapter.to; id++) total += save.stageStars?.[id] ?? 0;
  return total;
}
function chestKey(chapterId, tier) {
  return chapterId + "-" + tier;
}
function claimChest(save, chapterId, tier) {
  const chapter = CHAPTERS.find((entry) => entry.id === chapterId);
  const def = CHEST_TIERS[tier];
  if (!chapter || !def) return null;
  const key = chestKey(chapterId, tier);
  save.chests ??= {};
  if (save.chests[key] || chapterStars(save, chapter) < def.need) return null;
  const reward = def.reward[chapterId - 1];
  save.gold += reward.gold;
  save.gems += reward.gems;
  save.chests[key] = true;
  return reward;
}
