-- 苍岚军纪 · 云存档后台。幂等，可重复执行。执行顺序：schema.sql → arena.sql → cloudsave.sql（arena.sql 引用本文件的 cloud_devices）。
-- 模式与竞技场一致：表在不公开的 canglan_private；SECURITY DEFINER 函数在 canglan_private；public 里只有 SECURITY INVOKER 薄包装。
-- 身份：设备号(installId) + 本机密钥（只存 sha256，与竞技场共用）→ cloud_devices → cloud_accounts。
-- 存档码(10 位，去掉易混字符) + 恢复码 PIN(6 位，bcrypt 存储) 用于换设备恢复；恢复接口有按码 / 按 IP 的失败锁定。
create schema if not exists canglan_private;

create table if not exists canglan_private.cloud_accounts (
  id         uuid primary key default gen_random_uuid(),
  code       text not null unique,                 -- 10 位存档码（无连字符）
  pin_hash   text not null,
  rev        integer not null default 0,           -- 最新存档的版本号（服务端递增）
  ip_hash    text,
  created_at timestamptz not null default now(),
  last_seen  timestamptz not null default now()
);
create table if not exists canglan_private.cloud_devices (
  device_id  text primary key,
  secret_hash text not null,
  account_id uuid not null references canglan_private.cloud_accounts(id) on delete cascade,
  linked_at  timestamptz not null default now()
);
create index if not exists cloud_devices_account on canglan_private.cloud_devices (account_id);
create table if not exists canglan_private.cloud_backups (
  id         uuid primary key default gen_random_uuid(),
  account_id uuid not null references canglan_private.cloud_accounts(id) on delete cascade,
  rev        integer not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  save       jsonb not null,
  bytes      integer not null,
  summary    jsonb not null,
  unique (account_id, rev)
);

alter table canglan_private.cloud_accounts enable row level security;
alter table canglan_private.cloud_devices  enable row level security;
alter table canglan_private.cloud_backups  enable row level security;
revoke all on canglan_private.cloud_accounts, canglan_private.cloud_devices, canglan_private.cloud_backups from public, anon, authenticated;
do $$ declare t text; begin
  foreach t in array array['cloud_accounts','cloud_devices','cloud_backups'] loop
    execute format('drop policy if exists %I on canglan_private.%I', t || '_deny', t);
    execute format('create policy %I on canglan_private.%I as restrictive for all to anon, authenticated using (false) with check (false)', t || '_deny', t);
  end loop;
end $$;

-- ---------- 工具 ----------
create or replace function canglan_private.cloud_alpha(n int) returns text
language plpgsql volatile set search_path = '' as $$
declare alpha constant text := '23456789ABCDEFGHJKMNPQRSTUVWXYZ'; b bytea := extensions.gen_random_bytes(n); r text := ''; i int;
begin
  for i in 0 .. n - 1 loop r := r || substr(alpha, 1 + (get_byte(b, i) % 31), 1); end loop;
  return r;
end $$;
create or replace function canglan_private.cloud_norm(p text) returns text
language sql immutable set search_path = '' as $$ select left(regexp_replace(upper(coalesce(p, '')), '[^A-Z0-9]', '', 'g'), 16) $$;
create or replace function canglan_private.cloud_fmt(c text) returns text
language sql immutable set search_path = '' as $$ select substr(c, 1, 5) || '-' || substr(c, 6) $$;

-- 存档摘要（只用于展示和“是否回退”的判断，不信任客户端自报）
create or replace function canglan_private.cloud_summary(s jsonb) returns jsonb
language plpgsql immutable set search_path = '' as $$
declare mc int := 0; hc int := 0; ls int := 0; tb int := 0; k text; v jsonb; gold numeric := 0; gems numeric := 0;
begin
  if jsonb_typeof(s->'clears') = 'object' then
    for k, v in select key, value from jsonb_each(s->'clears') loop
      if k ~ '^\d{1,3}$' and jsonb_typeof(v) = 'number' and (v #>> '{}')::numeric > 0 then mc := greatest(mc, k::int); end if;
    end loop;
  end if;
  if jsonb_typeof(s->'heroes') = 'array' then
    select count(*), coalesce(sum(case when (h->>'level') ~ '^\d{1,3}$' then least(20, (h->>'level')::int) else 0 end), 0)
      into hc, ls from jsonb_array_elements(s->'heroes') h where jsonb_typeof(h) = 'object';
  end if;
  if (s#>>'{tower,best}') ~ '^\d{1,4}$' then tb := (s#>>'{tower,best}')::int; end if;
  if (s->>'gold') ~ '^\d{1,12}$' then gold := (s->>'gold')::numeric; end if;
  if (s->>'gems') ~ '^\d{1,12}$' then gems := (s->>'gems')::numeric; end if;
  return jsonb_build_object('lord', left(case when jsonb_typeof(s->'lord') = 'string' then s->>'lord' else '' end, 16),
    'maxClear', mc, 'heroes', hc, 'levelSum', ls, 'towerBest', tb, 'gold', gold, 'gems', gems,
    'progress', mc * 1000 + hc * 30 + ls * 5 + tb * 10);
end $$;

create or replace function canglan_private.cloud_check_save(s jsonb) returns void
language plpgsql immutable set search_path = '' as $$
begin
  if s is null or jsonb_typeof(s) is distinct from 'object' or jsonb_typeof(s->'heroes') is distinct from 'array'
     or jsonb_array_length(s->'heroes') not between 1 and 500 or (s->>'v') is null or (s->>'v') !~ '^\d{1,3}$'
     or octet_length(s::text) > 262144 then
    raise exception 'cloud:bad_save';
  end if;
end $$;

create or replace function canglan_private.cloud_creds_ok(p_device text, p_secret text) returns boolean
language sql immutable set search_path = '' as $$
  select p_device is not null and char_length(p_device) between 4 and 80 and p_secret is not null and char_length(p_secret) between 16 and 128 $$;

create or replace function canglan_private.cloud_auth(p_device text, p_secret text) returns canglan_private.cloud_accounts
language plpgsql set search_path = '' as $$
declare a canglan_private.cloud_accounts; l canglan_private.cloud_devices;
begin
  if not canglan_private.cloud_creds_ok(p_device, p_secret) then raise exception 'cloud:auth'; end if;
  select * into l from canglan_private.cloud_devices where device_id = p_device;
  if not found then raise exception 'cloud:not_enabled'; end if;
  if l.secret_hash <> encode(sha256(convert_to(p_secret, 'UTF8')), 'hex') then raise exception 'cloud:auth'; end if;
  perform canglan_private.arena_rate('cs:' || l.account_id, 'call', 600, interval '1 hour');
  select * into a from canglan_private.cloud_accounts where id = l.account_id;
  return a;
end $$;

-- 失败计数（不能 raise，否则计数会随事务回滚）
create or replace function canglan_private.cloud_fail(p_key text) returns void
language sql set search_path = '' as $$
  insert into canglan_private.arena_rl as rl (key, bucket, window_start, n) values (p_key, 'fail', now(), 1)
  on conflict (key, bucket) do update set
    n = case when rl.window_start < now() - interval '1 hour' then 1 else rl.n + 1 end,
    window_start = case when rl.window_start < now() - interval '1 hour' then now() else rl.window_start end $$;
create or replace function canglan_private.cloud_locked(p_key text, p_limit int) returns boolean
language sql stable set search_path = '' as $$
  select exists (select 1 from canglan_private.arena_rl where key = p_key and bucket = 'fail' and window_start > now() - interval '1 hour' and n >= p_limit) $$;

-- 校验存档码 + PIN；成功返回账号，失败返回 id 为空的记录，并把失败原因写进 reason
create or replace function canglan_private.cloud_verify(p_code text, p_pin text, out acct canglan_private.cloud_accounts, out reason text)
language plpgsql set search_path = '' as $$
declare c text := canglan_private.cloud_norm(p_code); pin text := canglan_private.cloud_norm(p_pin); ip text := canglan_private.arena_ip_hash();
begin
  if canglan_private.cloud_locked('csf:' || c, 8) or canglan_private.cloud_locked('csf-ip:' || ip, 40) then
    reason := 'locked'; return;
  end if;
  select * into acct from canglan_private.cloud_accounts where code = c;
  if not found or char_length(c) <> 10 or char_length(pin) <> 6 or acct.pin_hash <> extensions.crypt(pin, acct.pin_hash) then
    perform canglan_private.cloud_fail('csf:' || c);
    perform canglan_private.cloud_fail('csf-ip:' || ip);
    acct := null; reason := 'bad_credentials'; return;
  end if;
  delete from canglan_private.arena_rl where key = 'csf:' || c and bucket = 'fail';
end $$;

-- ---------- 对外 RPC（内部实现） ----------
create or replace function canglan_private.cloud_enable(p_device text, p_secret text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare l canglan_private.cloud_devices; a canglan_private.cloud_accounts; code text; pin text; h text; tries int := 0;
begin
  if not canglan_private.cloud_creds_ok(p_device, p_secret) then raise exception 'cloud:auth'; end if;
  h := encode(sha256(convert_to(p_secret, 'UTF8')), 'hex');
  select * into l from canglan_private.cloud_devices where device_id = p_device;
  if found then
    if l.secret_hash <> h then raise exception 'cloud:auth'; end if;
    select * into a from canglan_private.cloud_accounts where id = l.account_id;
    return jsonb_build_object('code', canglan_private.cloud_fmt(a.code), 'rev', a.rev, 'existing', true);
  end if;
  perform canglan_private.arena_rate('ip:' || canglan_private.arena_ip_hash(), 'cloud_enable', 60, interval '1 hour');
  pin := canglan_private.cloud_alpha(6);
  loop
    code := canglan_private.cloud_alpha(10);
    begin
      insert into canglan_private.cloud_accounts (code, pin_hash, ip_hash)
      values (code, extensions.crypt(pin, extensions.gen_salt('bf')), canglan_private.arena_ip_hash()) returning * into a;
      exit;
    exception when unique_violation then
      tries := tries + 1; if tries > 5 then raise exception 'cloud:busy'; end if;
    end;
  end loop;
  insert into canglan_private.cloud_devices (device_id, secret_hash, account_id) values (p_device, h, a.id);
  update canglan_private.arena_players set cloud_account = a.id where device_id = p_device and cloud_account is null;
  return jsonb_build_object('code', canglan_private.cloud_fmt(a.code), 'pin', pin, 'rev', 0, 'existing', false);
end $$;

create or replace function canglan_private.cloud_status(p_device text, p_secret text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare a canglan_private.cloud_accounts := canglan_private.cloud_auth(p_device, p_secret); b canglan_private.cloud_backups;
begin
  select * into b from canglan_private.cloud_backups where account_id = a.id order by rev desc limit 1;
  return jsonb_build_object('code', canglan_private.cloud_fmt(a.code), 'rev', a.rev, 'at', b.updated_at, 'summary', b.summary,
    'backups', (select count(*) from canglan_private.cloud_backups where account_id = a.id));
end $$;

create or replace function canglan_private.cloud_push(p_device text, p_secret text, p_base_rev int, p_save jsonb, p_force boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare a canglan_private.cloud_accounts := canglan_private.cloud_auth(p_device, p_secret); latest canglan_private.cloud_backups;
        sm jsonb; newrev int; regress boolean := false; inplace boolean;
begin
  perform canglan_private.arena_rate('cs:' || a.id, 'push', 120, interval '1 hour');
  perform canglan_private.cloud_check_save(p_save);
  sm := canglan_private.cloud_summary(p_save);
  select * into a from canglan_private.cloud_accounts where id = a.id for update;
  select * into latest from canglan_private.cloud_backups where account_id = a.id order by rev desc limit 1;
  if coalesce(p_base_rev, 0) <> a.rev and not coalesce(p_force, false) then
    return jsonb_build_object('ok', false, 'conflict', 'rev', 'rev', a.rev, 'at', latest.updated_at, 'summary', latest.summary);
  end if;
  if latest.id is not null then
    regress := (sm->>'progress')::int < (latest.summary->>'progress')::int * 0.5 and (latest.summary->>'progress')::int >= 300;
    if regress and not coalesce(p_force, false) then
      return jsonb_build_object('ok', false, 'conflict', 'regress', 'rev', a.rev, 'at', latest.updated_at, 'summary', latest.summary);
    end if;
  end if;
  newrev := a.rev + 1;
  -- 1 小时内、且没有大幅回退：原地更新最新一份；否则新增一份备份（保留最近 3 份）
  inplace := latest.id is not null and latest.created_at > now() - interval '1 hour'
             and (sm->>'progress')::int >= (latest.summary->>'progress')::int * 0.7;
  if inplace then
    update canglan_private.cloud_backups set rev = newrev, save = p_save, bytes = octet_length(p_save::text), summary = sm, updated_at = now() where id = latest.id;
  else
    insert into canglan_private.cloud_backups (account_id, rev, save, bytes, summary) values (a.id, newrev, p_save, octet_length(p_save::text), sm);
    delete from canglan_private.cloud_backups where account_id = a.id
      and id not in (select id from canglan_private.cloud_backups where account_id = a.id order by rev desc limit 3);
  end if;
  update canglan_private.cloud_accounts set rev = newrev, last_seen = now() where id = a.id;
  return jsonb_build_object('ok', true, 'rev', newrev, 'at', now(), 'summary', sm);
end $$;

create or replace function canglan_private.cloud_pull(p_device text, p_secret text, p_rev int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare a canglan_private.cloud_accounts := canglan_private.cloud_auth(p_device, p_secret); b canglan_private.cloud_backups;
begin
  select * into b from canglan_private.cloud_backups where account_id = a.id and (p_rev is null or rev = p_rev) order by rev desc limit 1;
  if not found then raise exception 'cloud:no_backup'; end if;
  return jsonb_build_object('rev', a.rev, 'at', b.updated_at, 'save', b.save, 'summary', b.summary);
end $$;

create or replace function canglan_private.cloud_restore_peek(p_code text, p_pin text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v record;
begin
  select * into v from canglan_private.cloud_verify(p_code, p_pin);
  if v.acct is null or (v.acct).id is null then return jsonb_build_object('ok', false, 'error', coalesce(v.reason, 'bad_credentials')); end if;
  return jsonb_build_object('ok', true, 'rev', (v.acct).rev, 'code', canglan_private.cloud_fmt((v.acct).code),
    'backups', coalesce((select jsonb_agg(jsonb_build_object('rev', b.rev, 'at', b.updated_at, 'summary', b.summary) order by b.rev desc)
                           from canglan_private.cloud_backups b where b.account_id = (v.acct).id), '[]'::jsonb));
end $$;

create or replace function canglan_private.cloud_restore_claim(p_code text, p_pin text, p_device text, p_secret text, p_rev int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v record; b canglan_private.cloud_backups; h text;
begin
  if not canglan_private.cloud_creds_ok(p_device, p_secret) then raise exception 'cloud:auth'; end if;
  select * into v from canglan_private.cloud_verify(p_code, p_pin);
  if v.acct is null or (v.acct).id is null then return jsonb_build_object('ok', false, 'error', coalesce(v.reason, 'bad_credentials')); end if;
  perform canglan_private.arena_rate('ip:' || canglan_private.arena_ip_hash(), 'cloud_claim', 60, interval '1 hour');
  select * into b from canglan_private.cloud_backups where account_id = (v.acct).id and (p_rev is null or rev = p_rev) order by rev desc limit 1;
  if not found then return jsonb_build_object('ok', false, 'error', 'no_backup'); end if;
  h := encode(sha256(convert_to(p_secret, 'UTF8')), 'hex');
  -- 这个设备号已经被别的密钥占用（云存档或竞技场）：不允许顶替，防止拿别人的设备号来夺走/孤立对方的身份
  if exists (select 1 from canglan_private.cloud_devices where device_id = p_device and secret_hash <> h)
     or exists (select 1 from canglan_private.arena_players where device_id = p_device and secret_hash <> h) then
    return jsonb_build_object('ok', false, 'error', 'device_conflict');
  end if;
  -- 这台设备此前自己建的竞技场身份（还没绑定到本账号的）解除绑定，改为由账号里的竞技场身份接管
  update canglan_private.arena_players set device_id = null where device_id = p_device and cloud_account is distinct from (v.acct).id;
  insert into canglan_private.cloud_devices (device_id, secret_hash, account_id) values (p_device, h, (v.acct).id)
  on conflict (device_id) do update set secret_hash = excluded.secret_hash, account_id = excluded.account_id, linked_at = now();
  update canglan_private.cloud_accounts set last_seen = now() where id = (v.acct).id;
  return jsonb_build_object('ok', true, 'rev', (v.acct).rev, 'restoredRev', b.rev, 'at', b.updated_at, 'save', b.save, 'summary', b.summary,
    'code', canglan_private.cloud_fmt((v.acct).code),
    'arena', exists (select 1 from canglan_private.arena_players where cloud_account = (v.acct).id));
end $$;

create or replace function canglan_private.cloud_rotate_pin(p_device text, p_secret text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare a canglan_private.cloud_accounts := canglan_private.cloud_auth(p_device, p_secret); pin text := canglan_private.cloud_alpha(6);
begin
  perform canglan_private.arena_rate('cs:' || a.id, 'rotate', 10, interval '1 hour');
  update canglan_private.cloud_accounts set pin_hash = extensions.crypt(pin, extensions.gen_salt('bf')) where id = a.id;
  return jsonb_build_object('pin', pin, 'code', canglan_private.cloud_fmt(a.code));
end $$;

-- ---------- 权限 ----------
do $$ declare f regprocedure; begin
  for f in select oid::regprocedure from pg_proc where pronamespace = 'canglan_private'::regnamespace and proname like 'cloud\_%' loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
  end loop;
end $$;
grant execute on function
  canglan_private.cloud_enable(text, text), canglan_private.cloud_status(text, text),
  canglan_private.cloud_push(text, text, int, jsonb, boolean), canglan_private.cloud_pull(text, text, int),
  canglan_private.cloud_restore_peek(text, text), canglan_private.cloud_restore_claim(text, text, text, text, int),
  canglan_private.cloud_rotate_pin(text, text)
to anon, authenticated;

-- ---------- public 包装（SECURITY INVOKER） ----------
create or replace function public.canglan_cloud_enable(p_device text, p_secret text) returns jsonb
language sql security invoker set search_path = '' as $$ select canglan_private.cloud_enable(p_device, p_secret) $$;
create or replace function public.canglan_cloud_status(p_device text, p_secret text) returns jsonb
language sql security invoker set search_path = '' as $$ select canglan_private.cloud_status(p_device, p_secret) $$;
create or replace function public.canglan_cloud_push(p_device text, p_secret text, p_base_rev int, p_save jsonb, p_force boolean default false) returns jsonb
language sql security invoker set search_path = '' as $$ select canglan_private.cloud_push(p_device, p_secret, p_base_rev, p_save, p_force) $$;
create or replace function public.canglan_cloud_pull(p_device text, p_secret text, p_rev int default null) returns jsonb
language sql security invoker set search_path = '' as $$ select canglan_private.cloud_pull(p_device, p_secret, p_rev) $$;
create or replace function public.canglan_cloud_restore_peek(p_code text, p_pin text) returns jsonb
language sql security invoker set search_path = '' as $$ select canglan_private.cloud_restore_peek(p_code, p_pin) $$;
create or replace function public.canglan_cloud_restore_claim(p_code text, p_pin text, p_device text, p_secret text, p_rev int default null) returns jsonb
language sql security invoker set search_path = '' as $$ select canglan_private.cloud_restore_claim(p_code, p_pin, p_device, p_secret, p_rev) $$;
create or replace function public.canglan_cloud_rotate_pin(p_device text, p_secret text) returns jsonb
language sql security invoker set search_path = '' as $$ select canglan_private.cloud_rotate_pin(p_device, p_secret) $$;

revoke all on function public.canglan_cloud_enable(text, text), public.canglan_cloud_status(text, text),
  public.canglan_cloud_push(text, text, int, jsonb, boolean), public.canglan_cloud_pull(text, text, int),
  public.canglan_cloud_restore_peek(text, text), public.canglan_cloud_restore_claim(text, text, text, text, int),
  public.canglan_cloud_rotate_pin(text, text) from public;
grant execute on function public.canglan_cloud_enable(text, text), public.canglan_cloud_status(text, text),
  public.canglan_cloud_push(text, text, int, jsonb, boolean), public.canglan_cloud_pull(text, text, int),
  public.canglan_cloud_restore_peek(text, text), public.canglan_cloud_restore_claim(text, text, text, text, int),
  public.canglan_cloud_rotate_pin(text, text) to anon, authenticated;
