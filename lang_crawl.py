# 随机爬 UI（英文）：每次点击后扫 CJK 残留 + __MISS，找出没翻到的文案
import sys, asyncio, json, re, subprocess, time, random
from playwright.async_api import async_playwright
srv=subprocess.Popen([sys.executable,'-m','http.server','8775','-d','/workspace/canglan-playtest/release'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(.8)
URL='http://127.0.0.1:8775/index.html?test=1'
CJK=re.compile(r'[\u3400-\u9fff]')
src=open('lang_flow.py').read()
m=re.search(r"SAVE=(\{.*?\n\s*\"tutorial\".*?\})\n",src,re.S); SAVE=eval(m.group(1))
N=int(sys.argv[1]) if len(sys.argv)>1 else 200
errors=[]; seen={}; allmiss=set()
BAN={'reset-yes','atlas-brook','lang'}
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--autoplay-policy=no-user-gesture-required'])
    ctx=await b.new_context(viewport={'width':844,'height':390},device_scale_factor=1,has_touch=True,is_mobile=True,locale='en-US',user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1')
    pg=await ctx.new_page()
    pg.on('pageerror',lambda e:errors.append(f'PAGEERR {e}'))
    pg.on('console',lambda m: m.type=='error' and 'Failed to load resource' not in m.text and errors.append(f'CONSOLE {m.text}'))
    await pg.goto(URL)
    s=dict(SAVE); s['lang']='en'; s['tutorial']={'done':True,'step':'done','heroUid':None}
    s['gems']=3000; s['gold']=90000
    await pg.evaluate("""s=>{localStorage.clear();localStorage.setItem('canglan-junji-save-v1',JSON.stringify(s));localStorage.setItem('canglan-lang','en')}""",s)
    await pg.goto(URL); await pg.wait_for_timeout(1000)
    rnd=random.Random(7)
    async def scan(label):
        t=await pg.evaluate("()=>document.body.innerText")
        for l in t.split('\n'):
            if CJK.search(l) and l not in seen: seen[l]=label; print('CJK',label,'::',l[:90])
        ms=await pg.evaluate("()=>[...window.__MISS]")
        for k in ms:
            if k not in allmiss: allmiss.add(k); print('MISS',label,'::',k[:90])
    for i in range(N):
        if await pg.locator('#battle-canvas').count():
            try:
                await pg.locator('#speed-btn').click(timeout=1000); await pg.locator('#speed-btn').click(timeout=1000)
                await pg.wait_for_selector('#result-layer:not(.hidden)',timeout=90000); await pg.wait_for_timeout(800); await scan('result')
                await pg.locator('[data-battle="map"]').first.click(timeout=3000)
            except Exception as e:
                await pg.goto(URL); await pg.wait_for_timeout(800)
            continue
        els=await pg.evaluate("""()=>[...document.querySelectorAll('[data-action],[data-x],[data-c],[data-arena]')].filter(e=>{const r=e.getBoundingClientRect();const cs=getComputedStyle(e);return r.width>4&&r.height>4&&cs.visibility!=='hidden'&&r.bottom>0&&r.right>0&&r.left<innerWidth&&r.top<innerHeight&&!e.disabled}).map((e,i)=>({i,a:e.dataset.action||e.dataset.x||e.dataset.c||e.dataset.arena,t:(e.innerText||'').trim().slice(0,16)}))""")
        els=[e for e in els if e['a'] not in BAN]
        if not els: await pg.goto(URL); await pg.wait_for_timeout(800); continue
        e=rnd.choice(els)
        try:
            await pg.evaluate("""i=>{const l=[...document.querySelectorAll('[data-action],[data-x],[data-c],[data-arena]')].filter(e=>{const r=e.getBoundingClientRect();const cs=getComputedStyle(e);return r.width>4&&r.height>4&&cs.visibility!=='hidden'&&r.bottom>0&&r.right>0&&r.left<innerWidth&&r.top<innerHeight&&!e.disabled}).filter(e=>!['reset-yes','atlas-brook','lang'].includes(e.dataset.action||e.dataset.x||e.dataset.c||e.dataset.arena));l[i]?.click()}""",e['i'])
        except Exception as ex: pass
        await pg.wait_for_timeout(350)
        await scan(f'{i}:{e["a"]}')
        if i%40==39: await pg.goto(URL); await pg.wait_for_timeout(800)
    print('MISS total',len(allmiss),'errors',errors[:5])
    await b.close()
asyncio.run(main()); srv.terminate()
