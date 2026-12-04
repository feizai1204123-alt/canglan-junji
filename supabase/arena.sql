-- 苍岚军纪 · 竞技场（异步 PvP）后台。幂等，可重复执行。
-- 设计：
--   * 所有表都在非公开 schema canglan_private 里（PostgREST 不暴露），开启 RLS 且不给 anon 任何表权限。
--   * 真正干活的是 canglan_private 里的 SECURITY DEFINER 函数；public 里只有同名的 SECURITY INVOKER 薄包装，
--     anon 只能通过这些 RPC 读写，且只能看到：领主名、积分、段位、战力、阵容摘要。设备号/密钥哈希/IP 哈希永远不出库。
--   * 身份：客户端生成的 installId(device) + 本机随机密钥(secret，只存 sha256)。
--   * 战斗在客户端模拟（client-authoritative），服务端只做：阵容合法性与战力重算、频率限制、结果合理性检查、积分结算。
create schema if not exists canglan_private;
revoke all on schema canglan_private from public;
grant usage on schema canglan_private to anon, authenticated;

-- ---------- 静态数据：英雄与兵种（与客户端 G / W 一致，用于服务端重算战力） ----------
create table if not exists canglan_private.arena_troops (
  troop text primary key, hp numeric not null, atk numeric not null, def numeric not null, soldiers int not null
);
create table if not exists canglan_private.arena_heroes (
  def_id text primary key, stars int not null check (stars between 1 and 5),
  troop text not null references canglan_private.arena_troops(troop)
);
create index if not exists arena_heroes_troop on canglan_private.arena_heroes (troop);
insert into canglan_private.arena_troops values
  ('infantry',1080,49,16,8),('archer',980,51,13,8),('crossbow',1000,53,14,6),('cavalry',1060,52,15,5),
  ('horseArcher',990,50,13,5),('priest',1020,47,14,5),('barbarian',1100,52,14,6)
on conflict (troop) do update set hp=excluded.hp, atk=excluded.atk, def=excluded.def, soldiers=excluded.soldiers;
insert into canglan_private.arena_heroes values
  ('tobin',3,'infantry'),('milei',3,'archer'),('brook',3,'crossbow'),('duncan',3,'cavalry'),('naya',3,'horseArcher'),
  ('oran',3,'priest'),('grom',3,'barbarian'),('lina',3,'archer'),('kalan',4,'infantry'),('iora',4,'crossbow'),
  ('reven',4,'cavalry'),('sewen',4,'priest'),('velan',4,'horseArcher'),('hoke',4,'barbarian'),('ash',1,'infantry'),
  ('xiaohe',1,'archer'),('tiedan',1,'crossbow'),('maifu',1,'cavalry'),('ayi',1,'horseArcher'),('xiaoseng',1,'priest'),
  ('shitou',1,'barbarian'),('queer',1,'archer'),('zhoumeng',2,'infantry'),('linxia',2,'archer'),('hannu',2,'crossbow'),
  ('zhaole',2,'cavalry'),('shana',2,'horseArcher'),('mingxin',2,'priest'),('batu',2,'barbarian'),('chengshou',2,'infantry'),
  ('canglan',5,'infantry'),('shuangxian',5,'archer'),('leiji',5,'crossbow'),('zhuri',5,'cavalry'),('shenghui',5,'priest'),
  ('lieyue',5,'barbarian')
on conflict (def_id) do update set stars=excluded.stars, troop=excluded.troop;

-- ---------- 玩家 / 战斗 / 赛季 / 限流 ----------
create table if not exists canglan_private.arena_players (
  id            uuid primary key default gen_random_uuid(),
  device_id     text unique,                -- null = 机器人
  secret_hash   text,
  ip_hash       text,
  name          text not null,
  is_bot        boolean not null default false,
  rating        int not null default 1000,
  peak          int not null default 1000,
  season        date not null,
  lineup        jsonb,                      -- 服务端规范化后的防守阵容
  power         int not null default 0,
  defense_at    timestamptz,
  wins int not null default 0, losses int not null default 0,
  def_wins int not null default 0, def_losses int not null default 0,
  day           date,                       -- attacks_used 对应的日期（北京时间）
  attacks_used  int not null default 0,
  daily_claimed date,
  season_claimed date,                      -- 已领奖的赛季（周一日期）
  suspicion     int not null default 0,
  flagged       boolean not null default false,   -- 影子池：不进排行榜、只匹配到机器人
  flag_reason   text,
  log_seen_at   timestamptz not null default now(),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint arena_players_name_len check (char_length(name) between 1 and 12),
  constraint arena_players_lineup_size check (lineup is null or pg_column_size(lineup) <= 4096)
);
drop index if exists canglan_private.arena_players_rating;  -- 匹配按 abs(积分差) 排序，用不上索引
create index if not exists arena_players_board on canglan_private.arena_players (season, rating desc) where not is_bot and not flagged;
drop index if exists canglan_private.arena_players_ip;      -- 注册限流走 arena_rl

create table if not exists canglan_private.arena_battles (
  id              uuid primary key default gen_random_uuid(),
  created_at      timestamptz not null default now(),
  finished_at     timestamptz,
  season          date not null,
  day             date not null,
  attacker        uuid not null references canglan_private.arena_players(id) on delete cascade,
  defender        uuid not null references canglan_private.arena_players(id) on delete cascade,
  attacker_power  int not null,
  defender_power  int not null,
  attacker_lineup jsonb not null,
  defender_lineup jsonb not null,
  att_rating_before int not null,
  def_rating_before int not null,
  status          text not null default 'pending' check (status in ('pending','done','abandoned','rejected')),
  win             boolean,
  seconds         int,
  att_delta       int not null default 0,
  def_delta       int not null default 0,
  reason          text
);
create index if not exists arena_battles_attacker on canglan_private.arena_battles (attacker, created_at desc);
create index if not exists arena_battles_defender on canglan_private.arena_battles (defender, created_at desc);
create index if not exists arena_battles_pending on canglan_private.arena_battles (attacker) where status = 'pending';

create table if not exists canglan_private.arena_history (
  player  uuid not null references canglan_private.arena_players(id) on delete cascade,
  season  date not null,
  rating  int not null,
  primary key (player, season)
);
create index if not exists arena_history_rank on canglan_private.arena_history (season, rating desc);

-- 云存档：竞技场身份跟着存档账号走（cloudsave.sql 里的 cloud_devices / cloud_accounts）
alter table canglan_private.arena_players add column if not exists cloud_account uuid;
create unique index if not exists arena_players_cloud on canglan_private.arena_players (cloud_account) where cloud_account is not null;

create table if not exists canglan_private.arena_rl (
  key text not null, bucket text not null, window_start timestamptz not null, n int not null,
  primary key (key, bucket)
);

alter table canglan_private.arena_troops  enable row level security;
alter table canglan_private.arena_heroes  enable row level security;
alter table canglan_private.arena_players enable row level security;
alter table canglan_private.arena_battles enable row level security;
alter table canglan_private.arena_history enable row level security;
alter table canglan_private.arena_rl      enable row level security;
revoke all on all tables in schema canglan_private from public, anon, authenticated;
-- 显式“全部拒绝”策略（同时消除 advisor 的 rls_enabled_no_policy 提示）：只有 SECURITY DEFINER 函数（所有者 postgres，绕过 RLS）能读写。
do $$ declare t text; begin
  foreach t in array array['arena_troops','arena_heroes','arena_players','arena_battles','arena_history','arena_rl'] loop
    execute format('drop policy if exists %I on canglan_private.%I', t || '_deny', t);
    execute format('create policy %I on canglan_private.%I as restrictive for all to anon, authenticated using (false) with check (false)', t || '_deny', t);
  end loop;
end $$;

-- ---------- 工具函数 ----------
create or replace function canglan_private.arena_today() returns date
language sql stable set search_path = '' as $$ select (now() at time zone 'Asia/Shanghai')::date $$;
-- 赛季 = 北京时间的自然周，用周一日期标识
create or replace function canglan_private.arena_season() returns date
language sql stable set search_path = '' as $$
  select (date_trunc('week', now() at time zone 'Asia/Shanghai'))::date $$;
create or replace function canglan_private.arena_season_end(s date) returns timestamptz
language sql immutable set search_path = '' as $$ select ((s + 7)::timestamp at time zone 'Asia/Shanghai') $$;

create or replace function canglan_private.arena_tier(r int) returns text
language sql immutable set search_path = '' as $$
  select case when r >= 1700 then '王者' when r >= 1500 then '铂金' when r >= 1300 then '黄金'
              when r >= 1100 then '白银' else '青铜' end $$;
create or replace function canglan_private.arena_daily_reward(r int) returns jsonb
language sql immutable set search_path = '' as $$
  select case when r >= 1700 then '{"gold":900,"gems":30}' when r >= 1500 then '{"gold":600,"gems":20}'
              when r >= 1300 then '{"gold":400,"gems":15}' when r >= 1100 then '{"gold":250,"gems":10}'
              else '{"gold":150,"gems":5}' end::jsonb $$;
create or replace function canglan_private.arena_season_reward(rnk int, r int) returns jsonb
language sql immutable set search_path = '' as $$
  select case when rnk = 1 then '{"gold":5000,"gems":300}' when rnk <= 3 then '{"gold":3000,"gems":200}'
              when rnk <= 10 then '{"gold":2000,"gems":120}' when rnk <= 50 then '{"gold":1200,"gems":80}'
              when rnk <= 100 then '{"gold":800,"gems":50}' else '{"gold":400,"gems":20}' end::jsonb $$;

-- 战力：与客户端 X(_(def, hero, W[troop])) 完全一致
create or replace function canglan_private.arena_hero_power(
  p_troop text, p_stars int, p_level int, p_weapon int, p_armor int, p_trinket int, p_drill int, p_extra int
) returns int language plpgsql stable set search_path = '' as $$
declare t record; i numeric; cap int; u int; w numeric; b numeric; hp numeric; atk numeric; df numeric;
begin
  select * into t from canglan_private.arena_troops where troop = p_troop;
  if not found then return 0; end if;
  i := (array[1, 1.35, 1.8, 2.4, 3.2])[p_stars];
  cap := (array[8, 9, 10, 11, 12])[p_stars];
  u := least(cap, greatest(t.soldiers, t.soldiers + greatest(0, p_extra)));
  w := u::numeric / t.soldiers;
  b := 1 + greatest(0, least(10, p_drill)) * 0.08;
  hp  := t.hp  * i * (1 + (p_level - 1) * 0.085) * (1 + p_armor * 0.05) * w * b;
  atk := t.atk * i * (1 + (p_level - 1) * 0.1) * (1 + p_weapon * 0.055) * w * b;
  df  := t.def * i * (1 + (p_level - 1) * 0.07) * (1 + p_armor * 0.03) * (1 + p_trinket * 0.04);
  return round(hp * 0.12 + atk * 7 + df * 4);
end $$;

-- 读取 0..hi 的整数字段；格式不对直接拒绝（说明数据被改过）
create or replace function canglan_private.arena_int(e jsonb, k text, lo int, hi int) returns int
language plpgsql immutable set search_path = '' as $$
declare v text := e->>k; n int;
begin
  if v is null then return lo; end if;
  if v !~ '^\d{1,3}$' then raise exception 'arena:bad_lineup' using hint = k; end if;
  n := v::int;
  if n < lo or n > hi then raise exception 'arena:bad_lineup' using hint = k; end if;
  return n;
end $$;

-- 校验并规范化阵容：返回 {lineup:[...], power:int}
create or replace function canglan_private.arena_lineup(p jsonb) returns jsonb
language plpgsql stable set search_path = '' as $$
declare e jsonb; h record; out jsonb := '[]'::jsonb; total int := 0; slots int[] := '{}';
        s int; lv int; wp int; ar int; tr int; dr int; ex int; pw int;
begin
  if p is null or jsonb_typeof(p) <> 'array' or jsonb_array_length(p) < 1 or jsonb_array_length(p) > 6 then
    raise exception 'arena:bad_lineup' using hint = 'size';
  end if;
  for e in select value from jsonb_array_elements(p) loop
    if jsonb_typeof(e) <> 'object' then raise exception 'arena:bad_lineup' using hint = 'item'; end if;
    select * into h from canglan_private.arena_heroes where def_id = e->>'defId';
    if not found then raise exception 'arena:bad_lineup' using hint = 'defId'; end if;
    s  := canglan_private.arena_int(e, 'slot', 0, 5);
    if s = any(slots) then raise exception 'arena:bad_lineup' using hint = 'slot'; end if;
    slots := slots || s;
    lv := canglan_private.arena_int(e, 'level', 1, 20);
    wp := canglan_private.arena_int(e, 'weapon', 0, 10);
    ar := canglan_private.arena_int(e, 'armor', 0, 10);
    tr := canglan_private.arena_int(e, 'trinket', 0, 10);
    dr := canglan_private.arena_int(e, 'drill', 0, 10);
    ex := canglan_private.arena_int(e, 'extra', 0, 12);
    pw := canglan_private.arena_hero_power(h.troop, h.stars, lv, wp, ar, tr, dr, ex);
    total := total + pw;
    out := out || jsonb_build_object('slot', s, 'defId', h.def_id, 'stars', h.stars, 'troop', h.troop, 'level', lv,
      'weapon', wp, 'armor', ar, 'trinket', tr, 'drill', dr, 'extra', ex, 'power', pw);
  end loop;
  return jsonb_build_object('lineup', out, 'power', total);
end $$;

-- 给外部看的阵容摘要（不含装备细节）
create or replace function canglan_private.arena_lineup_summary(l jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('slot', x->'slot', 'defId', x->'defId', 'stars', x->'stars', 'level', x->'level')
         order by (x->>'slot')::int), '[]'::jsonb)
  from jsonb_array_elements(coalesce(l, '[]'::jsonb)) x $$;

-- 固定窗口限流
create or replace function canglan_private.arena_rate(p_key text, p_bucket text, p_limit int, p_window interval) returns void
language plpgsql set search_path = '' as $$
declare r record;
begin
  insert into canglan_private.arena_rl as rl (key, bucket, window_start, n) values (p_key, p_bucket, now(), 1)
  on conflict (key, bucket) do update set
    n = case when rl.window_start < now() - p_window then 1 else rl.n + 1 end,
    window_start = case when rl.window_start < now() - p_window then now() else rl.window_start end
  returning * into r;
  if r.n > p_limit then raise exception 'arena:rate_limited' using hint = p_bucket; end if;
end $$;

create or replace function canglan_private.arena_ip_hash() returns text
language plpgsql stable set search_path = '' as $$
declare ip text;
begin
  begin
    ip := split_part(coalesce(current_setting('request.headers', true)::json->>'x-forwarded-for', ''), ',', 1);
  exception when others then ip := '';
  end;
  return encode(sha256(convert_to('canglan-ip:' || coalesce(ip, ''), 'UTF8')), 'hex');
end $$;

-- 新赛季：懒结算。旧赛季积分存档，积分向 1000 回落一半。
create or replace function canglan_private.arena_touch(p_id uuid) returns void
language plpgsql set search_path = '' as $$
declare p record; cur date := canglan_private.arena_season();
begin
  select * into p from canglan_private.arena_players where id = p_id for update;
  if not found or p.is_bot or p.season = cur then return; end if;
  insert into canglan_private.arena_history (player, season, rating) values (p.id, p.season, p.rating)
  on conflict (player, season) do nothing;
  update canglan_private.arena_players
     set rating = 1000 + (p.rating - 1000) / 2, season = cur, updated_at = now()
   where id = p.id;
end $$;

create or replace function canglan_private.arena_clean_name(p text) returns text
language sql immutable set search_path = '' as $$
  select coalesce(nullif(left(btrim(regexp_replace(coalesce(p, ''), '[[:cntrl:]<>&"''`\\]', '', 'g')), 12), ''), '无名领主') $$;

-- 按设备找竞技场玩家：先按原设备号；找不到再看这台设备是否通过云存档绑定了某个账号（换机恢复后）。
-- 返回 id 为空的记录 = 没有；密钥不对直接拒绝。
create or replace function canglan_private.arena_find(p_device text, p_secret text) returns canglan_private.arena_players
language plpgsql set search_path = '' as $$
declare p canglan_private.arena_players; h text := encode(sha256(convert_to(p_secret, 'UTF8')), 'hex');
begin
  select * into p from canglan_private.arena_players where device_id = p_device;
  if found then
    if p.secret_hash <> h then raise exception 'arena:auth'; end if;
    return p;
  end if;
  select pl.* into p from canglan_private.cloud_devices l
    join canglan_private.arena_players pl on pl.cloud_account = l.account_id
   where l.device_id = p_device and l.secret_hash = h;
  return p;
end $$;

-- 鉴权（并做全局限流 + 赛季懒结算 + 超时的挑战按失败结算）
create or replace function canglan_private.arena_auth(p_device text, p_secret text) returns canglan_private.arena_players
language plpgsql set search_path = '' as $$
declare p canglan_private.arena_players;
begin
  if p_device is null or char_length(p_device) not between 4 and 80 or p_secret is null or char_length(p_secret) not between 16 and 128 then
    raise exception 'arena:auth';
  end if;
  p := canglan_private.arena_find(p_device, p_secret);
  if p.id is null then raise exception 'arena:not_registered'; end if;
  perform canglan_private.arena_rate('p:' || p.id, 'call', 400, interval '1 hour');
  perform canglan_private.arena_touch(p.id);
  perform canglan_private.arena_expire(p.id, interval '15 minutes');
  select * into p from canglan_private.arena_players where id = p.id;
  return p;
end $$;

-- Elo 结算（不含写 battle 行）。返回 [att_delta, def_delta]
create or replace function canglan_private.arena_elo(ra int, rd int, win boolean, def_bot boolean) returns int[]
language plpgsql immutable set search_path = '' as $$
declare ex numeric := 1 / (1 + power(10, (rd - ra) / 400.0)); da int; dd int;
begin
  if win then da := greatest(4, round(32 * (1 - ex))); dd := -round(da * 0.5);
  else da := -least(24, round(24 * ex)); dd := round(-da * 0.5); end if;
  if def_bot then dd := 0; end if;
  return array[da, dd];
end $$;

create or replace function canglan_private.arena_apply(b canglan_private.arena_battles, p_win boolean, p_status text, p_seconds int, p_reason text)
returns int[] language plpgsql set search_path = '' as $$
declare a canglan_private.arena_players; d canglan_private.arena_players; dl int[] := array[0, 0];
begin
  perform canglan_private.arena_touch(b.defender);
  select * into a from canglan_private.arena_players where id = b.attacker for update;
  select * into d from canglan_private.arena_players where id = b.defender for update;
  if p_status in ('done', 'abandoned') then
    dl := canglan_private.arena_elo(a.rating, d.rating, p_win, d.is_bot);
    update canglan_private.arena_players set rating = greatest(0, rating + dl[1]), peak = greatest(peak, rating + dl[1]),
      wins = wins + (case when p_win then 1 else 0 end), losses = losses + (case when p_win then 0 else 1 end), updated_at = now()
      where id = a.id;
    if not d.is_bot then
      update canglan_private.arena_players set rating = greatest(0, rating + dl[2]), peak = greatest(peak, rating + dl[2]),
        def_wins = def_wins + (case when p_win then 0 else 1 end), def_losses = def_losses + (case when p_win then 1 else 0 end), updated_at = now()
        where id = d.id;
    end if;
  end if;
  update canglan_private.arena_battles set status = p_status, win = p_win, seconds = p_seconds, att_delta = dl[1], def_delta = dl[2],
    reason = p_reason, finished_at = now() where id = b.id;
  return dl;
end $$;

-- 未提交结果的挑战：超时 / 再开新战时按失败结算（防止“输了就退出”保分）
create or replace function canglan_private.arena_expire(p_id uuid, p_age interval) returns void
language plpgsql set search_path = '' as $$
declare b canglan_private.arena_battles;
begin
  for b in select * from canglan_private.arena_battles where attacker = p_id and status = 'pending' and created_at < now() - p_age loop
    perform canglan_private.arena_apply(b, false, 'abandoned', null, 'timeout');
  end loop;
end $$;

-- ---------- 对外 RPC（内部实现） ----------
create or replace function canglan_private.arena_status_json(p canglan_private.arena_players) returns jsonb
-- volatile：要看到同一语句里 arena_touch / 结算刚写入的数据（stable 函数用的是语句开始时的快照）
language plpgsql volatile set search_path = '' as $$
declare today date := canglan_private.arena_today(); cur date := canglan_private.arena_season();
        used int; rnk int; last date := cur - 7; h record; lrank int; unread int;
begin
  used := case when p.day = today then p.attacks_used else 0 end;
  if not p.flagged and p.lineup is not null then
    select count(*) + 1 into rnk from canglan_private.arena_players x
     where x.season = cur and not x.is_bot and not x.flagged and x.lineup is not null and x.rating > p.rating;
  end if;
  select * into h from canglan_private.arena_history where player = p.id and season = last;
  if found then
    select count(*) + 1 into lrank from (
      select hh.rating from canglan_private.arena_history hh join canglan_private.arena_players pp on pp.id = hh.player
       where hh.season = last and not pp.flagged and hh.rating > h.rating
      union all
      select pp.rating from canglan_private.arena_players pp where pp.season = last and not pp.is_bot and not pp.flagged
       and pp.lineup is not null and pp.rating > h.rating) z;
  end if;
  select count(*) into unread from canglan_private.arena_battles
   where defender = p.id and status in ('done', 'abandoned') and finished_at > p.log_seen_at;
  return jsonb_build_object(
    'me', jsonb_build_object('id', p.id, 'name', p.name, 'rating', p.rating, 'tier', canglan_private.arena_tier(p.rating),
          'peak', p.peak, 'wins', p.wins, 'losses', p.losses, 'defWins', p.def_wins, 'defLosses', p.def_losses,
          'power', p.power, 'hasDefense', p.lineup is not null, 'lineup', canglan_private.arena_lineup_summary(p.lineup),
          'rank', rnk, 'flagged', p.flagged),
    'attacks', jsonb_build_object('used', used, 'max', 5, 'left', greatest(0, 5 - used)),
    'daily', jsonb_build_object('reward', canglan_private.arena_daily_reward(p.rating),
          'claimed', coalesce(p.daily_claimed = today, false), 'claimable', coalesce(p.daily_claimed, '1970-01-01'::date) <> today and used > 0),
    'season', jsonb_build_object('id', cur, 'endsAt', canglan_private.arena_season_end(cur)),
    'lastSeason', case when h.player is null then null else jsonb_build_object('id', last, 'rating', h.rating, 'rank', lrank,
          'reward', canglan_private.arena_season_reward(lrank, h.rating), 'claimed', coalesce(p.season_claimed = last, false),
          'claimable', coalesce(p.season_claimed, '1970-01-01'::date) <> last) end,
    'unreadDefenses', unread,
    'serverTime', now());
end $$;

create or replace function canglan_private.arena_register(p_device text, p_secret text, p_name text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare p canglan_private.arena_players; ip text := canglan_private.arena_ip_hash();
begin
  if p_device is null or char_length(p_device) not between 4 and 80 or p_secret is null or char_length(p_secret) not between 16 and 128 then
    raise exception 'arena:auth';
  end if;
  p := canglan_private.arena_find(p_device, p_secret);
  if p.id is not null then
    p := canglan_private.arena_auth(p_device, p_secret);
    if p_name is not null and canglan_private.arena_clean_name(p_name) <> p.name then
      update canglan_private.arena_players set name = canglan_private.arena_clean_name(p_name), updated_at = now() where id = p.id returning * into p;
    end if;
    return canglan_private.arena_status_json(p);
  end if;
  perform canglan_private.arena_rate('ip:' || ip, 'register', 20, interval '1 hour');
  insert into canglan_private.arena_players (device_id, secret_hash, ip_hash, name, season, cloud_account)
  values (p_device, encode(sha256(convert_to(p_secret, 'UTF8')), 'hex'), ip, canglan_private.arena_clean_name(p_name), canglan_private.arena_season(),
          (select l.account_id from canglan_private.cloud_devices l
            where l.device_id = p_device and l.secret_hash = encode(sha256(convert_to(p_secret, 'UTF8')), 'hex')
              and not exists (select 1 from canglan_private.arena_players x where x.cloud_account = l.account_id)))
  returning * into p;
  return canglan_private.arena_status_json(p);
end $$;

create or replace function canglan_private.arena_status(p_device text, p_secret text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  return canglan_private.arena_status_json(canglan_private.arena_auth(p_device, p_secret));
end $$;

create or replace function canglan_private.arena_set_defense(p_device text, p_secret text, p_name text, p_lineup jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare p canglan_private.arena_players := canglan_private.arena_auth(p_device, p_secret); v jsonb; pw int; susp int := 0; why text;
begin
  perform canglan_private.arena_rate('p:' || p.id, 'defense', 30, interval '1 hour');
  v := canglan_private.arena_lineup(p_lineup);
  pw := (v->>'power')::int;
  -- 合理性：短时间内战力暴涨（6 小时内超过 2.5 倍且增加 2 万以上）记一次可疑
  if p.lineup is not null and p.defense_at > now() - interval '6 hours' and pw > p.power * 2.5 and pw - p.power > 20000 then
    susp := 1; why := 'power_jump';
  end if;
  update canglan_private.arena_players
     set lineup = v->'lineup', power = pw, defense_at = now(),
         name = case when p_name is null then name else canglan_private.arena_clean_name(p_name) end,
         suspicion = suspicion + susp,
         flagged = flagged or suspicion + susp >= 3,
         flag_reason = coalesce(why, flag_reason), updated_at = now()
   where id = p.id returning * into p;
  return canglan_private.arena_status_json(p);
end $$;

create or replace function canglan_private.arena_opponents(p_device text, p_secret text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare p canglan_private.arena_players := canglan_private.arena_auth(p_device, p_secret); res jsonb;
begin
  perform canglan_private.arena_rate('p:' || p.id, 'opponents', 60, interval '1 hour');
  with cand as (
    select x.* from canglan_private.arena_players x
     where x.id <> p.id and x.lineup is not null
       and (x.is_bot or (not x.flagged and not p.flagged))      -- 可疑玩家只能打机器人
     order by abs(x.rating - p.rating) + (case when x.is_bot then 15 else 0 end)
     limit 15
  ), pick as (select * from cand order by random() limit 3)
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', name, 'rating', rating, 'tier', canglan_private.arena_tier(rating),
           'power', power, 'bot', is_bot, 'lineup', canglan_private.arena_lineup_summary(lineup)) order by rating), '[]'::jsonb)
    into res from pick;
  return jsonb_build_object('opponents', res, 'me', jsonb_build_object('rating', p.rating, 'power', p.power));
end $$;

create or replace function canglan_private.arena_attack_start(p_device text, p_secret text, p_opponent uuid, p_lineup jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare p canglan_private.arena_players := canglan_private.arena_auth(p_device, p_secret); d canglan_private.arena_players;
        today date := canglan_private.arena_today(); used int; v jsonb; b canglan_private.arena_battles; old canglan_private.arena_battles;
begin
  if p.lineup is null then raise exception 'arena:no_defense'; end if;
  used := case when p.day = today then p.attacks_used else 0 end;
  if used >= 5 then raise exception 'arena:no_attacks'; end if;
  select * into d from canglan_private.arena_players where id = p_opponent;
  if not found or d.id = p.id or d.lineup is null then raise exception 'arena:bad_opponent'; end if;
  if not d.is_bot and (d.flagged or p.flagged) then raise exception 'arena:bad_opponent'; end if;
  v := canglan_private.arena_lineup(p_lineup);
  -- 一次只能有一场未结算的挑战；上一场直接按失败结算
  for old in select * from canglan_private.arena_battles where attacker = p.id and status = 'pending' loop
    perform canglan_private.arena_apply(old, false, 'abandoned', null, 'replaced');
  end loop;
  perform canglan_private.arena_touch(d.id);
  select * into d from canglan_private.arena_players where id = p_opponent;
  select * into p from canglan_private.arena_players where id = p.id;
  update canglan_private.arena_players set day = today, attacks_used = used + 1, updated_at = now() where id = p.id;
  insert into canglan_private.arena_battles (season, day, attacker, defender, attacker_power, defender_power, attacker_lineup, defender_lineup,
           att_rating_before, def_rating_before)
  values (canglan_private.arena_season(), today, p.id, d.id, (v->>'power')::int, d.power, v->'lineup', d.lineup, p.rating, d.rating)
  returning * into b;
  return jsonb_build_object('token', b.id, 'attacksLeft', 4 - used,
    'opponent', jsonb_build_object('id', d.id, 'name', d.name, 'rating', d.rating, 'tier', canglan_private.arena_tier(d.rating),
      'power', d.power, 'bot', d.is_bot, 'lineup', d.lineup),
    'preview', jsonb_build_object('win', (canglan_private.arena_elo(p.rating, d.rating, true, d.is_bot))[1],
                                  'lose', (canglan_private.arena_elo(p.rating, d.rating, false, d.is_bot))[1]));
end $$;

create or replace function canglan_private.arena_attack_finish(p_device text, p_secret text, p_token uuid, p_win boolean, p_seconds int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare p canglan_private.arena_players := canglan_private.arena_auth(p_device, p_secret); b canglan_private.arena_battles;
        real_secs numeric; dl int[]; why text; st text := 'done'; won boolean := coalesce(p_win, false);
begin
  select * into b from canglan_private.arena_battles where id = p_token and attacker = p.id for update;
  if not found then raise exception 'arena:bad_token'; end if;
  if b.status <> 'pending' then raise exception 'arena:already_settled' using hint = b.status; end if;
  real_secs := extract(epoch from now() - b.created_at);
  -- 合理性检查（战斗在客户端模拟，服务端只能做下面这些）：
  -- 败北只会让提交者自己掉分，不做检查；只检查胜利。
  if won then
    if p_seconds is null or p_seconds < 3 or p_seconds > 900 then why := 'bad_seconds';
    elsif real_secs < 4 then why := 'too_fast';                                 -- 真实时间太短
    elsif p_seconds > real_secs * 3.5 + 10 then why := 'time_mismatch';         -- 战斗时长超过 ×3 倍速能达到的上限
    elsif b.defender_power > b.attacker_power * 2.5 then why := 'power_gap';    -- 以弱胜强差距过大
    end if;
  end if;
  p_seconds := least(greatest(coalesce(p_seconds, 0), 0), 900);
  if why is not null then
    st := 'rejected';
    update canglan_private.arena_players set suspicion = suspicion + 1, flagged = flagged or suspicion + 1 >= 3,
           flag_reason = why, updated_at = now() where id = p.id;
  end if;
  dl := canglan_private.arena_apply(b, won, st, p_seconds, why);
  select * into p from canglan_private.arena_players where id = p.id;
  return jsonb_build_object('status', st, 'reason', why, 'win', won, 'delta', dl[1], 'rating', p.rating,
    'tier', canglan_private.arena_tier(p.rating), 'tierBefore', canglan_private.arena_tier(b.att_rating_before),
    'status_full', canglan_private.arena_status_json(p));
end $$;

create or replace function canglan_private.arena_log(p_device text, p_secret text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare p canglan_private.arena_players := canglan_private.arena_auth(p_device, p_secret); res jsonb; seen timestamptz := p.log_seen_at;
begin
  select coalesce(jsonb_agg(j order by (j->>'at') desc), '[]'::jsonb) into res from (
    select jsonb_build_object('at', coalesce(b.finished_at, b.created_at), 'role', case when b.attacker = p.id then 'attack' else 'defense' end,
      'opponent', o.name, 'opponentTier', canglan_private.arena_tier(case when b.attacker = p.id then b.def_rating_before else b.att_rating_before end),
      'opponentPower', case when b.attacker = p.id then b.defender_power else b.attacker_power end,
      'opponentLineup', canglan_private.arena_lineup_summary(case when b.attacker = p.id then b.defender_lineup else b.attacker_lineup end),
      'win', case when b.attacker = p.id then b.win else not b.win end,
      'delta', case when b.attacker = p.id then b.att_delta else b.def_delta end,
      'status', b.status, 'bot', o.is_bot,
      'new', b.defender = p.id and b.finished_at > seen) as j
    from canglan_private.arena_battles b
    join canglan_private.arena_players o on o.id = case when b.attacker = p.id then b.defender else b.attacker end
    where (b.attacker = p.id or (b.defender = p.id and b.status in ('done', 'abandoned'))) and b.status <> 'pending'
    order by coalesce(b.finished_at, b.created_at) desc limit 30) z;
  update canglan_private.arena_players set log_seen_at = now() where id = p.id;
  return res;
end $$;

create or replace function canglan_private.arena_leaderboard() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('season', canglan_private.arena_season(), 'endsAt', canglan_private.arena_season_end(canglan_private.arena_season()),
    'rows', coalesce(jsonb_agg(r order by (r->>'rank')::int), '[]'::jsonb))
  from (
    select jsonb_build_object('rank', row_number() over (order by rating desc, updated_at), 'id', id, 'name', name, 'rating', rating,
             'tier', canglan_private.arena_tier(rating), 'power', power, 'lineup', canglan_private.arena_lineup_summary(lineup)) r
      from canglan_private.arena_players
     where season = canglan_private.arena_season() and not is_bot and not flagged and lineup is not null
     order by rating desc, updated_at limit 100) z $$;

create or replace function canglan_private.arena_claim_daily(p_device text, p_secret text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare p canglan_private.arena_players := canglan_private.arena_auth(p_device, p_secret); today date := canglan_private.arena_today(); r jsonb;
begin
  if p.daily_claimed = today then raise exception 'arena:already_claimed'; end if;
  if coalesce(p.day, '1970-01-01'::date) <> today or p.attacks_used < 1 then raise exception 'arena:need_attack'; end if;
  r := canglan_private.arena_daily_reward(p.rating);
  update canglan_private.arena_players set daily_claimed = today, updated_at = now() where id = p.id returning * into p;
  return jsonb_build_object('reward', r, 'tier', canglan_private.arena_tier(p.rating), 'status', canglan_private.arena_status_json(p));
end $$;

create or replace function canglan_private.arena_claim_season(p_device text, p_secret text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare p canglan_private.arena_players := canglan_private.arena_auth(p_device, p_secret); s jsonb; last date := canglan_private.arena_season() - 7;
begin
  s := canglan_private.arena_status_json(p)->'lastSeason';
  if s is null or jsonb_typeof(s) = 'null' then raise exception 'arena:no_season'; end if;
  if p.season_claimed = last then raise exception 'arena:already_claimed'; end if;
  if p.flagged then raise exception 'arena:flagged'; end if;
  update canglan_private.arena_players set season_claimed = last, updated_at = now() where id = p.id returning * into p;
  return jsonb_build_object('reward', s->'reward', 'rank', s->'rank', 'status', canglan_private.arena_status_json(p));
end $$;

-- ---------- 权限：内部函数只给 anon 执行（schema 不对外暴露，只能经 public 包装调用） ----------
do $$ declare f regprocedure; begin
  for f in select oid::regprocedure from pg_proc where pronamespace = 'canglan_private'::regnamespace and proname like 'arena\_%' loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
  end loop;
end $$;
grant execute on function
  canglan_private.arena_register(text, text, text), canglan_private.arena_status(text, text),
  canglan_private.arena_set_defense(text, text, text, jsonb), canglan_private.arena_opponents(text, text),
  canglan_private.arena_attack_start(text, text, uuid, jsonb), canglan_private.arena_attack_finish(text, text, uuid, boolean, int),
  canglan_private.arena_log(text, text), canglan_private.arena_leaderboard(),
  canglan_private.arena_claim_daily(text, text), canglan_private.arena_claim_season(text, text)
to anon, authenticated;

-- ---------- public 包装（SECURITY INVOKER，PostgREST 暴露为 /rest/v1/rpc/canglan_arena_*） ----------
create or replace function public.canglan_arena_register(p_device text, p_secret text, p_name text default null) returns jsonb
language sql security invoker set search_path = '' as $$ select canglan_private.arena_register(p_device, p_secret, p_name) $$;
create or replace function public.canglan_arena_status(p_device text, p_secret text) returns jsonb
language sql security invoker set search_path = '' as $$ select canglan_private.arena_status(p_device, p_secret) $$;
create or replace function public.canglan_arena_set_defense(p_device text, p_secret text, p_lineup jsonb, p_name text default null) returns jsonb
language sql security invoker set search_path = '' as $$ select canglan_private.arena_set_defense(p_device, p_secret, p_name, p_lineup) $$;
create or replace function public.canglan_arena_opponents(p_device text, p_secret text) returns jsonb
language sql security invoker set search_path = '' as $$ select canglan_private.arena_opponents(p_device, p_secret) $$;
create or replace function public.canglan_arena_attack_start(p_device text, p_secret text, p_opponent uuid, p_lineup jsonb) returns jsonb
language sql security invoker set search_path = '' as $$ select canglan_private.arena_attack_start(p_device, p_secret, p_opponent, p_lineup) $$;
create or replace function public.canglan_arena_attack_finish(p_device text, p_secret text, p_token uuid, p_win boolean, p_seconds int) returns jsonb
language sql security invoker set search_path = '' as $$ select canglan_private.arena_attack_finish(p_device, p_secret, p_token, p_win, p_seconds) $$;
create or replace function public.canglan_arena_log(p_device text, p_secret text) returns jsonb
language sql security invoker set search_path = '' as $$ select canglan_private.arena_log(p_device, p_secret) $$;
create or replace function public.canglan_arena_leaderboard() returns jsonb
language sql security invoker set search_path = '' as $$ select canglan_private.arena_leaderboard() $$;
create or replace function public.canglan_arena_claim_daily(p_device text, p_secret text) returns jsonb
language sql security invoker set search_path = '' as $$ select canglan_private.arena_claim_daily(p_device, p_secret) $$;
create or replace function public.canglan_arena_claim_season(p_device text, p_secret text) returns jsonb
language sql security invoker set search_path = '' as $$ select canglan_private.arena_claim_season(p_device, p_secret) $$;

revoke all on function public.canglan_arena_register(text, text, text), public.canglan_arena_status(text, text),
  public.canglan_arena_set_defense(text, text, jsonb, text), public.canglan_arena_opponents(text, text),
  public.canglan_arena_attack_start(text, text, uuid, jsonb), public.canglan_arena_attack_finish(text, text, uuid, boolean, int),
  public.canglan_arena_log(text, text), public.canglan_arena_leaderboard(),
  public.canglan_arena_claim_daily(text, text), public.canglan_arena_claim_season(text, text) from public;
grant execute on function public.canglan_arena_register(text, text, text), public.canglan_arena_status(text, text),
  public.canglan_arena_set_defense(text, text, jsonb, text), public.canglan_arena_opponents(text, text),
  public.canglan_arena_attack_start(text, text, uuid, jsonb), public.canglan_arena_attack_finish(text, text, uuid, boolean, int),
  public.canglan_arena_log(text, text), public.canglan_arena_leaderboard(),
  public.canglan_arena_claim_daily(text, text), public.canglan_arena_claim_season(text, text) to anon, authenticated;
