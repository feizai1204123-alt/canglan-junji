import sys, asyncio, json
from playwright.async_api import async_playwright
URL='http://127.0.0.1:8765/index.html?test=1'
OUT='/workspace/canglan-playtest/shots'
src=open('flow2.py').read()
LEGACY=eval(src[src.index('LEGACY=')+7:src.index('async def main')])
errors=[]
async def overflow(pg):
    return await pg.evaluate("""()=>{const b=document.querySelector('.screen')||document.body;const bad=[];
      document.querySelectorAll('button,.btn,.card,.panel').forEach(e=>{const r=e.getBoundingClientRect();if(r.width&&(r.right>innerWidth+1||r.bottom>innerHeight+400))bad.push(e.className+':'+Math.round(r.right))});
      return {sw:document.documentElement.scrollWidth,iw:innerWidth,bad:bad.slice(0,5)}}""")
async def main(w,h,tag):
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,has_touch=True,is_mobile=True)
        pg=await ctx.new_page()
        pg.on('pageerror',lambda e:errors.append(f'PAGEERR {e}'))
        pg.on('console',lambda m: m.type=='error' and errors.append(f'CONSOLE {m.text}'))
        await pg.goto(URL); await pg.evaluate("s=>localStorage.setItem('canglan-junji-save-v1', JSON.stringify(s))", LEGACY)
        await pg.goto(URL); await pg.wait_for_timeout(900)
        st=await pg.evaluate("JSON.parse(localStorage.getItem('canglan-junji-save-v1'))")
        print(tag,'migrated has dboss/ach/stats:',all(k in st for k in ('dboss','ach','stats')),'tutorial',st['tutorial'].get('done'))
        await pg.screenshot(path=f'{OUT}/p-{tag}-1-menu.png'); print(tag,'menu',await overflow(pg))
        await pg.locator('[data-action="go-dboss"]').first.click(); await pg.wait_for_timeout(500)
        await pg.screenshot(path=f'{OUT}/p-{tag}-2-dboss.png'); print(tag,'dboss',await overflow(pg))
        await pg.locator('[data-action="dboss-start"]').click(); await pg.wait_for_timeout(1500)
        await pg.screenshot(path=f'{OUT}/p-{tag}-3-dboss-battle.png')
        try: await pg.locator('#speed-btn').click()
        except Exception as e: print('speed',e)
        for i in range(900):
            r=pg.locator('.skill-btn.ready')
            if await r.count() and i%5==0:
                try: await r.first.click(timeout=300)
                except: pass
            if await pg.locator('#result-layer:not(.hidden)').count(): break
            await pg.wait_for_timeout(50)
        await pg.wait_for_timeout(500)
        await pg.screenshot(path=f'{OUT}/p-{tag}-4-dboss-result.png')
        st=await pg.evaluate("JSON.parse(localStorage.getItem('canglan-junji-save-v1'))")
        print(tag,'dboss save',st['dboss'],'gold',st['gold'],'gems',st['gems'])
        await pg.goto(URL); await pg.wait_for_timeout(700)
        await pg.locator('[data-action="go-ach"]').first.click(); await pg.wait_for_timeout(500)
        await pg.screenshot(path=f'{OUT}/p-{tag}-5-ach.png'); print(tag,'ach',await overflow(pg))
        n=await pg.locator('[data-action="ach-claim"]:not([disabled])').count(); print(tag,'claimable',n)
        if n: await pg.locator('[data-action="ach-claim-all"]').first.click(); await pg.wait_for_timeout(400)
        await pg.screenshot(path=f'{OUT}/p-{tag}-5b-ach-claimed.png')
        await pg.goto(URL); await pg.wait_for_timeout(600)
        await pg.locator('[data-action="go-roster"]').first.click(); await pg.wait_for_timeout(400)
        await pg.locator('[data-action="atlas-open"][data-owned="true"]').first.click(); await pg.wait_for_timeout(500)
        await pg.screenshot(path=f'{OUT}/p-{tag}-6-hero.png'); print(tag,'hero',await overflow(pg))
        await pg.goto(URL); await pg.wait_for_timeout(600)
        await pg.locator('[data-action="go-campaign"]').first.click(); await pg.wait_for_timeout(500)
        await pg.screenshot(path=f'{OUT}/p-{tag}-7-map.png'); print(tag,'map',await overflow(pg))
        await b.close()
async def ios():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        ctx=await b.new_context(viewport={'width':844,'height':390},device_scale_factor=2,has_touch=True,is_mobile=True,
          user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1')
        pg=await ctx.new_page(); pg.on('pageerror',lambda e:errors.append(f'PAGEERR {e}'))
        pg.on('console',lambda m: m.type=='error' and errors.append(f'CONSOLE {m.text}'))
        await pg.goto(URL); await pg.evaluate("s=>localStorage.setItem('canglan-junji-save-v1', JSON.stringify(s))", LEGACY)
        await pg.goto(URL); await pg.wait_for_timeout(900)
        print('ios hint count',await pg.locator('.install-hint').count())
        await pg.screenshot(path=f'{OUT}/p-ios-hint.png')
        if await pg.locator('.install-hint').count():
            print((await pg.locator('.install-hint').text_content())[:80])
            await pg.locator('[data-action="install-dismiss"]').first.click(); await pg.wait_for_timeout(300)
            print('after dismiss',await pg.locator('.install-hint').count())
        await b.close()
async def sw():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        ctx=await b.new_context(viewport={'width':844,'height':390})
        pg=await ctx.new_page(); await pg.goto(URL); await pg.wait_for_timeout(1500)
        print('sw ctrl',await pg.evaluate("navigator.serviceWorker.getRegistration().then(r=>r&&r.scope)"))
        await pg.reload(); await pg.wait_for_timeout(800)
        print('controlled',await pg.evaluate("!!navigator.serviceWorker.controller"))
        await ctx.set_offline(True); await pg.reload(); await pg.wait_for_timeout(800)
        print('offline title',await pg.title(), await pg.locator('.menu-title, h1').count())
        await b.close()
async def run():
    for w,h,t in ((932,430,'932'),(844,390,'844'),(667,375,'667')): await main(w,h,t)
    await ios(); await sw()
    print('ERRORS',errors)
asyncio.run(run())
