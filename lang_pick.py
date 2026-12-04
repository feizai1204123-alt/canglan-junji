import asyncio,json,subprocess,sys,time,re
from playwright.async_api import async_playwright
OUT='/workspace/canglan-playtest/shots/lang'
srv=subprocess.Popen([sys.executable,'-m','http.server','8773','-d','/workspace/canglan-playtest/release'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(.8)
U='http://127.0.0.1:8773/index.html?test=1'
src=open('lang_flow.py').read()
m=re.search(r"SAVE=(\{.*?\n\s*\"tutorial\".*?\})\n",src,re.S); SAVE=eval(m.group(1))
errors=[]
CJK=re.compile(r'[\u3400-\u9fff]')
def ok(c,msg): print(('PASS ' if c else 'FAIL ')+msg)
async def mk(p,w,h,locale):
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,has_touch=True,is_mobile=True,locale=locale)
    pg=await ctx.new_page()
    pg.on('pageerror',lambda e:errors.append(f'PAGEERR {e}'))
    pg.on('console',lambda m:m.type=='error' and 'Failed to load resource' not in m.text and errors.append(f'CONSOLE {m.text}'))
    return b,pg
async def ls(pg,k): return await pg.evaluate("k=>localStorage.getItem(k)",k)
async def main():
  async with async_playwright() as p:
    # 1 english device, fresh install, all sizes (screens)
    for (w,h) in [(932,430),(844,390),(667,375)]:
        b,pg=await mk(p,w,h,'en-US')
        await pg.goto(U); await pg.wait_for_timeout(1500)
        ok(await pg.locator('.lang-card').count()==1,f'{w}: language screen shows on first launch')
        sug=await pg.evaluate("()=>document.querySelector('.lang-btn.sug')?.dataset.lang")
        ok(sug=='en',f'{w}: en suggested for en-US ({sug})')
        await pg.screenshot(path=f'{OUT}/langscreen-en-device-{w}.png')
        fit=await pg.evaluate("()=>{const r=document.querySelector('.lang-card').getBoundingClientRect();return [r.top>=0,r.bottom<=innerHeight,r.left>=0,r.right<=innerWidth]}")
        ok(all(fit),f'{w}: card fits {fit}')
        if w==932:
            # choose English
            await pg.locator('.lang-btn[data-lang="en"]').click(); await pg.wait_for_timeout(1800)
            ok(await ls(pg,'canglan-lang')=='en','key=en')
            ok(await pg.locator('#lord-input').count()==1,'lord-name screen follows')
            txt=await pg.locator('.lord-card').inner_text(); print(txt.replace('\n',' | '))
            ok(not CJK.search(txt.replace('岚','')),'lord screen has no CJK (en)')
            await pg.screenshot(path=f'{OUT}/lordname-en-{w}.png')
            await pg.locator('.lord-dice').click(); v=await pg.input_value('#lord-input'); print('random name',v)
            ok(2<=len(v)<=12 and re.fullmatch(r'[A-Za-z0-9]+',v) is not None,'english random name valid')
            names=set()
            for _ in range(30):
                await pg.locator('.lord-dice').click(); names.add(await pg.input_value('#lord-input'))
            ok(all(2<=len(n)<=12 for n in names),f'30 rolls valid ({sorted(names)[:6]})')
            await pg.fill('#lord-input','Arthur Pendragon The Great'); v=await pg.input_value('#lord-input'); ok(len(v)<=12,f'maxlength 12 ({v})')
            await pg.fill('#lord-input','Aldric'); await pg.locator('.lord-go').click(); await pg.wait_for_timeout(1500)
            sv=json.loads(await ls(pg,'canglan-junji-save-v1'))
            ok(sv.get('lang')=='en' and sv.get('lord')=='Aldric' and sv.get('lordNamed'),f'save lang/lord {sv.get("lang")} {sv.get("lord")}')
            await pg.wait_for_timeout(4500)
            await pg.screenshot(path=f'{OUT}/home-en-fresh-{w}.png')
            # tutorial text visible?
            tx=await pg.evaluate("()=>document.body.innerText"); print('CJK lines on first home:',[l for l in tx.split('\n') if CJK.search(l)])
            ev=await ls(pg,'canglan-analytics-v1'); evs=[e for e in json.loads(ev)['events']]; sel=[e for e in evs if e.get('e') in ('lang_select','lang_screen_shown')]
            print('analytics events:',[ e.get('e') for e in evs][:12]); ok(bool(sel),'lang_select tracked '+json.dumps(sel,ensure_ascii=False)[:160])
            # reload: no picker again
            await pg.reload(); await pg.wait_for_timeout(1200)
            ok(await pg.locator('.lang-card').count()==0,'picker not shown again')
            ok(await pg.evaluate("()=>document.documentElement.lang")=='en','html lang=en')
            ok(await pg.title()=='Azure Banners','title '+await pg.title())
            ok(await pg.evaluate("()=>document.querySelector('link[rel=manifest]').getAttribute('href')")=='manifest.en.webmanifest','manifest en')
            # settings switch to 中文
            await pg.evaluate("()=>document.querySelector('[data-action=open-settings]').click()"); await pg.wait_for_timeout(500)
            await pg.locator('.lang-seg [data-lang="zh"]').click(); await pg.wait_for_timeout(1800)
            ok(await ls(pg,'canglan-lang')=='zh' and json.loads(await ls(pg,'canglan-junji-save-v1'))['lang']=='zh','settings switch -> zh persisted')
            ok(await pg.evaluate("()=>document.documentElement.lang")!='en' and 'zh' in (await pg.evaluate("()=>window.__LANG")),'now zh')
            t=await pg.evaluate("()=>document.body.innerText"); ok('出征' in t or '酒馆' in t,'zh home text')
            ok(json.loads(await ls(pg,'canglan-junji-save-v1'))['lord']=='Aldric','lord name kept across switch')
        await b.close()
    # 2 zh device
    b,pg=await mk(p,844,390,'zh-CN')
    await pg.goto(U); await pg.wait_for_timeout(1500)
    sug=await pg.evaluate("()=>document.querySelector('.lang-btn.sug')?.dataset.lang"); ok(sug=='zh','zh suggested for zh-CN')
    await pg.screenshot(path=f'{OUT}/langscreen-zh-device-844.png')
    await pg.locator('.lang-btn[data-lang="zh"]').click(); await pg.wait_for_timeout(1200)
    ok(await pg.locator('#lord-input').count()==1,'zh choice (same as current) goes straight to lord-name without reload')
    await pg.screenshot(path=f'{OUT}/lordname-zh-844.png')
    # pick the non-suggested one on zh device: english
    await b.close()
    # 3 existing named save without lang -> picker once
    b,pg=await mk(p,844,390,'en-US')
    await pg.goto(U)
    s=dict(SAVE); s.pop('lang',None)
    await pg.evaluate("s=>{localStorage.clear();localStorage.setItem('canglan-junji-save-v1',JSON.stringify(s));localStorage.setItem('canglan-install-hint-v1','1')}",s)
    await pg.goto(U); await pg.wait_for_timeout(1500)
    ok(await pg.locator('.lang-card').count()==1,'existing save w/o language -> picker')
    await pg.locator('.lang-btn[data-lang="zh"]').click(); await pg.wait_for_timeout(1800)
    ok(await pg.locator('#lord-input').count()==0 and await pg.locator('.lang-card').count()==0,'named save -> straight to home after choosing zh (reload)')
    sv=json.loads(await ls(pg,'canglan-junji-save-v1')); ok(sv['lang']=='zh' and sv['lord']=='LangTest' and sv['gold']==5200,'save intact + lang zh')
    # 4 cloud-restore sync: save says en, key says zh
    sv['lang']='en'
    await pg.evaluate("s=>localStorage.setItem('canglan-junji-save-v1',JSON.stringify(s))",sv)
    await pg.reload(); await pg.wait_for_timeout(2500)
    ok(await ls(pg,'canglan-lang')=='en' and await pg.evaluate("()=>window.__LANG")=='en','restored save with lang=en flips device to English')
    # 5 save w/o lang + key en
    sv.pop('lang')
    await pg.evaluate("s=>localStorage.setItem('canglan-junji-save-v1',JSON.stringify(s))",sv)
    await pg.reload(); await pg.wait_for_timeout(1500)
    ok(json.loads(await ls(pg,'canglan-junji-save-v1')).get('lang')=='en','save without lang is filled from key')
    await b.close()
  print('ERRORS',errors)
asyncio.run(main()); srv.terminate()
