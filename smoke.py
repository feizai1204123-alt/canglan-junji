import sys, asyncio
from playwright.async_api import async_playwright
async def main(path):
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--autoplay-policy=no-user-gesture-required'])
        ctx=await b.new_context(viewport={'width':844,'height':390},device_scale_factor=2,has_touch=True,is_mobile=True)
        pg=await ctx.new_page()
        pg.on('pageerror',lambda e:print('PAGEERR',e))
        pg.on('console',lambda m: m.type in('error','warning') and print('CONSOLE',m.type,m.text))
        await pg.goto('file://'+path+'?test=1'); await pg.wait_for_timeout(1200)
        print((await pg.evaluate("document.body.innerText"))[:200].replace('\n',' | '))
        await pg.screenshot(path='/tmp/smoke.png')
        await b.close()
asyncio.run(main(sys.argv[1]))
