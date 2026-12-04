#!/usr/bin/env python3
"""竞技场后台端到端测试（用前端同款 publishable key，走 PostgREST）。
会创建 device_id=TEST-ARENA-* 的测试玩家；测试完用 SQL 删除：
  delete from canglan_private.arena_players where device_id like 'TEST-ARENA-%';"""
import json, time, uuid, urllib.request, urllib.error, sys
URL = "https://uxfyueebcughwaciqima.supabase.co/rest/v1/"
KEY = "sb_publishable_Pi6coAWcP5N9WHGb-AqQxw_9a1NlKhk"
H = {"apikey": KEY, "Content-Type": "application/json"}
ok = True
def req(path, body=None, method="POST", extra=None):
    h = dict(H, **(extra or {}))
    data = None if body is None else json.dumps(body).encode()
    r = urllib.request.Request(URL + path, data=data, headers=h, method=method)
    for attempt in range(4):
        try: return _req(r)
        except urllib.error.URLError as e:
            if isinstance(e, urllib.error.HTTPError) or attempt == 3: raise
            time.sleep(1.5)
def _req(r):
    try:
        with urllib.request.urlopen(r) as resp:
            t = resp.read().decode(); return resp.status, (json.loads(t) if t else None)
    except urllib.error.HTTPError as e:
        t = e.read().decode()
        try: return e.code, json.loads(t)
        except Exception: return e.code, t
def rpc(fn, **kw): return req("rpc/canglan_arena_" + fn, kw)
def check(name, cond, info=""):
    global ok
    print(("PASS " if cond else "FAIL ") + name + ("" if cond else "  -> " + str(info)[:400]))
    ok = ok and cond
def err(r): return r[1].get("message") if isinstance(r[1], dict) else r[1]

W={"infantry":(1080,49,16,8),"archer":(980,51,13,8),"crossbow":(1000,53,14,6),"cavalry":(1060,52,15,5),"horseArcher":(990,50,13,5),"priest":(1020,47,14,5),"barbarian":(1100,52,14,6)}
def power(troop,stars,lv,wp,ar,tr,dr,ex):
    hp,atk,df,sol=W[troop]; i=[1,1.35,1.8,2.4,3.2][stars-1]; cap=[8,9,10,11,12][stars-1]
    u=min(cap,max(sol,sol+ex)); w=u/sol; b=1+min(10,dr)*0.08
    return round(hp*i*(1+(lv-1)*0.085)*(1+ar*0.05)*w*b*0.12 + atk*i*(1+(lv-1)*0.1)*(1+wp*0.055)*w*b*7 + df*i*(1+(lv-1)*0.07)*(1+ar*0.03)*(1+tr*0.04)*4)

run = uuid.uuid4().hex[:8]
A = {"p_device": "TEST-ARENA-A-" + run, "p_secret": uuid.uuid4().hex + uuid.uuid4().hex}
B = {"p_device": "TEST-ARENA-B-" + run, "p_secret": uuid.uuid4().hex + uuid.uuid4().hex}
LINEUP = [{"slot":0,"defId":"kalan","level":6,"weapon":2,"armor":2,"trinket":1,"drill":1,"extra":1},
          {"slot":1,"defId":"tobin","level":5,"weapon":2,"armor":1,"trinket":0,"drill":0,"extra":0},
          {"slot":3,"defId":"oran","level":5,"weapon":1,"armor":1,"trinket":0,"drill":0,"extra":0},
          {"slot":4,"defId":"milei","level":5,"weapon":2,"armor":1,"trinket":0,"drill":0,"extra":0}]
EXPECT = power("infantry",4,6,2,2,1,1,1)+power("infantry",3,5,2,1,0,0,0)+power("priest",3,5,1,1,0,0,0)+power("archer",3,5,2,1,0,0,0)

r = rpc("leaderboard"); check("leaderboard public", r[0] == 200 and "rows" in r[1], r)
r = rpc("status", **A); check("status before register -> not_registered", r[0] >= 400 and "not_registered" in err(r), r)
r = rpc("register", p_name="测试<b>领主A", **A); check("register A", r[0] == 200 and r[1]["me"]["rating"] == 1000, r)
check("name sanitized", r[1]["me"]["name"] == "测试b领主A", r[1]["me"]["name"])
check("status has no device id", "TEST-ARENA" not in json.dumps(r[1]), r)
r = rpc("register", p_name="测试领主B", **B); check("register B", r[0] == 200, r)
r = rpc("register", p_device=A["p_device"], p_secret="x"*32, p_name="hijack"); check("wrong secret rejected", r[0] >= 400 and "auth" in err(r), r)
r = rpc("register", p_device="TEST", p_secret="short", p_name="x"); check("short secret rejected", r[0] >= 400, r)
r = rpc("attack_start", p_opponent=str(uuid.uuid4()), p_lineup=LINEUP, **A); check("attack without defense -> no_defense", r[0] >= 400 and "no_defense" in err(r), r)
for bad, why in [([{"slot":0,"defId":"kalan","level":99}], "level"), ([{"slot":0,"defId":"nobody","level":1}], "defId"),
                 ([{"slot":0,"defId":"kalan","level":1},{"slot":0,"defId":"tobin","level":1}], "slot"),
                 ([{"slot":0,"defId":"kalan","level":"1e9"}], "fmt"), ([], "empty"), ([{"slot":i,"defId":"kalan","level":1} for i in range(7)], "7")]:
    r = rpc("set_defense", p_lineup=bad, **A); check("bad lineup rejected (" + why + ")", r[0] >= 400 and "bad_lineup" in err(r), r)
r = rpc("set_defense", p_lineup=LINEUP, p_name="测试领主A", **A)
check("set defense A", r[0] == 200 and r[1]["me"]["hasDefense"], r)
check("server power == client formula (%s)" % EXPECT, r[1]["me"]["power"] == EXPECT, r[1]["me"]["power"])
check("summary hides gear", "weapon" not in json.dumps(r[1]["me"]["lineup"]), r[1]["me"]["lineup"])
r = rpc("set_defense", p_lineup=[dict(LINEUP[0], level=3)], **B); check("set defense B", r[0] == 200, r)
r = rpc("opponents", **A); opps = r[1]["opponents"] if r[0] == 200 else []
check("3 opponents", len(opps) == 3, r)
check("opponents expose no device", "TEST-ARENA" not in json.dumps(r[1]), r)
bot = next((o for o in opps if o["bot"]), opps[0] if opps else None)
# 1) 太快的胜利 -> rejected
r = rpc("attack_start", p_opponent=bot["id"], p_lineup=LINEUP, **A); tok = r[1].get("token") if r[0] == 200 else None
check("attack start", tok is not None and r[1]["attacksLeft"] == 4 and "weapon" in json.dumps(r[1]["opponent"]["lineup"]), r)
r = rpc("attack_finish", p_token=tok, p_win=True, p_seconds=40, **A); check("instant win rejected", r[0] == 200 and r[1]["status"] == "rejected" and r[1]["delta"] == 0, r)
r = rpc("attack_finish", p_token=tok, p_win=True, p_seconds=40, **A); check("token reuse rejected", r[0] >= 400 and "already_settled" in err(r), r)
# 2) 正常胜利（打 B，真实玩家，B 积分要下降）
r = rpc("attack_start", p_opponent=rpc("status", **B)[1]["me"]["id"], p_lineup=LINEUP, **A); tok = r[1].get("token")
check("attack B start", tok is not None, r)
time.sleep(5)
r = rpc("attack_finish", p_token=tok, p_win=True, p_seconds=15, **A); check("plausible win accepted", r[0] == 200 and r[1]["status"] == "done" and r[1]["delta"] > 0, r)
rb = rpc("status", **B); check("defender B lost rating", rb[1]["me"]["rating"] < 1000 and rb[1]["unreadDefenses"] == 1, rb)
lg = rpc("log", **B); check("B defense log shows A", lg[0] == 200 and lg[1][0]["role"] == "defense" and lg[1][0]["opponent"] == "测试领主A" and lg[1][0]["win"] is False, lg)
rb = rpc("status", **B); check("log marks read", rb[1]["unreadDefenses"] == 0, rb)
# 3) 以弱胜强 -> rejected（B 1 个 3 级英雄打最强机器人）
board_bot = max((o for o in rpc("opponents", **B)[1]["opponents"]), key=lambda o: o["power"])
r = rpc("attack_start", p_opponent=board_bot["id"], p_lineup=[dict(LINEUP[0], level=3)], **B); tok = r[1].get("token")
time.sleep(5)
r = rpc("attack_finish", p_token=tok, p_win=True, p_seconds=20, **B)
check("power-gap win rejected (opp %s)" % board_bot["power"], r[0] == 200 and r[1]["status"] == "rejected" and r[1]["reason"] == "power_gap", r)
# 4) 败北
r = rpc("attack_start", p_opponent=bot["id"], p_lineup=LINEUP, **A); tok = r[1].get("token")
r = rpc("attack_finish", p_token=tok, p_win=False, p_seconds=30, **A); check("loss accepted (delta<=0)", r[0] == 200 and r[1]["status"] == "done" and r[1]["delta"] <= 0, r)
# 5) 开了不打：再开新战时按失败结算
r = rpc("attack_start", p_opponent=bot["id"], p_lineup=LINEUP, **A); tok1 = r[1].get("token")
r = rpc("attack_start", p_opponent=bot["id"], p_lineup=LINEUP, **A); tok2 = r[1].get("token")
check("5th attack allowed", tok2 is not None and r[1]["attacksLeft"] == 0, r)
r = rpc("attack_finish", p_token=tok1, p_win=True, p_seconds=20, **A); check("abandoned attack can't be submitted", r[0] >= 400 and "already_settled" in err(r), r)
r = rpc("attack_start", p_opponent=bot["id"], p_lineup=LINEUP, **A); check("6th attack -> no_attacks", r[0] >= 400 and "no_attacks" in err(r), r)
r = rpc("attack_finish", p_token=tok2, p_win=False, p_seconds=12, **A)
# 6) 每日奖励
r = rpc("claim_daily", **A); check("claim daily", r[0] == 200 and r[1]["reward"]["gold"] > 0, r)
r = rpc("claim_daily", **A); check("claim daily twice -> already_claimed", r[0] >= 400 and "already_claimed" in err(r), r)
r = rpc("claim_season", **A); check("no last season -> no_season", r[0] >= 400 and "no_season" in err(r), r)
st = rpc("status", **A)[1]; check("status counts", st["attacks"]["left"] == 0 and st["me"]["wins"] >= 1 and st["daily"]["claimed"], st)
lg = rpc("log", **A); check("A log has attacks", lg[0] == 200 and len(lg[1]) >= 4 and all(x["role"] == "attack" for x in lg[1]), lg)
r = rpc("leaderboard"); names = [x["name"] for x in r[1]["rows"]]
check("leaderboard shows A, no bots, no device", "测试领主A" in names and "灰岩男爵" not in names and "TEST-ARENA" not in json.dumps(r[1]), r)
# 7) 直接读表 / 调内部函数都不行
for path, extra in [("arena_players?select=*", None), ("arena_players?select=*", {"Accept-Profile": "canglan_private"}),
                    ("canglan_events?select=*", None)]:
    s, body = req(path, method="GET", extra=extra)
    check("raw read blocked " + path + (" (profile)" if extra else ""), s >= 400 or body == [], (s, body))
s, body = req("rpc/arena_status", A, extra={"Content-Profile": "canglan_private"}); check("private schema rpc blocked", s >= 400, (s, body))
s, body = req("rpc/arena_lineup", {"p": LINEUP}); check("helper not exposed", s >= 400, (s, body))
print("ALL PASS" if ok else "SOME FAILED"); sys.exit(0 if ok else 1)
