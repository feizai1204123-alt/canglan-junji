import sys, asyncio, json
from playwright.async_api import async_playwright
URL='http://127.0.0.1:8765/index.html?test=1'
OUT='/workspace/canglan-playtest/shots'
errors=[]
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
async def main(w,h,tag):
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,has_touch=True,is_mobile=True)
        pg=await ctx.new_page()
        pg.on('pageerror',lambda e:errors.append(f'PAGEERR {e}'))
        pg.on('console',lambda m: m.type=='error' and errors.append(f'CONSOLE {m.text}'))
        await pg.goto(URL); await pg.evaluate("s=>localStorage.setItem('canglan-junji-save-v1', JSON.stringify(s))", LEGACY)
        await pg.goto(URL); await pg.wait_for_timeout(800)
        st=await pg.evaluate("JSON.parse(localStorage.getItem('canglan-junji-save-v1'))")
        print('migrated keys',sorted(st.keys())); print('tutorial',st['tutorial'],'stars',st['stageStars'],'gold',st['gold'])
        tut=await pg.evaluate("(()=>{const b=document.querySelector('.tut-bubble'); return b&&!b.hidden})()")
        print('tutorial bubble visible?',tut)
        await pg.screenshot(path=f'{OUT}/{tag}-L1-legacy-menu.png')
        await pg.locator('.btn.seal[data-action="continue-campaign"]').click(); await pg.wait_for_timeout(500)
        await pg.screenshot(path=f'{OUT}/{tag}-L2-stage11-formation.png')
        await pg.locator('[data-action="go-campaign"]').first.click(); await pg.wait_for_timeout(400)
        await pg.screenshot(path=f'{OUT}/{tag}-L3-chapter2.png')
        await pg.locator('.chapter-tab[data-id="1"]').click(); await pg.wait_for_timeout(300)
        # chest 10 stars ready in chapter 1 (24 stars)
        await pg.locator('.chest.ready').first.click(); await pg.wait_for_timeout(300)
        await pg.screenshot(path=f'{OUT}/{tag}-L4-chest-claimed.png')
        await pg.locator('.node[data-id="5"]').click(); await pg.wait_for_timeout(300)
        await pg.screenshot(path=f'{OUT}/{tag}-L5-boss-sheet.png')
        await pg.locator('[data-action="to-formation"]').click(); await pg.wait_for_timeout(300)
        await pg.locator('[data-action="start-battle"]').click(); await pg.wait_for_timeout(1500)
        await pg.locator('#speed-btn').click()
        shotn=0; seen_boss=False
        for i in range(800):
            txt=await pg.locator('#enemy-left').text_content()
            r=pg.locator('.skill-btn.ready')
            if await r.count() and i%6==0:
                try: await r.first.click(timeout=300)
                except: pass
            if txt and txt.strip().endswith('0') and shotn<3:
                await pg.screenshot(path=f'{OUT}/{tag}-L6-final-kill-{shotn}.png'); shotn+=1
                await pg.wait_for_timeout(120); continue
            if await pg.locator('#result-layer:not(.hidden)').count(): break
            await pg.wait_for_timeout(40)
        await pg.screenshot(path=f'{OUT}/{tag}-L7-boss-result.png')
        # weekly still loads
        await pg.goto(URL); await pg.wait_for_timeout(600)
        await pg.locator('[data-action="weekly-open"]').click(); await pg.wait_for_timeout(400)
        print('weekly text:', (await pg.locator('.weekly-card p').first.text_content())[:80])
        # stage 15 boss snow
        await pg.evaluate("""()=>{const s=JSON.parse(localStorage.getItem('canglan-junji-save-v1')); for(let i=1;i<=14;i++) s.clears[i]=1; s.heroes.forEach(h=>{h.level=20;h.weapon=10;h.armor=10;h.drill=10}); localStorage.setItem('canglan-junji-save-v1', JSON.stringify(s));}""")
        await pg.goto(URL); await pg.wait_for_timeout(600)
        await pg.locator('.btn.seal[data-action="continue-campaign"]').click(); await pg.wait_for_timeout(400)
        await pg.locator('[data-action="start-battle"]').click(); await pg.wait_for_timeout(3500)
        await pg.screenshot(path=f'{OUT}/{tag}-L8-stage15-snow.png')
        # daily screen from codex
        await pg.goto(URL); await pg.wait_for_timeout(500)
        await pg.locator('[data-action="go-daily"]').first.click(); await pg.wait_for_timeout(400)
        await pg.screenshot(path=f'{OUT}/{tag}-L9-daily.png')
        await pg.locator('[data-action="go-train"]').first.click(); await pg.wait_for_timeout(400)
        await pg.screenshot(path=f'{OUT}/{tag}-L10-train.png')
        await pg.locator('[data-action="go-roster"]').first.click(); await pg.wait_for_timeout(400)
        await pg.screenshot(path=f'{OUT}/{tag}-L11-roster.png')
        await b.close()
w,h=map(int,sys.argv[1].split('x'))
asyncio.run(main(w,h,sys.argv[2]))
print('ERRORS',errors)
