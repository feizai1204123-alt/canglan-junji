# 新手流程（英文）：取名 → 新手引导 → 第一场战斗 → 礼包；每一步扫 CJK / 溢出，最后列出 __MISS
import sys, asyncio, json, re, subprocess, time
from playwright.async_api import async_playwright
OUT='/workspace/canglan-playtest/shots/lang'
srv=subprocess.Popen([sys.executable,'-m','http.server','8774','-d','/workspace/canglan-playtest/release'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(.8)
URL='http://127.0.0.1:8774/index.html?test=1'
CJK=re.compile(r'[\u3400-\u9fff]')
errors=[]
LANG=sys.argv[1] if len(sys.argv)>1 else 'en'
sizes=[(932,430),(844,390),(667,375)] if len(sys.argv)<3 else [tuple(map(int,sys.argv[2].split('x')))]
async def scan(pg,tag):
    t=await pg.evaluate("()=>document.body.innerText")
    c=[l for l in t.split('\n') if CJK.search(l)]
    o=await pg.evaluate("""()=>{const W=innerWidth,H=innerHeight;const bad=[];
      document.querySelectorAll('button, .btn, h2, p, .tut-bubble, .ext-panel, .rv-card, .gift-panel, .result-panel').forEach(el=>{const r=el.getBoundingClientRect(); if(r.width<1||r.height<1) return;
        if(getComputedStyle(el).visibility==='hidden') return;
        let p=el.parentElement, scroll=false; while(p){const s=getComputedStyle(p); if(/(auto|scroll)/.test(s.overflowY+s.overflowX) && (p.scrollHeight>p.clientHeight+1||p.scrollWidth>p.clientWidth+1)){scroll=true;break;} p=p.parentElement;}
        if(scroll) return;
        if(r.right>W+1||r.bottom>H+1||r.left<-1||r.top<-1) bad.push((el.className||el.tagName)+':'+(el.textContent||'').trim().slice(0,20)+` [${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.right)},${Math.round(r.bottom)}]`);});
      return bad.slice(0,6);}""")
    print('  ',tag,'CJK' if c else '', json.dumps(c[:4],ensure_ascii=False) if c else '', 'OVERFLOW '+json.dumps(o,ensure_ascii=False) if o else '')
async def tut(pg):
    return await pg.evaluate("(()=>{const b=document.querySelector('.tut-bubble'); return b&&!b.hidden?b.querySelector('.tut-text').textContent:''})()")
async def click(pg,sel,timeout=4000): await pg.locator(sel).first.click(timeout=timeout)
async def run(w,h):
    tag=f'new-{LANG}-{w}'
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--autoplay-policy=no-user-gesture-required'])
        ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,has_touch=True,is_mobile=True,locale='en-US',user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1')
        pg=await ctx.new_page()
        pg.on('pageerror',lambda e:errors.append(f'{tag} PAGEERR {e}'))
        pg.on('console',lambda m: m.type=='error' and 'Failed to load resource' not in m.text and errors.append(f'{tag} CONSOLE {m.text}'))
        await pg.goto(URL); await pg.wait_for_timeout(600)
        await pg.evaluate("l=>{localStorage.clear();localStorage.setItem('canglan-lang',l)}",LANG)
        await pg.goto(URL); await pg.wait_for_timeout(1000)
        await scan(pg,'lordname'); await pg.fill('#lord-input','Aldric'); await click(pg,'.lord-go'); await pg.wait_for_timeout(1500)
        await scan(pg,'menu'); print('  T0',await tut(pg)); await pg.screenshot(path=f'{OUT}/{tag}-01-menu.png')
        await pg.mouse.click(5,5)
        await click(pg,'[data-action="go-tavern"]'); await pg.wait_for_timeout(500)
        print('  T1',await tut(pg)); await scan(pg,'tavern'); await pg.screenshot(path=f'{OUT}/{tag}-02-tavern.png')
        await click(pg,'[data-action="recruit-gold"]'); await pg.wait_for_timeout(2300)
        await scan(pg,'reveal'); await pg.screenshot(path=f'{OUT}/{tag}-03-reveal.png')
        await click(pg,'.rv-info [data-x="close"]'); await pg.wait_for_timeout(500)
        print('  T2',await tut(pg)); await scan(pg,'after-recruit')
        await click(pg,'.nav [data-action="go-campaign"]'); await pg.wait_for_timeout(500)
        print('  T3',await tut(pg)); await scan(pg,'campaign')
        await click(pg,'.node[data-id="1"]'); await pg.wait_for_timeout(500)
        print('  T4',await tut(pg)); await scan(pg,'sheet'); await pg.screenshot(path=f'{OUT}/{tag}-04-sheet.png')
        await click(pg,'[data-action="to-formation"]'); await pg.wait_for_timeout(600)
        print('  T5',await tut(pg)); await scan(pg,'formation')
        uid=await pg.evaluate("JSON.parse(localStorage.getItem('canglan-junji-save-v1')).tutorial.heroUid")
        if uid:
            await click(pg,f'.pick[data-uid="{uid}"]'); await pg.wait_for_timeout(300)
            print('  T6',await tut(pg)); await scan(pg,'slot')
            empty=pg.locator('.slot:has(.dim)')
            if await empty.count(): await empty.first.click()
            await pg.wait_for_timeout(300)
        print('  T7',await tut(pg))
        await click(pg,'[data-action="start-battle"]'); await pg.wait_for_timeout(2500)
        print('  T8',await tut(pg)); await scan(pg,'battle'); await pg.screenshot(path=f'{OUT}/{tag}-05-battle.png')
        for i in range(60):
            t=await tut(pg)
            if await pg.locator('.skill-btn.ready').count(): break
            await pg.wait_for_timeout(250)
        print('  T9',await tut(pg)); await scan(pg,'skill-tut'); await pg.screenshot(path=f'{OUT}/{tag}-06-skilltut.png')
        await click(pg,'.skill-btn.ready'); await pg.wait_for_timeout(600)
        print('  T10',await tut(pg))
        await click(pg,'#speed-btn'); await click(pg,'#speed-btn'); await pg.wait_for_timeout(300)
        print('  T11',await tut(pg))
        for i in range(160):
            if await pg.locator('.gift-panel').count(): break
            r=pg.locator('.skill-btn.ready')
            if await r.count():
                try: await r.first.click(timeout=500)
                except: pass
            await pg.wait_for_timeout(250)
        await scan(pg,'gift'); await pg.screenshot(path=f'{OUT}/{tag}-07-gift.png')
        await click(pg,'.gift-panel [data-x="claim"]'); await pg.wait_for_timeout(2500)
        await scan(pg,'ten-pull'); await pg.screenshot(path=f'{OUT}/{tag}-08-tenpull.png')
        for i in range(12):
            if await pg.locator('.rv-info [data-x="close"], [data-x="reveal-skip"], .rv-skip').count():
                try: await pg.locator('.rv-info [data-x="close"], [data-x="reveal-skip"], .rv-skip').first.click(timeout=800)
                except: pass
            await pg.wait_for_timeout(500)
        await pg.wait_for_timeout(3000)
        await scan(pg,'after-gift')
        t=await pg.evaluate("()=>document.body.innerText"); 
        miss=await pg.evaluate("()=>[...window.__MISS]")
        print('  MISS',len(miss),json.dumps(miss,ensure_ascii=False)[:800])
        await b.close()
async def main():
    for (w,h) in sizes:
        print('==',w,h); await run(w,h)
    print('ERRORS',errors)
asyncio.run(main()); srv.terminate()
