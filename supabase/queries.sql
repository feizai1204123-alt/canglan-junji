-- 真实玩家日报（已排除 Playwright / TEST- 设备）：见 supabase/daily_report.sql

-- 苍岚军纪 常用查询。在 Supabase 后台 → SQL Editor 里粘贴运行即可
-- （https://supabase.com/dashboard/project/uxfyueebcughwaciqima/sql/new）。
-- 所有查询都排除了测试设备（device_id like 'TEST-%'）。

-- 1) 每日活跃（DAU）和新增设备
select d::date as day,
       count(distinct e.device_id) as dau,
       count(distinct e.device_id) filter (where e.name = 'first_open') as new_devices
from generate_series(current_date - 29, current_date, '1 day') d
left join canglan_events e on e.created_at::date = d::date and e.device_id not like 'TEST-%'
group by 1 order by 1 desc;

-- 2) 关卡漏斗：每关开始 / 通关 / 失败 / 通关率 / 平均星数
select props->>'stage' as stage,
       count(*) filter (where name='stage_start') as starts,
       count(*) filter (where name='stage_win')   as wins,
       count(*) filter (where name='stage_lose')  as loses,
       round(100.0 * count(*) filter (where name='stage_win') / nullif(count(*) filter (where name='stage_start'),0), 1) as win_pct,
       round(avg((props->>'stars')::numeric) filter (where name='stage_win'), 2) as avg_stars,
       count(distinct device_id) as devices
from canglan_events
where name in ('stage_start','stage_win','stage_lose') and device_id not like 'TEST-%'
group by 1
order by case when props->>'stage' ~ '^\d+$' then (props->>'stage')::int end;
-- 关卡 id 是 1~30（每章 10 关，第 5/10/15… 关是首领）。

-- 3) 每个设备最远通到哪一关（流失点：看哪一关之后没人再玩）
select props->>'stage' as last_stage_won, count(*) as devices
from (
  select distinct on (device_id) device_id, props
  from canglan_events
  where name = 'stage_win' and device_id not like 'TEST-%'
  order by device_id, created_at desc
) t group by 1 order by 2 desc;

-- 4) 次日留存 D1（以首次打开日为 day 0）
with first as (
  select device_id, min(created_at)::date as d0 from canglan_events
  where name='first_open' and device_id not like 'TEST-%' group by 1
), act as (
  select distinct device_id, created_at::date as d from canglan_events
)
select f.d0 as cohort_day,
       count(*) as installs,
       count(*) filter (where exists (select 1 from act a where a.device_id=f.device_id and a.d=f.d0+1)) as d1_returned,
       round(100.0 * count(*) filter (where exists (select 1 from act a where a.device_id=f.device_id and a.d=f.d0+1)) / count(*), 1) as d1_pct
from first f where f.d0 < current_date
group by 1 order by 1 desc;

-- 5) 新手引导完成情况
select count(distinct device_id) filter (where name='first_open')        as opened,
       count(distinct device_id) filter (where name='tutorial_complete') as tutorial_done,
       count(distinct device_id) filter (where name='tutorial_skip')     as tutorial_skipped,
       count(distinct device_id) filter (where name='stage_win')         as won_a_stage
from canglan_events where device_id not like 'TEST-%';

-- 6) 平均游玩时长（每次会话，秒）
select round(avg((props->>'seconds')::numeric)) as avg_session_sec,
       count(*) as sessions
from canglan_events where name='session_end' and device_id not like 'TEST-%';

-- 7) 最新反馈（附设备、进度、屏幕信息）
select created_at at time zone 'Europe/London' as time_london,
       category, text, contact,
       context->>'screen' as screen, context->>'cleared' as cleared_stages,
       context->>'heroes' as heroes, context->>'viewport' as viewport, app_version, device_id
from canglan_feedback order by created_at desc limit 100;

-- 8) 事件总览（排查埋点是否正常）
select name, count(*) as n, count(distinct device_id) as devices, max(created_at) as last_seen
from canglan_events where device_id not like 'TEST-%' group by 1 order by 2 desc;

-- 9) 清理测试数据（需要时再跑）
-- delete from canglan_events where device_id like 'TEST-%';
-- delete from canglan_feedback where device_id like 'TEST-%';

-- ===== 竞技场 =====
-- 本周排行（真实玩家）
select name, rating, power, wins, losses, def_wins, def_losses, flagged from canglan_private.arena_players
 where not is_bot and season = canglan_private.arena_season() order by rating desc limit 100;
-- 每天挑战场次 / 胜率 / 作废数
select day, count(*) battles, round(avg((win)::int)::numeric, 2) win_rate, count(*) filter (where status = 'rejected') rejected,
       count(*) filter (where status = 'abandoned') abandoned from canglan_private.arena_battles group by day order by day desc;
-- 可疑玩家
select name, suspicion, flag_reason, power, rating, created_at from canglan_private.arena_players where suspicion > 0 order by suspicion desc;

-- ===== 云存档 =====
-- 账号总数 / 近 7 天活跃 / 平均存档大小
select count(*) accounts, count(*) filter (where last_seen > now() - interval '7 days') active_7d from canglan_private.cloud_accounts;
select round(avg(bytes)) avg_bytes, max(bytes) max_bytes, count(*) backups from canglan_private.cloud_backups;
-- 每个账号的最新备份摘要
select a.code, a.rev, b.updated_at, b.summary from canglan_private.cloud_accounts a
  join lateral (select * from canglan_private.cloud_backups where account_id = a.id order by rev desc limit 1) b on true order by b.updated_at desc limit 50;
-- 清理测试数据（cloud_test.py / cloud_flow.py / arena_flow.py 产生的）
-- delete from canglan_private.arena_players where device_id like 'TEST-CLOUD-%' or device_id like 'TEST-ARENA-%' or name like 'CT%'
--   or cloud_account in (select account_id from canglan_private.cloud_devices where device_id like 'TEST-%');
-- delete from canglan_private.cloud_accounts where id in (select account_id from canglan_private.cloud_devices where device_id like 'TEST-%');
