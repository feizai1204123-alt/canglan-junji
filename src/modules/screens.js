// ===== 界面：首页、导航、顶栏、章节征程、试炼塔、招募 =====
const CHAPTER_NODES = [
  [9, 24], [28, 17], [47, 25], [66, 17], [86, 23],
  [88, 74], [68, 81], [49, 73], [29, 81], [10, 74],
];
// 用 Catmull-Rom 样条把节点连成圆滑的曲线路径；已通关的路段单独高亮
function roadSegments(points) {
  const segs = [];
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    segs.push(`M${p1[0]} ${p1[1]} C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0]} ${p2[1]}`);
  }
  return segs;
}
function toolButtons(save, withShare) {
  const n = save ? Achv.claimable(save) : 0;
  return `<div class="top-tools">
    ${withShare && typeof Share !== "undefined" ? Share.toolButton() : ""}
    <button type="button" class="tool-btn ach-tool" data-action="go-ach" aria-label="成就">🏅${n ? `<i class="dot">${n}</i>` : ""}</button>
    <button type="button" class="tool-btn" data-action="open-feedback" aria-label="意见反馈">反馈</button>
    <button type="button" class="tool-btn" data-action="open-settings" aria-label="设置">⚙</button>
  </div>`;
}
Oa.prototype.topbar = function () {
  return `<header class="topbar">
      <button type="button" class="linkish lord-chip" data-action="go-menu"><small>领主</small>${P(displayLord(this.save))}</button>
      <div class="res">${this.res()}</div>
      ${toolButtons(this.save)}
    </header>`;
};
Oa.prototype.nav = function () {
  const t = this.screen.id,
    a = (n, i, s) => `<button type="button" class="${t === i ? "on" : ""}" data-action="${n}">${s}</button>`;
  return `<nav class="nav">
      ${a("go-campaign", "campaign", "征程")}
      ${a("go-tavern", "tavern", "酒馆")}
      ${a("go-train", "train", "练兵")}
      <button type="button" class="${t === "tower" || t === "dboss" || t === "arena" ? "on" : ""}" data-action="go-tower">试炼</button>
      ${a("go-roster", "roster", "图鉴")}
      ${a("go-daily", "daily", "军礼")}
    </nav>`;
};
Oa.prototype.viewMenu = function () {
  const cleared = Le(this.save);
  const nextStage = Mt.find((stage) => stage.id === cleared + 1);
  const tower = towerStatus(this.save);
  const db = dbossStatus(this.save);
  const daily = dailyStatus(this.save);
  const achN = Achv.claimable(this.save);
  const gift = this.save.tutorial?.done && !this.save.newbieGift;
  const lead = leadHero(this.save);
  const rank = lordRank(this.save);
  const ico = (path) => `<svg viewBox="0 0 32 32" aria-hidden="true">${path}</svg>`;
  const I = {
    tavern: ico('<path d="M8 6h16l-1 6H9L8 6Z"/><path d="M10 12v10h12V12"/><path d="M14 16v6M18 16v6"/><path d="M7 26h18"/>'),
    roster: ico('<circle cx="16" cy="11" r="5"/><path d="M7 26c2-6 16-6 18 0"/>'),
    train: ico('<path d="M8 22 L16 8 L24 22"/><path d="M10 16h12"/>'),
    tower: ico('<path d="M8 28V12l4-6h8l4 6v16"/><path d="M14 28v-8h4v8"/><path d="M12 14h2M18 14h2M15 8v3"/>'),
    dboss: ico('<path d="M8 20c0-6 4-10 8-10s8 4 8 10"/><path d="M10 26h12"/><path d="M12 16h2M18 16h2"/><path d="M16 10V7"/>'),
    ach: ico('<circle cx="16" cy="13" r="7"/><path d="M12 19l-2 7 6-3 6 3-2-7"/>'),
    daily: ico('<rect x="7" y="8" width="18" height="16" rx="2"/><path d="M7 13h18M11 8V6M21 8V6"/>'),
    weekly: ico('<path d="M8 8h16v16H8Z"/><path d="M12 8v16M8 16h16M16 8v8"/>'),
    map: ico('<path d="M6 8l6-2 8 2 6-2v18l-6 2-8-2-6 2Z"/><path d="M12 6v18M20 8v18"/>'),
    arena: ico('<path d="M7 25 L23 9"/><path d="M20 7l5 0 0 5"/><path d="M25 25 L9 9"/><path d="M12 7l-5 0 0 5"/><path d="M5 22l5 5M27 22l-5 5"/>'),
  };
  const cell = (action, icon, label, badge = "", sub = "") =>
    `<button type="button" class="home-ico" data-action="${action}">${icon}<b>${label}</b>${badge ? `<i class="badge">${badge}</i>` : ""}${sub ? `<small class="sub">${sub}</small>` : ""}</button>`;
  const towerBadge = !tower.claimed && tower.reward ? "领" : "";
  const towerSub = tower.dayBest ? `今日 ${tower.dayBest} 层` : "";
  const dbossBadge = db.unlocked && db.left > 0 ? String(db.left) : "";
  const dbossSub = !db.unlocked ? `第 ${DBOSS_UNLOCK} 关` : db.left ? "" : "今日已完成";
  const ar = arenaHomeInfo(this.save);
  const dailyBadge = daily.canSign || daily.orderStatus === "ready" ? "领" : "";
  const marchSub = cleared && nextStage ? `继续第 ${nextStage.id} 关 · ${P(nextStage.name)}` : cleared ? "查看征程地图" : "开始第一战";
  return `<section class="menu home">
      <header class="home-top">
        <button type="button" class="home-lord" data-action="open-settings" aria-label="领主与设置">
          <canvas class="portrait sm r${lead.def?.stars || 3}" data-def="${lead.def?.id || "tobin"}" data-w="52" data-h="64"></canvas>
          <span><b>${P(displayLord(this.save))}</b><small>${P(rank.title)} · ${rank.cleared} 关</small></span>
        </button>
        <div class="home-res">${this.res().replace(/class="gold"/, 'class="pill gold"').replace(/class="gem"/, 'class="pill gem"')}</div>
        ${toolButtons(this.save, true)}
      </header>
      <div class="home-body">
        <div class="home-stage">
          <canvas id="diorama" aria-hidden="true"></canvas>
        </div>
        <div class="home-panel">
          <div class="home-brand">
            <div class="seal-mark">岚</div>
            <h1 data-action="title-tap">苍岚军纪</h1>
            <p>艾瑟兰大陆 · 自建军势</p>
          </div>
          ${gift ? '<button type="button" class="gift-banner" data-action="newbie-gift">领新手十连</button>' : ""}
          <button type="button" class="btn-march" data-action="continue-campaign"><span>出 征</span><small>${marchSub}</small></button>
          <div class="home-grid">
            ${cell("go-tavern", I.tavern, "酒馆")}
            ${cell("go-roster", I.roster, "英雄")}
            ${cell("go-train", I.train, "练兵")}
            ${cell("go-tower", I.tower, "试炼", towerBadge, towerSub)}
            ${cell("go-dboss", I.dboss, "首领", dbossBadge, dbossSub)}
            ${cell("go-arena", I.arena, "竞技场", ar.badge, ar.sub)}
            ${cell("go-ach", I.ach, "成就", achN ? String(achN) : "")}
            ${cell("go-daily", I.daily, "军礼", dailyBadge)}
            ${cell("go-campaign", I.map, "征程")}
            ${cell("weekly-open", I.weekly, "残局")}
          </div>
          <div class="home-foot">
            ${Install.hintHtml() || '<span>进度保存在这台设备</span>'}
          </div>
        </div>
      </div>
    </section>`;
};
Oa.prototype.viewCampaign = function () {
  const cleared = Le(this.save);
  const current = Math.min(STAGE_COUNT, cleared + 1);
  const chapter = CHAPTERS.find((c) => c.id === this.chapter) ?? chapterOf(this.sheet ?? current);
  this.chapter = chapter.id;
  const tabs = CHAPTERS.map((c) => {
    const open = $e(this.save, c.from);
    return `<button type="button" class="chapter-tab ${c.id === chapter.id ? "on" : ""} ${open ? "" : "locked"}" data-action="chapter" data-id="${c.id}" aria-pressed="${c.id === chapter.id}">${open ? "" : "🔒"}${P(c.short)}<small>${chapterStars(this.save, c)}★</small></button>`;
  }).join("");
  const nodes = Mt.filter((n) => n.id >= chapter.from && n.id <= chapter.to)
    .map((n, i) => {
      const [s, o] = CHAPTER_NODES[i],
        r = (this.save.clears[String(n.id)] || 0) > 0,
        l = $e(this.save, n.id),
        d = l && n.id === current && !r,
        h = n.enemies.some((u) => u.boss);
      const stars = this.save.stageStars?.[n.id] ?? 0;
      return `<button type="button" class="${["node", l ? "" : "locked", r ? "cleared" : "", d ? "current" : "", h ? "boss" : ""].filter(Boolean).join(" ")}" style="left:${s}%;top:${o}%" data-action="stage" data-id="${n.id}">
        <b>${n.id}</b>${h ? '<i class="boss-tag">首领</i>' : ""}
        <small>${P(n.name)}</small>${r ? showBattleStars(stars) : ""}
      </button>`;
    })
    .join("");
  const chapterStages = Mt.filter((n) => n.id >= chapter.from && n.id <= chapter.to);
  const roads = roadSegments(CHAPTER_NODES)
    .map((d, i) => {
      const next = chapterStages[i + 1];
      const walked = next && $e(this.save, next.id);
      return `<path class="road-under" d="${d}" /><path class="road-line ${walked ? "walked" : ""}" d="${d}" />`;
    })
    .join("");
  const got = chapterStars(this.save, chapter);
  const chests = CHEST_TIERS.map((tier, idx) => {
    const claimed = !!this.save.chests?.[chestKey(chapter.id, idx)];
    const ready = !claimed && got >= tier.need;
    const reward = tier.reward[chapter.id - 1];
    return `<button type="button" class="chest ${claimed ? "claimed" : ready ? "ready" : "locked"}" data-action="chest" data-id="${chapter.id}-${idx}" ${ready ? "" : "aria-disabled=\"true\""}>
      <span class="chest-ico" aria-hidden="true">${claimed ? "✓" : "🎁"}</span>
      <b>${tier.need}★</b><small>${claimed ? "已领取" : nt(reward)}</small>
    </button>`;
  }).join("");
  return `<section class="campaign">
      <div class="section-head campaign-head">
        <h2>征程</h2>
        <div class="chapter-tabs" role="group" aria-label="章节">${tabs}</div>
        <p>已通过 ${cleared} / ${STAGE_COUNT}</p>
      </div>
      <div class="campaign-body">
        <div class="map chapter-${chapter.id}">
          <svg class="road" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${roads}</svg>
          <p class="map-title">${P(chapter.name)}</p>
          ${nodes}
          <div class="chest-bar" aria-label="章节星级宝箱"><span class="chest-count">本章 <b>${got}</b> / 30★</span>${chests}</div>
        </div>
        ${this.sheet ? this.viewSheet(this.sheet) : ""}
      </div>
    </section>`;
};
const viewSheetBase = Oa.prototype.viewSheet;
Oa.prototype.viewSheet = function (t) {
  const html = viewSheetBase.call(this, t);
  const stage = fe(t);
  const stars = this.save.stageStars?.[t] ?? 0;
  const boss = stage.enemies.find((e) => e.boss);
  const extra = `<p class="power-line sheet-stars">${showBattleStars(stars)} <small>一星 胜利 · 二星 英雄全员存活 · 三星 另有半数士兵存活</small></p>${boss ? `<p class="power-line boss-line">首领关 · ${P(boss.name)}</p>` : ""}`;
  return html.replace('<div class="face-row">', extra + '<div class="face-row">');
};
Oa.prototype.viewTower = function () {
  const s = towerStatus(this.save);
  const next = s.next;
  const stage = towerStage(next);
  let enemyPower = 0;
  const faces = stage.enemies
    .map((l) => {
      const d = _({ name: l.name, stars: l.stars, troop: l.troop, skill: l.skill, style: Ce(l.troop, !!l.boss) }, enemyHero(l), W[l.troop], !!l.boss);
      enemyPower += X(enemyScale(d, l));
      return `<div class="mini-face"><canvas class="portrait sm r${l.stars}" data-troop="${l.troop}" data-boss="${l.boss ? "1" : "0"}" data-star="${l.stars}" data-w="52" data-h="64"></canvas><b>${P(l.name)}</b><small>${N[l.troop]} · ${l.level}级</small></div>`;
    })
    .join("");
  const power = this.save.formation.reduce((sum, uid) => {
    const h = uid ? this.save.heroes.find((f) => f.uid === uid) : void 0;
    return sum + (h ? ce(h) : 0);
  }, 0);
  const floors = [];
  for (let f = next + 2; f >= Math.max(1, next - 3); f--) {
    const cls = f < next ? "done" : f === next ? "now" : "up";
    floors.push(`<li class="tw-floor ${cls} ${f % 5 === 0 ? "boss" : ""}"><span>${f}</span>${f % 5 === 0 ? "<em>守关者</em>" : ""}</li>`);
  }
  const reward = s.reward;
  const floorReward = towerFloorReward(next, next > s.best);
  return `<section class="tower-screen">
      <div class="section-head"><h2>无尽试炼塔</h2><p>每天从第 1 层重新攀登 · 守军每天更换 · 每 5 层守关者</p></div>
      <div class="tower-body">
        <ol class="tower-col" aria-label="塔层">${floors.join("")}</ol>
        <div class="tower-main">
          <div class="tower-stats">
            <span>今日最高<b>${s.dayBest}</b>层</span>
            <span>历史最高<b>${s.best}</b>层</span>
            <span>下一层<b>${next}</b>${next % 5 === 0 ? "<em>守关者</em>" : ""}</span>
          </div>
          <div class="face-row">${faces}</div>
          <p class="power-line">敌方战力 ${enemyPower} · 当前阵容 ${power} · 本层奖赏 ${nt(floorReward)}${next > s.best ? "（新纪录）" : ""}</p>
          <div class="row-btns">
            <button type="button" class="btn seal" data-action="tower-start">挑战第 ${next} 层</button>
            <button type="button" class="btn ghost" data-action="tower-formation">调整阵容</button>
          </div>
          <div class="tower-daily ${s.claimed ? "claimed" : reward ? "ready" : ""}">
            <div><h3>今日塔顶奖励</h3><p>${reward ? `按今日最高第 ${s.dayBest} 层：<strong>${nt(reward)}</strong>` : "今天先攻下第 1 层才能领取。爬得越高奖励越多。"}${s.claimed ? "（今日已领取）" : ""}</p></div>
            <button type="button" class="btn gold" data-action="tower-claim" ${!s.claimed && reward ? "" : "disabled"}>${s.claimed ? "明日再来" : "领取"}</button>
          </div>
        </div>
      </div>
    </section>`;
};
Oa.prototype.recruit = function (t) {
  const a = da(this.save, t);
  if (a === "poor") {
    this.showToast(t === "gold" ? "金币不足" : "宝石不足");
    return;
  }
  bumpStat(this.save, "recruits");
  this.persistSave();
  const uid = this.save.heroes.find((h) => h.defId === a.def.id)?.uid ?? null;
  Analytics.track("recruit", { source: t, stars: a.def.stars, hero: a.def.id, dup: a.duplicate });
  Tutorial.event("recruit", { uid, duplicate: a.duplicate });
  this.render();
  Reveal.single(this, a, () => this.render());
};

// ===== 试炼 / 每日首领 页签 =====
function modeTabs(active) {
  const st = ACTIVE_APP ? dbossStatus(ACTIVE_APP.save) : null;
  const badge = st && st.unlocked && st.left > 0 ? ` <small class="tab-badge">${st.left}</small>` : "";
  return `<div class="mode-tabs" role="group" aria-label="挑战模式">
    <button type="button" class="${active === "tower" ? "on" : ""}" data-action="go-tower" aria-pressed="${active === "tower"}">无尽试炼塔</button>
    <button type="button" class="${active === "dboss" ? "on" : ""}" data-action="go-dboss" aria-pressed="${active === "dboss"}">每日首领${badge}</button>
    <button type="button" class="${active === "arena" ? "on" : ""}" data-action="go-arena" aria-pressed="${active === "arena"}">竞技场</button>
  </div>`;
}
const viewTowerBase = Oa.prototype.viewTower;
Oa.prototype.viewTower = function () {
  return viewTowerBase.call(this).replace("<h2>无尽试炼塔</h2>", modeTabs("tower"));
};
Oa.prototype.viewDboss = function () {
  const st = dbossStatus(this.save);
  const stage = currentDailyBoss(this.save);
  const boss = stage.enemies[0];
  const def = st.def;
  const sk = ne[boss.skill];
  const pips = Array.from({ length: DBOSS_ATTEMPTS }, (_v, i) => `<i class="pip ${i < st.left ? "on" : ""}"></i>`).join("");
  const top = DBOSS_MILESTONES[DBOSS_MILESTONES.length - 1].at;
  const fill = Math.min(100, (st.dmg / top) * 100);
  const marks = DBOSS_MILESTONES.map((ms, i) => {
    const r = dbossMilestoneReward(this.save, i);
    return `<div class="dm ${st.claimed[i] ? "got" : ""}" style="left:${(ms.at / top) * 100}%"><i></i><b>${Math.round(ms.at * 100)}%</b><small>${st.claimed[i] ? "已领取" : `${r.gold} 金<br>${r.gems} 宝石`}</small></div>`;
  }).join("");
  const power = this.save.formation.reduce((sum, uid) => {
    const h = uid ? this.save.heroes.find((f) => f.uid === uid) : void 0;
    return sum + (h ? ce(h) : 0);
  }, 0);
  const head = `<div class="section-head">${modeTabs("dboss")}<p>每天一位首领 · 每天 ${DBOSS_ATTEMPTS} 次 · 伤害越高奖励越多</p></div>`;
  if (!st.unlocked) {
    return `<section class="dboss-screen">${head}<div class="dboss-body"><div class="dboss-main locked"><h3>每日首领尚未开放</h3><p>通过第 ${DBOSS_UNLOCK} 关后，每天都会有一位首领来挑战你。</p><button type="button" class="btn seal" data-action="go-campaign">去征程</button></div></div></section>`;
  }
  return `<section class="dboss-screen">${head}
    <div class="dboss-body">
      <div class="dboss-hero">
        <canvas class="portrait r5" data-troop="${boss.troop}" data-boss="1" data-star="5" data-w="96" data-h="118" style="width:96px;height:118px"></canvas>
        <div>
          <h3>${P(def.name)} <small>Lv.${boss.level}</small></h3>
          <p class="blurb">${P(def.desc)}</p>
          <p class="skill-line">技能「${P(sk.name)}」：${P(sk.desc)}</p>
          <p class="skill-line">${N[boss.troop]} · 亲卫 ${stage.enemies.length - 1} 队 · 限时 ${DBOSS_TIME_LIMIT} 秒</p>
        </div>
      </div>
      <div class="dboss-main">
        <div class="dboss-attempts"><span>今日机会</span>${pips}<b>${st.left} / ${DBOSS_ATTEMPTS}</b></div>
        <div class="dboss-track" aria-label="今日累计伤害"><div class="dboss-fill" style="width:${fill}%"></div>${marks}</div>
        <p class="power-line">今日累计伤害 <b>${Math.round(st.dmg * 100)}%</b> · 单次最高 ${Math.round(st.best * 100)}% · 当前阵容战力 ${power}</p>
        <div class="row-btns">
          <button type="button" class="btn seal" data-action="dboss-start" ${st.left > 0 ? "" : "disabled"}>${st.left > 0 ? "挑战首领" : "明日再来"}</button>
          <button type="button" class="btn ghost" data-action="dboss-formation">调整阵容</button>
        </div>
        <p class="note">开战即消耗 1 次机会。首领每天轮换，等级会跟着你的征程进度提升。累计伤害达到档位时自动发放奖励。</p>
      </div>
    </div>
  </section>`;
};

// ===== 成就 =====
Oa.prototype.viewAch = function () {
  const sum = Achv.summary(this.save);
  const rows = Achv.list(this.save).sort((a, b) => Number(b.done && !b.claimed) - Number(a.done && !a.claimed) || Number(a.claimed) - Number(b.claimed) || b.cur / b.goal - a.cur / a.goal);
  const cards = rows
    .map((r) => {
      const state = r.claimed ? "claimed" : r.done ? "ready" : "";
      const pct = Math.round((r.cur / r.goal) * 100);
      const label = r.claimed ? "已领取" : r.done ? "领取" : "未达成";
      return `<article class="ach ${state}">
        <div class="ach-info"><b>${P(r.a.name)}</b><small>${r.a.group}</small><p>${P(r.a.desc)}</p>
          <div class="ach-bar" aria-hidden="true"><i style="width:${pct}%"></i></div><small>${r.cur} / ${r.goal}</small></div>
        <div class="ach-reward"><span>${nt(r.a.reward)}</span><button type="button" class="btn ${r.done && !r.claimed ? "gold" : "ghost"}" data-action="ach-claim" data-id="${r.a.id}" ${r.done && !r.claimed ? "" : "disabled"}>${label}</button></div>
      </article>`;
    })
    .join("");
  return `<section class="ach-screen">
    <div class="section-head">
      <div class="ach-title"><button type="button" class="linkish back" data-action="go-menu">返回首页</button><h2>成就</h2></div>
      <p>已达成 ${sum.done} / ${sum.total} · 已领取 ${sum.claimed}</p>
      <button type="button" class="btn gold tiny-btn" data-action="ach-claim-all" ${sum.claimable ? "" : "disabled"}>${sum.claimable ? `全部领取（${sum.claimable}）` : "暂无可领"}</button>
    </div>
    <div class="ach-grid">${cards}</div>
  </section>`;
};

// ===== 英雄详情：技能、完整属性、成长预览 =====
Oa.prototype.viewHero = function (uid) {
  const a = this.save.heroes.find((d) => d.uid === uid);
  if (!a) return '<p class="note">找不到这位英雄。</p>';
  const n = C(a.defId);
  if (!n) return '<p class="note">兵册里没有这份记录。</p>';
  const base = W[n.troop];
  const cur = _(n, a, base);
  const capSoldiers = we(n.stars);
  const maxExtra = Math.max(0, capSoldiers - base.soldiers);
  const cols = [
    { key: "now", label: "当前", s: cur },
    a.level < x ? { key: "lv", label: `升到 ${a.level + 1} 级`, s: _(n, { ...a, level: a.level + 1 }, base) } : null,
    a.drill < Oe ? { key: "dr", label: `操练 ${a.drill + 1} 级`, s: _(n, { ...a, drill: a.drill + 1 }, base) } : null,
    ut(a.extra, base.soldiers, capSoldiers) ? { key: "ex", label: `扩编 +1 人`, s: _(n, { ...a, extra: a.extra + 1 }, base) } : null,
    { key: "max", label: "满养成", s: _(n, { ...a, level: x, weapon: ht, armor: ht, trinket: ht, drill: Oe, extra: maxExtra }, base) },
  ].filter(Boolean);
  const rowsDef = [
    ["生命", (s) => Math.round(s.hp)],
    ["攻击", (s) => Math.round(s.atk)],
    ["防御", (s) => Math.round(s.def)],
    ["部众", (s) => s.soldiers],
    ["战力", (s) => X(s)],
  ];
  const table = `<table class="grow-table"><thead><tr><th></th>${cols.map((c) => `<th class="${c.key}">${c.label}</th>`).join("")}</tr></thead><tbody>${rowsDef
    .map(([label, f]) => {
      const now = f(cols[0].s);
      return `<tr><th>${label}</th>${cols
        .map((c, i) => {
          const v = f(c.s);
          const diff = v - now;
          return `<td class="${c.key}">${v}${i && diff > 0 ? `<em>+${diff}</em>` : ""}</td>`;
        })
        .join("")}</tr>`;
    })
    .join("")}</tbody></table>`;
  const equip = (slot, label) => {
    const f = a[slot];
    const maxed = f >= ht;
    const cost = Ae(f);
    return `<button type="button" class="equip" data-action="equip" data-uid="${uid}" data-slot="${slot}" ${maxed || this.save.gold < cost ? "disabled" : ""}><b>${label} +${f}</b><small>${maxed ? "已满级" : cost + " 金币"}</small></button>`;
  };
  const lvCost = Ie(a.level);
  const sk = ne[n.skill];
  const beats = Pe[n.troop];
  return `<section class="detail hero-detail">
    <button type="button" class="linkish back" data-action="atlas-back">返回图鉴</button>
    <div class="hd-grid">
      <div class="hd-left">
        <canvas class="portrait lg r${n.stars}" data-def="${n.id}" data-w="150" data-h="180"></canvas>
        <h2 id="atlas-profile-heading" tabindex="-1">${P(n.name)}</h2>
        <p>${J(n.stars)} ${P(n.title)}</p>
        <p class="atlas-status owned">已拥有 · ${a.level} 级 · 操练 ${a.drill} · 部众 ${cur.soldiers}/${capSoldiers}</p>
        <p class="blurb">${P(n.blurb)}</p>
      </div>
      <div class="hd-right">
        <div class="hd-skill"><b>技能「${P(sk.name)}」</b><span>强度 ×${De(n.stars).toFixed(2)}</span><p>${P(sk.desc)}</p><small>士气满 100 后点头像释放。</small></div>
        <p class="note">${N[n.troop]} · ${At[n.troop]}　${beats.length ? "克制 " + beats.map((d) => N[d]).join("、") : "不克制特定兵种，负责治疗与续航。"}</p>
        <h3 class="hd-h">成长预览</h3>
        ${table}
        <p class="note">星级是英雄固有的稀有度；想变强靠升级、装备、操练和扩编（本英雄部众上限 ${capSoldiers} 人）。</p>
        <p class="note">招募来源　${atlasRecruitment(n)}</p>
        <div class="hd-actions">
          <button type="button" class="btn ghost" data-action="go-train" data-uid="${uid}">去练兵营</button>
          <button type="button" class="btn gold" data-action="level-up" data-uid="${uid}" ${a.level >= x || this.save.gold < lvCost ? "disabled" : ""}>${a.level >= x ? "已满级" : `升级到 ${a.level + 1} 级`}<small>${a.level >= x ? "" : lvCost + " 金币"}</small></button>
        </div>
        <div class="equip-row">${equip("weapon", "武器")}${equip("armor", "铠甲")}${equip("trinket", "护符")}</div>
      </div>
    </div>
  </section>`;
};
