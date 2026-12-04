# 生成 30 个机器人防守阵容 → supabase/arena_bots.sql（幂等：按名字 upsert）
import json, random
W={"infantry":(1080,49,16,8),"archer":(980,51,13,8),"crossbow":(1000,53,14,6),"cavalry":(1060,52,15,5),"horseArcher":(990,50,13,5),"priest":(1020,47,14,5),"barbarian":(1100,52,14,6)}
H=[("tobin",3,"infantry"),("milei",3,"archer"),("brook",3,"crossbow"),("duncan",3,"cavalry"),("naya",3,"horseArcher"),("oran",3,"priest"),("grom",3,"barbarian"),("lina",3,"archer"),("kalan",4,"infantry"),("iora",4,"crossbow"),("reven",4,"cavalry"),("sewen",4,"priest"),("velan",4,"horseArcher"),("hoke",4,"barbarian"),("ash",1,"infantry"),("xiaohe",1,"archer"),("tiedan",1,"crossbow"),("maifu",1,"cavalry"),("ayi",1,"horseArcher"),("xiaoseng",1,"priest"),("shitou",1,"barbarian"),("queer",1,"archer"),("zhoumeng",2,"infantry"),("linxia",2,"archer"),("hannu",2,"crossbow"),("zhaole",2,"cavalry"),("shana",2,"horseArcher"),("mingxin",2,"priest"),("batu",2,"barbarian"),("chengshou",2,"infantry"),("canglan",5,"infantry"),("shuangxian",5,"archer"),("leiji",5,"crossbow"),("zhuri",5,"cavalry"),("shenghui",5,"priest"),("lieyue",5,"barbarian")]
def power(troop,stars,lv,wp,ar,tr,dr,ex):
    hp,atk,df,sol=W[troop]; i=[1,1.35,1.8,2.4,3.2][stars-1]; cap=[8,9,10,11,12][stars-1]
    u=min(cap,max(sol,sol+ex)); w=u/sol; b=1+min(10,dr)*0.08
    H_=hp*i*(1+(lv-1)*0.085)*(1+ar*0.05)*w*b; A=atk*i*(1+(lv-1)*0.1)*(1+wp*0.055)*w*b; D=df*i*(1+(lv-1)*0.07)*(1+ar*0.03)*(1+tr*0.04)
    return round(H_*0.12+A*7+D*4)
NAMES=["灰岩男爵","松岭守备","白滩游侠","铁炉镇长","赤枫骑士","青石哨长","北原猎首","雾港船主","落霞子爵","黑木营长",
"霜原伯爵","金穗领主","寒鸦城主","烈风统领","银湖女伯","碧水公爵","苍鹰将军","暮云侯","雷鸣督军","星陨领主",
"玄甲大公","赤焰女侯","龙脊守护","天枢元帅","月影女王","焚天侯","九霄大将","不灭王","寂灭领主","苍穹霸主"]
FRONT=["infantry","barbarian","cavalry"]; BACK=["archer","crossbow","horseArcher","priest"]
def target(r):  # 积分 → 目标战力（参照 balance/after-normal.json 的推图战力曲线）
    pts=[(800,8000),(1000,14000),(1200,26000),(1400,42000),(1600,62000),(1800,88000),(1900,102000)]
    for (a,pa),(b,pb) in zip(pts,pts[1:]):
        if r<=b: return pa+(pb-pa)*(r-a)/(b-a)
    return pts[-1][1]
rows=[]
for k,name in enumerate(NAMES):
    rnd=random.Random(1000+k)
    r=820+k*37
    t=(r-820)/1100
    n=min(6,4+round(t*2.4))
    lv0=2+round(t*16); gear=round(t*9); drill=round(t*9); extra=round(t*4)
    slots=[0,3,1,4,2,5][:n]
    best=None
    smin=2 if t<0.3 else 3 if t<0.65 else 4
    smax=3 if t<0.25 else 4 if t<0.6 else 5
    for sb in range(smin,smax+1):
        for c in range(0,n+1):
            if sb+(1 if c else 0)>smax: continue
            stars=[sb+1 if i<c else sb for i in range(n)]
            for lv in range(max(1,lv0-6),min(20,lv0+6)+1):
                tot=0; picks=[]
                for i,(sl,st) in enumerate(zip(slots,stars)):
                    pool=[h for h in H if h[1]==st and h[2] in (FRONT if sl<3 else BACK) and h not in picks] or [h for h in H if h[1]==st and h not in picks]
                    h=pool[(k*7+i*3)%len(pool)]
                    picks.append(h)
                    tot+=power(h[2],h[1],max(1,lv-(1 if i>=4 else 0)),gear,max(0,gear-1),max(0,gear-2),drill,extra)
                sc=abs(tot-target(r))+abs(lv-lv0)*150
                if best is None or sc<best[0]: best=(sc,tot,lv,picks)
    _,tot,lv,picks=best
    best=(lv,tot)
    lo=min(h[1] for h in picks); hi=max(h[1] for h in picks)
    lineup=[{"slot":s_,"defId":h[0],"level":max(1,lv-(1 if i>=4 else 0)),"weapon":gear,"armor":max(0,gear-1),"trinket":max(0,gear-2),"drill":drill,"extra":extra} for i,(s_,h) in enumerate(zip(slots,picks))]
    rows.append((name,r,lineup,best[1]))
    print(name,r,n,lo,hi,lv,best[1],round(target(r)))
sql=["-- 机器人防守队（gen_bots.py 生成）。战力由服务端 arena_lineup() 重算。",
"do $$ declare v jsonb; begin"]
for name,r,lu,_ in rows:
    sql.append(f"  v := canglan_private.arena_lineup('{json.dumps(lu,ensure_ascii=False)}'::jsonb);")
    sql.append(f"  if exists (select 1 from canglan_private.arena_players where is_bot and name = '{name}') then"
               f" update canglan_private.arena_players set rating = {r}, peak = {r}, lineup = v->'lineup', power = (v->>'power')::int, defense_at = now() where is_bot and name = '{name}';"
               f" else insert into canglan_private.arena_players (name, is_bot, rating, peak, season, lineup, power, defense_at)"
               f" values ('{name}', true, {r}, {r}, canglan_private.arena_season(), v->'lineup', (v->>'power')::int, now()); end if;")
sql.append("end $$;")
open("supabase/arena_bots.sql","w").write("\n".join(sql)+"\n")
