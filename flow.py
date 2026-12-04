import sys, asyncio, json, os
from playwright.async_api import async_playwright
URL='http://127.0.0.1:8765/index.html?test=1'
OUT='/workspace/canglan-playtest/shots'
errors=[]
async def shot(pg,name):
    await pg.screenshot(path=f'{OUT}/{name}.png')
async def overflow(pg,tag):
    r=await pg.evaluate("""()=>{const W=innerWidth,H=innerHeight;const bad=[];
      document.querySelectorAll('button, .btn, h2, p, .node, .chest, .tut-bubble, .ext-panel, .rv-card').forEach(el=>{const r=el.getBoundingClientRect(); if(r.width<1||r.height<1) return;
        const st=getComputedStyle(el); if(st.visibility==='hidden') return;
        // ignore elements inside scroll containers
        let p=el.parentElement, scroll=false; while(p){const s=getComputedStyle(p); if(/(auto|scroll)/.test(s.overflowY+s.overflowX) && p.scrollHeight>p.clientHeight+1 || /(auto|scroll)/.test(s.overflowX) && p.scrollWidth>p.clientWidth+1){scroll=true;break;} p=p.parentElement;}
        if(scroll) return;
        if(r.right>W+1||r.bottom>H+1||r.left<-1||r.top<-1) bad.push((el.className||el.tagName)+':'+(el.textContent||'').trim().slice(0,16)+` [${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.right)},${Math.round(r.bottom)}]`);});
      return bad.slice(0,8);}""")
    if r: print('OVERFLOW',tag,r)
async def tut_text(pg):
    return await pg.evaluate("(()=>{const b=document.querySelector('.tut-bubble'); return b&&!b.hidden?b.querySelector('.tut-text').textContent:''})()")
async def click(pg,sel,timeout=4000):
    await pg.locator(sel).first.click(timeout=timeout)
async def run(w,h,tag,full):
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--autoplay-policy=no-user-gesture-required'])
        ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,has_touch=True,is_mobile=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1')
        pg=await ctx.new_page()
        pg.on('pageerror',lambda e:errors.append(f'{tag} PAGEERR {e}'))
        pg.on('console',lambda m: m.type=='error' and errors.append(f'{tag} CONSOLE {m.text}'))
        await pg.goto(URL); await pg.wait_for_timeout(900)
        print(tag,'T0',await tut_text(pg)); await shot(pg,f'{tag}-01-menu-tutorial'); await overflow(pg,'menu')
        await pg.mouse.click(5,5)
        await click(pg,'[data-action="go-tavern"]'); await pg.wait_for_timeout(400)
        print(tag,'T1',await tut_text(pg)); await shot(pg,f'{tag}-02-tavern-tutorial'); await overflow(pg,'tavern')
        await click(pg,'[data-action="recruit-gold"]'); await pg.wait_for_timeout(500)
        await shot(pg,f'{tag}-03-recruit-cover')
        await pg.wait_for_timeout(1700)
        await shot(pg,f'{tag}-04-recruit-revealed'); await overflow(pg,'reveal')
        await click(pg,'.rv-info [data-x="close"]'); await pg.wait_for_timeout(400)
        print(tag,'T2',await tut_text(pg)); await shot(pg,f'{tag}-05-after-recruit')
        await click(pg,'.nav [data-action="go-campaign"]'); await pg.wait_for_timeout(500)
        print(tag,'T3',await tut_text(pg)); await shot(pg,f'{tag}-06-campaign-tutorial'); await overflow(pg,'campaign')
        await click(pg,'.node[data-id="1"]'); await pg.wait_for_timeout(400)
        print(tag,'T4',await tut_text(pg)); await shot(pg,f'{tag}-07-sheet')
        await click(pg,'[data-action="to-formation"]'); await pg.wait_for_timeout(600)
        print(tag,'T5',await tut_text(pg)); await shot(pg,f'{tag}-08-formation-tutorial'); await overflow(pg,'formation')
        uid=await pg.evaluate("JSON.parse(localStorage.getItem('canglan-junji-save-v1')).tutorial.heroUid")
        print(tag,'heroUid',uid)
        if uid:
            await click(pg,f'.pick[data-uid="{uid}"]'); await pg.wait_for_timeout(300)
            print(tag,'T6',await tut_text(pg)); await shot(pg,f'{tag}-09-formation-slot')
            empty=pg.locator('.slot:has(.dim)')
            if await empty.count(): await empty.first.click()
            await pg.wait_for_timeout(300)
        print(tag,'T7',await tut_text(pg))
        await click(pg,'[data-action="start-battle"]'); await pg.wait_for_timeout(2500)
        print(tag,'T8',await tut_text(pg)); await shot(pg,f'{tag}-10-battle-tutorial'); await overflow(pg,'battle')
        # wait for skill ready
        for i in range(40):
            t=await tut_text(pg)
            if '亮了' in t: break
            await pg.wait_for_timeout(250)
        print(tag,'T9',await tut_text(pg)); await shot(pg,f'{tag}-11-skill-tutorial')
        await click(pg,'.skill-btn.ready'); await pg.wait_for_timeout(250)
        await shot(pg,f'{tag}-12-skill-juice')
        await pg.wait_for_timeout(400)
        print(tag,'T10',await tut_text(pg))
        await click(pg,'#speed-btn'); await click(pg,'#speed-btn'); await pg.wait_for_timeout(300)
        print(tag,'T11',await tut_text(pg))
        for i in range(120):
            if await pg.locator('.gift-panel').count(): break
            # cast skills when ready
            r=pg.locator('.skill-btn.ready')
            if await r.count():
                try: await r.first.click(timeout=500)
                except: pass
            await pg.wait_for_timeout(250)
            if i==20: await shot(pg,f'{tag}-13-battle-mid')
        await shot(pg,f'{tag}-14-gift'); await overflow(pg,'gift')
        await click(pg,'.gift-panel [data-x="claim"]'); await pg.wait_for_timeout(1600)
        await shot(pg,f'{tag}-15-ten-mid')
        await click(pg,'[data-x="all"]'); await pg.wait_for_timeout(1200)
        await shot(pg,f'{tag}-16-ten-done'); await overflow(pg,'ten')
        await click(pg,'.rv-actions [data-x="close"]'); await pg.wait_for_timeout(500)
        st=await pg.evaluate("JSON.parse(localStorage.getItem('canglan-junji-save-v1'))")
        print(tag,'tutorial',st['tutorial'],'gift',st['newbieGift'],'heroes',len(st['heroes']),'clears',st['clears'],'stars',st.get('stageStars'))
        await shot(pg,f'{tag}-17-after-tutorial')
        if full:
            await click(pg,'[data-battle="map"]'); await pg.wait_for_timeout(500)
            await shot(pg,f'{tag}-18-chapter-map')
            # tower
            await pg.goto(URL); await pg.wait_for_timeout(700)
            await click(pg,'[data-action="go-tower"]'); await pg.wait_for_timeout(500)
            await shot(pg,f'{tag}-19-tower'); await overflow(pg,'tower')
            await click(pg,'[data-action="tower-start"]'); await pg.wait_for_timeout(1500)
            await click(pg,'#speed-btn'); await click(pg,'#speed-btn')
            for i in range(160):
                if await pg.locator('#result-layer:not(.hidden)').count(): break
                r=pg.locator('.skill-btn.ready')
                if await r.count():
                    try: await r.first.click(timeout=500)
                    except: pass
                await pg.wait_for_timeout(250)
            await shot(pg,f'{tag}-20-tower-result')
            await click(pg,'[data-battle="map"]'); await pg.wait_for_timeout(400)
            await shot(pg,f'{tag}-21-tower-after'); 
            if await pg.locator('[data-action="tower-claim"]:not([disabled])').count():
                await click(pg,'[data-action="tower-claim"]'); await pg.wait_for_timeout(400)
                await shot(pg,f'{tag}-22-tower-claimed')
            # feedback
            await click(pg,'[data-action="open-feedback"]'); await pg.wait_for_timeout(400)
            await pg.locator('.feedback-panel textarea').fill('第 3 关弓箭手太强了，希望加一个自动放技能。')
            await pg.locator('.feedback-panel input[name="contact"]').fill('wx: test')
            await shot(pg,f'{tag}-23-feedback'); await overflow(pg,'feedback')
            await click(pg,'.feedback-panel [type="submit"]'); await pg.wait_for_timeout(500)
            await shot(pg,f'{tag}-24-feedback-sent')
            await click(pg,'.feedback-panel [data-x="close"]')
            await click(pg,'[data-action="open-settings"]'); await pg.wait_for_timeout(300)
            await shot(pg,f'{tag}-25-settings'); await overflow(pg,'settings')
            await click(pg,'.settings-panel [data-x="close"]')
            await click(pg,'[data-action="go-menu"]'); await pg.wait_for_timeout(400)
            for i in range(5): await click(pg,'h1[data-action="title-tap"]')
            await pg.wait_for_timeout(400)
            await shot(pg,f'{tag}-26-debug'); await overflow(pg,'debug')
            # single 5-star recruit reveal with forced roll
            await click(pg,'.debug-panel [data-x="close"]')
            await pg.evaluate("""()=>{const s=JSON.parse(localStorage.getItem('canglan-junji-save-v1')); s.gems=500; s.pityGem=19; localStorage.setItem('canglan-junji-save-v1', JSON.stringify(s));}""")
            await pg.goto(URL); await pg.wait_for_timeout(700)
            await click(pg,'[data-action="go-tavern"]'); await pg.wait_for_timeout(300)
            await click(pg,'[data-action="recruit-gems"]'); await pg.wait_for_timeout(700)
            await shot(pg,f'{tag}-27-five-cover')
            await pg.wait_for_timeout(1300)
            await shot(pg,f'{tag}-28-five-flip')
            await pg.wait_for_timeout(900)
            await shot(pg,f'{tag}-29-five-info')
            await click(pg,'.rv-info [data-x="close"]')
            await pg.goto(URL+'&x=1'); await pg.wait_for_timeout(600)
            await click(pg,'.btn.seal[data-action="continue-campaign"]'); await pg.wait_for_timeout(500)
            await shot(pg,f'{tag}-30-formation2')
            ev=await pg.evaluate("JSON.parse(localStorage.getItem('canglan-analytics-v1')).events.map(e=>e.e).join(',')")
            print(tag,'EVENTS',ev[:900])
        await b.close()
async def main():
    which=sys.argv[1].split(',')
    vps={'pm':(932,430),'14':(844,390),'se':(667,375)}
    for k in which:
        await run(*vps[k],k,len(sys.argv)>2)
    print('ERRORS',errors[:20])
asyncio.run(main())
