import asyncio, json
from playwright.async_api import async_playwright
URL='https://feizai1204123-alt.github.io/canglan-junji/?test=1'
async def run():
    errs=[]; bad=[]
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        ctx=await b.new_context(viewport={'width':844,'height':390},device_scale_factor=2,has_touch=True,is_mobile=True)
        pg=await ctx.new_page()
        pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.on('console',lambda m: m.type=='error' and errs.append(m.text))
        pg.on('response',lambda r: r.status>=400 and bad.append((r.status,r.url)))
        await pg.goto(URL); await pg.wait_for_timeout(2500)
        print('scope',await pg.evaluate("navigator.serviceWorker.getRegistration().then(r=>r&&r.scope)"))
        print('manifest link',await pg.evaluate("document.querySelector('link[rel=manifest]').href"))
        m=await pg.evaluate("fetch(document.querySelector('link[rel=manifest]').href).then(r=>r.json())")
        print('manifest',m['name'],m['display'],m['orientation'],m['start_url'],[i['src'] for i in m['icons']])
        print('caches',await pg.evaluate("caches.keys().then(async k=>{const o={};for(const n of k){o[n]=(await (await caches.open(n)).keys()).length}return o})"))
        await pg.reload(); await pg.wait_for_timeout(800)
        print('controlled',await pg.evaluate("!!navigator.serviceWorker.controller"))
        await ctx.set_offline(True); await pg.reload(); await pg.wait_for_timeout(1200)
        print('offline ok, title',await pg.title(),'menu buttons',await pg.locator('[data-action]').count())
        await pg.screenshot(path='/workspace/canglan-playtest/shots/live-offline-menu.png')
        print('errors',errs,'bad',bad)
        await b.close()
asyncio.run(run())
