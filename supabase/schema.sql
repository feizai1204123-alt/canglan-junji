-- 苍岚军纪 数据后台（Supabase / Postgres）。幂等，可重复执行。
-- 玩家端（匿名 anon）只能通过 RPC 写入，不能读任何数据。

create table if not exists public.canglan_events (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  event_time  timestamptz,                 -- 客户端记录的事件时间
  device_id   text not null,
  session_id  text,
  seq         integer,                     -- 设备内事件序号，用于重试去重
  name        text not null,
  props       jsonb not null default '{}'::jsonb,
  app_version text,
  constraint canglan_events_len check (
    char_length(device_id) between 1 and 80
    and char_length(name) between 1 and 60
    and coalesce(char_length(session_id), 0) <= 80
    and coalesce(char_length(app_version), 0) <= 60
    and pg_column_size(props) <= 4096
  )
);
create unique index if not exists canglan_events_dedupe on public.canglan_events (device_id, seq);
create index if not exists canglan_events_name_time on public.canglan_events (name, created_at);
create index if not exists canglan_events_device_time on public.canglan_events (device_id, created_at);

create table if not exists public.canglan_feedback (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  client_id   text,                        -- 客户端生成的反馈编号，用于重试去重
  device_id   text,
  category    text,
  rating      smallint check (rating between 1 and 5),
  text        text not null,
  contact     text,
  context     jsonb not null default '{}'::jsonb,
  app_version text,
  ua          text,
  constraint canglan_feedback_len check (
    char_length(text) between 1 and 4000
    and coalesce(char_length(contact), 0) <= 200
    and coalesce(char_length(category), 0) <= 40
    and coalesce(char_length(device_id), 0) <= 80
    and coalesce(char_length(client_id), 0) <= 80
    and coalesce(char_length(app_version), 0) <= 60
    and coalesce(char_length(ua), 0) <= 300
    and pg_column_size(context) <= 4096
  )
);
create unique index if not exists canglan_feedback_dedupe on public.canglan_feedback (client_id);

alter table public.canglan_events   enable row level security;
alter table public.canglan_feedback enable row level security;

revoke all on public.canglan_events, public.canglan_feedback from anon, authenticated;
grant insert on public.canglan_events, public.canglan_feedback to anon;

drop policy if exists canglan_events_anon_insert on public.canglan_events;
create policy canglan_events_anon_insert on public.canglan_events
  for insert to anon with check (true);   -- 长度/大小由表的 CHECK 约束保证
drop policy if exists canglan_feedback_anon_insert on public.canglan_feedback;
create policy canglan_feedback_anon_insert on public.canglan_feedback
  for insert to anon with check (true);
-- 不建任何 select/update/delete 策略：anon 读不到、改不了。

-- RPC：直接接收游戏原本发出的 JSON，不用改游戏的请求格式。
-- 参数必须是“无名”的单个 jsonb，PostgREST 才会把整个请求体当作它。
-- SECURITY INVOKER：以调用者(anon)身份执行，仍受上面的 RLS 约束。
drop function if exists public.canglan_ingest_events(jsonb);
create function public.canglan_ingest_events(jsonb)
returns void language plpgsql security invoker set search_path = public as $$
begin
  if jsonb_typeof($1->'events') <> 'array' or jsonb_array_length($1->'events') > 100 then
    raise exception 'bad events';
  end if;
  insert into public.canglan_events (event_time, device_id, session_id, seq, name, props, app_version)
  select case when (e->>'t') ~ '^\d{10,14}$' then to_timestamp((e->>'t')::bigint / 1000.0) end,
         left($1->>'installId', 80),
         left(e->>'s', 80),
         case when (e->>'n') ~ '^\d{1,9}$' then (e->>'n')::int end,
         left(e->>'e', 60),
         case when jsonb_typeof(e->'d') = 'object' then e->'d' else '{}'::jsonb end,
         left($1->>'build', 60)
  from jsonb_array_elements($1->'events') e
  where e->>'e' is not null and $1->>'installId' is not null
  on conflict do nothing;
end $$;

drop function if exists public.canglan_ingest_feedback(jsonb);
create function public.canglan_ingest_feedback(jsonb)
returns void language plpgsql security invoker set search_path = public as $$
begin
  insert into public.canglan_feedback (client_id, device_id, category, text, contact, context, app_version, ua)
  values (left($1->>'id', 80), left($1->>'device', 80), left($1->>'category', 40),
          left($1->>'text', 4000), left(nullif($1->>'contact', ''), 200),
          case when jsonb_typeof($1->'context') = 'object' then $1->'context' else '{}'::jsonb end,
          left($1#>>'{context,build}', 60), left($1#>>'{context,ua}', 300))
  on conflict do nothing;
end $$;

revoke all on function public.canglan_ingest_events(jsonb), public.canglan_ingest_feedback(jsonb) from public;
grant execute on function public.canglan_ingest_events(jsonb), public.canglan_ingest_feedback(jsonb) to anon;
