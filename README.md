# 苍岚军纪 · 试玩版 (playtest-2026.11.28)

单文件网页游戏。`release/index.html` 就是完整的游戏，加上 `release/assets/manifest.json` 一起放到任意静态托管上即可。

## 目录
- `src/game.orig.js`：原 Codex+手机适配版 build 的反压缩副本（原始源码已经找不到了）
- `patch_core.py`：对 game.orig.js 做带断言的替换 → 生成 `src/game.js`（不要手改 game.js）
- `src/modules/*.js`：新增系统（按 `order.json` 的顺序拼进同一个模块作用域）
- `src/playtest.css`、`src/style.css`、`src/shell.html`
- `build.mjs`：`python3 patch_core.py && node build.mjs`（`--nominify` 出未压缩版）→ `release/`
- `flow.py` / `flow2.py` / `smoke.py`：Playwright 回归测试；`sim.mjs`：数值模拟

## 配置
可以改 `src/modules/config.js`，也可以在页面里加 `window.CANGLAN_CONFIG = { analyticsEndpoint, feedbackEndpoint, feedbackGroupText, feedbackQrUrl }`。
任何一个值留空都表示关闭对应功能：埋点只存在本地；反馈存在本地，并提供"复制反馈"按钮。

## 存档
存档 key 是 `canglan-junji-save-v1`（v4），新增的字段有：
- `stageStars{1..30}`
- `chests{"c1-10":true}`
- `tower{day,best,todayBest,claimedDay}`
- `settings{muted,master,sfx,bgm}`
- `tutorial{done,step,heroUid}`
- `newbieGift`
- `dboss{day,used,dmg,best,claimed[]}`：每日首领当天的次数 / 累计伤害 / 已领档位
- `ach{claimed{},seen{}}`：成就已领取 / 已提示
- `lordNamed`：是否已确认领主之名（旧档若还是默认「艾德里安」或空名字，下次打开会提示一次，不会重开引导）
- `stats{recruits,wins,levelUps,trains,dbossRuns,dbossKills,dbossBest}`：成就计数

老存档会自动迁移：已经有进度的玩家会跳过新手引导，但新手十连仍然可以领取。

## 招募概率
酒馆只有单抽，没有常规十连。新手十连是引导结束时的一次赠礼（存档里 `newbieGift` 标记是否已领，已领取的不会改动已有英雄）。

| 池 | 1★ | 2★ | 3★ | 4★ | 5★ | 五星硬保底 |
|---|---|---|---|---|---|---|
| 金币招募（400 金币） | 48% | 32% | 14% | 5% | 1% | 50 次 |
| 宝石招募（80 宝石） | 20% | 27% | 30% | 15% | 8% | 30 次 |

新手十连按宝石概率抽 10 次，然后修正为**恰好 1 个五星**、**至少 1 个四星**；多出来的五星会按 1–4 星权重重抽，不会出现第二张五星。

宝石池现为 8% 五星、保底 30（方便后续用宝石做付费点）。新手十连仍然恰好 1 个五星，避免一次送出多张五星。

## 领主之名
第一次打开会先进入「请留下你的领主之名」；2–8 个字，中文 / 英文 / 数字，可点骰子随机取一个苍岚风的名字。名字写在存档里，出现在首页顶栏、战斗结算和每周残局战报，设置里可以更名。

## 每日首领 / 成就
- **每日首领**（主菜单 → 每日首领，或试炼页签）：每天 7 个首领轮换（按日期取模），每天 3 次挑战，每次 60 秒；首领血量很厚，**按累计伤害百分比发奖励**（25% / 60% / 100% / 160% 四档，金币 + 宝石，金币随通关进度放大）。次数在开战时扣除。次日 0 点（本地时间）重置。
- **成就**（主菜单 → 成就）：25 个，分 征程 / 英雄 / 养成 / 挑战 / 日常 五组，奖励金币或宝石；主菜单按钮和顶部 🏅 上有可领取数量的红点。
- 没有任何挂机 / 离线收益。

## PWA（添加到主屏幕、离线可玩）
- `manifest.webmanifest`（横屏、standalone，全屏优先）、`icons/`（192 / 512 / maskable / apple-touch-icon，由 `gen_icons.py` 生成）、`sw.js`（缓存优先，缓存名带构建哈希，页面一变就自动换新）。
- 所有路径都是相对路径，放在 GitHub Pages 的 `/<repo>/` 子路径下也能用；跨域请求（Supabase 统计 / 反馈）不会被 Service Worker 缓存或拦截。
- iOS Safari 没有安装弹窗：游戏里会在主菜单提示“分享 → 添加到主屏幕”（可关闭，已作为独立应用运行时不显示）。

## 数值工具
`node sim_progress.mjs <种子数> <normal|casual> [--json=out.json]` 模拟 60 天的养成与推图（含每日签到 / 订单 / 招募 / 宝箱 / 爬塔 / 每日首领 / 成就），输出每关首战胜率、卡关天数和战力比；`--calibrate` 迭代求每关的 `STAGE_TUNE`（`content.js`）和 `TOWER_TUNE`（`tower.js`）；`--dboss` 模拟每日首领的伤害占比。玩家按 0.9 的保守系数计。`SIM_BUNDLE=...` 可以对旧版 bundle 跑同样的模拟。结果保存在 `balance/`。

### 数值校准结果（2026-11-28 精修）
模拟玩家按 0.9 系数计（比最优操作弱 10%），60 天，6 个随机种子。第 1–3 关是教学关不调。
| 指标（第 4–30 关均值） | 精修前 | 精修后 |
|---|---|---|
| 队伍 / 敌军战力比 | 1.90 | 1.40 |
| 首战胜率 | 93% | 65%（首领关更低） |
| 通关第 30 关的天数（普通玩家，逐个种子） | 10, 3, 3, 3 | 17, 12, 10, 7, 10, 8 |
| 第 1 天推到第几关 | 12 | 5 |
| 休闲玩家（每天 8 战，做养成）通关第 30 关 | 16, 5, 4, 4 天 | 18, 13, 9, 14 天 |
只升级 + 装备、完全不做操练 / 扩编的玩家，精修前停在第 25 关附近、通不了关，精修后停在第 17 关附近；这类玩家会更早停下来，需要靠操练 / 扩编（练兵营）变强。
每日首领的单次伤害（普通进度）：第 3 天约 16%，第 7 天约 43%，第 14 天以后约 67–69%，一天 3 次累计 200%+（可以拿满四档）。
调整方式：`content.js` 的 `STAGE_TUNE = {关卡: [敌军等级偏移, 战力倍率]}`、`tower.js` 的 `TOWER_TUNE`、`dboss.js` 的 `DBOSS_HP_MULT`。校准流程：`--calibrate`（按进度表）→ `--refine`（自由推进的闭环微调）→ `--final`（终关）；`apply_tune.py` 把结果写回源码。

## 调试面板
在主菜单连点标题 5 次（2.5 秒内）可以打开。里面能看到会话数和时长、引导漏斗、关卡胜负、招募统计和反馈，可以导出 JSON 或清空数据。

## 埋点事件格式
数据存在 localStorage `canglan-analytics-v1` 里：
`{ v, installId, firstOpen, sessions, totalSeconds, activeDays[], events[], sentUpTo, seq }`
最多保留最近 1500 条事件。

每条事件的结构：
`{ n: 序号, e: 事件名, t: 毫秒时间戳, s: 会话序号, d: {...} }`

设置了 ANALYTICS_ENDPOINT 时会 POST 上报：
`{ app:"canglan-junji", build, installId, sentAt, events:[...最多50条] }`
- 记录事件后约 20 秒批量发送；
- 每 15 秒有一次心跳，用来累计会话时长；
- 页面隐藏或关闭时用 sendBeacon 发送；
- 发送失败的事件会留在本地，下次再发（以 sentUpTo 为准）。

| 事件 | d 字段 |
|---|---|
| first_open | build, ua, w, h |
| daily_login | day, dayN（从首次打开算起的第几天，从 0 开始） |
| return_day | dayN（dayN > 0 时触发） |
| session_start | session, dayN, w, h, standalone / resumed |
| session_end | seconds, reason |
| tutorial_step | step, seconds |
| tutorial_complete | seconds |
| tutorial_skip | step |
| tutorial_restart | — |
| stage_start | stage |
| stage_win / stage_lose | stage, stars, seconds |
| tower_start | floor |
| tower_win / tower_lose | floor, seconds |
| tower_claim | floor, gold, gems |
| weekly_start / weekly_end | result, stars, seconds（weekly_end） |
| recruit | source(gold / gem / newbie10), stars, hero, dup |
| train | kind, hero, extra, drill |
| level_up | hero, level |
| chest_open | chapter, tier, gold, gems |
| settings | muted, master, sfx, bgm |
| feedback_open | screen |
| feedback_submit | category, length, hasContact |
| daily_sign | count |
| daily_order | — |
| dboss_start | boss, level, attempt |
| dboss_end | boss, pct（本次占首领血量 %）, total（今日累计 %）, gold, gems, killed, seconds |
| achievement_unlock | id |
| achievement_claim | id, gold, gems |
| install_hint_shown | ios, safari（iOS Safari“添加到主屏幕”提示出现） |
| install_hint_dismiss | — |
| install_prompt | outcome（Android/Chrome 原生安装弹窗结果） |
| pwa_installed | — |
| lord_name_shown | —（开场「留下领主之名」出现） |
| lord_name_set | length（字数，不含名字本身）, random_used |

## 反馈
反馈存在 localStorage `canglan-feedback-v1` 里（每条带 id、at、category、text、contact，以及当时的界面、进度和屏幕信息）。
设置了 FEEDBACK_ENDPOINT 时会 POST `{ app:"canglan-junji", ...entry }`。没发出去的反馈，下次打开游戏时会自动重试，每次最多 5 条。
FEEDBACK_GROUP_TEXT / FEEDBACK_QR_URL 不为空时，会在反馈页显示玩家群文字和二维码。

## 后台与部署（Supabase + GitHub Pages）
- 永久网址 https://feizai1204123-alt.github.io/canglan-junji/ ，仓库 https://github.com/feizai1204123-alt/canglan-junji
- `./deploy.sh` 一键构建并发布；详细见 `DEPLOY.md`。
- 统计与反馈默认发往 Supabase（`src/modules/config.js`，表 `canglan_events` / `canglan_feedback`，匿名只写不可读）。
- 看数据：Supabase 后台 SQL Editor 运行 `supabase/queries.sql`（DAU、关卡漏斗、D1 留存、引导完成率、反馈列表）。

## 竞技场（异步 PvP）
- 入口：首页图标「竞技场」、试炼页签第三项。通过第 6 关开放（`ARENA_UNLOCK`）。
- 代码：`src/modules/arena.js`（网络 / 身份 / 阵容快照 / 关卡生成）、`src/modules/arena_ui.js`（界面 + 动作）、`src/arena.css`；核心改动在 `patch_core.py` 末尾「竞技场」一节（敌方用真实英雄外观与养成、结算面板、120 秒限时）。
- 身份：Analytics 的 installId + 本机随机密钥（localStorage `canglan-arena-v1`，服务端只存 sha256）。清掉浏览器数据 = 新的竞技场身份。
- 规则：初始 1000 分；段位 青铜 <1100 / 白银 <1300 / 黄金 <1500 / 铂金 <1700 / 王者；Elo K=32（输了最多扣 24），防守方按一半变动，机器人不变分。每天 5 次（北京时间 0 点重置），开战即扣次数；未提交结果 15 分钟后或再开新战时按败北结算。每日段位奖励需当天挑战 1 次。赛季 = 北京时间自然周，周一懒结算：积分向 1000 回落一半，上赛季名次奖励（前 100 名分档）领取一次。
- 后台：`supabase/arena.sql`（幂等，可重复执行）、`supabase/arena_bots.sql`（30 个机器人，`gen_bots.py` 生成）、`supabase/arena_test.py`（40+ 项接口测试）、`arena_flow.py`（界面回归，三种横屏尺寸）。
- 埋点：`arena_open`、`arena_defense_set`、`arena_attack`、`arena_result`、`arena_claim`。
- 反作弊（战斗在客户端模拟，本质上是客户端说了算）：服务端按自己的英雄表重算星级和战力、校验每个字段范围；胜利要求真实耗时 ≥4 秒、战斗时长 ≤ 真实时间×3.5+10、对手战力不超过自身 2.5 倍，否则作废不计分；短时间战力暴涨或作废累计 3 次的玩家进入“影子池”（不上榜、只匹配机器人）；注册按 IP 哈希每小时 20 个，调用每人每小时 400 次、换对手 60 次、改防守 30 次。

## 云存档

玩家进度（`canglan-junji-save-v1`）自动同步到 Supabase，清浏览器数据 / 删主屏图标 / 换设备后用「存档码 + 恢复密码」找回。
- 代码：`src/modules/cloudsave.js`（逻辑 + 小界面，样式只有 `src/cloud.css` 里新增元素的几行）；后台：`supabase/cloudsave.sql`（`canglan_private.cloud_*` + `public.canglan_cloud_*` 包装函数，写法同竞技场：表在未暴露的私有 schema，RLS 全拒绝，匿名 key 只能调用包装函数）。
- 身份：沿用竞技场的设备凭据（`Analytics.installId` + `canglan-arena-v1` 里的随机密钥，服务端只存 sha256）。第一次取名后自动开启，得到 `XXXXX-XXXXX` 存档码（无 0/O/1/I/L 等易混字母）和 6 位恢复密码（bcrypt 存储，丢了可在设置里重置）。
- 同步时机：存档变动 10 秒后（持续变动最长 60 秒）、页面切到后台 / 关闭、打完战斗回到地图后；内容没变不上传；客户端每小时最多 100 次、服务端 120 次/小时；单份存档上限 240KB（服务端 256KB）。
- 版本：服务端 `rev` 自增，上传必须带 `base_rev`；`rev` 对不上（别的设备更新过）或本机进度不到云端的一半（`regress`）时拒绝覆盖并返回云端摘要，客户端弹「发现云端存档，是否恢复？」（领主名 / 关卡 / 保存时间 / 本机对比），选「暂不恢复」会暂停同步，不会静默覆盖。进度分 = 最高通关×1000 + 英雄数×30 + 英雄等级和×5 + 试炼塔最高层×10。
- 备份：保留最近 3 份（距上一份超过 1 小时、或进度大幅回退才新增一份，其余原地更新）；恢复时可选其中一份；恢复前本机原存档另存到 `canglan-junji-save-v1-prerestore`。
- 恢复：开场取名界面的「已有存档？输入存档码恢复」，或设置 → 云存档 → 管理。输入错误一律返回同一句“存档码或恢复密码不对”；同一存档码 8 次、同一 IP 40 次失败后锁定 1 小时。恢复会把当前设备并入该云存档账号（一个账号可有多台设备），竞技场身份通过 `arena_players.cloud_account` 跟着走，排名/赛季奖励不变。
- 设备号如果已被另一把密钥占用，恢复会拒绝（`device_conflict`），避免用别人的设备号顶替身份。
- 未做：邮箱绑定（Supabase 自带邮件只发给团队成员且每小时极少封，需要自配 SMTP 才能给玩家发魔法链接/验证码）。
- 测试：`python3 supabase/cloud_test.py`（后端：权限、RLS、冲突、回退保护、备份数量、限流、锁定、竞技场重绑）；`python3 cloud_flow.py`（Playwright：自动开启 + 存档码卡片、设置区块、新机恢复、竞技场身份跟随、双设备冲突、防回退、清空存储后恢复；844×390 / 667×375 / 932×430）。两个测试都会往线上库写 `TEST-CLOUD-*` 设备，测完用 `supabase/queries.sql` 里的“云存档”清理语句删除。

## 中英双语（i18n）

- 英文名：**Azure Banners**（中文 苍岚军纪）。首次进入先选语言（默认按 `navigator.language` 推荐），⚙ 设置里可随时切换。
- 语言保存在两处：`localStorage['canglan-lang']`（页面加载前就要知道）和存档字段 `lang`（云存档会带上，云恢复后以存档为准）。切换语言 = 写键 + 写存档 + 重新载入页面。
- 实现：`build.mjs` 里用 `i18n/transform.mjs`（AST）把界面里的中文串改写成 `__t("中文原文")` / `__tf("含 {0} 的原文", 表达式…)`，英文表 `i18n/en.json` 以中文原文为键。中文模式下 `__t` 原样返回，所以中文版不受影响（`zh_compare.py` 逐屏对比）。
- 新增/改动文案：直接在源码里写中文即可，构建时 `i18n/missing.json` 会列出没有英文的键，把它们补进 `i18n/en.json`（或 `i18n/en.extra.json`）。竞技场机器人名字来自服务器，在 `i18n/en.bots.json`。
- 检查：`node i18n/leftover.mjs`（还有哪些中文串没被包住）、`python3 lang_flow.py`（双语逐屏 + 溢出/中文残留）、`python3 lang_pick.py`（语言选择/切换/持久化）、`python3 lang_new.py`（英文新手流程）、`python3 lang_crawl.py`（随机点击找漏译，`window.__MISS` 记录运行时漏译）。
