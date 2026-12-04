# 门户上架说明与 listing 文案

本文件给之后用**机器人自己的邮箱**在浏览器里注册、上传用。现在不要发布、不要替任何人注册。上架前再核对各站当前页面，条款和尺寸偶尔会改。

HTML5 安装包（三个站点通用，index.html 在 zip 根目录）：

`promo/launch/azure-banners-html5.zip`

主站（已上线，带链接预览图）：https://feizai1204123-alt.github.io/canglan-junji/

---

## 1. itch.io（优先，第 1 天先做）

官方文档：
- 创建页面：https://itch.io/docs/creators/getting-started
- HTML5 上传：https://itch.io/docs/creators/html5
- 质量建议：https://itch.io/docs/creators/quality-guidelines

### 注册

1. 打开 https://itch.io/register
2. 用机器人邮箱注册（不要用私人邮箱，除非你指定）。
3. 验证邮件，登录后点右上角，进入控制台。

### 上传步骤

1. 打开 https://itch.io/game/new （或 Dashboard → Create new project）。
2. **Title：** Azure Banners
3. **Project URL：** 建议改成短的 `azure-banners`（默认会按标题生成）。
4. **Short description / tagline：** A free landscape strategy game in your browser — recruit heroes, deploy your troops, and fight.
5. **Classification：** Games。
6. **Kind of project：** **HTML Game**（不要选 Downloadable，否则不能在页面里直接玩）。
7. **Release status：** In development 或 Prototype（正在测试）。
8. **Pricing：** Free；需要的话可勾选「Payments accepted」收自愿打赏（HTML5 目前只能捐，不能付费解锁）。
9. **Cover image：** 上传 `images/itch-cover-630x500.png`。比例必须是 315:250，官方建议 630×500；若想更清晰可用 `images/itch-cover-1260x1000.png`（同一比例）。英文封面备选：`itch-cover-en-630x500.png`。
10. **Screenshots：** 3–5 张，任意尺寸。请按这个顺序上传（已裁成 1920×1080）：
    - `images/screenshot-home-1920x1080.png`
    - `images/screenshot-battle-1920x1080.png`
    - `images/screenshot-gacha-1920x1080.png`
    - `images/screenshot-map-1920x1080.png`
    - `images/screenshot-arena-1920x1080.png`
11. 在 Uploads 里上传 `azure-banners-html5.zip`。勾选 **This file will be played in the browser**。
12. Embed options 建议：
    - 桌面：**Click to launch in fullscreen**（游戏是横屏自适应，不必写死尺寸）；或 Embed in page，视口可先填 960×540 或 1280×720。
    - 勾选 **Mobile Friendly**（这是给手机浏览器玩的）。
    - 保留 Click to Play，避免一打开页面就自动跑。
    - 可开 Fullscreen 按钮。
13. **Description** 用下面英文（也可在下面加一段中文）。「外部主页」可填 `https://feizai1204123-alt.github.io/canglan-junji/`。
14. Tags 见下。保存后先 **Preview**，确认 zip 解出来能玩、没有 403（通常是 index.html 不在根目录，这个 zip 已经在根目录）。
15. 确认没问题再 **Publish**。发到其它英文渠道时，可以把链接写成 itch 页，或继续用主站 `?src=itch`。

ZIP 限制（官方）：不超过 1000 个文件、单文件名含路径 ≤ 240 字符、解压后总量 ≤ 500MB、单文件 ≤ 200MB。本包远小于这些限制。路径必须是相对路径（游戏已是相对路径；后台 API 用的是 https）。

### Listing 文案

**Title：** Azure Banners

**Tagline：** A free landscape strategy game in your browser — recruit heroes, deploy your troops, and fight.

**Tags（逗号分隔，上传时按 itch 的标签框选）：**  
strategy, html5, browser, free, pixel art, tactical, fantasy, singleplayer, multiplayer, playtest

更细的可选标签：army, army-battle, 2d, mobile-friendly, chinese, english

**Description（英文，可直接粘贴）：**

Azure Banners (苍岚军纪) is a free 2D landscape strategy game you can play in a phone or desktop browser. No download and no account wall — open it and you're in.

Name your lord, recruit 1–5★ heroes in the tavern (your first 10-pull guarantees a 5★), train your ranks, and deploy a formation. Then watch both sides fight it out on a side-view battlefield.

There's a 30-stage campaign in three chapters, an endless trial tower, a daily boss, achievements, a seven-day sign-in, and an async arena where you attack other lords' defense teams and climb weekly ranks. The game is in Chinese and English, with cloud save, and you can add it to your home screen.

This is a playtest build. If something breaks, a fight feels unfair, or a translation is off, use the Feedback button in the top-right of the game.

Also play on the web: https://feizai1204123-alt.github.io/canglan-junji/?src=itch

**中文简介（可接在英文后面）：**

《苍岚军纪》是一款免费的横版策略游戏，手机或电脑浏览器打开就能玩，不用下载。招募 1–5 星英雄、练兵排阵，通关 30 关征程，挑战试炼塔、每日首领和竞技场。支持中英文和云存档。正在测试，欢迎在游戏右上角「反馈」里挑毛病。

---

## 2. Game Jolt

参考（2026 年核对的公开说明）：缩略图 16:9，至少 588×331、不超过 2000×2000，最大 30MB，PNG/JPG/GIF；页头建议宽 900–5120、宽高比约 4（例如 2000×500），重要内容放中间，因为手机端会裁两边。浏览器包需要 zip 根目录有 index.html。自助发布，一般无审核；卖游戏才需要额外的 marketplace 账户。

帮助入口（以站点当时菜单为准）：https://gamejolt.com/ 登录后 Create → Add a game，或帮助文档里的 “Add your game”。

### 注册

1. 打开 https://gamejolt.com
2. 用机器人邮箱注册并验证。
3. 完善一个简单的开发者资料（显示名可用 Azure Banners 或你的对外名）。

### 上传步骤

1. 控制台 → Add your game（或 Dash → Games → Add Game）。
2. **Title：** Azure Banners
3. **Short description：** 可用 itch 同一句 tagline。
4. **Thumbnail：** `images/gamejolt-thumb-1280x720.png`（16:9，1280×720）。
5. **Header：** `images/gamejolt-header-2000x500.png`（标题在正中，两边被裁也安全）。
6. **Screenshots：** 同上 5 张 1920×1080。
7. 创建一个 Package / Release，添加 **Browser** build，类型选 **HTML**。上传 `azure-banners-html5.zip`。确认 index.html 在根目录（已是）。
8. 每个 Release 里同类型浏览器包只能有一个。
9. Description 可用与 itch 相同的英文（把末尾 src 改成 `?src=gamejolt`）。
10. 标成 Free / Early access 或 WIP。预览能玩后再 Publish。

**Title：** Azure Banners  
**Tagline：** A free landscape strategy game in your browser — recruit heroes, deploy your troops, and fight.  
**Tags：** strategy, html5, browser, tactical, fantasy, playtest, free  
**Description：** 与 itch 英文描述相同，最后一行改为 https://feizai1204123-alt.github.io/canglan-junji/?src=gamejolt

---

## 3. Newgrounds

官方游戏规范：https://www.newgrounds.com/wiki/help-information/terms-of-use/game-guidelines

要点：游戏必须能在 Newgrounds 的网页里玩，不能要求用户另下客户端；缩略图必须如实代表游戏，**不要用 AI 生成的缩略图**，也不要用和内容不符的「诱饵封面」（本目录封面由游戏实机截图加标题合成）；每天最多提交 2 个游戏/动画；HTML5 必须是 zip，且 **index.html 在根目录**，否则预览常出现 403。版主/社区曾说明缩略图按 16:9，推荐 **1920×1080**（历史上最小约 480×270，也已备好一份）。

### 注册

1. 打开 https://www.newgrounds.com 注册，用机器人邮箱验证。
2. 可能要先有一个基本资料才能上传。

### 上传步骤

1. 登录后走 Submit → Game（或 https://www.newgrounds.com/projects/games/new ，以站点当时入口为准）。
2. **Title：** Azure Banners
3. 上传 `azure-banners-html5.zip`。若预览 403，先检查 zip 根目录是否有 index.html（本包有）。
4. **Thumbnail：** `images/newgrounds-thumb-1920x1080.png`。备选最小尺寸：`images/newgrounds-thumb-480x270.png`。上传后可用站内裁切工具微调，把标题留在画面中心。
5. 在文件设置里勾选 **touch-screen friendly** / mobile friendly（如果有这个选项）。
6. Description 用 itch 英文，结尾改成 https://feizai1204123-alt.github.io/canglan-junji/?src=newgrounds
7. Tags：strategy, html5, browser game, tactical, fantasy, playtest
8. 先 Preview，再发布。发布后会进入社区评分，这是 Newgrounds 的常规流程，不是商店审核。

**不要**把宣传海报里带大量文字排版的图当成「AI 封面」误用——缩略图已基于实机战斗画面。若担心被误判，可改用纯截图 `images/screenshot-battle-1920x1080.png` 做缩略图。

---

## 4. 其它可考虑的免费/开放渠道

| 渠道 | 适合现在做吗 | 要求摘要 | 链接 |
| --- | --- | --- | --- |
| **Poki** | 稍后提交，不是当天能上 | 精选平台，要过 QA。需桌面+手机+平板都能玩、启动快，并集成 Poki SDK（暂停、商业化等）。有硬性技术/品质要求。 | https://developers.poki.com/guide/adding-your-game · 品质：https://developers.poki.com/guide/requirements-quality |
| **CrazyGames** | 稍后提交 | 同样是精选 + 审核。有技术规范，基础实现解压体积上限约 250MB、文件数约 1500（以他们当前文档为准），需接 CrazyGames SDK。分两步上线。 | https://docs.crazygames.com/requirements/intro/ · 技术：https://docs.crazygames.com/requirements/technical/ |
| **GameDistribution** | 可选，偏广告变现 | 把 HTML5 交给他们分发到多个站点，通常要接 SDK，有分成。适合以后要广告时再看。 | 开发者入口以 gamedistribution.com 当时页面为准 |
| **Kongregate / Armor Games** | 低优先 | 仍接受网页游戏，但流量和流程不如 itch / Newgrounds 稳，先做前面三个。 | kongregate.com · armorgames.com |
| **HTML5 门户聚合**（Miniplay 等） | 低优先 | 多为收录或代理，条款不一，注意不要签独家。 | 各站开发者页 |
| **Coolmath Games** | 不建议 | 面向低龄、偏益智，题材不符。 | — |
| **TapTap** | 第 6 天可先开页面 | 可建游戏资料页、发测试招募。H5 直接在站内玩不一定开放给个人，先当社区/论坛用。 | https://www.taptap.cn 开发者中心 |
| **哔哩哔哩小游戏 / 微信小游戏** | 现在不做 | 要各自的小游戏壳和主体/资质，不是丢一个 zip 就能上。继续用 B 站动态和视频导流到网页版。 | — |
| **4399 / 7k7k / 3366 等** | 现在很难 | 国内页游/H5 渠道通常要公司资质、合同和他们的 SDK，个人测试阶段不合适。 | — |

Poki / CrazyGames 建议等 itch 和 Reddit 有一轮真实反馈、修过明显问题后再交，并预留接 SDK 的时间（暂停键、加载、广告位等）。不要把现在的 zip 直接丢过去就当能过审。

---

## 材料清单（都在 promo/launch/）

| 文件 | 用途 |
| --- | --- |
| `azure-banners-html5.zip` | itch / Game Jolt / Newgrounds 通用 HTML5 包 |
| `images/itch-cover-630x500.png` 与 `itch-cover-1260x1000.png` | itch 封面（315:250） |
| `images/itch-cover-en-630x500.png` | itch 英文封面备选 |
| `images/gamejolt-thumb-1280x720.png` | Game Jolt 缩略图 |
| `images/gamejolt-header-2000x500.png` | Game Jolt 页头 |
| `images/newgrounds-thumb-1920x1080.png` | Newgrounds 缩略图 |
| `images/screenshot-*-1920x1080.png` | 五张统一尺寸截图 |
| `gameplay-20s.mp4` | 20 秒实机录像（1280×720，无声），可用于帖子和 B 站底稿 |
| `../promo-banner-zh.png`、`../promo-banner-en.png` 等 | 社交海报（已有） |

上架完成后，把三个页面的正式 URL 记下来，以后发英文帖可以改链 itch 页，中文帖继续用主站 `?src=` 链接。
