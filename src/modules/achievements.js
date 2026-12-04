// ===== 成就：达成后手动领取金币/宝石，首页有红点。没有任何挂机/离线收益 =====
function bumpStat(save, key, n = 1) {
  const stats = (save.stats = normalizeStats(save.stats));
  stats[key] = (stats[key] ?? 0) + n;
}
function totalStageStars(save) {
  return Object.values(save.stageStars ?? {}).reduce((a, v) => a + (Number(v) || 0), 0);
}
function ownedDistinct(save, pred = () => true) {
  return new Set(save.heroes.filter((h) => C(h.defId) && pred(C(h.defId))).map((h) => h.defId)).size;
}
const ACHIEVEMENTS = [
  { id: "clear1", group: "征程", name: "初出茅庐", desc: "通过第 1 关", goal: 1, cur: (s) => Le(s), reward: { gold: 150 } },
  { id: "clear5", group: "征程", name: "鸦鸣谷之胜", desc: "通过第 5 关", goal: 5, cur: (s) => Le(s), reward: { gold: 300, gems: 10 } },
  { id: "clear10", group: "征程", name: "苍岚边境", desc: "通过第 10 关", goal: 10, cur: (s) => Le(s), reward: { gold: 500, gems: 20 } },
  { id: "clear20", group: "征程", name: "北境霜原", desc: "通过第 20 关", goal: 20, cur: (s) => Le(s), reward: { gold: 800, gems: 30 } },
  { id: "clear30", group: "征程", name: "王城破门", desc: "通过第 30 关", goal: 30, cur: (s) => Le(s), reward: { gold: 1500, gems: 80 } },
  { id: "stars15", group: "征程", name: "小有星光", desc: "累计获得 15 颗星", goal: 15, cur: totalStageStars, reward: { gold: 300, gems: 10 } },
  { id: "stars45", group: "征程", name: "星光闪耀", desc: "累计获得 45 颗星", goal: 45, cur: totalStageStars, reward: { gold: 600, gems: 25 } },
  { id: "stars90", group: "征程", name: "满天星斗", desc: "30 关全部三星（90 颗星）", goal: 90, cur: totalStageStars, reward: { gold: 2000, gems: 100 } },
  { id: "heroes10", group: "英雄", name: "兵强马壮", desc: "收集 10 名不同的英雄", goal: 10, cur: (s) => ownedDistinct(s), reward: { gold: 300, gems: 10 } },
  { id: "heroes20", group: "英雄", name: "群英荟萃", desc: "收集 20 名不同的英雄", goal: 20, cur: (s) => ownedDistinct(s), reward: { gold: 600, gems: 25 } },
  { id: "heroesAll", group: "英雄", name: "图鉴圆满", desc: "收集全部英雄", goal: () => G.length, cur: (s) => ownedDistinct(s), reward: { gems: 150 } },
  { id: "five1", group: "英雄", name: "传说降临", desc: "拥有一名五星英雄", goal: 1, cur: (s) => ownedDistinct(s, (d) => d.stars === 5), reward: { gold: 300, gems: 15 } },
  { id: "recruit10", group: "英雄", name: "酒馆常客", desc: "在酒馆招募 10 次", goal: 10, cur: (s) => s.stats?.recruits ?? 0, reward: { gold: 200 } },
  { id: "recruit50", group: "英雄", name: "酒馆老板", desc: "在酒馆招募 50 次", goal: 50, cur: (s) => s.stats?.recruits ?? 0, reward: { gems: 40 } },
  { id: "level10", group: "养成", name: "初露锋芒", desc: "一名英雄升到 10 级", goal: 10, cur: (s) => Math.max(0, ...s.heroes.map((h) => h.level)), reward: { gold: 300 } },
  { id: "level20", group: "养成", name: "登峰造极", desc: "一名英雄升到满级", goal: () => x, cur: (s) => Math.max(0, ...s.heroes.map((h) => h.level)), reward: { gold: 800, gems: 30 } },
  { id: "train10", group: "养成", name: "勤学苦练", desc: "在练兵营训练 10 次", goal: 10, cur: (s) => s.stats?.trains ?? 0, reward: { gold: 300 } },
  { id: "drill5", group: "养成", name: "百炼成钢", desc: "一名英雄操练到 5 级", goal: 5, cur: (s) => Math.max(0, ...s.heroes.map((h) => h.drill ?? 0)), reward: { gold: 400, gems: 15 } },
  { id: "tower5", group: "挑战", name: "登塔小成", desc: "试炼塔最高到第 5 层", goal: 5, cur: (s) => s.tower?.best ?? 0, reward: { gold: 300, gems: 10 } },
  { id: "tower10", group: "挑战", name: "登塔进阶", desc: "试炼塔最高到第 10 层", goal: 10, cur: (s) => s.tower?.best ?? 0, reward: { gold: 600, gems: 25 } },
  { id: "tower20", group: "挑战", name: "塔顶风光", desc: "试炼塔最高到第 20 层", goal: 20, cur: (s) => s.tower?.best ?? 0, reward: { gold: 1200, gems: 50 } },
  { id: "boss1", group: "挑战", name: "初战首领", desc: "挑战每日首领 1 次", goal: 1, cur: (s) => s.stats?.dbossRuns ?? 0, reward: { gold: 200, gems: 10 } },
  { id: "boss5", group: "挑战", name: "屡败屡战", desc: "挑战每日首领 5 次", goal: 5, cur: (s) => s.stats?.dbossRuns ?? 0, reward: { gold: 400, gems: 15 } },
  { id: "bossKill", group: "挑战", name: "首领克星", desc: "击败一次每日首领", goal: 1, cur: (s) => s.stats?.dbossKills ?? 0, reward: { gold: 800, gems: 40 } },
  { id: "sign7", group: "日常", name: "七日同行", desc: "累计签到 7 天", goal: 7, cur: (s) => dailyStatus(s).signCount, reward: { gold: 500, gems: 25 } },
];
const Achv = {
  goalOf(a) {
    return typeof a.goal === "function" ? a.goal() : a.goal;
  },
  list(save) {
    const claimed = save.ach?.claimed ?? {};
    return ACHIEVEMENTS.map((a) => {
      const goal = Achv.goalOf(a);
      const cur = Math.min(goal, Math.max(0, a.cur(save) || 0));
      return { a, goal, cur, done: cur >= goal, claimed: !!claimed[a.id] };
    });
  },
  claimable(save) {
    return Achv.list(save).filter((r) => r.done && !r.claimed).length;
  },
  summary(save) {
    const rows = Achv.list(save);
    return { total: rows.length, done: rows.filter((r) => r.done).length, claimed: rows.filter((r) => r.claimed).length, claimable: rows.filter((r) => r.done && !r.claimed).length };
  },
  claim(save, id) {
    const row = Achv.list(save).find((r) => r.a.id === id);
    if (!row || !row.done || row.claimed) return null;
    save.ach = normalizeAch(save.ach);
    save.ach.claimed[id] = true;
    save.ach.seen[id] = true;
    save.gold += row.a.reward.gold ?? 0;
    save.gems += row.a.reward.gems ?? 0;
    return { id, name: row.a.name, gold: row.a.reward.gold ?? 0, gems: row.a.reward.gems ?? 0 };
  },
  claimAll(save) {
    const out = [];
    for (const row of Achv.list(save)) {
      const r = row.done && !row.claimed ? Achv.claim(save, row.a.id) : null;
      if (r) out.push(r);
    }
    return out;
  },
  // 检查有没有新达成的成就：只提示一次，不重绘界面（战斗中也不会打断）
  scan(app) {
    if (!app.save || !app.save.tutorial?.done) return;
    const ach = (app.save.ach = normalizeAch(app.save.ach));
    const fresh = Achv.list(app.save).filter((r) => r.done && !ach.seen[r.a.id]);
    if (!fresh.length) return;
    for (const r of fresh) {
      ach.seen[r.a.id] = true;
      Analytics.track("achievement_unlock", { id: r.a.id });
    }
    app.persistSave();
    if (app.screen.id !== "battle") Achv.popup("🏅 成就达成：" + fresh.map((r) => r.a.name).slice(0, 2).join("、") + (fresh.length > 2 ? ` 等 ${fresh.length} 项` : ""));
    if (app.screen.id === "menu" || app.screen.id === "ach") setTimeout(() => app.screen.id !== "battle" && app.render(), 60);
  },
  popup(text) {
    if (typeof document === "undefined") return;
    const el = document.createElement("div");
    el.className = "ach-toast";
    el.textContent = text;
    Layer.root().appendChild(el);
    Sound.sfx.gem?.();
    setTimeout(() => el.remove(), 3200);
  },
};
