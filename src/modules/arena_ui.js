// ===== 竞技场界面（共用 theme.css 的金框 / 羊皮纸风格，样式在 arena.css） =====
const ArenaUI = (() => {
  const S = { tab: "opponents", loading: false, error: "", status: null, opponents: null, oppLoading: false, log: null, board: null, busy: false, lastStage: null };
  const app = () => ACTIVE_APP;
  const rerender = () => app() && app().screen.id === "arena" && app().render();
  const toast = (t) => app() && app().showToast(t);
  function errMsg(e) {
    return (e && e.message) || "竞技场出错了";
  }
  async function open(a, tab, syncDefense) {
    if (tab) S.tab = tab;
    a.goto({ id: "arena" });
    if (!arenaUnlocked(a.save)) return;
    Analytics.track("arena_open", { tab: S.tab, cached: !!Arena.cached() });
    S.loading = !S.status;
    S.error = "";
    rerender();
    try {
      S.status = await Arena.enter(lordNameOf(a.save));
      if (!S.status.me.hasDefense || syncDefense) {
        S.status = await Arena.setDefense(a.save);
        if (syncDefense) toast("防守阵容已更新");
      }
      S.loading = false;
      rerender();
      await loadTab(true);
    } catch (e) {
      S.loading = false;
      S.error = errMsg(e);
      rerender();
    }
  }
  async function loadTab(force) {
    try {
      if (S.tab === "opponents" && (force || !S.opponents)) {
        S.oppLoading = true;
        rerender();
        S.opponents = await Arena.opponents();
      } else if (S.tab === "log" && (force || !S.log)) {
        S.log = await Arena.log();
        if (S.status) S.status.unreadDefenses = 0;
      } else if (S.tab === "board" && (force || !S.board)) {
        S.board = await Arena.leaderboard();
      }
    } catch (e) {
      toast(errMsg(e));
    } finally {
      S.oppLoading = false;
      rerender();
    }
  }
  async function attack(a, id) {
    if (S.busy) return;
    const opp = (S.opponents || []).find((o) => o.id === id);
    if (!opp) return;
    if (!a.save.formation.some(Boolean)) return toast("请至少派出一名英雄");
    S.busy = true;
    rerender();
    try {
      const r = await Arena.attackStart(a.save, id);
      const stage = arenaStage(r.opponent);
      S.lastStage = stage;
      if (S.status) S.status.attacks = { ...S.status.attacks, left: r.attacksLeft, used: ARENA_ATTACKS - r.attacksLeft };
      S.opponents = null; // 打完换一批
      a.persistSave();
      a.goto({ id: "battle", stageId: 0, arena: { token: r.token, stage, left: r.attacksLeft, preview: r.preview, opp: r.opponent } });
    } catch (e) {
      toast(errMsg(e));
      if (e.code === "no_attacks" || e.code === "bad_opponent") loadTab(true);
    } finally {
      S.busy = false;
    }
  }
  // 战斗结束：先返回“结算中”，网络回来后原地刷新结果面板
  function settle(a, arena, result, battle) {
    const d = { arena: true, win: result === "win", pending: true, left: arena.left, preview: arena.preview };
    const paint = () => {
      const el = document.getElementById("arena-result");
      if (el) el.innerHTML = resultHtml(d);
      const retry = document.querySelector('[data-battle="retry"]');
      if (retry) retry.disabled = d.left <= 0;
    };
    Arena.attackFinish(arena.token, d.win, battle?.time ?? 0)
      .then((r) => {
        d.pending = false;
        d.res = r;
        if (r.status_full) {
          S.status = r.status_full;
          d.left = r.status_full.attacks.left;
        }
        if (r.status === "done" && r.tier !== r.tierBefore && r.delta > 0) Sound.sfx.chest();
        else if (r.delta > 0) Sound.sfx.gold();
        paint();
      })
      .catch((e) => {
        d.pending = false;
        d.error = e.code === "network" ? "网络不太好，战果已保存在本机，下次进入竞技场时自动提交。" : errMsg(e);
        paint();
      });
    return d;
  }
  function resultHtml(d) {
    if (!d) return "";
    if (d.pending) return `<p class="arena-res pending">正在结算积分…</p>`;
    if (d.error) return `<p class="arena-res bad">${P(d.error)}</p>`;
    const r = d.res;
    if (r.status === "rejected") return `<p class="arena-res bad">这场战果没有通过校验，不计积分。</p><p class="note">今日剩余挑战 ${d.left} 次</p>`;
    const up = r.delta > 0;
    const tierLine = r.tier !== r.tierBefore ? `<p class="arena-tierup ${up ? "up" : "down"}">${up ? "晋升" : "降至"}「${r.tier}」段位！</p>` : "";
    return `<div class="loot arena-loot"><span class="${up ? "up" : "down"}">积分 ${up ? "+" : ""}${r.delta}</span><span>${tierBadge(r.rating)} ${r.rating}</span><em>竞技场</em></div>${tierLine}<p class="note">今日剩余挑战 ${d.left} 次</p>`;
  }
  function formationStage() {
    return (
      S.lastStage || { id: ARENA_ID_BASE, name: "竞技场防守阵容", desc: "", theme: "field", gold: 0, gems: 0, replayGold: 0, replayGems: 0, enemies: [] }
    );
  }
  async function claim(a, kind) {
    if (S.busy) return;
    S.busy = true;
    try {
      const r = kind === "season" ? await Arena.claimSeason(a.save) : await Arena.claimDaily(a.save);
      S.status = r.status || S.status;
      a.persistSave();
      Sound.sfx.chest();
      Achv.popup(`${kind === "season" ? "赛季奖励" : "每日段位奖励"}：${nt(r.reward)}`);
    } catch (e) {
      toast(errMsg(e));
    } finally {
      S.busy = false;
      rerender();
    }
  }
  async function syncDefense(a) {
    if (S.busy) return;
    S.busy = true;
    try {
      S.status = await Arena.setDefense(a.save);
      toast("防守阵容已更新为当前出战阵容");
    } catch (e) {
      toast(errMsg(e));
    } finally {
      S.busy = false;
      rerender();
    }
  }
  function handle(a, n, el) {
    switch (n) {
      case "go-arena":
        open(a, null);
        return true;
      case "arena-tab":
        S.tab = el.dataset.id;
        rerender();
        loadTab(S.tab === "log");
        return true;
      case "arena-refresh":
        loadTab(true);
        return true;
      case "arena-attack":
        attack(a, el.dataset.id);
        return true;
      case "arena-defense":
        syncDefense(a);
        return true;
      case "arena-formation":
        a.goto({ id: "formation", stageId: ARENA_ID_BASE });
        return true;
      case "arena-claim":
        claim(a, el.dataset.id);
        return true;
      case "arena-retry":
        open(a, null);
        return true;
    }
    return false;
  }
  return { S, open, settle, resultHtml, formationStage, handle };
})();

const TIER_ICON = (color) =>
  `<svg class="tier-ico" viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3l11 4v8c0 7-5 12-11 14C10 27 5 22 5 15V7z" fill="${color}" stroke="#1a140c" stroke-width="1.6"/><path d="M16 8l2.4 5 5.4.6-4 3.7 1.1 5.3L16 20l-4.9 2.6 1.1-5.3-4-3.7 5.4-.6z" fill="#fff8" /></svg>`;
function tierBadge(rating) {
  const t = arenaTier(rating);
  return `<span class="tier-chip" style="--tc:${t.color}">${TIER_ICON(t.color)}${t.name}</span>`;
}
function arenaMinis(lineup, size = 34) {
  const list = (lineup || []).slice().sort((a, b) => a.slot - b.slot);
  return `<div class="arena-minis">${list
    .map((x) => {
      const def = C(x.defId);
      if (!def) return "";
      return `<span class="mini" style="--mw:${size}px;--mh:${Math.round(size * 1.2)}px" title="${P(def.name)} Lv.${x.level}"><canvas class="portrait r${def.stars}" data-def="${def.id}" data-w="${size}" data-h="${Math.round(size * 1.2)}"></canvas><i>${x.level}</i></span>`;
    })
    .join("")}</div>`;
}

Oa.prototype.viewArena = function () {
  const S = ArenaUI.S;
  const head = `<div class="section-head">${modeTabs("arena")}<p>挑战其他领主的防守阵容 · 每天 ${ARENA_ATTACKS} 次 · 每周一 0 点（北京时间）结算赛季</p></div>`;
  if (!arenaUnlocked(this.save)) {
    return `<section class="arena-screen">${head}<div class="arena-body"><div class="arena-main locked"><h3>竞技场尚未开放</h3><p>通过第 ${ARENA_UNLOCK} 关后，就能和其他领主的军队一较高下。</p><button type="button" class="btn seal" data-action="go-campaign">去征程</button></div></div></section>`;
  }
  if (!S.status) {
    const inner = S.error
      ? `<h3>连不上竞技场</h3><p>${P(S.error)}</p><button type="button" class="btn seal" data-action="arena-retry">重试</button>`
      : `<div class="arena-spin" aria-hidden="true"></div><p>正在进入竞技场…</p>`;
    return `<section class="arena-screen">${head}<div class="arena-body"><div class="arena-main locked">${inner}</div></div></section>`;
  }
  const st = S.status;
  const me = st.me;
  const tier = arenaTier(me.rating);
  const next = arenaNextTier(me.rating);
  const lo = tier.min;
  const pct = next ? Math.max(4, Math.min(100, ((me.rating - lo) / (next.min - lo)) * 100)) : 100;
  const myPower = formationPower(this.save);
  const outOfSync = me.hasDefense && myPower !== me.power;
  const pips = Array.from({ length: st.attacks.max }, (_v, i) => `<i class="pip ${i < st.attacks.left ? "on" : ""}"></i>`).join("");
  const daily = st.daily;
  const dailyBtn = daily.claimed
    ? `<button type="button" class="btn ghost tiny-btn" disabled>今日已领</button>`
    : `<button type="button" class="btn ${daily.claimable ? "gold" : "ghost"} tiny-btn" data-action="arena-claim" data-id="daily" ${daily.claimable ? "" : "disabled"}>${daily.claimable ? "领取" : "先挑战 1 次"}</button>`;
  const ls = st.lastSeason;
  const seasonRow =
    ls && ls.claimable
      ? `<div class="arena-row hot"><span>上赛季第 ${ls.rank} 名 · ${nt(ls.reward)}</span><button type="button" class="btn gold tiny-btn" data-action="arena-claim" data-id="season">领取</button></div>`
      : "";
  const card = `<aside class="arena-card">
      <div class="arena-me">
        <div class="arena-emblem" style="--tc:${tier.color}">${TIER_ICON(tier.color)}</div>
        <div class="arena-me-info">
          <b>${P(me.name)}</b>
          <span class="arena-tier" style="color:${tier.color}">${tier.name} · ${me.rating} 分</span>
          <small>${me.rank ? `本周第 ${me.rank} 名` : "暂未上榜"} · 最高 ${me.peak}</small>
        </div>
      </div>
      <div class="arena-prog" aria-label="段位进度"><i style="width:${pct}%"></i><small>${next ? `距「${next.name}」还差 ${next.need} 分` : "已是最高段位"}</small></div>
      <div class="arena-row"><span>今日挑战</span><span class="pips">${pips}</span><b>${st.attacks.left}/${st.attacks.max}</b></div>
      <div class="arena-row"><span>进攻 ${me.wins} 胜 ${me.losses} 负 · 防守 ${me.defWins} 胜 ${me.defLosses} 负</span></div>
      <div class="arena-def">
        <div class="arena-def-head"><span>防守阵容 · 战力 ${me.power}</span>${outOfSync ? '<em>与当前阵容不同</em>' : ""}</div>
        ${arenaMinis(me.lineup, 30)}
        <div class="row-btns">
          <button type="button" class="btn ${outOfSync ? "gold" : "ghost"} tiny-btn" data-action="arena-defense">${outOfSync ? "同步当前阵容" : "设为当前阵容"}</button>
          <button type="button" class="btn ghost tiny-btn" data-action="arena-formation">调整阵容</button>
        </div>
      </div>
      <div class="arena-row"><span>每日段位奖励 · ${nt(daily.reward)}</span>${dailyBtn}</div>
      ${seasonRow}
      <div class="arena-row muted"><span>本赛季剩余 ${arenaSeasonLeft(st.season.endsAt)}</span></div>
    </aside>`;
  const unread = st.unreadDefenses || 0;
  const tab = (id, label) => `<button type="button" class="${S.tab === id ? "on" : ""}" data-action="arena-tab" data-id="${id}" aria-pressed="${S.tab === id}">${label}</button>`;
  const tabs = `<div class="arena-tabs mode-tabs">${tab("opponents", "挑战对手")}${tab("log", `战报${unread ? ` <small class="tab-badge">${unread}</small>` : ""}`)}${tab("board", "排行榜")}</div>`;
  let body = "";
  if (S.tab === "opponents") {
    const list = S.opponents;
    if (!list || S.oppLoading) body = `<div class="arena-empty"><div class="arena-spin"></div><p>正在寻找对手…</p></div>`;
    else if (!list.length) body = `<div class="arena-empty"><p>暂时没有合适的对手</p></div>`;
    else
      body = list
        .map((o) => {
          const diff = o.power - myPower;
          const hint = diff > myPower * 0.15 ? ["hard", "强敌"] : diff < -myPower * 0.15 ? ["easy", "可胜"] : ["even", "势均"];
          return `<article class="arena-opp">
            <div class="arena-opp-info">
              <b>${P(botName(o.name))}${o.bot ? '<small class="bot-tag">守军</small>' : ""}</b>
              <span>${tierBadge(o.rating)} ${o.rating} 分</span>
              <span class="pw ${hint[0]}">战力 ${o.power} · ${hint[1]}</span>
            </div>
            ${arenaMinis(o.lineup, 30)}
            <button type="button" class="btn seal" data-action="arena-attack" data-id="${o.id}" ${st.attacks.left > 0 && !S.busy ? "" : "disabled"}>挑战</button>
          </article>`;
        })
        .join("") + `<div class="arena-foot"><button type="button" class="btn ghost tiny-btn" data-action="arena-refresh">换一批对手</button><small>你的出战战力 ${myPower} · 胜利得分更多的是强敌</small></div>`;
  } else if (S.tab === "log") {
    const list = S.log;
    if (!list) body = `<div class="arena-empty"><div class="arena-spin"></div></div>`;
    else if (!list.length) body = `<div class="arena-empty"><p>还没有战报。去挑战一位领主吧！</p></div>`;
    else
      body = `<ul class="arena-log">${list
        .map(
          (x) => `<li class="${x.win ? "win" : "lose"} ${x.new ? "new" : ""}">
            <span class="kind">${x.role === "attack" ? "进攻" : "防守"}</span>
            <span class="who"><b>${P(botName(x.opponent))}</b><small>${x.opponentTier} · 战力 ${x.opponentPower}</small></span>
            <span class="res">${x.status === "rejected" ? "无效" : x.win ? "胜" : "负"}</span>
            <span class="delta">${x.delta > 0 ? "+" : ""}${x.delta}</span>
            <small class="ago">${arenaTimeAgo(x.at)}</small>
          </li>`,
        )
        .join("")}</ul>`;
  } else {
    const b = S.board;
    if (!b) body = `<div class="arena-empty"><div class="arena-spin"></div></div>`;
    else if (!b.rows.length) body = `<div class="arena-empty"><p>本周还没有领主上榜，第一个就是你！</p></div>`;
    else
      body = `<ol class="arena-board">${b.rows
        .map(
          (r) => `<li class="${r.id === me.id ? "me" : ""} ${r.rank <= 3 ? "top" + r.rank : ""}">
            <span class="rk">${r.rank}</span><b>${P(r.name)}</b>${tierBadge(r.rating)}<span class="rt">${r.rating}</span><small>战力 ${r.power}</small>
          </li>`,
        )
        .join("")}</ol><p class="note">前 100 名每周发放赛季奖励（第 1 名 300 宝石）</p>`;
  }
  return `<section class="arena-screen">${head}
    <div class="arena-body">
      ${card}
      <div class="arena-main">${tabs}<div class="arena-list">${body}</div></div>
    </div>
  </section>`;
};

// 首页 / 页签入口状态（用上次缓存，不额外联网）
function arenaHomeInfo(save) {
  if (!arenaUnlocked(save)) return { badge: "", sub: `第 ${ARENA_UNLOCK} 关` };
  const st = Arena.cached();
  if (!st?.me) return { badge: "新", sub: "" };
  const badge = st.daily?.claimable ? "领" : st.unreadDefenses ? String(st.unreadDefenses) : "";
  return { badge, sub: `${arenaTier(st.me.rating).name} ${st.me.rating}` };
}

// 挂到扩展入口（ext.js 之后加载）
{
  const base = Ext.handleAction;
  Ext.handleAction = function (a, n, el) {
    if (ArenaUI.handle(a, n, el)) return true;
    return base.call(this, a, n, el);
  };
}
