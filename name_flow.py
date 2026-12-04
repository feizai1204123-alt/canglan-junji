import asyncio, json
from playwright.async_api import async_playwright
URL='http://127.0.0.1:8765/index.html?test=1'
OUT='/workspace/canglan-playtest/shots'
LEGACY={"v":4,"lord":"老玩家","gold":5200,"gems":420,
 "heroes":[{"uid":"starter-tobin","defId":"tobin","level":12,"weapon":6,"armor":6,"trinket":3,"drill":5,"extra":1},
  {"uid":"starter-milei","defId":"milei","level":12,"weapon":6,"armor":6,"trinket":3,"drill":5,"extra":1},
  {"uid":"starter-duncan","defId":"duncan","level":12,"weapon":6,"armor":6,"trinket":3,"drill":5,"extra":1},
  {"uid":"starter-oran","defId":"oran","level":12,"weapon":6,"armor":6,"trinket":3,"drill":5,"extra":1},
  {"uid":"daily-sign-canglan","defId":"canglan","level":10,"weapon":4,"armor":4,"trinket":2,"drill":3,"extra":0}],
 "formation":["starter-tobin","starter-duncan","daily-sign-canglan","starter-oran","starter-milei",None],
 "stageStars":{"1":3,"2":3,"3":2,"4":3,"5":1,"6":2,"7":3,"8":2,"9":3,"10":2},
 "clears":{str(i):1 for i in range(1,11)},"pityGold":3,"pityGem":2,"muted":False,"seenHint":True,"firstSkillLearned":True,
 "daily":{"signCount":7,"lastSignDate":"2026-11-27","finalSignOutcome":"hero","orderWonDate":"","orderClaimedDate":"","orderClaims":2}}
errors=[]
def on_err(e): errors.append(f'PAGEERR {e}')
def on_con(m):
    if m.type=='error': errors.append(f'CONSOLE {m.text}')
async def overflow(pg):
    return await pg.evaluate("""()=>{const bad=[];
      document.querySelectorAll('button,.btn,.card,.panel,.home-ico,.btn-march,.lord-card').forEach(e=>{
        const r=e.getBoundingClientRect();
        if(r.width&& (r.right>innerWidth+2 || r.left<-2 || r.bottom>innerHeight+8 && r.top<innerHeight))
          bad.push((e.className||e.tagName)+':'+Math.round(r.right)+'/'+Math.round(r.bottom));
      });
      return {sw:document.documentElement.scrollWidth,iw:innerWidth,ih:innerHeight,bad:bad.slice(0,6)};}""")
async def fresh_name(w,h,tag, kb=False):
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,has_touch=True,is_mobile=True)
        await ctx.route('**/rpc/canglan_cloud_*', lambda r: r.abort()); pg=await ctx.new_page(); pg.on('pageerror',on_err); pg.on('console',on_con)
        await pg.goto(URL)
        await pg.evaluate("()=>{localStorage.removeItem('canglan-junji-save-v1');localStorage.removeItem('canglan-analytics-v1')}")
        await pg.goto(URL); await pg.wait_for_timeout(800)
        n=await pg.locator('#lord-layer').count()
        print(tag,'name screen',n,'title',await pg.locator('#lord-title').text_content())
        await pg.screenshot(path=f'{OUT}/name-{tag}.png')
        print(tag,'overflow',await overflow(pg))
        # empty blocked
        go=pg.locator('.lord-go')
        print(tag,'confirm disabled when empty', await go.is_disabled())
        await pg.locator('#lord-input').fill(' ')
        print(tag,'whitespace disabled', await go.is_disabled())
        await pg.locator('#lord-input').fill('A')
        print(tag,'1 char disabled', await go.is_disabled())
        await pg.locator('[data-lord="roll"]').click(); await pg.wait_for_timeout(200)
        val=await pg.locator('#lord-input').input_value()
        print(tag,'random',val,'enabled', not await go.is_disabled())
        await pg.locator('#lord-input').fill('苍岚伯爵')
        await pg.screenshot(path=f'{OUT}/name-{tag}-filled.png')
        if kb:
            # simulate iOS keyboard shrinking visual viewport
            await pg.evaluate("""()=>{
              const el=document.getElementById('lord-layer');
              el.style.setProperty('--vv-h','230px');
              el.style.setProperty('--vv-top','0px');
              el.classList.add('kb-open');
              document.getElementById('lord-input').scrollIntoView({block:'center'});
            }""")
            await pg.wait_for_timeout(200)
            await pg.screenshot(path=f'{OUT}/name-{tag}-keyboard.png')
            box=await pg.locator('#lord-input').bounding_box()
            print(tag,'input in 230px viewport', box and box['y']+box['height']<=230+4, box)
        await go.click(); await pg.wait_for_timeout(800)
        print(tag,'layer after confirm', await pg.locator('#lord-layer').count())
        st=await pg.evaluate("JSON.parse(localStorage.getItem('canglan-junji-save-v1'))")
        ev=await pg.evaluate("""()=>{try{return JSON.parse(localStorage.getItem('canglan-analytics-v1')).events.map(e=>e.e+JSON.stringify(e.d||{}))}catch(e){return []}}""")
        name_ev=[e for e in ev if 'lord_name' in e]
        leak=any('苍岚伯爵' in e for e in ev)
        print(tag,'save',st.get('lord'),st.get('lordNamed'),'events',name_ev,'leaked name',leak)
        await pg.screenshot(path=f'{OUT}/after-name-{tag}-menu.png')
        await b.close()
async def migrate_and_tour(w,h,tag):
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,has_touch=True,is_mobile=True)
        await ctx.route('**/rpc/canglan_cloud_*', lambda r: r.abort()); pg=await ctx.new_page(); pg.on('pageerror',on_err); pg.on('console',on_con)
        await pg.goto(URL)
        await pg.evaluate("s=>localStorage.setItem('canglan-junji-save-v1', JSON.stringify(s))", LEGACY)
        await pg.goto(URL); await pg.wait_for_timeout(800)
        print(tag,'custom name prompt?', await pg.locator('#lord-layer').count())
        st=await pg.evaluate("JSON.parse(localStorage.getItem('canglan-junji-save-v1'))")
        print(tag,'migrated lordNamed',st.get('lordNamed'),'lord',st.get('lord'),'tut',st.get('tutorial'))
        await pg.screenshot(path=f'{OUT}/after-home-{tag}.png')
        print(tag,'home',await overflow(pg))
        async def go(sel, name, first=False):
            loc=pg.locator(sel)
            if first: loc=loc.first
            await loc.click(); await pg.wait_for_timeout(450)
            await pg.screenshot(path=f'{OUT}/after-{name}-{tag}.png')
            print(tag,name,await overflow(pg))
        await go('[data-action="go-tavern"]','tavern',True)
        await pg.goto(URL); await pg.wait_for_timeout(500)
        await go('[data-action="go-campaign"]','map',True)
        await go('.node[data-id="11"]','stage-sheet')
        await go('[data-action="to-formation"]','formation')
        await pg.goto(URL); await pg.wait_for_timeout(400)
        await go('[data-action="go-train"]','train',True)
        await go('[data-action="go-tower"]','tower',True)
        await go('[data-action="go-dboss"]','dboss',True)
        await pg.goto(URL); await pg.wait_for_timeout(350)
        await go('[data-action="go-ach"]','ach',True)
        await pg.goto(URL); await pg.wait_for_timeout(350)
        await go('[data-action="go-roster"]','roster',True)
        await go('[data-action="atlas-open"][data-owned="true"]','hero',True)
        await pg.goto(URL); await pg.wait_for_timeout(350)
        await go('[data-action="go-daily"]','daily',True)
        await go('[data-action="open-settings"]','settings',True)
        # rename
        await pg.locator('[data-x="lord"]').fill('北境之狼')
        await pg.locator('[data-x="lord-save"]').click(); await pg.wait_for_timeout(400)
        st=await pg.evaluate("JSON.parse(localStorage.getItem('canglan-junji-save-v1'))")
        print(tag,'renamed',st.get('lord'), await pg.locator('.home-lord b').text_content())
        await pg.locator('[data-action="open-feedback"]').first.click(); await pg.wait_for_timeout(350)
        await pg.screenshot(path=f'{OUT}/after-feedback-{tag}.png')
        await b.close()
async def default_prompt():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        ctx=await b.new_context(viewport={'width':844,'height':390},device_scale_factor=2,has_touch=True)
        await ctx.route('**/rpc/canglan_cloud_*', lambda r: r.abort()); pg=await ctx.new_page(); pg.on('pageerror',on_err); pg.on('console',on_con)
        save=dict(LEGACY); save['lord']='艾德里安'
        await pg.goto(URL)
        await pg.evaluate("s=>localStorage.setItem('canglan-junji-save-v1', JSON.stringify(s))", save)
        await pg.goto(URL); await pg.wait_for_timeout(800)
        print('default prompt', await pg.locator('#lord-layer').count())
        # tutorial should not be visible / not restarted
        tut=await pg.evaluate("JSON.parse(localStorage.getItem('canglan-junji-save-v1')).tutorial")
        print('tutorial still', tut)
        bubble=await pg.evaluate("(()=>{const b=document.querySelector('.tut-bubble'); return b&&!b.hidden})()")
        print('tutorial bubble?', bubble)
        await pg.locator('#lord-input').fill('霜原行者')
        await pg.locator('.lord-go').click(); await pg.wait_for_timeout(800)
        st=await pg.evaluate("JSON.parse(localStorage.getItem('canglan-junji-save-v1'))")
        print('after default set', st['lord'], st['lordNamed'], st['tutorial'])
        await b.close()
async def run():
    await fresh_name(844,390,'844')
    await fresh_name(932,430,'932')
    await fresh_name(667,375,'667', kb=True)
    await default_prompt()
    await migrate_and_tour(844,390,'844')
    await migrate_and_tour(932,430,'932')
    await migrate_and_tour(667,375,'667')
    print('ERRORS', errors)
asyncio.run(run())
