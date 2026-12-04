# 注意：游戏在 navigator.webdriver 或 ?test=1 时不会向 Supabase 发送云存档/竞技场/统计请求，避免测试流量污染后台。浏览器端到端联调已停用；后台请跑 supabase/arena_test.py。
# 竞技场 UI 回归：python3 arena_flow.py （需先 node build.mjs；连真实 Supabase，会注册名为“苍岚伯爵”的测试玩家，测完用 SQL 按名字+时间删除）
import asyncio, json, uuid, subprocess, sys, time
from playwright.async_api import async_playwright
OUT='/workspace/canglan-playtest/shots'
PORT=8766
srv=subprocess.Popen([sys.executable,'-m','http.server',str(PORT),'-d','/workspace/canglan-playtest/release'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
time.sleep(0.8)
URL=f'http://127.0.0.1:{PORT}/index.html?test=1'
SAVE={"v":4,"lord":"苍岚伯爵","lordNamed":True,"gold":5200,"gems":420,
 "heroes":[{"uid":"h1","defId":"kalan","level":9,"weapon":4,"armor":4,"trinket":2,"drill":3,"extra":1},
  {"uid":"h2","defId":"milei","level":9,"weapon":4,"armor":3,"trinket":2,"drill":3,"extra":1},
  {"uid":"h3","defId":"reven","level":9,"weapon":4,"armor":3,"trinket":2,"drill":3,"extra":0},
  {"uid":"h4","defId":"sewen","level":8,"weapon":3,"armor":3,"trinket":1,"drill":2,"extra":0},
  {"uid":"h5","defId":"canglan","level":8,"weapon":3,"armor":3,"trinket":1,"drill":2,"extra":0}],
 "formation":["h1","h3","h5","h4","h2",None],
 "clears":{str(i):1 for i in range(1,13)},"stageStars":{},"seenHint":True,"firstSkillLearned":True,
 "tutorial":{"done":True,"step":"done","heroUid":None},"newbieGift":True}
errors=[]
async def overflow(pg):
    return await pg.evaluate("""()=>{const bad=[];
      document.querySelectorAll('.home-ico,.arena-opp .btn,.arena-card .btn,.mode-tabs button,.arena-tabs button').forEach(e=>{
        const r=e.getBoundingClientRect();
        if(r.width&&(r.right>innerWidth+2||r.left<-2)) bad.push((e.className||e.tagName)+':'+Math.round(r.right));
      });
      const g=document.querySelector('.home-grid'); 
      return {sw:document.documentElement.scrollWidth,iw:innerWidth,bad:bad.slice(0,6),grid:g?Math.round(g.getBoundingClientRect().bottom):null,ih:innerHeight};}""")
async def run(w,h,tag,battle):
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,has_touch=True,is_mobile=True)
        pg=await ctx.new_page()
        pg.on('pageerror',lambda e: errors.append(f'{tag} PAGEERR {e}'))
        pg.on('console',lambda m: m.type=='error' and errors.append(f'{tag} CONSOLE {m.text}'))
        await pg.goto(URL)
        dev='TEST-ARENA-UI-'+uuid.uuid4().hex[:8]
        await pg.evaluate("""([s,dev])=>{localStorage.clear();localStorage.setItem('canglan-junji-save-v1',JSON.stringify(s));
           localStorage.setItem('canglan-analytics-v1',JSON.stringify({v:1,installId:dev,firstOpen:Date.now(),sessions:1,totalSeconds:0,activeDays:[],events:[],sentUpTo:0,seq:0}));
           localStorage.setItem('canglan-install-hint-v1','1');}""",[SAVE,dev])
        await pg.goto(URL); await pg.wait_for_timeout(1200)
        await pg.screenshot(path=f'{OUT}/arena-home-{tag}.png'); print(tag,'home',await overflow(pg))
        await pg.locator('.home-ico[data-action="go-arena"]').click()
        await pg.wait_for_selector('.arena-opp',timeout=20000); await pg.wait_for_timeout(500)
        await pg.screenshot(path=f'{OUT}/arena-main-{tag}.png'); print(tag,'arena',await overflow(pg))
        txt=await pg.locator('.arena-card').inner_text(); print(tag,'card:',txt.replace('\n',' | ')[:200])
        if battle:
            await pg.locator('.arena-opp .btn.seal').first.click()
            await pg.wait_for_selector('#battle-canvas',timeout=15000)
            await pg.wait_for_timeout(2500)
            await pg.screenshot(path=f'{OUT}/arena-battle-{tag}.png')
            sp=pg.locator('#speed-btn')
            for _ in range(2): await sp.click()
            await pg.wait_for_selector('#result-layer:not(.hidden)',timeout=90000)
            await pg.wait_for_function("()=>!document.querySelector('#arena-result .pending')",timeout=20000)
            await pg.wait_for_timeout(400)
            await pg.screenshot(path=f'{OUT}/arena-result-{tag}.png')
            print(tag,'result:',(await pg.locator('#result-layer').inner_text()).replace('\n',' | ')[:300])
            await pg.locator('[data-battle="map"]').click()
            await pg.wait_for_selector('.arena-card',timeout=15000); await pg.wait_for_timeout(800)
        await pg.locator('.arena-tabs [data-id="log"]').click(); await pg.wait_for_timeout(2500)
        await pg.screenshot(path=f'{OUT}/arena-log-{tag}.png')
        print(tag,'log:',(await pg.locator('.arena-list').inner_text()).replace('\n',' ')[:200])
        await pg.locator('.arena-tabs [data-id="board"]').click(); await pg.wait_for_timeout(2500)
        await pg.screenshot(path=f'{OUT}/arena-board-{tag}.png')
        if battle:
            btn=pg.locator('[data-action="arena-claim"][data-id="daily"]')
            if await btn.count() and await btn.is_enabled():
                g0=await pg.evaluate("JSON.parse(localStorage.getItem('canglan-junji-save-v1')).gold")
                await btn.click(); await pg.wait_for_timeout(2500)
                g1=await pg.evaluate("JSON.parse(localStorage.getItem('canglan-junji-save-v1')).gold")
                print(tag,'daily claim gold',g0,'->',g1)
            await pg.locator('[data-action="arena-formation"]').click(); await pg.wait_for_timeout(800)
            await pg.screenshot(path=f'{OUT}/arena-formation-{tag}.png')
            await pg.locator('[data-action="start-battle"]').click(); await pg.wait_for_timeout(3000)
            print(tag,'back to arena', await pg.locator('.arena-card').count())
            ev=await pg.evaluate("JSON.parse(localStorage.getItem('canglan-analytics-v1')).events.map(e=>e.e).filter(e=>e.startsWith('arena'))")
            print(tag,'events',ev)
        await b.close()
async def main():
    await run(844,390,'844',True)
    await run(667,375,'667',False)
    await run(932,430,'932',False)
try: asyncio.run(main())
finally: srv.terminate()
print('ERRORS',errors if errors else 'none')
