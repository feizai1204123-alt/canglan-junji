# 苍岚军纪 · 部署与后台说明

## 地址
- 永久网址：https://feizai1204123-alt.github.io/canglan-junji/
- 代码仓库：https://github.com/feizai1204123-alt/canglan-junji （公开；`gh-pages` 分支 = 网站，`main` 分支 = 源码备份）
- 后台：Supabase 项目 `uxfyueebcughwaciqima`（名称 “feizai1204123-alt's Project”，区域 eu-west-1；与其它小游戏共用同一个免费项目）
- 后台管理页：https://supabase.com/dashboard/project/uxfyueebcughwaciqima

## 重新发布新版本
```bash
cd /workspace/canglan-playtest
./deploy.sh              # 重新构建（patch_core.py + build.mjs）并发布
./deploy.sh --no-build   # 只发布现有 release/
```
脚本做的事：
1. `gh-pages` 分支 ← `release/` 的内容（不含 release/README.md，自动加 `.nojekyll`，单个提交强制覆盖）；
2. `main` 分支 ← 源码备份（不含 node_modules、shots、release、调试产物）；
3. 首次会自动开启 Pages（已开则忽略）。1 分钟内生效；PWA/缓存可能需要刷新两次。

前提：box 上 `gh auth status` 登录的是 feizai1204123-alt（需要 `repo` 权限）。登录失效时重新 `gh auth login`。

## 后台怎么工作
- 游戏把原本的 JSON 直接 POST 到两个 Supabase RPC（地址写在 `src/modules/config.js`，页面里用 `window.CANGLAN_CONFIG` 也能覆盖）：
  - 统计：`/rest/v1/rpc/canglan_ingest_events` → 表 `public.canglan_events`
  - 反馈：`/rest/v1/rpc/canglan_ingest_feedback` → 表 `public.canglan_feedback`
- 前端用的是**公开的 publishable key**（`sb_publishable_…`，写在 config.js 里，可以公开）。它只对应 `anon` 角色：
  - 只有 INSERT 权限（表有 RLS，只建了 insert 策略，没有 select/update/delete）；
  - 表有 CHECK 约束限制长度（device_id ≤80、name ≤60、props ≤4KB、反馈正文 ≤4000 字等）；单次最多 100 条事件；
  - 重试安全：事件按 (device_id, seq)、反馈按 client_id 去重（重复发送会被忽略）。
- 批量与重试：游戏每 20 秒或离开页面时批量发送（每批最多 50 条）；发送失败的事件仍在 localStorage `canglan-analytics-v1` 里，下次继续发；反馈失败的存在 `canglan-feedback-v1`，下次打开自动补发。
- 建表/函数/权限的完整 SQL 在 `supabase/schema.sql`（可重复执行）。改表后要执行 `notify pgrst, 'reload schema';`。
- 表名带 `canglan_` 前缀，是因为这个 Supabase 项目里还有别的游戏的表。
- 注意：匿名写入公开可调用，理论上有人可以刷垃圾数据（没有账号体系就无法完全避免）。真被刷时可在后台执行 `delete`，或把 publishable key 轮换（Settings → API Keys）后改 config.js 再发布。

## 怎么看数据
只能登录 Supabase 后台看（没有无密码的公开页面）：
1. 打开 https://supabase.com/dashboard/project/uxfyueebcughwaciqima/sql/new
2. 粘贴 `supabase/queries.sql` 里的查询运行。里面有：
   1. DAU 与新增设备（近 30 天）
   2. 关卡漏斗：每关开始/通关/失败、通关率、平均星数
   3. 每个设备最后通关的关卡（流失点）
   4. 次日留存 D1
   5. 新手引导完成情况
   6. 平均单次游玩时长
   7. 最新反馈（含联系方式、进度、屏幕尺寸、设备 id）
   8. 事件总览（排查埋点）
   9. 清理测试数据（`device_id like 'TEST-%'`）
3. 也可以在后台 Table Editor 直接看 `canglan_events` / `canglan_feedback` 两张表。

事件字段说明见 `README.md` 的“事件”一节。
`supabase/test.sh` 用 anon key 做冒烟测试（写入成功、读取被拒、超长被拒），会留下 `TEST-%` 测试行，测完用 queries.sql 第 9 条清掉。
