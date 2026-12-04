# 双语回归：python3 lang_flow.py [zh|en|both] [sizes: 932x430,844x390,667x375]  （需先 node build.mjs）
import asyncio, json, subprocess, sys, time, re
from playwright.async_api import async_playwright
OUT='/workspace/canglan-playtest/shots/lang'
import os; os.makedirs(OUT,exist_ok=True)
PORT=8767
srv=subprocess.Popen([sys.executable,'-m','http.server',str(PORT),'-d','/workspace/canglan-playtest/release'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
time.sleep(0.8)
URL=f'http://127.0.0.1:{PORT}/index.html?test=1'
langs=['zh','en'] if (len(sys.argv)<2 or sys.argv[1]=='both') else [sys.argv[1]]
sizes=[tuple(map(int,s.split('x'))) for s in (sys.argv[2].split(',') if len(sys.argv)>2 else ['932x430','844x390','667x375'])]
SAVE={"v":4,"lord":"LangTest","lordNamed":True,"gold":5200,"gems":420,
 "heroes":[{"uid":"h1","defId":"kalan","level":9,"weapon":4,"armor":4,"trinket":2,"drill":3,"extra":1},
  {"uid":"h2","defId":"milei","level":9,"weapon":4,"armor":3,"trinket":2,"drill":3,"extra":1},
  {"uid":"h3","defId":"reven","level":9,"weapon":4,"armor":3,"trinket":2,"drill":3,"extra":0},
  {"uid":"h4","defId":"sewen","level":8,"weapon":3,"armor":3,"trinket":1,"drill":2,"extra":0},
  {"uid":"h5","defId":"canglan","level":8,"weapon":3,"armor":3,"trinket":1,"drill":2,"extra":0}],
 "formation":["h1","h3","h5","h4","h2",None],
 "clears":{str(i):1 for i in range(1,13)},"stageStars":{},"seenHint":True,"firstSkillLearned":True,
 "tutorial":{"done":True,"step":"done","heroUid":None},"newbieGift":True}
errors=[]
FIT="""()=>{const bad=[];const vw=innerWidth,vh=innerHeight;
 const vis=e=>{const r=e.getBoundingClientRect();const cs=getComputedStyle(e);return r.width>0&&r.height>0&&cs.visibility!=='hidden'&&cs.display!=='none'&&+cs.opacity>0.05};
 document.querySelectorAll('button:not(:has(.badge,.dot)):not(.node),.btn,.tab,label,h1,h2,h3,b,small,li,.chip,.tag,p,span,td,th,a').forEach(e=>{
   if(!vis(e)) return; const t=(e.innerText||'').trim(); if(!t) return;
   const r=e.getBoundingClientRect();
   let why='';
   if(r.right>vw+2||r.left<-2) why='offscreen-x';
   else if(e.scrollWidth>e.clientWidth+2 && getComputedStyle(e).overflowX!=='auto' && getComputedStyle(e).overflowX!=='scroll' && e.clientWidth>0 && !['SPAN','B','SMALL','A','LABEL'].includes(e.tagName)) why='clip-x '+e.scrollWidth+'>'+e.clientWidth;
   else if(e.scrollHeight>e.clientHeight+3 && ['BUTTON'].includes(e.tagName) && getComputedStyle(e).overflowY!=='auto') why='clip-y '+e.scrollHeight+'>'+e.clientHeight;
   if(why) bad.push(why+' ['+(e.className||e.tagName)+'] '+t.slice(0,40).replace(/\\n/g,'/'));
 });
 return {sw:document.documentElement.scrollWidth,iw:vw,bad:[...new Set(bad)].slice(0,12)};}"""
CJK=re.compile(r'[\u3400-\u9fff]')
async def cjk(pg,tag,what):
    t=await pg.evaluate("()=>document.body.innerText")
    hits=[l for l in t.split('\n') if CJK.search(l)]
    return hits
async def run(lang,w,h):
    tag=f'{lang}-{w}'
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,has_touch=True,is_mobile=True,locale='en-US' if lang=='en' else 'zh-CN')
        pg=await ctx.new_page()
        pg.on('pageerror',lambda e: errors.append(f'{tag} PAGEERR {e}'))
        pg.on('console',lambda m: m.type=='error' and 'Failed to load resource' not in m.text and errors.append(f'{tag} CONSOLE {m.text}'))
        await pg.goto(URL)
        s=dict(SAVE); s['lang']=lang
        await pg.evaluate("""([s,lang])=>{localStorage.clear();localStorage.setItem('canglan-junji-save-v1',JSON.stringify(s));localStorage.setItem('canglan-lang',lang);
           localStorage.setItem('canglan-analytics-v1',JSON.stringify({v:1,installId:'TEST-LANG-ARENA',firstOpen:Date.now(),sessions:1,totalSeconds:0,activeDays:[],events:[],sentUpTo:0,seq:0}));
           localStorage.setItem('canglan-install-hint-v1','1');}""",[s,lang])
        await pg.goto(URL); await pg.wait_for_timeout(1300)
        async def snap(name,sel=None,wait=500):
            if sel:
                loc=pg.locator(sel).first
                try: await loc.click(timeout=6000)
                except Exception: await loc.evaluate('e=>e.click()')
                await pg.wait_for_timeout(wait)
            await pg.screenshot(path=f'{OUT}/{name}-{tag}.png')
            r=await pg.evaluate(FIT)
            line=f'{tag} {name}: sw={r["sw"]}/{r["iw"]} '+('OK' if not r['bad'] and r['sw']<=r['iw']+1 else 'FIT '+json.dumps(r['bad'],ensure_ascii=False))
            if lang=='en':
                c=await cjk(pg,tag,name)
                if c: line+=' CJK:'+json.dumps(c[:6],ensure_ascii=False)
            print(line)
        async def home():
            await pg.evaluate("()=>{document.querySelector('[data-action=\"go-menu\"]')?.click()}"); await pg.wait_for_timeout(300)
        await snap('home')
        for name,act,viaNav in [('campaign','go-campaign',0),('tavern','go-tavern',1),('train','go-train',1),('tower','go-tower',1),('dboss','go-dboss',0),('arena','go-arena',0),('daily','go-daily',1),('ach','go-ach',0)]:
            await pg.goto(URL); await pg.wait_for_timeout(900)
            try:
                if viaNav:
                    await pg.locator('[data-action="go-campaign"]').first.evaluate('e=>e.click()'); await pg.wait_for_timeout(400)
                    if name=='dboss': pass
                if name=='dboss' or name=='arena':
                    await pg.locator('[data-action="go-tower"]').first.click(); await pg.wait_for_timeout(500)
                    await snap(name,f'[data-action="{act}"]',1800 if name=='arena' else 700)
                else:
                    await snap(name,f'[data-action="{act}"]' if not viaNav else f'.nav [data-action="{act}"]',700)
            except Exception as e:
                print(tag,name,'ERR',str(e)[:100])
        await pg.goto(URL); await pg.wait_for_timeout(900)
        try:
            await snap('settings','[data-action="open-settings"]')
            await pg.keyboard.press('Escape'); await pg.evaluate("()=>document.querySelector('[data-x=close]')?.click()")
            await pg.wait_for_timeout(300)
            await snap('feedback','[data-action="open-feedback"]')
        except Exception as e: print(tag,'settings ERR',str(e)[:100])
        try:
            await pg.goto(URL); await pg.wait_for_timeout(700)
            await pg.locator('.nav [data-action="go-roster"], [data-action="go-roster"]').first.click(timeout=3000)
        except Exception:
            await pg.locator('[data-action="go-campaign"]').first.click(); await pg.wait_for_timeout(500)
            await snap('roster','.nav [data-action="go-roster"]')
        else:
            await snap('roster')
        # battle
        await pg.goto(URL); await pg.wait_for_timeout(900)
        try:
            await pg.locator('[data-action="go-campaign"]').first.click(); await pg.wait_for_timeout(500)
            await pg.locator('[data-action="stage"]').first.click(); await pg.wait_for_timeout(500)
            await snap('stage-sheet')
            await pg.locator('[data-action="to-formation"]').first.click(); await pg.wait_for_timeout(600)
            await snap('formation')
            await pg.locator('[data-action="start-battle"]').first.click()
            await pg.wait_for_selector('#battle-canvas',timeout=15000); await pg.wait_for_timeout(2500)
            await snap('battle')
            sp=pg.locator('#speed-btn')
            for _ in range(2): await sp.click()
            await pg.wait_for_selector('#result-layer:not(.hidden)',timeout=120000); await pg.wait_for_timeout(1500)
            await snap('result')
        except Exception as e: print(tag,'battle ERR',str(e)[:160])
        if lang=='en':
            miss=await pg.evaluate("()=>[...window.__MISS]")
            if miss: print(tag,'MISS',json.dumps(miss,ensure_ascii=False)[:600])
        await b.close()
async def main():
    for lang in langs:
        for (w,h) in sizes: await run(lang,w,h)
    print('ERRORS',errors)
asyncio.run(main()); srv.terminate()
