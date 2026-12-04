# 苍岚军纪 / Azure Banners · 免费宣发渠道计划（2026-11-30）

本目录只做调研和可粘贴文案，**不要在未得到确认前注册、发帖或投稿**。itch.io、GameJolt、Newgrounds 已有页面，正由另一位同事换新包，**不要再动这三个站**。

主站（所有公开链接只用 `?src=`，不要带 `?ref=` 邀请码）：

`https://feizai1204123-alt.github.io/canglan-junji/?src=TAG`

机器人注册邮箱（已批准）：`dqj0ar0h@mail.grokbot.com`

时区：操作按 **Europe/London**（当前 UTC+0 / GMT）。中文平台按北京时间（UTC+8）排，换算已写在各条里。

版权：对外一律写《苍岚军纪》/ Azure Banners，**不要出现「小小军团」或「某停运游戏重制」**。

---

## 0. 分析参数 `src` 已确认可用

代码在 `src/modules/share.js` 的 `readQueryAttr()`：

- 读取 `?src=`，若无则读 `?utm_source=`
- `attrClean(..., 40)` 截到 40 字符，再 `.replace(/[^\w.-]/g, "")` 只保留字母、数字、下划线、点、连字符
- 首次打开写入 `localStorage` 键 `canglan-attr-v1`（first-touch，之后同一设备不会被后到的 src 覆盖）
- `src/modules/analytics.js` 在该设备第一次启动时上报 `first_open`，`props` 里带 `src` / `medium` / `campaign` / `ref`

结论：**任意新标签只要符合 `[A-Za-z0-9_.-]{1,40}` 都会进 `canglan_private.canglan_real_events` 的 `first_open.props.src`。** 本目录用的标签全部合规（如 `reddit_webgames`、`crazygames`）。不要用空格、斜杠或中文当 src（会被剥掉）。

注意：`src` 写在 `first_open`（以及邀请到达的 `ref_arrival`）上，不是每一条后续事件都会再带一遍；日报 SQL 已按 `first_open.props.src` 拆来源。

---

## 1. 今后 1–2 天最值得做的渠道（按预期真实玩家排序）

已上架、不要重复提交：itch.io、GameJolt、Newgrounds。

下面「谁来做」一列：

- **机器人邮箱 + 浏览器同事可独自做完**：用 `dqj0ar0h@mail.grokbot.com` 注册、上传或发帖即可。
- **必须用 Yifei 自己的账号 / 手机 / 身份证**：站点要实名、要大陆手机，或版规要求发帖人必须是作者本人并在场讨论。

| 序 | 渠道 | 要做什么 | 谁来做 | 预期 |
| --- | --- | --- | --- | --- |
| 1 | Reddit r/WebGames | 发 **link post**，链直接进游戏；标题必须以游戏名开头 | 浏览器同事可先用机器人邮箱试注册；Reddit 常要手机验证，新号也容易被站方垃圾过滤。**更稳的是用 Yifei 已有 Reddit 或他的手机过验证**，发完他要回帖 | 对「打开就能玩的浏览器游戏」匹配最好，短期最可能来真人 |
| 2 | Reddit r/playmygame | 图文/视频帖，正文里放直接链接；须声明自己参与开发 | 版规禁止「帮朋友发」。**应由 Yifei 的 Reddit 发，或他本人在场用已验证账号发** | 专门要试玩反馈，流量也不错；每月只能发同一作 1 次 |
| 3 | B 站视频 | 用已做好的竖版视频发稿，简介放带 src 的链接 | **需要 Yifei 的 B 站号**（大陆手机 + 实名）。机器人邮箱几乎注册不了 | 中文玩家最集中的免费视频位；素材已齐 |
| 4 | Hacker News Show HN | 标题以 `Show HN:` 开头，链到游戏；发帖人要在场讨论 | 用机器人邮箱可以建号，但准则要求「是你本人做的、并且在场讨论」、禁止找人刷票。**应由 Yifei 的 HN 号发，并在随后几小时回评论** | 撞上首页会有一波高质量玩家；没上就是几十浏览。工作日伦敦 13:00–16:00 较常见 |
| 5 | CrazyGames Basic Launch | 在开发者后台建项、上传现有 HTML5 zip（Basic 阶段可不接 SDK） | **机器人邮箱可独自注册并提交**。日后若要分成打款再补身份/税务 | QA 常见 1–2 天；过了会进 7–21 天小流量 Basic Launch。有量，但过审不保证（外部 Supabase 请求、题材是否「够独特」都可能被问） |
| 6 | Discord 展示频道 | 加入开发者服务器，在 #showcase / #feedback / #playtest 发一条带可玩链接的短讯 | **机器人邮箱通常可注册 Discord**。个别服会要手机验证或发言等级，卡住再改用 Yifei 的 Discord | 单服量不大，但都是会点开玩的人；注意先读置顶、不要同文连刷 |
| 7 | IndieDB 资料页 | 注册后「Register a game」，填 Web 平台资料和截图 | **机器人邮箱可独自做** | 长期可被搜到，当天玩家不会多 |
| 8 | Lemmy `c/indiegaming@lemmy.world` | 在 lemmy.world 注册并发自我推广帖（标明 self-promo） | **机器人邮箱可独自做** | 体量远小于 Reddit，但几乎无门槛，适合当天补一条 |

这 8 条的可粘贴文案见本目录对应文件。建议 48 小时顺序见第 4 节。

---

## 2. 全渠道调研（2026-11-30 核对的公开页）

### A. 已经在架，不要再提交

| 渠道 | 说明 |
| --- | --- |
| itch.io / GameJolt / Newgrounds | 已有页面，正在换 playtest-2026.11.29.4 包。追踪仍用 `?src=itch` / `gamejolt` / `newgrounds`。不要新建第二页，也不要改别人正在传的包。 |

### B. 社区发帖（更可能在 1–2 天内带来玩家）

| 渠道 | 提交入口 | 账号 | 审核 / 限制 | 要 zip 还是链接 | 自推规则要点 | 预期 | 文案 / src |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **r/WebGames** | https://www.reddit.com/r/WebGames/submit?type=link | Reddit 账号 | 版主一般不预审；站方垃圾过滤很严 | **必须是直达可玩页的 link post**（不要发 itch 目录页、不要网盘） | 标题必须以游戏名开头（前面加 `[HTML5]` 之类 tag 可以，但更推荐发完再加 flair）；3 个月内不要重复发同一作；禁止 referral 链接；不要要求注册；必须能在普通桌面浏览器玩（不要写成「仅限手机」）；新规则 **No AI Slop**（「if claude did the work its not welcome here」） | 高 | `01-reddit-webgames.md` · `reddit_webgames` |
| **r/playmygame** | https://www.reddit.com/r/playmygame/submit | Reddit 账号 | 同上 | 链接放正文，可配图/视频 | 现在就必须能免费玩；说明游戏、并声明你参与了开发（禁止帮朋友发）；游戏链接放在社交链接前面；同一作 1 个月只能发 1 次；不要谎称手绘/原声等 | 高 | `02-reddit-playmygame.md` · `reddit_playmygame` |
| **Show HN** | https://news.ycombinator.com/submit · 准则 https://news.ycombinator.com/showhn.html | HN 账号（邮箱即可） | 过一个很小的分数线才会上 Show 页 | 直达可玩链接 | 标题以 `Show HN:` 开头；必须是你参与并在场讨论的项目；禁止请朋友投票；不要发着陆页或未完成无法试用的东西 | 中高（看是否上首页） | `03-show-hn.md` · `hn` |
| **B 站** | 创作中心投稿 / 动态 | 大陆手机 + 实名 | 视频一般秒过或短审 | 视频 + 简介里放链接 | 不要把网址只烧在视频里（现有视频已写「链接在简介」）；简介加话题 | 中高（中文） | `08-bilibili.md` · `bilibili` |
| **Discord 展示** | 先加服，再读 #rules / 置顶。入口之一：https://discord.gg/gamedev（Game Dev League） | Discord 账号 | 许多服有发言冷却、等级或「每周限 1 条」 | 可玩链接 | 先读置顶；一条里讲清楚是什么、怎么玩、要什么反馈；不要连续多服复读到被标记垃圾 | 中（单次量小） | `06-discord-showcase.md` · `discord` 或按服细分（见该文件） |
| **Lemmy indiegaming** | https://lemmy.world/c/indiegaming · 或从 lemmy.world 注册后再投该社区 | lemmy.world 账号 | 通常无预审 | 链接 + 正文 | 标明 self-promo；语气像征求试玩，不要纯广告 | 低到中 | `04-lemmy-indiegaming.md` · `lemmy_indiegaming` |
| **r/IndieGaming** | https://www.reddit.com/r/IndieGaming/submit | 账号至少 **1 周** 且有真实发言记录 | 每 **两周只能发 1 帖** | 不要只丢商店页；不要用「仅限手机」的链；不要用短链 | 若开发或宣传用过生成式 AI，**必须在帖子里声明用在哪**；重度依赖 GenAI 的不要发 | 中，但新号 1–2 天内发不了 | 可暂用 `02` 的英文长文，src=`reddit_indiegaming`。等账号满 7 天再发 |
| **r/gachagaming** | https://www.reddit.com/r/gachagaming/ | 有一定记录更好 | 非官方内容标题加 `[PROMO]`，同一人/频道 **7 天 1 次**；禁止邀请码（发行帖除外） | 链接 | 这里主要聊大型商业抽卡。小体量网页作容易被当成低质量推广，**头两天不建议发** | 低，且有翻车风险 | 先不做 |
| **r/incremental_games** | — | — | — | — | 本作业不是放置/增量，发了容易被删 | 不要发 | — |
| **小红书** | App 发图文/视频 | 大陆手机 | 短审 | 3:4 视频已做好 | Yifei 已自行发过。新视频可用 `promo/vertical/` 再发一条，不要复制旧文案。机器人做不了 | 中高，但需 Yifei 发 | 已有 `promo/vertical/captions.md`，src=`xiaohongshu` |
| **X** | 已有账号 | Yifei 已自行发过 | — | 链接 | 可补英文线程，但不是新渠道 | 看账号体量 | 已有 `promo/launch/posts.md`，src=`x_en` / `x_zh` |

### C. 目录站 / 产品站（当天可建页，玩家来得慢）

| 渠道 | 提交入口 | 账号 | 审核 | zip 还是链接 | 规则要点 | 预期 |
| --- | --- | --- | --- | --- | --- | --- |
| **IndieDB** | 注册 https://www.indiedb.com/members/register ；添加游戏 https://www.indiedb.com/games/add ；说明 https://www.indiedb.com/how-to | 免费会员，邮箱即可 | 资料页提交后通常较快可见，偶有人工抽查 | 链到主站或 itch；可选上传文件。平台可选 **Web** | 先搜重名；截图要实机；描述写英文 | 低到中，偏 SEO。文案：`05-indiedb.md` · `indiedb` |
| **Product Hunt** | 登录后右上角 Submit；帮助 https://help.producthunt.com/en/articles/479557-how-to-post-a-product | **必须是个人账号**（公司号不能发）；新号默认要等 **7 天**，订阅他们 newsletter 有时能立刻开通 | 上线当天靠投票，没有传统「审核」 | 产品链接（主站或 itch） | 自己 hunt 自己的产品是官方鼓励的；需要准备 tagline、图、首评。用机器人号冒充「个人开发者」容易不像真人，**更建议用 Yifei 的个人 PH 号**，今天先注册，满 7 天再发 | 中（上线那天），不是今后 48 小时的主力。文案：`09-producthunt.md` · `producthunt` |
| **AlternativeTo** | 登录后 User 图标 → Suggest new application；说明 https://alternativeto.net/faq/ | 免费账号 | 免费队列，可选用付费加急（我们不付） | 链接；平台选 Online | 先搜是否已有页；要填「它是哪些产品的替代」。流量是找工具的人，不是找游戏的人 | 低。需要时再用，src=`alternativeto` |
| **html5games.com** | https://html5games.com/Static/Developers 合作表单 | 商务联系，不是自助目录 | 精选合作、偏分成 | 通常要他们能分发的包 + 合作条款 | 不是「填个链接就出现在列表里」。现在不必挤 | 低（短期） |
| **itch.io Jams / Collections** | https://itch.io/jams | 已有 itch 页即可参加 jam | jam 有自己的截止日期 | 一般要在 jam 期间做出的作品 | **不要把现成游戏塞进圣诞节主题 jam**，既不符合规则，也容易被骂。Collections 是别人收藏用的，不要私信求加 | 现在不要做 |

### D. HTML5 门户投稿（免费，但多数要 SDK / 审核，不是当天能上）

现有 `promo/launch/azure-banners-html5.zip`（约 600KB，`index.html` 在根目录）可作 Basic 包。游戏会请求 Supabase（统计、云存档），**Poki 默认拦截一切外部请求**，其它门户的 QA 也可能问。正式上这些站前，往往要做一版门户专用包（接他们的 SDK、处理暂停/静音、必要时关掉或豁免外部请求）。不要把现在的 zip 当成一定能过审。

| 渠道 | 提交入口 | 账号 | 审核时间 | zip 还是链接 | 要点 | 预期 | 1–2 天内？ |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **CrazyGames** | 开发者后台 https://developer.crazygames.com/ ；文档 https://docs.crazygames.com/ ；要求 https://docs.crazygames.com/requirements/intro/ | 邮箱可注册 | 初始 QA 第三方文章写常见 **1–2 天**（官方未保证） | 上传 Web 包；也可评估外链托管（他们按进入可玩状态的时间来看） | 两段式：Basic Launch（SDK 可选、无变现、小流量测 7–21 天，满 7 天且至少 500 次游玩才结算指标）→ 表现好再强制接 SDK 做 Full Launch。要英文、PEGI-12、不超过约 250MB / 1500 文件；无 SDK 时总包体积当作初始下载，须 ≤50MB（进手机首页还得 ≤20MB）。本包远小于限制。不要接站外广告 | 中高（若过 Basic） | **可以先交 Basic**。文案：`10-crazygames.md` · `crazygames`（写在资料页「外部主页」，游戏包内不要乱加外链） |
| **Poki** | https://developers.poki.com/guide/adding-your-game ；品质 https://developers.poki.com/guide/requirements-quality ；最终评审约 1–2 周，整段上线常要 2–3 个月 | 开发者账号 | 内容审核 → 试玩 → 最终评审。未过就不能上 | 要 Web 包 + **必接 Poki SDK** | 必须同时支持桌面/手机/平板；默认禁止外部请求；禁止站外广告和导流；要直接进入玩法。以目前这包（有 Supabase、未接 SDK）**交了也会在技术关卡住** | 长期高，短期为 0 | 先不要交。若要做，单独排 SDK 改造 |
| **GameDistribution** | 开发者页 https://gamedistribution.com/developers/ ；上传后台 https://developer.gamedistribution.com/ ；SDK https://gamedistribution.com/developers/sdk/html5/ | 邮箱可注册 | 官方写审批最多约 **3 周** | zip + **必接 GD SDK**（预滚/中插广告） | 非独家，分成（公开条款写开发者拿净收入 33%）；必须有英文；不要把原型用来把玩家导走 | 中（要先接 SDK） | 先不要交 |
| **Gamepix** | 注册 https://partners.gamepix.com/join-us?t=developer ；后台 https://my.gamepix.com ；指南 https://partners.gamepix.com/guidelines/submission ；FAQ https://partners.gamepix.com/faq | 邮箱可注册 | 官方写评审最多约 **2 周** | 建资料、接 GamePix SDK、用他们的测试工具、再传包 | 非独家，分成 50% 净收入；禁止第三方广告和外部统计；英文；打款走 Tipalti，最低 €100 | 中（要先接 SDK） | 先不要交 |
| **Y8** | 开发者门户 https://developer.y8.com/ ；要求 https://docs.y8.com/studio/game-requirements/ | 邮箱可注册（门户 2026-08 仍标 beta） | 有人工评审，官方未公布时长 | 在门户上传 build；正式上通常要接 Y8 SDK | 要完整可玩、失焦时暂停并静音、允许游客玩、游戏内禁止外链、只能用 Y8 广告、须填 AI 声明。联系 developers@y8.com | 中 | 账号可先注册，完整提交要做 SDK 和失焦暂停，不能当天丢包就上 |
| **Kongregate** | 2026-04 已重新开放投稿。开发者说明 https://developers.kongregate.com/ ；流程 https://blog.kongregate.com/hc/en-us/articles/44395849259661-SUBMISSION-How-do-I-submit-a-game-to-Kongregate-It-s-Easy ；清单 https://blog.kongregate.com/hc/en-us/articles/44215514279693-SUBMISSION-Checklist-review-before-uploading-a-game | 先注册 Kongregate 再进 Developer Portal（需成为可上传的开发者） | Alpha → Beta → Publish，人工审；重新开放后会分批处理，可能较慢 | HTML5/WebGL：**zip 根目录要有 index.html**，单包最大 1GB（本包可以） | 必须有英文、截图、说明、操作说明、自愿年龄分级；用过 AI 要在简介声明；**游戏内不要链到站外**；不要用非 Kong 的广告/账号/支付。云存档和反馈若链到站外，有被拒风险 | 中，但排队不明 | 可先用机器人邮箱注册并看门户是否已对你开放上传；开放了再交，不要指望 48 小时内上线 |
| **Armor Games** | 没有自助上传。开发者概述 https://developers.armorgames.com/docs/introduction/overview/ ；把游戏和试玩方式发到 **mygame@armorgames.com** | 邮箱投稿即可 | 未公布审核时长和通过率 | 可玩的 HTML5 链接或包 | 目前只收 HTML5；必须声明是否使用生成式 AI。合作方式包括付费贴标、站内 IAP、限期独家——**不要答应独家**，除非单独评估。百分比未公开 | 中（精选，不确定） | 可以发一封自荐邮件（先起草，确认后再发）。不要先签独家 |

### E. 中文渠道（多数不是机器人邮箱能独自完成）

| 渠道 | 入口 | 账号 / 资质 | 审核 | zip 还是链接 | 规则与现实 | 预期 | 1–2 天内？ |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **B 站** | 见上 | Yifei 的号 | 短 | 视频+链接 | 素材已在 `promo/vertical/` | 中高 | **要 Yifei 发**，文案已写好 |
| **TapTap 正式页 / 测试招募** | 开发者中心 https://developer.taptap.cn/ ；入驻说明 https://developer.taptap.cn/docs/store/ ；测试手册 https://developer.taptap.cn/docs/store/operation/test/test-handbook/ | 个人主体「认证开发者」要 **身份证正反面、真实姓名、常用地址、大陆手机**。未认证的「注册开发者」只能体验部分后台，正式上架/测试招募资源位基本走认证 | 认证审核 + 游戏资料审核；测试资源位申请约 2 个工作日 | 他们支持 H5/WEB「即点即玩」（用链接发版本） | 厂商名建议「××工作室」，不要只用游戏名。认证必须用 Yifei 本人证件，不能用机器人邮箱代替 | 中高（中文测试用户） | 不能由机器人独自完成。文案先备在 `11-taptap.md`，等 Yifei 愿意认证再上。src=`taptap` |
| **TapTap 社区帖** | https://www.taptap.cn 登录后在相关板块发测试招募动态 | 玩家号通常也要手机 | 社区有广告/招募规范，可能被删 | 链接 | 没有正式游戏页时，社区帖曝光有限，但也比完全没有中文论坛入口强 | 低到中 | 若 Yifei 已有 TapTap 号，可用 `11-taptap.md` 里的社区版 |
| **好游快爆** | 开发者平台 https://open.3839.com/console/ ；商务 https://www.3839.com/contact.html （国内商务要加负责人微信；海外 business@3839.com） | 偏向厂商合作，不是个人填个链接就能上「抢先玩」 | 商务洽谈 | 通常要包体/资质 | 测试先锋、预约都是平台帮厂商招人，个人网页测试很难走通 | 短期低 | 现在不要强投 |
| **4399** | 上传中心 https://www.4399.com/gameupload.htm ；原创/开放平台另有开发者后台（如历史上的 4399api / open.4399.cn） | 常要身份认证；H5 历史上还有尺寸等技术要求 | 有审核 | 上传作品或走开放平台 | 偏休闲小游戏分发，条款和资质对个人不友好；也更怕被当成套材/侵权。**现在不适合** | 低，且有版权误判风险 | 不做 |
| **7k7k** | 站点仍能看到上传说明，公开要求长期偏 Flash，其它类型常写「暂不收」 | — | — | — | 个人 H5 测试阶段不适合 | 低 | 不做 |
| **NGA** | 需先有 NGA 账号。通用版规 https://bbs.nga.cn/read.php?tid=22586501 ；各版还有自己的版规（招募/广告帖常受限） | 通常要手机。版块选择（单机/独立游戏相关）发前要再读该版置顶 | 可能被版主删 | 链接 | 不要写得像公会招募或纯广告。以「找人试玩、要反馈」的讨论帖形式更稳。不要带邀请码 | 中（若帖子留下来） | **要 Yifei 的 NGA 号**。文案可暂用 `11-taptap.md` 的论坛口吻，src=`nga`。发前再核对目标版版规 |
| **百度贴吧**（独立游戏吧、策略游戏吧等） | 先读吧规 | 手机号 | 独立游戏吧近年常有开发者自宣被秒删的记录（公开抱怨可追溯到 2022，之后未看到明显放松） | 链接 | **不要把希望放在贴吧**。若要试，先看置顶，避免新号、避免纯链接党 | 低 | 不优先 |
| **微信朋友圈** | — | — | — | — | **Yifei 明确不想发，不要再提、不要代发** | — | 禁止 |
| **应用商店** | — | 资质、主体 | 长 | 壳包 | 目前不上架（此前已达成的判断） | — | 不做 |

---

## 3. 分析、素材、发帖时注意

追踪链接一览（本轮新标签 + 已有标签）：

| src | 用途 |
| --- | --- |
| `reddit_webgames` | r/WebGames |
| `reddit_playmygame` | r/playmygame |
| `reddit_indiegaming` | r/IndieGaming（账号满 7 天后再用） |
| `hn` | Show HN |
| `lemmy_indiegaming` | Lemmy |
| `indiedb` | IndieDB 页内主页链接 |
| `discord` | 通用 Discord；若要拆服可用 `discord_gamedev`（同样合法） |
| `bilibili` | B 站 |
| `crazygames` | CrazyGames 资料里的外部主页（包内不要乱加） |
| `producthunt` | Product Hunt |
| `taptap` | TapTap |
| `nga` | NGA |
| `xiaohongshu` / `x_en` / `x_zh` / `itch` / `gamejolt` / `newgrounds` | 已有，不要改 |

配图和视频（都在 `promo/`）：

- 英文横图：`promo-banner-en.png`
- 中文横图：`promo-banner-zh.png`
- 方形：`promo-square-1080.png`
- 竖版视频：`vertical/gameplay-3x4-1080x1440.mp4`（小红书）、`vertical/gameplay-9x16-1080x1920.mp4`（B 站），封面 `vertical/cover-1080x1440.png`（无声）
- 开局截图：`onboarding-shots/`（推荐对外用 `mobile-844x390-en-1-battle.png`、`...-6-10pull-result.png` 或桌面英文同序号）
- 横屏截图：`shot-battle.png`、`shot-home.png`、`shot-gacha.png`、`shot-map.png`、`shot-arena.png`；门户用 `launch/images/screenshot-*-1920x1080.png`
- 门户包：`launch/azure-banners-html5.zip`
- 20 秒横版录像：`launch/gameplay-20s.mp4`

发帖时：

- 公开链接不要带 `?ref=`。
- 强调桌面和手机浏览器都能玩，尤其是 Reddit / HN。
- 不要写「小小军团」，不要暗示翻刻停运游戏。
- 若某渠道要求 AI 声明：只写事实。不确定就先问 Yifei，不要在 r/WebGames 主动讨论所用工具。
- 同一内容不要在同一平台连发。Reddit / HN 发完要留人回帖。

---

## 4. 建议的 48 小时顺序（仍须先确认再发）

**第 1 天（伦敦时间，今天是周一 11-30）：**

1. 用机器人邮箱注册 CrazyGames 开发者账号并提交 Basic Launch（`10-crazygames.md`）。并行注册 IndieDB 并建页（`05-indiedb.md`）、Lemmy 发帖（`04-lemmy-indiegaming.md`）。这三项不依赖 Yifei 在场。
2. 若 Yifei 能提供 Reddit / 手机验证：伦敦 14:00–16:00（美东上午）发 r/WebGames，紧接着发 r/playmygame（`01`、`02`）。发完几小时内要有人回评论。
3. 请 Yifei 用自己的 B 站号发竖版视频（`08-bilibili.md`）。北京晚上 19:00–21:00 = 伦敦 11:00–13:00，可排在 Reddit 之前或同一天稍早。
4. 用机器人邮箱加 Discord（`06-discord-showcase.md`），先读置顶再发，不要同一分钟刷五个服。
5. 若要做 Product Hunt：今天先用 **Yifei 个人身份** 注册（或订阅他们 newsletter 以提前开通），满 7 天再用 `09-producthunt.md` 上线。不要用公司号。

**第 2 天（周二，更适合 Show HN）：**

1. 伦敦 13:00–16:00，由 **Yifei 的 HN 号** 发 Show HN（`03-show-hn.md`），随后几小时在线回帖。不要找人刷票。
2. 跟帖 Reddit / Lemmy / Discord 的问题。看新玩家提醒和 `first_open.props.src`。
3. 若 Yifei 愿意做 TapTap 认证，开始收集身份证等材料（`11-taptap.md`），认证本身过不了当天。

**不要在这 48 小时做的：** Poki / GameDistribution / Gamepix 的正式包（先要 SDK）；4399 / 7k7k / 好游快爆商务强推；把成作塞进 itch 圣诞 jam；r/gachagaming；r/incremental_games；朋友圈；再去改 itch / GameJolt / Newgrounds。

---

## 5. 本目录文件

| 文件 | 内容 |
| --- | --- |
| `plan.md` | 本计划 |
| `01-reddit-webgames.md` | r/WebGames 标题 + 链 + 首评 |
| `02-reddit-playmygame.md` | r/playmygame 标题 + 正文 |
| `03-show-hn.md` | Show HN 标题 + 正文 + 首评 |
| `04-lemmy-indiegaming.md` | Lemmy 帖 |
| `05-indiedb.md` | IndieDB listing |
| `06-discord-showcase.md` | Discord 短讯 + 服注意事项 |
| `08-bilibili.md` | B 站标题 + 简介 |
| `09-producthunt.md` | Product Hunt 上线文案（第 7 天再用） |
| `10-crazygames.md` | CrazyGames 资料填写 |
| `11-taptap.md` | TapTap 游戏页 / 社区招募（需 Yifei 认证或已有号） |
