# 首战引导 v2 验证：目标卡 → 停住等点技能 → 停住等点加速 → 必胜 → 领奖 → 取名 → 十连 → 目标提示 → 第 2、3 关 → 目标消失
import asyncio, json, subprocess, sys, time, os
from playwright.async_api import async_playwright
REL = "/workspace/canglan-playtest/release"
SHOTS = "/workspace/canglan-playtest/shots/onboard-v2"
PORT = 8844
BASE = f"http://127.0.0.1:{PORT}"
fails = []
def ok(c, m):
    print(("PASS " if c else "FAIL ") + m, flush=True)
    if not c: fails.append(m)

SEED = """(()=>{ if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded','1');
const s={"v":4,"lang":"%s","lord":"老玩家","lordNamed":true,"gold":5200,"gems":420,
"heroes":[{"uid":"h1","defId":"kalan","level":9,"weapon":4,"armor":4,"trinket":2,"drill":3,"extra":1}],
"formation":["h1",null,null,null,null,null],"clears":{"1":1,"2":1},"stageStars":{},"seenHint":true,"firstSkillLearned":true,
"tutorial":{"done":true,"step":"done","heroUid":null},"newbieGift":true};
localStorage.setItem('canglan-lang','%s'); localStorage.setItem('canglan-junji-save-v1', JSON.stringify(s));
localStorage.setItem('canglan-install-hint-v1','1'); })();"""

async def btime(fr):
    return await fr.evaluate("()=>window.__obBattle?window.__obBattle.time():-1")

async def tap(pg, fr, loc, mobile):
    if mobile: await loc.tap(force=True)
    else: await loc.click(force=True)

async def tap_center(pg, sel, mobile, frame_off=(0,0)):
    box = await pg.locator(sel).first.bounding_box()
    x, y = box["x"] + box["width"]/2, box["y"] + box["height"]/2
    if mobile: await pg.touchscreen.tap(x, y)
    else: await pg.mouse.click(x, y)

async def win_stage(pg, fr, mobile, label, n, shots):
    await fr.wait_for_selector("#battle-canvas", timeout=8000)
    for _ in range(2):
        await tap(pg, fr, fr.locator("#speed-btn"), mobile)
    await fr.wait_for_selector("#result-layer:not(.hidden)", timeout=120000)
    win = await fr.locator("#result-layer .modal.win").count()
    ok(win == 1, f"{label}: stage {n} won")
    await pg.wait_for_timeout(700)
    return win

async def run_fresh(p, label, vp, mobile, locale, shots=True, full=True):
    print(f"\n=== {label} {vp} mobile={mobile} locale={locale}", flush=True)
    b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--autoplay-policy=user-gesture-required"])
    ctx = await b.new_context(viewport={"width": vp[0], "height": vp[1]}, is_mobile=mobile, has_touch=mobile, device_scale_factor=2 if mobile else 1, locale=locale,
        user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1" if mobile else None)
    pg = await ctx.new_page(); fr = pg.main_frame
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.on("console", lambda m: m.type == "error" and "Failed to load resource" not in m.text and errs.append(m.text))
    S = lambda n: f"{SHOTS}/{label}-{n}.png"
    t0 = time.time()
    await pg.goto(BASE + "/index.html?test=1")
    await fr.wait_for_selector(".onb-goal-btn", state="visible", timeout=8000)
    ok(time.time() - t0 < 4, f"{label}: goal card in {time.time()-t0:.2f}s")
    t1 = await btime(fr); await pg.wait_for_timeout(1200); t2 = await btime(fr)
    ok(t1 == t2 and t1 >= 0, f"{label}: battle held behind goal card ({t1}->{t2})")
    if shots: await pg.screenshot(path=S("01-goal"))
    await tap(pg, fr, fr.locator(".onb-goal-btn"), mobile)
    await pg.wait_for_timeout(800)
    ok(await btime(fr) > t2, f"{label}: battle runs after Fight")
    if shots: await pg.screenshot(path=S("02-fight"))
    await fr.wait_for_selector('.onb-spot[data-kind="skill"]', timeout=15000)
    await pg.wait_for_timeout(500)
    t1 = await btime(fr); await pg.wait_for_timeout(1500); t2 = await btime(fr)
    ok(t1 == t2, f"{label}: held until skill tapped")
    if shots: await pg.screenshot(path=S("03-skill-prompt"))
    # 点空白处：不生效
    if mobile: await pg.touchscreen.tap(200, 200)
    else: await pg.mouse.click(200, 200)
    await pg.wait_for_timeout(300)
    ok(await fr.locator('.onb-spot[data-kind="skill"]').count() == 1, f"{label}: off-target tap ignored")
    await tap_center(pg, ".onb-spot-hole", mobile)
    await pg.wait_for_timeout(700)
    ok(await fr.locator('.onb-spot[data-kind="skill"]').count() == 0, f"{label}: skill cast releases hold")
    if shots: await pg.screenshot(path=S("04-arrow-rain"))
    await fr.wait_for_selector('.onb-spot[data-kind="speed"]', timeout=6000)
    await pg.wait_for_timeout(400)
    if shots: await pg.screenshot(path=S("05-speed-prompt"))
    await tap_center(pg, ".onb-spot-hole", mobile)
    await pg.wait_for_timeout(500)
    sp = await fr.locator("#speed-btn").inner_text()
    ok(sp.strip() == "×2" and await fr.locator(".onb-spot").count() == 0, f"{label}: speed x2 ({sp})")
    await fr.wait_for_selector("#result-layer:not(.hidden)", timeout=90000)
    ok(await fr.locator("#result-layer .modal.win").count() == 1, f"{label}: first battle won")
    await fr.wait_for_selector(".onb-continue", timeout=3000)
    await pg.wait_for_timeout(900)
    btn = (await fr.locator(".onb-continue").inner_text()).strip()
    vis = await fr.evaluate("()=>{const r=document.querySelector('.onb-continue').getBoundingClientRect();return r.bottom<=innerHeight&&r.top>=0}")
    ok(vis, f"{label}: reward button fully on screen ({btn})")
    if shots: await pg.screenshot(path=S("06-victory"))
    await tap(pg, fr, fr.locator(".onb-continue"), mobile)
    await fr.wait_for_selector("#lord-input", timeout=4000)
    await pg.wait_for_timeout(400)
    if shots: await pg.screenshot(path=S("07-name"))
    await tap(pg, fr, fr.locator(".lord-go"), mobile)
    await fr.wait_for_selector(".onb-gift-btn", timeout=4000)
    await pg.wait_for_timeout(400)
    if shots: await pg.screenshot(path=S("08-gift"))
    await tap(pg, fr, fr.locator(".onb-gift-btn"), mobile)
    await fr.wait_for_selector('[data-layer="reveal"]', timeout=3000)
    await tap(pg, fr, fr.locator('[data-x="all"]'), mobile)
    await fr.wait_for_selector('[data-x="close"]:not([hidden])', timeout=8000)
    await pg.wait_for_timeout(600)
    await tap(pg, fr, fr.locator('[data-x="close"]'), mobile)
    await pg.wait_for_timeout(1000)
    ok(await fr.evaluate("()=>window.__canglanScreen") == "menu", f"{label}: home after 10-pull")
    ok(await fr.locator(".onb-objective:not([hidden])").count() == 1, f"{label}: objective pill on home")
    ok(await fr.locator('[data-action="continue-campaign"].onb-pulse').count() == 1, f"{label}: next-battle button pulsing")
    if shots: await pg.screenshot(path=S("09-home-objective"))
    if full:
        await tap(pg, fr, fr.locator(".onb-objective"), mobile)
        await pg.wait_for_timeout(700)
        scr = await fr.evaluate("()=>window.__canglanScreen")
        ok(scr == "formation", f"{label}: objective tap -> formation ({scr})")
        if shots: await pg.screenshot(path=S("10-formation-st2"))
        await tap(pg, fr, fr.locator('[data-action="start-battle"]'), mobile)
        await win_stage(pg, fr, mobile, label, 2, shots)
        ok(await fr.locator('#result-layer [data-battle="next"].onb-pulse').count() == 1, f"{label}: 'next stage' pulsing on result")
        if shots: await pg.screenshot(path=S("11-stage2-result"))
        await tap(pg, fr, fr.locator('#result-layer [data-battle="next"]'), mobile)
        await pg.wait_for_timeout(800)
        scr = await fr.evaluate("()=>window.__canglanScreen")
        if scr == "formation":
            await tap(pg, fr, fr.locator('[data-action="start-battle"]'), mobile)
        await win_stage(pg, fr, mobile, label, 3, shots)
        await tap(pg, fr, fr.locator('#result-layer [data-battle="map"]'), mobile)
        await pg.wait_for_timeout(1000)
        ok(await fr.locator(".onb-objective").count() == 0, f"{label}: objective gone after stage 3")
        ok(await fr.evaluate("()=>localStorage.getItem('canglan-onb2')") == "done", f"{label}: flag done")
        if shots: await pg.screenshot(path=S("12-after-stage3"))
    evs = [e["e"] for e in json.loads(await fr.evaluate("()=>localStorage.getItem('canglan-analytics-v1')"))["events"]]
    need = ["onboard_flow", "onboard_battle_start", "onb2_goal_shown", "onb2_goal_start", "onb2_skill_prompt", "onb2_skill_cast", "onb2_speed_prompt", "onb2_speed_tap", "onboard_battle_win", "onboard_continue", "lord_name_shown", "name_confirmed", "newbie_pull_shown", "newbie_pull_done", "onboard_done"]
    if full: need += ["onb2_objective_tap", "onb2_stage3_clear"]
    missing = [n for n in need if n not in evs]
    ok(not missing, f"{label}: funnel events present (missing={missing})")
    print("  onb events:", [e for e in evs if e.startswith("onb") or e.startswith("stage_")], flush=True)
    lang = await fr.evaluate("()=>window.__LANG")
    ok(lang == ("zh" if locale.startswith("zh") else "en"), f"{label}: language {lang}")
    miss = await fr.evaluate("()=>[...window.__MISS]")
    ok(not miss, f"{label}: no missing translations {miss[:5]}")
    ok(not errs, f"{label}: no page errors {errs[:3]}")
    await b.close()

async def run_existing(p, label, lang):
    b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = await b.new_context(viewport={"width": 844, "height": 390}, is_mobile=True, has_touch=True, locale="en-US" if lang == "en" else "zh-CN")
    await ctx.add_init_script(SEED % (lang, lang))
    pg = await ctx.new_page()
    await pg.goto(BASE + "/index.html?test=1"); await pg.wait_for_timeout(2000)
    ok(await pg.evaluate("()=>window.__canglanScreen") == "menu", f"{label}: old save goes home")
    ok(await pg.locator(".onb-goal, .onb-objective, .onb-spot").count() == 0, f"{label}: no v2 onboarding UI for old save")
    await pg.screenshot(path=f"{SHOTS}/{label}.png")
    await b.close()

async def main():
    os.makedirs(SHOTS, exist_ok=True)
    srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "-d", REL], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1.2)
    try:
        async with async_playwright() as p:
            only = sys.argv[1:] or ["all"]
            runs = [("iphone-844x390-zh", (844, 390), True, "zh-CN", True), ("iphone-844x390-en", (844, 390), True, "en-US", True),
                    ("iphoneSE-667x375-en", (667, 375), True, "en-US", False), ("desktop-1366x768-en", (1366, 768), False, "en-US", False)]
            for label, vp, mob, loc, full in runs:
                if "all" in only or label in only:
                    try: await run_fresh(p, label, vp, mob, loc, True, full)
                    except Exception as e: ok(False, f"{label}: exception {e}")
            if "all" in only or "existing" in only:
                await run_existing(p, "existing-en", "en"); await run_existing(p, "existing-zh", "zh")
    finally:
        srv.kill()
    print("\nFAILS:", len(fails))
    for f in fails: print(" -", f)
asyncio.run(main())
