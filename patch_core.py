import sys
p='/workspace/canglan-playtest/src/game.js'
s=open('/workspace/canglan-playtest/src/game.orig.js').read()
def rep(old,new,count=1):
    global s
    n=s.count(old)
    if n!=count: sys.exit(f'PATCH FAIL ({n}): {old[:80]!r}')
    s=s.replace(old,new)

# 1. manifest fetch skipped on file://
rep('if (!(typeof fetch > "u" || typeof document > "u"))',
    'if (!(typeof fetch > "u" || typeof document > "u" || location.protocol === "file:"))')
# 2. audio delegate
rep('''function yt(e) {
  je = e;
}
function ze() {
  je || (D || (D = new AudioContext()), D.state === "suspended" && D.resume());
}''','''function yt(e) {
  je = e;
  Sound.setMuted(e);
}
function ze() {
  Sound.unlock();
}''')
# 3. damage: troop in hit event, hit-stop and kill juice
rep('''    se({ type: "hit", skill: s, crit: i }),
    o && !a.alive && se({ type: "die", side: a.side }));
}''','''    se({ type: "hit", skill: s, crit: i, troop: t?.troop, side: a.side }),
    o && !a.alive && se({ type: "die", side: a.side, boss: !!a.boss }));
  battleJuice(e, a, o && !a.alive, i, s);
}''')
# 4. projectile launch sound
rep('''function ie(e, t, a, n, i, s = 0, o = !0) {
  const r = a.x - t.x,''','''function ie(e, t, a, n, i, s = 0, o = !0) {
  e.preview || se({ type: "shoot", kind: i, side: t.side, troop: t.troop });
  const r = a.x - t.x,''')
# 5. weekly keeps old canyon roster
rep('''  const enemies = base.enemies.map((enemy, index) => ({''','''  const enemies = WEEKLY_CANYON_ENEMIES.map((enemy, index) => ({''')
# 6. battle event sounds
rep('''      const k = performance.now();
      p.type === "hit" && k - f > 80
        ? ((f = k), F.hit())
        : p.type === "skill"
          ? F.skill()
          : p.type === "heal" && F.heal();
    }));''','''      Sound.battleEvent(p);
      p.type === "skill" && p.side === "player" && Tutorial.event("skill");
    }));''')
# speed button tutorial hook
rep('''      o = o === 1 ? 2 : o === 2 ? 3 : 1;
      const $ = e.querySelector("#speed-btn");
      ($ && ($.textContent = "×" + o), F.click());''','''      o = o === 1 ? 2 : o === 2 ? 3 : 1;
      const $ = e.querySelector("#speed-btn");
      ($ && ($.textContent = "×" + o), F.click(), Tutorial.event("speed", o));''')
# result: next button for tower, outcome text, sound
rep('''      a.result === "win" ? F.win() : F.lose());''','''      a.result === "win" ? F.win() : F.lose(),
      Tutorial.event("battle-end", a.result));''')
rep('''      g = t.challenge
        ? a.timedOut''','''      g = t.dboss
        ? "对首领造成的伤害已计入今日累计。"
        : t.tower
        ? k
          ? `第 ${t.tower.floor} 层已攻下。` + (d?.gold ? "" : "")
          : "这一层守军太强了。去练兵营或升级英雄后再来。"
        : t.challenge
        ? a.timedOut''')
rep('''      $ =
        k && d
          ? `<div class="loot"><span>金币 +${d.gold}</span><span>宝石 +${d.gems}</span><em>${d.first ? "首通" : "再战奖赏"}</em></div>`
          : "",
      B =
        k && !t.challenge && t.stage.id < 12
          ? '<button type="button" class="btn seal" data-battle="next">下一关</button>'
          : "",''','''      $ =
        t.dboss
          ? dbossLootHtml(d)
          : k && d
          ? `<div class="loot"><span>金币 +${d.gold}</span>${d.gems ? `<span>宝石 +${d.gems}</span>` : ""}<em>${t.tower ? (d.first ? "新纪录" : "试炼奖赏") : d.first ? "首通" : "再战奖赏"}</em></div>${d.chestHint ? `<p class="chest-hint">${d.chestHint}</p>` : ""}`
          : "",
      B =
        k && t.tower
          ? '<button type="button" class="btn seal" data-battle="next">下一层</button>'
          : k && !t.challenge && t.stage.id < STAGE_COUNT
          ? '<button type="button" class="btn seal" data-battle="next">下一关</button>'
          : "",''')
rep('''          <button type="button" class="btn ghost" data-battle="map">${t.challenge ? "返回残局" : "返回征程"}</button>''',
    '''          <button type="button" class="btn ghost" data-battle="map">${t.dboss ? "返回首领" : t.tower ? "返回试炼塔" : t.challenge ? "返回残局" : "返回征程"}</button>''')
# loop: hit-stop, slow-mo, screen flash
rep('''    if (((I = p), !s && !t.freeze)) {
      const $ = a.phase === "end" ? 0.45 : o;
      let B = k * $;''','''    if (((I = p), !s && !t.freeze)) {
      let $ = a.phase === "end" ? 0.45 : o;
      if (a.hitstop > 0) {
        a.hitstop -= k;
        $ = 0.04;
      } else if (a.slowmo > 0) {
        a.slowmo -= k;
        $ = Math.min($, 0.28);
      }
      let B = k * $;''')
rep('''      It(g, $.width, $.height, a, t.freeze ? a.time : p / 1e3, {
        hudTop: 46,
        hudBottom: 12,
        hudLeft: 14,
        hudRight: 142,
        zoom: t.zoom,
        reduceMotion: u,
      });''','''      It(g, $.width, $.height, a, t.freeze ? a.time : p / 1e3, {
        hudTop: 46,
        hudBottom: 12,
        hudLeft: 14,
        hudRight: 142,
        zoom: t.zoom,
        reduceMotion: u,
      });
      drawBattleOverlay(g, $.width, $.height, a, k, u);''')
# 7. save model
rep('''    firstSkillLearned: !1,
    daily: normalizeDailyProgress(),
  };
}''','''    firstSkillLearned: !1,
    daily: normalizeDailyProgress(),
    stageStars: {},
    chests: {},
    tower: normalizeTower(),
    settings: normalizeSettings(),
    tutorial: { done: !1, step: "recruit", heroUid: null },
    newbieGift: !1,
    dboss: normalizeDboss(),
    ach: normalizeAch(),
    stats: normalizeStats(),
  };
}''')
rep('''  return ((e.formation = t.map(a)), (e.seenHint = !0), e);''',
    '''  return ((e.formation = t.map(a)), (e.seenHint = !0), (e.tutorial = { done: !0, step: "done", heroUid: null }), (e.newbieGift = !0), e);''')
rep('''          /^([1-9]|1[0-2])$/.test(id) &&''','''          /^([1-9]|[12][0-9]|30)$/.test(id) &&''')
rep('''    firstSkillLearned: e.firstSkillLearned === true,
    daily: normalizeDailyProgress(e.daily),
  };
}''','''    firstSkillLearned: e.firstSkillLearned === true,
    daily: normalizeDailyProgress(e.daily),
    chests: normalizeChests(e.chests),
    tower: normalizeTower(e.tower),
    settings: normalizeSettings(e.settings),
    tutorial: normalizeTutorial(e),
    newbieGift: e.newbieGift === true,
    dboss: normalizeDboss(e.dboss),
    ach: normalizeAch(e.ach),
    stats: normalizeStats(e.stats),
  };
}''')
# 8. App hooks
rep('''      t.id === "train" ||
        t.id === "daily",''','''      t.id === "train" ||
        t.id === "tower" ||
        t.id === "dboss" ||
        t.id === "daily",''')
rep('''      case "battle":
        return "";
    }
  }''','''      case "tower":
        return this.viewTower();
      case "dboss":
        return this.viewDboss();
      case "ach":
        return this.viewAch();
      case "battle":
        return "";
    }
  }''')
rep('''      const challenge = this.screen.challenge;
      const t = this.root.querySelector("#screen"),
        a = challenge?.stage ?? fe(this.screen.stageId),
        n = `${a.id}:${Date.now()}`;''','''      const challenge = this.screen.challenge;
      const tower = this.screen.tower;
      const dboss = this.screen.dboss;
      const t = this.root.querySelector("#screen"),
        a = challenge?.stage ?? (dboss ? currentDailyBoss(this.save) : tower ? towerStage(tower.floor) : fe(this.screen.stageId)),
        n = `${a.id}:${Date.now()}`;
      const startedAt = performance.now();
      Analytics.track(dboss ? "dboss_start" : tower ? "tower_start" : challenge ? "weekly_start" : "stage_start", dboss ? { boss: dbossDef().key, level: a.dboss.level, attempt: dbossStatus(this.save).used } : tower ? { floor: tower.floor } : { stage: a.id });''')
rep('''        challenge,
        showcase: this.screen.showcase,''','''        challenge,
        tower,
        dboss,
        showcase: this.screen.showcase,''')
rep('''        settle: (i, report) => {
          if (challenge) {
            weeklyBest(challenge.key, report);
            return null;
          }
          if (i !== "win" || this.rewarded.has(n)) return null;
          this.rewarded.add(n);
          const s = ma(this.save, a);
          if (!this.screen.showcase && !this.screen.forceOutcome)
            recordDailyCampaignWin(this.save);
          const stars = (this.save.stageStars ??= {});
          stars[a.id] = Math.max(stars[a.id] ?? 0, report.stars);
          return (this.persistSave(), s);
        },''','''        settle: (i, report, battle) => {
          const seconds = Math.round((performance.now() - startedAt) / 100) / 10;
          if (dboss) {
            const r = settleDboss(this.save, battle);
            Analytics.track("dboss_end", { boss: dbossDef().key, pct: Math.round(r.frac * 100), total: Math.round(r.total * 100), gold: r.gold, gems: r.gems, killed: r.killed, seconds });
            this.persistSave();
            (r.gold || r.gems) && Sound.sfx.gold();
            return r;
          }
          if (challenge) {
            Analytics.track("weekly_end", { result: i, stars: report.stars, seconds });
            weeklyBest(challenge.key, report);
            return null;
          }
          if (tower) {
            Analytics.track(i === "win" ? "tower_win" : "tower_lose", { floor: tower.floor, seconds });
            if (i !== "win" || this.rewarded.has(n)) return null;
            this.rewarded.add(n);
            const r = settleTower(this.save, tower.floor);
            this.persistSave();
            r.gold && Sound.sfx.gold();
            return r;
          }
          if (!this.screen.showcase && !this.screen.forceOutcome)
            Analytics.track(i === "win" ? "stage_win" : "stage_lose", { stage: a.id, stars: report.stars, seconds });
          if (i !== "win" || this.rewarded.has(n)) return null;
          this.rewarded.add(n);
          const s = ma(this.save, a);
          bumpStat(this.save, "wins");
          if (!this.screen.showcase && !this.screen.forceOutcome)
            recordDailyCampaignWin(this.save);
          const stars = (this.save.stageStars ??= {});
          const chapter = chapterOf(a.id);
          const before = chapterStars(this.save, chapter);
          stars[a.id] = Math.max(stars[a.id] ?? 0, report.stars);
          const after = chapterStars(this.save, chapter);
          const tier = CHEST_TIERS.findIndex((c, idx) => before < c.need && after >= c.need && !this.save.chests?.[chestKey(chapter.id, idx)]);
          if (tier >= 0) s.chestHint = `${chapter.short}星级宝箱（${CHEST_TIERS[tier].need} 星）可以开启了！`;
          Sound.sfx.gold();
          return (this.persistSave(), s);
        },''')
rep('''        onAction: (i) => {
          if (challenge) {''','''        onAction: (i) => {
          if (dboss) {
            if (i === "retry") this.startDboss();
            else if (i === "formation") this.goto({ id: "formation", stageId: DBOSS_ID_BASE });
            else this.goto({ id: "dboss" });
            return;
          }
          if (tower) {
            if (i === "next") this.startTower(tower.floor + 1);
            else if (i === "retry") this.startTower(tower.floor);
            else if (i === "formation") this.goto({ id: "tower" });
            else this.goto({ id: "tower" });
            return;
          }
          if (challenge) {''')
rep('''                      stageId: Math.min(12, a.id + 1),''','''                      stageId: Math.min(STAGE_COUNT, a.id + 1),''')
# after() hook at end
rep('''  paintCanvases(t) {''','''  afterHook() {}
  paintCanvases(t) {''')
rep('''  after() {
    if (this.screen.id === "roster") this.restoreAtlasPosition();''','''  after() {
    Ext.afterRender(this);
    if (this.screen.id === "roster") this.restoreAtlasPosition();''')
# onClick: extension actions
rep('''    (ze(), n !== "slot" && n !== "pick" && F.click());
    const i = a.dataset.id,
      s = a.dataset.uid;''','''    (ze(), n !== "slot" && n !== "pick" && F.click());
    if (Ext.handleAction(this, n, a)) return;
    const i = a.dataset.id,
      s = a.dataset.uid;''')
# continue-campaign during tutorial -> formation
rep('''      else if (!cleared && this.save.formation.some(Boolean))
        this.startBattle(nextStage.id);''','''      else if (!cleared && this.save.formation.some(Boolean) && this.save.tutorial?.done)
        this.startBattle(nextStage.id);''')
# train analytics
rep('''    ((this.trainUid = t), this.persistSave(), this.render());
  }''','''    (Analytics.track("train", { kind: a, hero: n.defId, extra: n.extra, drill: n.drill }),
      bumpStat(this.save, "trains"),
      Sound.sfx.train(),
      (this.trainUid = t), this.persistSave(), this.render());
  }''')
# level/equip sound
rep('''    if (!a || !ha(this.save, a)) {
      this.showToast("金币不足或已满级");
      return;
    }
    (this.persistSave(), this.render());''','''    if (!a || !ha(this.save, a)) {
      this.showToast("金币不足或已满级");
      return;
    }
    (Sound.sfx.train(), bumpStat(this.save, "levelUps"), Analytics.track("level_up", { hero: a.defId, level: a.level }), this.persistSave(), this.render());''')
# tutorial: battle start
rep('''    (this.persistSave(), this.goto({ id: "battle", stageId: t }));
  }
}''','''    (this.persistSave(), this.goto({ id: "battle", stageId: t }));
  }
  startTower(floor) {
    if (!this.save.formation.some(Boolean)) {
      this.showToast("请至少派出一名英雄");
      return;
    }
    this.persistSave();
    this.goto({ id: "battle", stageId: 0, tower: { floor } });
  }
  startDboss() {
    const st = dbossStatus(this.save);
    if (!st.unlocked) {
      this.showToast(`通过第 ${DBOSS_UNLOCK} 关后开放每日首领`);
      return;
    }
    if (st.left <= 0) {
      this.showToast("今天的挑战次数用完了，明天再来");
      return;
    }
    if (!this.save.formation.some(Boolean)) {
      this.showToast("请至少派出一名英雄");
      return;
    }
    // 开战就扣一次机会，中途退出不能白嫖
    this.save.dboss = { day: st.today, used: st.used + 1, dmg: st.dmg, claimed: st.claimed, best: st.best };
    this.persistSave();
    this.goto({ id: "battle", stageId: 0, dboss: { day: st.today } });
  }
}''')
# boot: analytics session + extensions init
rep('''    na(),
    await ke.ready,
    o.start(r),
    window.addEventListener("pointerdown", () => ze(), { once: !0 }));''','''    na(),
    await ke.ready,
    Ext.boot(o, !n),
    o.start(r),
    window.addEventListener("pointerdown", () => ze(), { once: !0 }));''')
rep('''function fe(e) {
  const t = Mt.find((a) => a.id === e);''','''function fe(e) {
  if (e >= DBOSS_ID_BASE) return currentDailyBoss(ACTIVE_APP.save);
  if (e > TOWER_ID_BASE) return towerStage(e - TOWER_ID_BASE);
  const t = Mt.find((a) => a.id === e);''')
rep('''  startBattle(t) {
    if (!this.save.formation.some(Boolean)) {''','''  startBattle(t) {
    if (t >= DBOSS_ID_BASE) return this.startDboss();
    if (t > TOWER_ID_BASE) return this.startTower(t - TOWER_ID_BASE);
    if (!this.save.formation.some(Boolean)) {''')
rep('''        <button type="button" class="btn ghost" data-action="go-campaign">返回</button>
        <strong>战力 ${s}</strong>''','''        <button type="button" class="btn ghost" data-action="${t >= DBOSS_ID_BASE ? "go-dboss" : t > TOWER_ID_BASE ? "go-tower" : "go-campaign"}">返回</button>
        <strong>战力 ${s}</strong>''')
rep('''  const d = l.createLinearGradient(0, 0, 0, r);
  (d.addColorStop(0, "#31445a"),
    d.addColorStop(1, "#141b24"),
    (l.fillStyle = d),
    l.fillRect(0, 0, o, r));''','''  drawPortraitBackdrop(l, o, r, t, a, n, i);''')
rep('''      pose: { anim: "idle", t: 0.2, time: 1.4 },
    }),
    l.restore());
}''','''      pose: { anim: "idle", t: 0.2, time: 1.4 },
    }),
    l.restore());
  drawPortraitFrame(l, o, r, t, n, i);
}''')
# recruit rates: gem 5-star was 10% (pity 20) — far too generous
rep('  ct = 20,\n  Vt = [0.48, 0.32, 0.14, 0.05, 0.01],\n  Xt = [0.12, 0.22, 0.33, 0.23, 0.1],',
    '  ct = 30,\n  Vt = [0.48, 0.32, 0.14, 0.05, 0.01],\n  Xt = [0.2, 0.27, 0.3, 0.15, 0.08],')
rep('<p>一星 12% · 二星 22% · 三星 33% · 四星 23% · 五星 10%</p>',
    '<p>一星 20% · 二星 27% · 三星 30% · 四星 15% · 五星 8%</p>')
# enemy fine-tune multiplier (pw) + honest power display
rep("        f = _(d, h, W[o.troop], !!o.boss);\n      i.squads.push(",
    "        f = enemyScale(_(d, h, W[o.troop], !!o.boss), o);\n      i.squads.push(")
rep("            { level: l.level, weapon: 0, armor: 0, trinket: 0 },\n            W[l.troop],\n            !!l.boss,\n          );\n          return (\n            (i += X(d)),",
    "            enemyHero(l),\n            W[l.troop],\n            !!l.boss,\n          );\n          return (\n            (i += X(enemyScale(d, l))),")
# daily boss: effective damage tally, result settle arg, HUD, timeout
rep("  ((a.hp -= n), (a.flash = 0.1));", "  ((a.hurt = (a.hurt ?? 0) + Math.min(n, Math.max(0, a.hp))), (a.hp -= n), (a.flash = 0.1));")
rep("      (d = t.settle(a.result, (report ??= battleReport(a, a.time, casts)))),", "      (d = t.settle(a.result, (report ??= battleReport(a, a.time, casts)), a)),")
rep('${t.challenge ? " · 剩余 " + Math.max(0, Math.ceil(t.challenge.timeLimit - a.time)) + " 秒" : ""}',
    '${t.challenge ? " · 剩余 " + Math.max(0, Math.ceil(t.challenge.timeLimit - a.time)) + " 秒" : t.dboss ? " · 剩余 " + Math.max(0, Math.ceil(DBOSS_TIME_LIMIT - a.time)) + " 秒 · 伤害 " + Math.round(dbossLiveDamage(a) * 100) + "%" : ""}')
rep("""          const V = Math.min(0.034, B);
          Tt(a, V);""","""          const V = Math.min(0.034, B);
          Tt(a, V);
          if (t.dboss && !a.result && a.time >= DBOSS_TIME_LIMIT) {
            a.result = "lose";
            a.phase = "end";
            a.timedOut = true;
          }""")
rep('<h2>${k ? "胜利" : "败北"}</h2>','<h2>${t.dboss ? "挑战结束" : k ? "胜利" : "败北"}</h2>')
rep('data-battle="retry">再战</button>','data-battle="retry" ${t.dboss && d && d.left <= 0 ? "disabled" : ""}>再战</button>')

# 领主之名：新档空名字；旧档规范化；战报 / 残局分享带领主名
rep("    lord: \"艾德里安\",\n    gold: 760,", "    lord: \"\",\n    lordNamed: !1,\n    gold: 760,")
rep("  ((e.lord = \"艾德里安\"),\n    (e.gold = 1860),", "  ((e.lord = \"艾德里安\"),\n    (e.lordNamed = !0),\n    (e.gold = 1860),")
rep("    lord: (e.lord || t.lord).slice(0, 8),", "    lord: normalizeLordState(e).lord,\n    lordNamed: normalizeLordState(e).lordNamed,")
rep('<h2>${t.dboss ? "挑战结束" : k ? "胜利" : "败北"}</h2>',
    '<h2>${t.dboss ? "挑战结束" : k ? "胜利" : "败北"}</h2>\n        <p class="result-lord">领主 ${P(displayLord(t.save))}</p>')
rep("    <span>英雄 ${report.heroes}/${report.totalHeroes}</span>",
    "    <span class=\"lord-tag\">领主 ${P(displayLord(ACTIVE_APP && ACTIVE_APP.save))}</span><span>英雄 ${report.heroes}/${report.totalHeroes}</span>")
rep("let message = `《苍岚军纪》每周残局 · ${challenge.key}\\n",
    "let message = `《苍岚军纪》领主${displayLord(ACTIVE_APP && ACTIVE_APP.save)} · 每周残局 · ${challenge.key}\\n")

# ===== 竞技场（异步 PvP）=====
# 敌方英雄用真实外观 + 完整养成数据（arenaHero），其余关卡不受影响
rep("""          style: Ce(o.troop, !!o.boss),
        },
        h = {
          uid: d.id,
          defId: d.id,
          level: o.level,
          weapon: o.boss ? 2 : Math.floor(o.level / 4),
          armor: Math.floor(o.level / 5),
          trinket: 0,
          drill: 0,
          extra: 0,
        },""","""          style: arenaEnemyStyle(o, Ce(o.troop, !!o.boss)),
        },
        h = arenaEnemyHero(o, {
          uid: d.id,
          defId: d.id,
          level: o.level,
          weapon: o.boss ? 2 : Math.floor(o.level / 4),
          armor: Math.floor(o.level / 5),
          trinket: 0,
          drill: 0,
          extra: 0,
        }),""")
rep("            enemyHero(l),\n            W[l.troop],", "            arenaEnemyHero(l, enemyHero(l)),\n            W[l.troop],")
rep("""        t.id === "dboss" ||
        t.id === "daily",""","""        t.id === "dboss" ||
        t.id === "arena" ||
        t.id === "daily",""")
rep("""      case "dboss":
        return this.viewDboss();""","""      case "dboss":
        return this.viewDboss();
      case "arena":
        return this.viewArena();""")
rep("""      const dboss = this.screen.dboss;
      const t = this.root.querySelector("#screen"),
        a = challenge?.stage ?? (dboss""","""      const dboss = this.screen.dboss;
      const arena = this.screen.arena;
      const t = this.root.querySelector("#screen"),
        a = arena ? arena.stage : challenge?.stage ?? (dboss""")
rep("""      Analytics.track(dboss ? "dboss_start\"""","""      arena || Analytics.track(dboss ? "dboss_start\"""")
rep("""        tower,
        dboss,
        showcase: this.screen.showcase,""","""        tower,
        dboss,
        arena,
        showcase: this.screen.showcase,""")
rep("""          const seconds = Math.round((performance.now() - startedAt) / 100) / 10;
          if (dboss) {""","""          const seconds = Math.round((performance.now() - startedAt) / 100) / 10;
          if (arena) return ArenaUI.settle(this, arena, i, battle);
          if (dboss) {""")
rep("""        onAction: (i) => {
          if (dboss) {""","""        onAction: (i) => {
          if (arena) {
            if (i === "formation") this.goto({ id: "formation", stageId: ARENA_ID_BASE });
            else ArenaUI.open(this, i === "retry" ? "opponents" : null);
            return;
          }
          if (dboss) {""")
rep("""function fe(e) {
  if (e >= DBOSS_ID_BASE)""","""function fe(e) {
  if (e >= ARENA_ID_BASE) return ArenaUI.formationStage();
  if (e >= DBOSS_ID_BASE)""")
rep("""  startBattle(t) {
    if (t >= DBOSS_ID_BASE)""","""  startBattle(t) {
    if (t >= ARENA_ID_BASE) return ArenaUI.open(this, "opponents", !0);
    if (t >= DBOSS_ID_BASE)""")
rep('data-action="${t >= DBOSS_ID_BASE ? "go-dboss" :', 'data-action="${t >= ARENA_ID_BASE ? "go-arena" : t >= DBOSS_ID_BASE ? "go-dboss" :')
rep('<button type="button" class="btn seal" data-action="start-battle" data-id="${t}">开战</button>',
    '<button type="button" class="btn seal" data-action="start-battle" data-id="${t}">${t >= ARENA_ID_BASE ? "保存并返回" : "开战"}</button>')
# 结算面板
rep("""      g = t.dboss
        ? "对首领造成的伤害已计入今日累计。\"""","""      g = t.arena
        ? (k ? "敌军防线已被攻破！" : a.timedOut ? "进攻时间已用尽。" : "对方的防守太稳了，调整阵容再来。")
        : t.dboss
        ? "对首领造成的伤害已计入今日累计。\"""")
rep("""      $ =
        t.dboss
          ? dbossLootHtml(d)""","""      $ =
        t.arena
          ? `<div id="arena-result">${ArenaUI.resultHtml(d)}</div>`
          : t.dboss
          ? dbossLootHtml(d)""")
rep('data-battle="retry" ${t.dboss && d && d.left <= 0 ? "disabled" : ""}>再战</button>',
    'data-battle="retry" ${(t.dboss && d && d.left <= 0) || (t.arena && d && d.left <= 0) ? "disabled" : ""}>${t.arena ? "继续挑战" : "再战"}</button>')
rep('data-battle="map">${t.dboss ? "返回首领"', 'data-battle="map">${t.arena ? "返回竞技场" : t.dboss ? "返回首领"')
rep('t.dboss ? " · 剩余 " + Math.max(0, Math.ceil(DBOSS_TIME_LIMIT - a.time)) + " 秒 · 伤害 " + Math.round(dbossLiveDamage(a) * 100) + "%" : ""}',
    't.dboss ? " · 剩余 " + Math.max(0, Math.ceil(DBOSS_TIME_LIMIT - a.time)) + " 秒 · 伤害 " + Math.round(dbossLiveDamage(a) * 100) + "%" : t.arena ? " · 剩余 " + Math.max(0, Math.ceil(ARENA_TIME_LIMIT - a.time)) + " 秒" : ""}')
rep("""          if (t.dboss && !a.result && a.time >= DBOSS_TIME_LIMIT) {""","""          if (((t.dboss && a.time >= DBOSS_TIME_LIMIT) || (t.arena && a.time >= ARENA_TIME_LIMIT)) && !a.result) {""")


# 竞技场结算不显示征程星级
rep("${report?.stars ? `<p class=\"rating-report\">${showBattleStars(report.stars)}",
    "${report?.stars && !t.arena ? `<p class=\"rating-report\">${showBattleStars(report.stars)}")

# 语言：存档里带 lang（云存档会一起带上）
rep("    stats: normalizeStats(),\n  };\n}", "    stats: normalizeStats(),\n    lang: \"\",\n  };\n}")
rep("    stats: normalizeStats(e.stats),\n  };\n}", "    stats: normalizeStats(e.stats),\n    lang: normalizeLang(e.lang),\n  };\n}")

# 分享与邀请：存档字段 + 胜利结算分享按钮
rep("""    newbieGift: !1,
    dboss: normalizeDboss(),
    ach: normalizeAch(),
    stats: normalizeStats(),
    lang: \"\",
  };
}""", """    newbieGift: !1,
    inviteGift: !1,
    inviteClaims: 0,
    dboss: normalizeDboss(),
    ach: normalizeAch(),
    stats: normalizeStats(),
    lang: \"\",
  };
}""")
rep("""    newbieGift: e.newbieGift === true,
    dboss: normalizeDboss(e.dboss),""",
    """    newbieGift: e.newbieGift === true,
    inviteGift: e.inviteGift === true,
    inviteClaims: Math.max(0, Math.min(99, Math.floor(e.inviteClaims || 0))),
    dboss: normalizeDboss(e.dboss),""")
rep("""        <div class="row-btns">
          ${B}
          <button type="button" class="btn ${k || !t.challenge ? "ghost" : "seal"}" data-battle="retry" """,
    """        <div class="row-btns">
          ${B}
          ${k ? '<button type="button" class="btn ghost" data-battle="share">分享战果</button>' : ""}
          <button type="button" class="btn ${k || !t.challenge ? "ghost" : "seal"}" data-battle="retry" """)
rep("""    } else if (g === "copy" && t.challenge && report)
      shareWeeklyReport(t.challenge, report, k);
    else
      (g === "next" ||""",
    """    } else if (g === "copy" && t.challenge && report)
      shareWeeklyReport(t.challenge, report, k);
    else if (g === "share")
      Share.share({ app: typeof ACTIVE_APP !== "undefined" ? ACTIVE_APP : null, kind: "victory", text: Share.victoryText(t.stage && !t.tower && !t.dboss && !t.arena && !t.challenge ? t.stage.id : 0) });
    else
      (g === "next" ||""")

# 首次启动：全新存档直接进第一关战斗（见 modules/onboard.js）
rep("""    Ext.boot(o, !n),
    o.start(r),""", """    Ext.boot(o, !n),
    o.start(Onboard.route(o, r)),""")

# ===== 首战引导 v2（onboard.js）：首战可整体“停住等玩家点”，并且首战不会输 =====
rep("""        hold: this.screen.hold,
        seed: this.screen.seed,""", """        hold: this.screen.hold,
        onboard: this.screen.onboard,
        seed: this.screen.seed,""")
rep("""  let tutorialPending = Boolean(tutorialArcher),
    tutorialReady = false;""", """  let tutorialPending = Boolean(tutorialArcher),
    tutorialReady = false;
  let obHold = !!t.onboard;
  window.__obBattle = t.onboard
    ? { hold(v) { obHold = !!v; }, held: () => obHold, phase: () => a.phase, time: () => a.time, result: () => a.result, speed: () => o }
    : null;""")
rep("""    if (((I = p), !s && !t.freeze)) {""", """    if (((I = p), !s && !t.freeze && !obHold)) {""")
rep("""      updateTutorial();
      (h > 0 &&""", """      updateTutorial();
      t.onboard && !a.result &&
        a.squads.forEach((q) => {
          q.side === "player" && q.alive && q.maxHp && q.hp < q.maxHp * 0.5 && (q.hp = q.maxHp * 0.5);
        });
      (h > 0 &&""")
open(p,'w').write(s)
print('core patched')
