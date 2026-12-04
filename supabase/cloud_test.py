#!/usr/bin/env python3
"""云存档后台端到端测试（publishable key，走 PostgREST）。会创建 device_id=TEST-CLOUD-* 的账号和名字以 CT 开头的竞技场玩家；
测完在 SQL Editor 清理：
  delete from canglan_private.arena_players where device_id like 'TEST-CLOUD-%' or name like 'CT%' or cloud_account in (select account_id from canglan_private.cloud_devices where device_id like 'TEST-CLOUD-%');
  delete from canglan_private.cloud_accounts where id in (select account_id from canglan_private.cloud_devices where device_id like 'TEST-CLOUD-%');"""
import json, time, uuid, re, urllib.request, urllib.error, sys
URL = "https://uxfyueebcughwaciqima.supabase.co/rest/v1/"
KEY = "sb_publishable_Pi6coAWcP5N9WHGb-AqQxw_9a1NlKhk"
H = {"apikey": KEY, "Content-Type": "application/json"}
ok = True
def _req(r):
    try:
        with urllib.request.urlopen(r) as resp:
            t = resp.read().decode(); return resp.status, (json.loads(t) if t else None)
    except urllib.error.HTTPError as e:
        t = e.read().decode()
        try: return e.code, json.loads(t)
        except Exception: return e.code, t
def req(path, body=None, method="POST", extra=None):
    data = None if body is None else json.dumps(body).encode()
    r = urllib.request.Request(URL + path, data=data, headers=dict(H, **(extra or {})), method=method)
    for attempt in range(4):
        try: return _req(r)
        except urllib.error.URLError:
            if attempt == 3: raise
            time.sleep(1.5)
def cloud(fn, **kw): return req("rpc/canglan_cloud_" + fn, kw)
def arena(fn, **kw): return req("rpc/canglan_arena_" + fn, kw)
def check(name, cond, info=""):
    global ok
    print(("PASS " if cond else "FAIL ") + name + ("" if cond else "  -> " + str(info)[:500]))
    ok = ok and cond
def err(r): return r[1].get("message") if isinstance(r[1], dict) else str(r[1])
def dev(tag): return {"p_device": "TEST-CLOUD-%s-%s" % (tag, uuid.uuid4().hex[:8]), "p_secret": uuid.uuid4().hex + uuid.uuid4().hex}
def mk(clears, lord="云测试", level=5, heroes=3, gold=100):
    return {"v": 4, "lord": lord, "lordNamed": True, "gold": gold, "gems": 10,
            "heroes": [{"uid": "h%d" % i, "defId": "kalan", "level": level, "weapon": 1, "armor": 1, "trinket": 0, "drill": 0, "extra": 0} for i in range(heroes)],
            "formation": ["h0", None, None, None, None, None], "clears": {str(i): 1 for i in range(1, clears + 1)}, "tower": {"best": 2}}
ALPHA = set("23456789ABCDEFGHJKMNPQRSTUVWXYZ")

A = dev("A"); B = dev("B")
# --- 未启用 / 错误凭据 ---
r = cloud("status", **A); check("status before enable -> not_enabled", r[0] >= 400 and "not_enabled" in err(r), r)
r = cloud("enable", p_device="x", p_secret="short"); check("short creds rejected", r[0] >= 400, r)
# 先注册竞技场（之后再开云存档，验证已有竞技场身份会被绑定）
r = arena("register", p_name="CT领主A", **A); check("arena register A", r[0] == 200, r); arenaA = r[1]["me"]["id"]
r = cloud("enable", **A); check("enable A", r[0] == 200 and not r[1]["existing"], r)
code, pin = r[1]["code"], r[1]["pin"]
check("code format XXXXX-XXXXX, no ambiguous chars", re.fullmatch(r"[A-Z0-9]{5}-[A-Z0-9]{5}", code) and set(code.replace("-", "")) <= ALPHA, code)
check("pin 6 chars", len(pin) == 6 and set(pin) <= ALPHA, pin)
r = cloud("enable", **A); check("enable twice -> existing, no pin, same code", r[0] == 200 and r[1]["existing"] and r[1]["code"] == code and "pin" not in r[1], r)
r = cloud("enable", p_device=A["p_device"], p_secret="z" * 32); check("enable with wrong secret rejected", r[0] >= 400 and "auth" in err(r), r)
# --- 上传 / 版本 / 冲突 ---
S1 = mk(12)
r = cloud("push", p_base_rev=0, p_save=S1, **A); check("push rev 0 -> 1", r[0] == 200 and r[1]["ok"] and r[1]["rev"] == 1 and r[1]["summary"]["maxClear"] == 12, r)
r = cloud("push", p_base_rev=0, p_save=S1, **A); check("stale base rev -> conflict", r[0] == 200 and not r[1]["ok"] and r[1]["conflict"] == "rev" and r[1]["rev"] == 1, r)
S2 = mk(13, gold=500)
r = cloud("push", p_base_rev=1, p_save=S2, **A); check("push rev 1 -> 2", r[1]["ok"] and r[1]["rev"] == 2, r)
r = cloud("status", **A); check("status: 1 backup (in-place within the hour)", r[1]["rev"] == 2 and r[1]["backups"] == 1 and r[1]["summary"]["maxClear"] == 13 and r[1]["code"] == code, r)
r = cloud("push", p_device=A["p_device"], p_secret="y" * 32, p_base_rev=2, p_save=S2); check("push wrong secret rejected", r[0] >= 400 and "auth" in err(r), r)
for bad, why in [({"v": 4, "heroes": []}, "no heroes"), ({"v": 4}, "missing heroes"), ([1, 2], "array"), ({"v": 4, "heroes": [{}], "pad": "x" * 270000}, "oversize"), ({"heroes": [{}]}, "no v")]:
    r = cloud("push", p_base_rev=2, p_save=bad, **A); check("bad save rejected (%s)" % why, r[0] >= 400 and "bad_save" in err(r), r)
# --- 回退保护 + 备份 3 份 ---
tiny = mk(1, heroes=1, level=1)
r = cloud("push", p_base_rev=2, p_save=tiny, **A); check("big regress blocked w/o force", r[0] == 200 and not r[1]["ok"] and r[1]["conflict"] == "regress" and r[1]["summary"]["maxClear"] == 13, r)
r = cloud("push", p_base_rev=2, p_save=mk(7, heroes=2), p_force=True, **A); check("forced regress -> new backup", r[1]["ok"] and r[1]["rev"] == 3, r)
r = cloud("push", p_base_rev=3, p_save=mk(3, heroes=2, level=2), p_force=True, **A); check("2nd forced -> new backup", r[1]["ok"] and r[1]["rev"] == 4, r)
r = cloud("push", p_base_rev=4, p_save=mk(1, heroes=1, level=1), p_force=True, **A); check("3rd forced", r[1]["ok"] and r[1]["rev"] == 5, r)
r = cloud("status", **A); check("only last 3 backups kept", r[1]["backups"] == 3, r)
r = cloud("pull", p_rev=2, **A); check("oldest (rev2) pruned -> no_backup", r[0] >= 400 and "no_backup" in err(r), r)
r = cloud("pull", p_rev=3, **A); check("pull rev 3 keeps maxClear 7", r[0] == 200 and r[1]["summary"]["maxClear"] == 7 and r[1]["save"]["clears"]["7"] == 1, r)
# 回到较大进度
r = cloud("push", p_base_rev=5, p_save=mk(14, gold=900), p_force=True, **A); check("push big again", r[1]["ok"] and r[1]["rev"] == 6, r)
r = cloud("pull", **A); check("pull latest returns exact save", r[1]["save"]["gold"] == 900 and r[1]["rev"] == 6, r)
# --- 恢复：错误凭据 / 锁定 ---
r = cloud("restore_peek", p_code=code, p_pin="ZZZZZZ"); check("wrong pin -> bad_credentials", r[1]["ok"] is False and r[1]["error"] == "bad_credentials", r)
r = cloud("restore_peek", p_code="AAAAA-AAAAA", p_pin=pin); check("unknown code -> same bad_credentials", r[1]["error"] == "bad_credentials", r)
r = cloud("restore_peek", p_code=code.lower().replace("-", " "), p_pin=" " + pin.lower()); check("peek normalizes case/spaces", r[1]["ok"] and len(r[1]["backups"]) == 3 and r[1]["backups"][0]["rev"] == 6, r)
check("peek exposes no save body / ids", "save" not in json.dumps(r[1]) and "TEST-CLOUD" not in json.dumps(r[1]), r)
C = dev("C"); rc = cloud("enable", **C); cc, cp = rc[1]["code"], rc[1]["pin"]; cloud("push", p_base_rev=0, p_save=mk(5), **C)
res = [cloud("restore_peek", p_code=cc, p_pin="ZZZZZZ")[1].get("error") for _ in range(9)]
check("brute force: locked after 8 fails", res[:8] == ["bad_credentials"] * 8 and res[8] == "locked", res)
r = cloud("restore_peek", p_code=cc, p_pin=cp); check("locked even with right pin", r[1]["error"] == "locked", r)
r = cloud("restore_claim", p_code=cc, p_pin=cp, p_device="TEST-CLOUD-LOCK", p_secret="q" * 32); check("claim also locked", r[1]["error"] == "locked", r)
# --- 换机恢复 + 竞技场重新绑定 ---
r = arena("register", p_name="CT新机B", **B); check("B registered its own fresh arena identity", r[0] == 200 and r[1]["me"]["id"] != arenaA, r)
r = cloud("restore_claim", p_code=code, p_pin=pin, p_rev=None, **B); check("claim on B", r[0] == 200 and r[1]["ok"] and r[1]["save"]["gold"] == 900 and r[1]["restoredRev"] == 6 and r[1]["arena"], r)
check("claim returns exact original save", r[1]["save"] == mk(14, gold=900), r[1]["save"])
r = arena("status", **B); check("B arena status now = A's arena player (rank follows)", r[0] == 200 and r[1]["me"]["id"] == arenaA and r[1]["me"]["name"] == "CT领主A", r)
r = arena("status", **A); check("A arena still works", r[0] == 200 and r[1]["me"]["id"] == arenaA, r)
r = arena("register", p_name="CT领主A", **B); check("B arena register returns existing player (no duplicate)", r[0] == 200 and r[1]["me"]["id"] == arenaA, r)
r = cloud("restore_claim", p_code=code, p_pin=pin, p_device=A["p_device"], p_secret="w" * 32); check("claim cannot hijack another device id (different secret)", r[1].get("ok") is False and r[1].get("error") == "device_conflict", r)
r = arena("status", **A); check("A arena unaffected by hijack attempt", r[0] == 200 and r[1]["me"]["id"] == arenaA, r)
r = cloud("status", **A); check("A cloud unaffected by hijack attempt", r[0] == 200 and r[1]["code"] == code, r)
# --- 双设备冲突 ---
r = cloud("status", **B); check("B cloud status", r[0] == 200 and r[1]["rev"] == 6 and r[1]["code"] == code, r)
r = cloud("push", p_base_rev=6, p_save=mk(15, gold=1000), **B); check("B pushes rev 7", r[1]["ok"] and r[1]["rev"] == 7, r)
r = cloud("push", p_base_rev=6, p_save=mk(14, gold=950), **A); check("A (stale rev 6) gets conflict showing B's progress", r[1]["ok"] is False and r[1]["conflict"] == "rev" and r[1]["summary"]["maxClear"] == 15, r)
r = cloud("pull", **A); check("A can pull B's save", r[1]["save"]["gold"] == 1000 and r[1]["rev"] == 7, r)
# 开云存档之后才注册竞技场的设备，换机后同样跟随
E = dev("E"); F = dev("F")
re_ = cloud("enable", **E); ce, pe = re_[1]["code"], re_[1]["pin"]; cloud("push", p_base_rev=0, p_save=mk(4), **E)
r = arena("register", p_name="CT领主E", **E); arenaE = r[1]["me"]["id"]
cloud("restore_claim", p_code=ce, p_pin=pe, **F)
r = arena("status", **F); check("arena registered AFTER cloud enable also follows to new device", r[0] == 200 and r[1]["me"]["id"] == arenaE, r)
# claim on a device that already has its own cloud account: relinks (old account orphaned, not deleted)
G = dev("G"); rg = cloud("enable", **G); cloud("push", p_base_rev=0, p_save=mk(2), **G)
r = cloud("restore_claim", p_code=ce, p_pin=pe, **G); check("device with own account can claim another", r[1]["ok"], r)
r = cloud("status", **G); check("G now bound to E's account", r[1]["code"] == ce and r[1]["summary"]["maxClear"] == 4, r)
check("old account's code still restorable by its pin", cloud("restore_peek", p_code=rg[1]["code"], p_pin=rg[1]["pin"])[1]["ok"])
# --- PIN 轮换 ---
r = cloud("rotate_pin", **B); newpin = r[1]["pin"]; check("rotate pin", r[0] == 200 and newpin != pin and len(newpin) == 6, r)
check("old pin no longer works", cloud("restore_peek", p_code=code, p_pin=pin)[1]["ok"] is False)
check("new pin works", cloud("restore_peek", p_code=code, p_pin=newpin)[1]["ok"])
# --- 权限 ---
for path, extra in [("cloud_accounts?select=*", None), ("cloud_accounts?select=*", {"Accept-Profile": "canglan_private"}), ("cloud_backups?select=*", {"Accept-Profile": "canglan_private"}),
                    ("cloud_devices?select=*", {"Accept-Profile": "canglan_private"}), ("arena_players?select=*", {"Accept-Profile": "canglan_private"})]:
    s, body = req(path, method="GET", extra=extra); check("raw read blocked " + path + (" (profile)" if extra else ""), s >= 400 or body == [], (s, body))
s, body = req("rpc/cloud_push", dict(A, p_base_rev=0, p_save=mk(1), p_force=True), extra={"Content-Profile": "canglan_private"}); check("private schema rpc blocked", s >= 400, (s, body))
s, body = req("rpc/cloud_summary", {"s": mk(1)}); check("helper functions not exposed (public)", s >= 400, (s, body))
s, body = req("cloud_backups", [{"account_id": str(uuid.uuid4()), "rev": 1, "save": {}, "bytes": 1, "summary": {}}], extra={"Content-Profile": "canglan_private"}); check("insert into private table blocked", s >= 400, (s, body))
# --- 限流 ---
R = dev("R"); cloud("enable", **R); base = mk(3); codes = []
for i in range(123):
    r = cloud("push", p_base_rev=i, p_save=base, **R); codes.append("ok" if r[0] == 200 and r[1].get("ok") else err(r))
check("push rate limit 120/h", codes[:120].count("ok") == 120 and codes[-1] == "arena:rate_limited", codes[-4:])
print("ALL PASS" if ok else "SOME FAILED"); sys.exit(0 if ok else 1)
