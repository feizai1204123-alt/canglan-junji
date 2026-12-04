-- 苍岚军纪 · 邀请奖励后台。幂等，可重复执行。
-- 模式与云存档 / 竞技场一致：表在不公开的 canglan_private；
-- SECURITY DEFINER 实现放在 canglan_private；public 里只有 SECURITY INVOKER 薄包装。
-- 身份：Analytics.installId + 与竞技场相同的本机密钥（只存 sha256）。
-- 匿名端只能调用三个 RPC（注册邀请码、记录到达、领取奖励），不能读表。
-- 防刷：每个被邀请设备只能记一次；不能自己邀自己；按 IP 限流；每个邀请人每天最多 3 笔、累计最多 10 笔，每笔 50 宝石。

create schema if not exists canglan_private;

create table if not exists canglan_private.invite_codes (
  code        text primary key,
  device_id   text not null unique,
  secret_hash text not null,
  created_at  timestamptz not null default now(),
  claim_total int not null default 0,
  constraint invite_codes_len check (
    char_length(code) between 6 and 8
    and char_length(device_id) between 4 and 80
    and char_length(secret_hash) = 64
    and claim_total >= 0 and claim_total <= 99
  )
);

create table if not exists canglan_private.invite_arrivals (
  invitee_device_id text primary key,
  ref_code          text not null,
  created_at        timestamptz not null default now(),
  claimed_at        timestamptz,
  constraint invite_arrivals_len check (
    char_length(invitee_device_id) between 4 and 80
    and char_length(ref_code) between 6 and 8
  )
);
create index if not exists invite_arrivals_ref on canglan_private.invite_arrivals (ref_code, claimed_at);

alter table canglan_private.invite_codes    enable row level security;
alter table canglan_private.invite_arrivals enable row level security;
revoke all on canglan_private.invite_codes, canglan_private.invite_arrivals from public, anon, authenticated;
do $$ declare t text; begin
  foreach t in array array['invite_codes','invite_arrivals'] loop
    execute format('drop policy if exists %I on canglan_private.%I', t || '_deny', t);
    execute format('create policy %I on canglan_private.%I as restrictive for all to anon, authenticated using (false) with check (false)', t || '_deny', t);
  end loop;
end $$;

create or replace function canglan_private.invite_norm(p text) returns text
language sql immutable set search_path = '' as $$
  select left(regexp_replace(upper(coalesce(p, '')), '[^2-9A-HJ-NP-Z]', '', 'g'), 8)
$$;

create or replace function canglan_private.invite_creds_ok(p_device text, p_secret text) returns boolean
language sql immutable set search_path = '' as $$
  select p_device is not null and char_length(p_device) between 4 and 80
     and p_secret is not null and char_length(p_secret) between 16 and 128
$$;

create or replace function canglan_private.invite_register(p_device text, p_secret text, p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  c text := canglan_private.invite_norm(p_code);
  h text;
  row canglan_private.invite_codes;
begin
  if not canglan_private.invite_creds_ok(p_device, p_secret) or char_length(c) <> 6 then
    raise exception 'invite:bad_request';
  end if;
  perform canglan_private.arena_rate('ip:' || canglan_private.arena_ip_hash(), 'inv_reg', 60, interval '1 hour');
  h := encode(sha256(convert_to(p_secret, 'UTF8')), 'hex');
  select * into row from canglan_private.invite_codes where device_id = p_device;
  if found then
    if row.secret_hash <> h then raise exception 'invite:auth'; end if;
    return jsonb_build_object('ok', true, 'code', row.code, 'existing', true);
  end if;
  if exists (select 1 from canglan_private.invite_codes where code = c) then
    return jsonb_build_object('ok', false, 'error', 'code_taken');
  end if;
  insert into canglan_private.invite_codes (code, device_id, secret_hash) values (c, p_device, h);
  return jsonb_build_object('ok', true, 'code', c, 'existing', false);
end $$;

create or replace function canglan_private.invite_arrive(p_device text, p_secret text, p_ref text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  r text := canglan_private.invite_norm(p_ref);
  h text;
  owner canglan_private.invite_codes;
begin
  if not canglan_private.invite_creds_ok(p_device, p_secret) or char_length(r) <> 6 then
    raise exception 'invite:bad_request';
  end if;
  perform canglan_private.arena_rate('ip:' || canglan_private.arena_ip_hash(), 'inv_arrive', 20, interval '1 hour');
  h := encode(sha256(convert_to(p_secret, 'UTF8')), 'hex');
  -- 自己邀自己：该设备已拥有这个码，或密钥对得上这个码的主人
  select * into owner from canglan_private.invite_codes where code = r;
  if found and (owner.device_id = p_device or owner.secret_hash = h) then
    return jsonb_build_object('ok', false, 'error', 'self');
  end if;
  if exists (select 1 from canglan_private.invite_arrivals where invitee_device_id = p_device) then
    return jsonb_build_object('ok', true, 'existing', true);
  end if;
  insert into canglan_private.invite_arrivals (invitee_device_id, ref_code) values (p_device, r);
  return jsonb_build_object('ok', true, 'existing', false);
end $$;

create or replace function canglan_private.invite_claim(p_device text, p_secret text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  h text;
  row canglan_private.invite_codes;
  n int := 0;
  room int;
  today int;
  gems int;
begin
  if not canglan_private.invite_creds_ok(p_device, p_secret) then
    raise exception 'invite:bad_request';
  end if;
  perform canglan_private.arena_rate('ip:' || canglan_private.arena_ip_hash(), 'inv_claim', 30, interval '1 hour');
  h := encode(sha256(convert_to(p_secret, 'UTF8')), 'hex');
  select * into row from canglan_private.invite_codes where device_id = p_device;
  if not found or row.secret_hash <> h then
    return jsonb_build_object('ok', false, 'error', 'not_registered', 'gems', 0, 'count', 0);
  end if;
  if row.claim_total >= 10 then
    return jsonb_build_object('ok', true, 'gems', 0, 'count', 0, 'capped', true);
  end if;
  select count(*) into today
    from canglan_private.invite_arrivals
   where ref_code = row.code
     and claimed_at is not null
     and claimed_at > now() - interval '1 day';
  room := least(10 - row.claim_total, greatest(0, 3 - today));
  if room <= 0 then
    return jsonb_build_object('ok', true, 'gems', 0, 'count', 0, 'capped', today >= 3);
  end if;
  with picked as (
    select invitee_device_id
      from canglan_private.invite_arrivals
     where ref_code = row.code
       and claimed_at is null
       and invitee_device_id is distinct from p_device
     order by created_at
     limit room
     for update skip locked
  ), upd as (
    update canglan_private.invite_arrivals a
       set claimed_at = now()
      from picked p
     where a.invitee_device_id = p.invitee_device_id
    returning 1
  )
  select count(*) into n from upd;
  if n > 0 then
    update canglan_private.invite_codes set claim_total = claim_total + n where code = row.code;
  end if;
  gems := n * 50;
  return jsonb_build_object('ok', true, 'gems', gems, 'count', n, 'total', row.claim_total + n);
end $$;

do $$ declare f regprocedure; begin
  for f in select oid::regprocedure from pg_proc
    where pronamespace = 'canglan_private'::regnamespace and proname like 'invite\_%'
  loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
  end loop;
end $$;
grant execute on function
  canglan_private.invite_register(text, text, text),
  canglan_private.invite_arrive(text, text, text),
  canglan_private.invite_claim(text, text)
to anon, authenticated;

create or replace function public.canglan_invite_register(p_device text, p_secret text, p_code text) returns jsonb
language sql security invoker set search_path = '' as $$ select canglan_private.invite_register(p_device, p_secret, p_code) $$;
create or replace function public.canglan_invite_arrive(p_device text, p_secret text, p_ref text) returns jsonb
language sql security invoker set search_path = '' as $$ select canglan_private.invite_arrive(p_device, p_secret, p_ref) $$;
create or replace function public.canglan_invite_claim(p_device text, p_secret text) returns jsonb
language sql security invoker set search_path = '' as $$ select canglan_private.invite_claim(p_device, p_secret) $$;

revoke all on function public.canglan_invite_register(text, text, text),
  public.canglan_invite_arrive(text, text, text),
  public.canglan_invite_claim(text, text) from public;
grant execute on function public.canglan_invite_register(text, text, text),
  public.canglan_invite_arrive(text, text, text),
  public.canglan_invite_claim(text, text) to anon, authenticated;
