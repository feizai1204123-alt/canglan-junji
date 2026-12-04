// ===== 扩展入口：启动、每次重绘后、新增按钮 =====
const Install = {
  KEY: "canglan-install-hint-v1",
  deferred: null,
  shown: false,
  ua() {
    return typeof navigator === "undefined" ? "" : navigator.userAgent;
  },
  isIOS() {
    return /iPhone|iPad|iPod/.test(this.ua()) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  },
  isSafari() {
    return /Safari/.test(this.ua()) && !/CriOS|FxiOS|EdgiOS|OPiOS|MicroMessenger|QQ\/|baidu/i.test(this.ua());
  },
  standalone() {
    try {
      return !!(navigator.standalone || matchMedia("(display-mode: standalone)").matches || matchMedia("(display-mode: fullscreen)").matches);
    } catch {
      return false;
    }
  },
  dismissed() {
    try {
      return !!localStorage.getItem(this.KEY);
    } catch {
      return false;
    }
  },
  dismiss() {
    try {
      localStorage.setItem(this.KEY, String(Date.now()));
    } catch {}
  },
  hintHtml() {
    if (this.standalone() || this.dismissed()) return "";
    if (this.isIOS()) {
      const text = this.isSafari()
        ? "想全屏玩、不被地址栏挡住？点 Safari 底部的「分享」→「添加到主屏幕」"
        : "想全屏玩？请先用 Safari 打开本页，再点「分享」→「添加到主屏幕」";
      return `<div class="install-hint" role="note"><p>📲 ${text}</p><button type="button" class="linkish" data-action="install-dismiss">知道了</button></div>`;
    }
    if (this.deferred) return `<div class="install-hint" role="note"><p>📲 可以安装到桌面，像 App 一样全屏玩。</p><button type="button" class="btn gold tiny-btn" data-action="install-now">安装</button><button type="button" class="linkish" data-action="install-dismiss">不用了</button></div>`;
    return "";
  },
};
const Ext = {
  boot(app, persist) {
    ACTIVE_APP = app;
    Analytics.start(persist);
    window.addEventListener("beforeinstallprompt", (ev) => {
      ev.preventDefault();
      Install.deferred = ev;
      if (app.screen?.id === "menu") app.render();
    });
    window.addEventListener("appinstalled", () => {
      Install.deferred = null;
      Analytics.track("pwa_installed", {});
    });
    // 写回一次，旧存档的新增字段（引导、宝箱、试炼塔、设置）立即落盘。
    if (persist) app.persistSave();
    Sound.configure(app.save.settings);
    Sound.setMuted(app.save.muted);
    app.chapter = null;
    // 语言：存档里的语言优先（云恢复）；从没选过 → 按浏览器语言自动选定，再取名
    if (Lang.sync(app)) return;
    if (!Lang.chosen()) {
      if (Lang.choose(app, Lang.suggest(), "auto", { auto: true })) return;
      if (needsLordName(app.save) && !Onboard.owns(app.save, persist)) LordName.show(app);
    } else if (needsLordName(app.save) && !Onboard.owns(app.save, persist)) LordName.show(app);
    Tutorial.init(app);
    Feedback.retry();
    if (typeof Share !== "undefined") Share.onBoot(app, persist);
  },
  afterRender(app) {
    try { window.__canglanScreen = app.screen && app.screen.id; } catch {}
    if (typeof window.__canglanFlushUpdate === "function") window.__canglanFlushUpdate();
    Sound.music.set(app.screen.id === "battle" ? "battle" : "menu");
    Scene.bind(app.root.querySelector(".menu.home"));
    setTimeout(() => Tutorial.sync(), 0);
    setTimeout(() => Achv.scan(app), 400);
    if (app.screen.id === "menu" && !Install.shown && document.querySelector(".install-hint")) {
      Install.shown = true;
      Analytics.track("install_hint_shown", { ios: Install.isIOS(), safari: Install.isSafari() });
    }
  },
  handleAction(app, n, el) {
    const id = el.dataset.id;
    switch (n) {
      case "share-game":
        Share.share({ app, kind: "home" });
        return true;
      case "open-settings":
        Settings.open(app);
        return true;
      case "open-feedback":
        Feedback.open(app);
        return true;
      case "go-dboss":
        app.goto({ id: "dboss" });
        return true;
      case "go-ach":
        app.goto({ id: "ach" });
        return true;
      case "dboss-start":
        app.startDboss();
        return true;
      case "dboss-formation":
        app.goto({ id: "formation", stageId: DBOSS_ID_BASE });
        return true;
      case "ach-claim": {
        const r = Achv.claim(app.save, id);
        if (!r) return true;
        app.persistSave();
        Sound.sfx.chest();
        Analytics.track("achievement_claim", { id: r.id, gold: r.gold, gems: r.gems });
        Achv.popup(`领取「${r.name}」：${nt(r)}`);
        app.render();
        return true;
      }
      case "ach-claim-all": {
        const list = Achv.claimAll(app.save);
        if (!list.length) return true;
        app.persistSave();
        Sound.sfx.chest();
        for (const r of list) Analytics.track("achievement_claim", { id: r.id, gold: r.gold, gems: r.gems });
        Achv.popup(`领取 ${list.length} 项成就：${nt({ gold: list.reduce((a, r) => a + r.gold, 0), gems: list.reduce((a, r) => a + r.gems, 0) })}`);
        app.render();
        return true;
      }
      case "install-dismiss":
        Install.dismiss();
        Analytics.track("install_hint_dismiss", {});
        app.render();
        return true;
      case "install-now":
        if (Install.deferred) {
          Install.deferred.prompt();
          Install.deferred.userChoice?.then((c) => Analytics.track("install_prompt", { outcome: c?.outcome }));
          Install.deferred = null;
          app.render();
        }
        return true;
      case "title-tap":
        DebugPanel.tap(app);
        return true;
      case "newbie-gift":
        Tutorial.openGift(app);
        return true;
      case "go-tower":
        app.goto({ id: "tower" });
        return true;
      case "tower-start":
        app.startTower(towerStatus(app.save).next);
        return true;
      case "tower-formation":
        app.goto({ id: "formation", stageId: TOWER_ID_BASE + towerStatus(app.save).next });
        return true;
      case "tower-claim": {
        const reward = claimTowerDaily(app.save);
        if (!reward) {
          app.showToast("今天的奖励已领取，或还没有攻下第 1 层");
          return true;
        }
        app.persistSave();
        Sound.sfx.chest();
        Analytics.track("tower_claim", { floor: towerStatus(app.save).dayBest, ...reward });
        app.showToast(`领取塔顶奖励：${nt(reward)}`);
        return true;
      }
      case "chapter": {
        const c = CHAPTERS.find((entry) => entry.id === Number(id));
        if (!c) return true;
        if (!$e(app.save, c.from)) {
          app.showToast(`通过第 ${c.from - 1} 关后解锁${c.short}`);
          return true;
        }
        app.chapter = c.id;
        app.sheet = null;
        app.render();
        return true;
      }
      case "chest": {
        const [chapterId, tier] = String(id).split("-").map(Number);
        const reward = claimChest(app.save, chapterId, tier);
        if (!reward) {
          const claimed = app.save.chests?.[chestKey(chapterId, tier)];
          app.showToast(claimed ? "这个宝箱已经开过了" : `本章累计 ${CHEST_TIERS[tier]?.need ?? "?"} 星可开启`);
          return true;
        }
        app.persistSave();
        Sound.sfx.chest();
        Analytics.track("chest_open", { chapter: chapterId, tier, ...reward });
        app.showToast(`宝箱开启：${nt(reward)}`);
        return true;
      }
      case "stage":
        app.chapter = chapterOf(Number(id)).id;
        return false;
      case "go-campaign":
        app.chapter = null;
        return false;
      case "daily-claim-signin":
        Analytics.track("daily_sign", { count: dailyStatus(app.save).signCount + 1 });
        return false;
      case "daily-claim-order":
        Analytics.track("daily_order", {});
        return false;
    }
    return false;
  },
};
