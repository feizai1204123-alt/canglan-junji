# 注意：游戏在 navigator.webdriver 或 ?test=1 时不会向 Supabase 发送云存档/竞技场/统计请求，避免测试流量污染后台。浏览器端到端联调已停用；后台请跑 supabase/cloud_test.py。
# 云存档 UI 回归：python3 cloud_flow.py （先 node build.mjs；连真实 Supabase；设备号 TEST-CLOUD-UI-*，测完用 SQL 清理）
import asyncio, json, uuid, subprocess, sys, time, urllib.request
from playwright.async_api import async_playwright
OUT='/workspace/canglan-playtest/shots'
PORT=8767
srv=subprocess.Popen([sys.executable,'-m','http.server',str(PORT),'-d','/workspace/canglan-playtest/release'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
time.sleep(0.8)
URL=f'http://127.0.0.1:{PORT}/index.html?test=1'
SK='canglan-junji-save-v1'
def mksave(n,lord='苍岚伯爵',gold=5200):
    return {"v":4,"lord":lord,"lordNamed":True,"gold":gold,"gems":420,
     "heroes":[{"uid":"h1","defId":"kalan","level":9,"weapon":4,"armor":4,"trinket":2,"drill":3,"extra":1},
      {"uid":"h2","defId":"milei","level":9,"weapon":4,"armor":3,"trinket":2,"drill":3,"extra":1},
      {"uid":"h3","defId":"reven","level":9,"weapon":4,"armor":3,"trinket":2,"drill":3,"extra":0},
      {"uid":"h4","defId":"sewen","level":8,"weapon":3,"armor":3,"trinket":1,"drill":2,"extra":0},
      {"uid":"h5","defId":"canglan","level":8,"weapon":3,"armor":3,"trinket":1,"drill":2,"extra":0}],
     "formation":["h1","h3","h5","h4","h2",None],
     "clears":{str(i):1 for i in range(1,n+1)},"stageStars":{},"seenHint":True,"firstSkillLearned":True,
     "tutorial":{"done":True,"step":"done","heroUid":None},"newbieGift":True}
errors=[]; fails=[]
def check(name,cond,info=''):
    print(('PASS ' if cond else 'FAIL ')+name+('' if cond else '  -> '+str(info)[:300]))
    if not cond: fails.append(name)
def ana(dev): return json.dumps({"v":1,"installId":dev,"firstOpen":int(time.time()*1000),"sessions":1,"totalSeconds":0,"activeDays":[],"events":[],"sentUpTo":0,"seq":0})
async def newpage(b,w,h,tag):
    ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,has_touch=True,is_mobile=True)
    pg=await ctx.new_page()
    pg.on('pageerror',lambda e: errors.append(f'{tag} PAGEERR {e}'))
    pg.on('console',lambda m: m.type=='error' and 'favicon' not in m.text and errors.append(f'{tag} CONSOLE {m.text}'))
    return ctx,pg
async def seed(pg,dev,save=None):
    await pg.goto(URL)
    await pg.evaluate("""([s,a])=>{localStorage.clear();if(s)localStorage.setItem('canglan-junji-save-v1',JSON.stringify(s));
       localStorage.setItem('canglan-analytics-v1',a);localStorage.setItem('canglan-install-hint-v1','1');}""",[save,ana(dev)])
    await pg.goto(URL)
def cloudst(pg): return pg.evaluate("()=>JSON.parse(localStorage.getItem('canglan-cloud-v1')||'null')")
def locsave(pg): return pg.evaluate("()=>JSON.parse(localStorage.getItem('canglan-junji-save-v1')||'null')")
async def overflow(pg,sel):
    return await pg.evaluate("""(sel)=>{const e=document.querySelector(sel); if(!e) return null; const r=e.getBoundingClientRect();
      const bad=[...e.querySelectorAll('button,input,.cloud-code,.cloud-lead')].filter(x=>{const q=x.getBoundingClientRect();return q.width&&(q.right>innerWidth+1||q.left<-1)}).length;
      return {top:Math.round(r.top),bottom:Math.round(r.bottom),ih:innerHeight,w:Math.round(r.width),iw:innerWidth,scrollable:e.scrollHeight>e.clientHeight+1,bad}}""",sel)
async def arena_card(pg):
    await pg.locator('.home-ico[data-action="go-arena"]').click()
    try: await pg.wait_for_selector('.arena-opp',timeout=25000)
    except Exception:
        await pg.screenshot(path=f'{OUT}/cloud-debug-arena.png'); print('ARENA TEXT:',(await pg.locator('body').inner_text())[:300].replace('\n',' | ')); raise
    await pg.wait_for_timeout(500)
    return (await pg.locator('.arena-card').inner_text()).replace('\n',' | ')
async def run(w,h,tag,full):
    tag=f'{w}x{h}'
    devA='TEST-CLOUD-UI-A-'+uuid.uuid4().hex[:8]; devB='TEST-CLOUD-UI-B-'+uuid.uuid4().hex[:8]; devC='TEST-CLOUD-UI-C-'+uuid.uuid4().hex[:8]
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        # ---------- 设备 A：自动开启 + 首次存档码卡片 ----------
        ctxA,A=await newpage(b,w,h,'A'); await seed(A,devA,mksave(12))
        await A.wait_for_selector('[data-layer="cloud-code"]',timeout=20000)
        await A.wait_for_timeout(400); await A.screenshot(path=f'{OUT}/cloud-code-{tag}.png')
        print(tag,'code card',await overflow(A,'.cloud-panel'))
        st=await cloudst(A); code,pin=st['code'],st['pin']
        check(f'{tag} A got code+pin',bool(code) and len(pin)==6 and len(code)==11,st)
        check(f'{tag} code card note 请截图保存','请截图保存' in await A.locator('.cloud-panel').inner_text())
        await A.locator('[data-c="ok"]').click()
        arenaA=await arena_card(A)   # A 加入竞技场（enable 在先，注册时自动绑定）
        r=await A.evaluate("()=>window.__canglanCloud.flush({manual:true})")
        st=await cloudst(A); check(f'{tag} A pushed rev>=1',r and r.get('ok') and st['rev']>=1,(r,st))
        await A.locator('[data-action="arena-back"],[data-action="go-menu"],.back-btn').first.click() if await A.locator('[data-action="arena-back"],[data-action="go-menu"],.back-btn').count() else None
        # ---------- 设置里的云存档 ----------
        await A.wait_for_selector('[data-action="open-settings"]',timeout=8000)
        await A.locator('[data-action="open-settings"]').first.click()
        await A.wait_for_selector('.cloud-set'); await A.wait_for_timeout(300)
        await A.screenshot(path=f'{OUT}/cloud-settings-{tag}.png')
        txt=await A.locator('.cloud-set').inner_text(); print(tag,'settings:',txt.replace('\n',' | '))
        check(f'{tag} settings shows code+pin+note',code in txt and pin in txt and '请截图保存' in txt and '已同步' in txt,txt)
        print(tag,'settings panel',await overflow(A,'.settings-panel'))
        await A.locator('.cloud-set [data-c="copy"]').click(); await A.wait_for_timeout(200)
        check(f'{tag} copy button feedback','已复制' in await A.locator('.cloud-set [data-c="copy"]').inner_text())
        if full:
            await A.locator('.cloud-set [data-c="manage"]').click(); await A.wait_for_selector('[data-layer="cloud-manage"]'); await A.wait_for_timeout(300)
            await A.screenshot(path=f'{OUT}/cloud-manage-{tag}.png'); print(tag,'manage',await overflow(A,'.cloud-panel'))
            await A.locator('[data-layer="cloud-manage"] [data-c="close"]').click()
        await A.locator('.settings-panel [data-x="close"]').click()
        # ---------- 设备 B：新机，开场界面「已有存档？」恢复 ----------
        ctxB,B=await newpage(b,w,h,'B'); await seed(B,devB,None); await B.wait_for_selector('#lord-layer',timeout=15000); await B.wait_for_timeout(600)
        await B.screenshot(path=f'{OUT}/cloud-lordlink-{tag}.png')
        check(f'{tag} lord screen has restore link',await B.locator('.cloud-link').count()==1)
        await B.locator('.cloud-link').click(); await B.wait_for_selector('[data-layer="cloud-restore"]'); await B.wait_for_timeout(300)
        check(f'{tag} restore dialog above lord screen', await B.evaluate("()=>{const e=document.querySelector('.cloud-panel').getBoundingClientRect();const t=document.elementFromPoint(e.left+e.width/2,e.top+20);return !!t.closest('.cloud-panel')}"))
        await B.fill('input[name=code]','ZZZZZ-ZZZZZ'); await B.fill('input[name=pin]','AAAAAA'); await B.locator('[data-c="go"]').click()
        await B.wait_for_function("()=>document.querySelector('.cloud-msg').textContent.includes('不对')",timeout=15000)
        await B.screenshot(path=f'{OUT}/cloud-restore-bad-{tag}.png')
        await B.fill('input[name=code]',code.lower()); await B.fill('input[name=pin]',pin); await B.locator('[data-c="go"]').click()
        await B.wait_for_selector('.cloud-pick label',timeout=15000); await B.wait_for_timeout(300)
        await B.screenshot(path=f'{OUT}/cloud-restore-found-{tag}.png'); print(tag,'restore found',await overflow(B,'.cloud-panel'))
        await B.locator('[data-c="go"]').click()
        await B.wait_for_function("()=>!document.querySelector('#lord-layer') && document.querySelector('.home-ico')",timeout=25000); await B.wait_for_timeout(1500)
        sv=await locsave(B); check(f'{tag} B restored save',sv and sv['lord']=='苍岚伯爵' and len(sv['clears'])==12 and sv['gold']==5200,sv and (sv['lord'],len(sv['clears'])))
        stB=await cloudst(B); check(f'{tag} B cloud state linked',stB and stB['code']==code and stB['rev']>=1,stB)
        arenaB=await arena_card(B)
        print(tag,'arena A:',arenaA[:90]); print(tag,'arena B:',arenaB[:90])
        check(f'{tag} arena identity follows (same card)',arenaA[:60]==arenaB[:60] and '苍岚伯爵' in arenaB,(arenaA[:60],arenaB[:60]))
        await B.screenshot(path=f'{OUT}/cloud-restored-arena-{tag}.png')
        if not full:
            await b.close(); return
        # ---------- 双设备冲突：B 推进 → A 启动发现更新 ----------
        await B.evaluate("()=>{const s=JSON.parse(localStorage.getItem('canglan-junji-save-v1'));for(let i=13;i<=16;i++)s.clears[i]=1;s.gold=9999;localStorage.setItem('canglan-junji-save-v1',JSON.stringify(s))}")
        await B.reload(); await B.wait_for_selector('.home-ico'); await B.wait_for_timeout(1500)
        r=await B.evaluate("()=>window.__canglanCloud.flush({manual:true})"); stB=await cloudst(B)
        check(f'{tag} B pushed progress (rev up)',r and r.get('ok') and stB['rev']>st['rev'],(r,stB['rev'],st['rev']))
        await A.reload(); await A.wait_for_selector('[data-layer="cloud-prompt"]',timeout=20000); await A.wait_for_timeout(400)
        await A.screenshot(path=f'{OUT}/cloud-prompt-{tag}.png'); print(tag,'prompt',await overflow(A,'.cloud-panel'))
        ptxt=await A.locator('.cloud-panel').inner_text(); print(tag,'prompt text:',ptxt.replace('\n',' | ')[:260])
        check(f'{tag} prompt shows lord/progress/time','发现云端存档，是否恢复？' in ptxt and '苍岚伯爵' in ptxt and '第 16 关' in ptxt and '本机' in ptxt,ptxt)
        sv=await locsave(A); check(f'{tag} A local untouched before choosing',len(sv['clears'])==12,len(sv['clears']))
        # 在选择前不应有任何推送覆盖云端
        await A.locator('[data-c="restore"]').click()
        await A.wait_for_function("()=>JSON.parse(localStorage.getItem('canglan-junji-save-v1')).gold===9999",timeout=20000); await A.wait_for_timeout(2000)
        sv=await locsave(A); check(f'{tag} A restored B progress',len(sv['clears'])==16 and sv['gold']==9999,len(sv['clears']))
        check(f'{tag} prerestore backup kept',await A.evaluate("()=>!!localStorage.getItem('canglan-junji-save-v1-prerestore')"))
        # ---------- 防回退：本机进度远少于云端 ----------
        await A.evaluate("()=>window.__canglanCloud.flush({manual:true})"); await A.wait_for_timeout(500)
        await A.evaluate("""(s)=>{localStorage.setItem('canglan-junji-save-v1',JSON.stringify(s))}""",mksave(2,gold=1))
        await A.reload(); await A.wait_for_selector('[data-layer="cloud-prompt"]',timeout=25000); await A.wait_for_timeout(400)
        await A.screenshot(path=f'{OUT}/cloud-regress-{tag}.png')
        ptxt=await A.locator('.cloud-panel').inner_text(); check(f'{tag} regress prompt shown','本机进度比云端少很多' in ptxt,ptxt)
        await A.locator('[data-c="later"]').click(); await A.wait_for_timeout(500)
        res=await A.evaluate("""async()=>{const u='https://uxfyueebcughwaciqima.supabase.co/rest/v1/rpc/canglan_cloud_status';
          const st=JSON.parse(localStorage.getItem('canglan-cloud-v1')); const ar=JSON.parse(localStorage.getItem('canglan-arena-v1'));
          const a=JSON.parse(localStorage.getItem('canglan-analytics-v1'));
          const r=await fetch(u,{method:'POST',headers:{'Content-Type':'application/json',apikey:'sb_publishable_Pi6coAWcP5N9WHGb-AqQxw_9a1NlKhk'},body:JSON.stringify({p_device:a.installId,p_secret:ar.secret})});return r.json()}""")
        check(f'{tag} cloud NOT overwritten by regressed local',res['summary']['maxClear']==16,res)
        await A.locator('[data-action="open-settings"]').first.click(); await A.wait_for_selector('.cloud-set')
        stx=await A.locator('.cloud-stat').first.inner_text(); check(f'{tag} settings shows paused',stx.startswith('已暂停'),stx)
        await A.screenshot(path=f'{OUT}/cloud-paused-{tag}.png')
        await A.locator('.settings-panel [data-x="close"]').click()
        # ---------- 清空 localStorage → 用存档码恢复（同一个浏览器） ----------
        await ctxA.close()   # 等同于清掉站点数据：全新的浏览器存储
        ctxA,A=await newpage(b,w,h,'C'); await seed(A,devC,None); await A.wait_for_selector('#lord-layer',timeout=15000)
        await A.locator('.cloud-link').click(); await A.wait_for_selector('input[name=code]')
        await A.fill('input[name=code]',code); await A.fill('input[name=pin]',pin.lower()); await A.locator('[data-c="go"]').click()
        await A.wait_for_selector('.cloud-pick label',timeout=15000)
        check(f'{tag} 3 backups or fewer listed',1<=await A.locator('.cloud-pick label').count()<=3)
        await A.locator('[data-c="go"]').click()
        await A.wait_for_function("()=>!document.querySelector('#lord-layer') && document.querySelector('.home-ico')",timeout=25000); await A.wait_for_timeout(1500)
        sv=await locsave(A); check(f'{tag} cleared→restored latest',sv and len(sv['clears'])==16,sv and len(sv['clears']))
        arenaC=await arena_card(A); check(f'{tag} arena follows after clear+restore',arenaC[:60]==arenaA[:60],(arenaA[:60],arenaC[:60]))
        await b.close()
async def main():
    await run(844,390,'a',True)
    await run(667,375,'b',False)
    await run(932,430,'c',False)
    print('JS errors:',errors if errors else 'none')
    print('ALL PASS' if not fails and not errors else f'FAILED: {fails} {errors[:3]}')
try: asyncio.run(main())
finally: srv.terminate()
