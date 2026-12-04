import asyncio,re,json
from playwright.async_api import async_playwright
U='https://feizai1204123-alt.github.io/canglan-junji/?test=1'
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=await b.new_context(viewport={'width':844,'height':390},device_scale_factor=2,has_touch=True,is_mobile=True,locale='en-US')
    pg=await ctx.new_page(); errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m:m.type=='error' and 'Failed to load' not in m.text and errs.append(m.text))
    await pg.goto(U); await pg.wait_for_timeout(2500)
    print('build',await pg.evaluate("()=>window.__CANGLAN_BUILD__"),'picker',await pg.locator('.lang-card').count())
    await pg.screenshot(path='shots/lang/live-langscreen.png')
    await pg.locator('.lang-btn[data-lang="en"]').click(); await pg.wait_for_timeout(2500)
    await pg.fill('#lord-input','Aldric'); await pg.locator('.lord-go').click(); await pg.wait_for_timeout(5500)
    print('lang',await pg.evaluate("()=>window.__LANG"),'title',await pg.title(),'sw',await pg.evaluate("()=>navigator.serviceWorker.getRegistration().then(r=>!!r)"))
    await pg.screenshot(path='shots/lang/live-home-en.png')
    t=await pg.evaluate("()=>document.body.innerText"); print('CJK',[l for l in t.split('\n') if re.search(r'[\u3400-\u9fff]',l)][:3],'errs',errs)
    await b.close()
asyncio.run(main())
