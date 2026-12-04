-- 苍岚军纪：真实玩家日报
-- 在 Supabase SQL Editor 或 MCP execute_sql 里以项目所有者身份运行。
-- 不要把下面的视图 / 函数授权给 anon、authenticated，也不要做成 public RPC。
--
-- 表 public.canglan_events（无 context、无 UA 列、无 IP）：
--   id uuid pk, created_at timestamptz, event_time timestamptz,
--   device_id text, session_id text, seq int, name text, props jsonb, app_version text
-- UA 只出现在 first_open（以及 2026-11-29 之后的 session_start）的 props.ua。
-- IP 未写入本表；云存档 / 竞技场只有 ip_hash，不用于本报告。
--
-- 判定测试设备（见 canglan_private.canglan_device_flags.is_test）的规则：
--   1) device_id 以 TEST- 开头，或等于 preview
--   2) 任意事件的 props.ua 匹配 HeadlessChrome / Headless / Playwright / Puppeteer / Chrome-Lighthouse
--      —— 且该设备没有任何非自动化 UA
--   3) 没有任何真人 UA，且 first_open / session_start 里出现过的视口全部属于
--      Playwright 脚本用的三套尺寸：844x390、932x430、667x375（至少有一个视口）
-- 不用“事件很少”当条件：新玩家也可能只有几次打开。
-- 不用领主名：事件里不存名字；云端虽有 LangTest / Aldric 等测试名，真人也可以起相同名字。
--
-- 时区：Europe/London（与开发者所在时区一致）。“昨天”是伦敦日历昨天。

create schema if not exists canglan_private;
-- 不改 schema 级权限：anon 已有 USAGE，云存档 / 竞技场的 public RPC 依赖它。
-- 下面三个视图单独收回 anon / authenticated / public 的权限，不能当 RPC 调用。

create or replace view canglan_private.canglan_device_flags
    with (security_invoker = true) as
with ev as (
  select
    device_id,
    bool_or(device_id ~* '^(TEST-|preview$)') as named_test,
    bool_or(
      coalesce(props->>'ua', '') ~* 'HeadlessChrome|Headless|Playwright|Puppeteer|Chrome-Lighthouse'
    ) as auto_ua,
    bool_or(
      coalesce(props->>'ua', '') <> ''
      and props->>'ua' !~* 'HeadlessChrome|Headless|Playwright|Puppeteer|Chrome-Lighthouse'
    ) as human_ua,
    array_agg(distinct (props->>'w') || 'x' || (props->>'h'))
      filter (where name in ('first_open', 'session_start') and props ? 'w' and props ? 'h') as viewports,
    min(created_at) as first_seen,
    max(created_at) as last_seen,
    count(*) as events
  from public.canglan_events
  group by 1
)
select
  device_id,
  first_seen,
  last_seen,
  events,
  named_test,
  auto_ua,
  human_ua,
  viewports,
  (
    named_test
    or (auto_ua and not human_ua)
    or (
      not human_ua
      and coalesce(cardinality(viewports), 0) > 0
      and viewports <@ array['844x390', '932x430', '667x375']::text[]
    )
  ) as is_test
from ev;

create or replace view canglan_private.canglan_real_devices
    with (security_invoker = true) as
select device_id, first_seen, last_seen, events, human_ua, viewports
from canglan_private.canglan_device_flags
where not is_test;

create or replace view canglan_private.canglan_real_events
    with (security_invoker = true) as
select e.*
from public.canglan_events e
join canglan_private.canglan_real_devices d on d.device_id = e.device_id;

revoke all on canglan_private.canglan_device_flags,
              canglan_private.canglan_real_devices,
              canglan_private.canglan_real_events
  from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 日报（整段一起跑会返回最后一条 select；建议在编辑器里分段执行）
-- ---------------------------------------------------------------------------

-- A) 总览：昨天 / 累计
with params as (
  select (timezone('Europe/London', now()))::date as today
),
yesterday as (
  select
    (select today - 1 from params) as day,
    count(*) filter (where (timezone('Europe/London', first_seen))::date
                       <= (select today - 1 from params)) as total_real_to_date,
    count(*) filter (where (timezone('Europe/London', first_seen))::date
                       = (select today - 1 from params)) as new_players
  from canglan_private.canglan_real_devices
),
dau as (
  select count(distinct e.device_id) as distinct_players
  from canglan_private.canglan_real_events e
  where (timezone('Europe/London', e.created_at))::date = (select today - 1 from params)
)
select
  y.day as london_day,
  d.distinct_players as yesterday_distinct_real_players,
  y.new_players as yesterday_new_real_players,
  y.total_real_to_date as total_distinct_real_players_to_date
from yesterday y cross join dau d;

-- B) 近 7 个伦敦日趋势（含今天到目前为止）
with params as (
  select (timezone('Europe/London', now()))::date as today
),
days as (
  select generate_series((select today - 6 from params), (select today from params), interval '1 day')::date as day
),
firsts as (
  select device_id, (timezone('Europe/London', first_seen))::date as first_day
  from canglan_private.canglan_real_devices
)
select
  d.day as london_day,
  count(distinct e.device_id) as distinct_real_players,
  count(distinct f.device_id) as new_real_players
from days d
left join canglan_private.canglan_real_events e
  on (timezone('Europe/London', e.created_at))::date = d.day
left join firsts f on f.first_day = d.day
group by d.day
order by d.day;

-- C) 新手引导与最远关卡（真实玩家，累计）
select
  (select count(*) from canglan_private.canglan_real_devices) as real_devices,
  count(distinct e.device_id) filter (where e.name = 'first_open') as sent_first_open,
  count(distinct e.device_id) filter (where e.name = 'tutorial_complete') as tutorial_complete,
  count(distinct e.device_id) filter (where e.name = 'tutorial_skip') as tutorial_skip,
  count(distinct e.device_id) filter (where e.name = 'stage_win') as won_a_stage,
  max((e.props->>'stage')::int) filter (
    where e.name = 'stage_win' and e.props->>'stage' ~ '^\d+$'
  ) as furthest_stage_won
from canglan_private.canglan_real_events e;

-- D) 每个真实设备最远通关（便于看卡关）
select
  d.device_id,
  (timezone('Europe/London', d.first_seen)) as first_seen_london,
  (timezone('Europe/London', d.last_seen)) as last_seen_london,
  d.events,
  max((e.props->>'stage')::int) filter (
    where e.name = 'stage_win' and e.props->>'stage' ~ '^\d+$'
  ) as furthest_stage_won,
  bool_or(e.name = 'tutorial_complete') as tutorial_complete,
  bool_or(e.name = 'tutorial_skip') as tutorial_skip
from canglan_private.canglan_real_devices d
left join canglan_private.canglan_real_events e on e.device_id = d.device_id
group by d.device_id, d.first_seen, d.last_seen, d.events
order by d.first_seen;

-- E) 核对：测试 vs 真实（不必每天跑）
select is_test, count(*) as devices, sum(events) as events
from canglan_private.canglan_device_flags
group by 1
order by 1;

-- F) 来源与邀请（真实玩家，累计）
-- first_open.props.src / utm（?src= 或 ?utm_source=）；ref 为邀请码
select
  coalesce(nullif(e.props->>'src', ''), '(direct)') as src,
  count(distinct e.device_id) as real_devices
from canglan_private.canglan_real_events e
where e.name = 'first_open'
group by 1
order by real_devices desc, src;

select
  coalesce(nullif(e.props->>'ref', ''), '(none)') as ref,
  count(distinct e.device_id) as arrivals
from canglan_private.canglan_real_events e
where e.name in ('first_open', 'ref_arrival')
  and coalesce(e.props->>'ref', '') <> ''
group by 1
order by arrivals desc;

-- 昨天（伦敦日）的来源
with params as (
  select (timezone('Europe/London', now()))::date as today
)
select
  coalesce(nullif(e.props->>'src', ''), '(direct)') as src,
  count(distinct e.device_id) as yesterday_new_or_first_open
from canglan_private.canglan_real_events e
where e.name = 'first_open'
  and (timezone('Europe/London', e.created_at))::date = (select today - 1 from params)
group by 1
order by yesterday_new_or_first_open desc;

-- 邀请奖励领取（后台表，仅项目所有者可查；被邀请人欢迎礼只记在事件里）
select
  count(*) as registered_codes,
  (select count(*) from canglan_private.invite_arrivals) as arrivals,
  (select count(*) from canglan_private.invite_arrivals where claimed_at is not null) as claimed,
  (select coalesce(sum(claim_total), 0) from canglan_private.invite_codes) as inviter_claims_total
from canglan_private.invite_codes;
