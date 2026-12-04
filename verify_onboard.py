# 首战流程验证：新档直接进战斗 → 胜利 → 取名 → 新手十连；老档直接回首页。
import asyncio, json, subprocess, sys, time, shutil
from playwright.async_api import async_playwright
REL = "/workspace/canglan-playtest/release"
SHOTS = "/workspace/canglan-playtest/promo/onboarding-shots"
PORT = 8843
BASE = f"http://127.0.0.1:{PORT}"
fails = []
def ok(c, m):
    print(("PASS " if c else "FAIL ") + m, flush=True)
    if not c: fails.append(m)

IFRAME = """<!doctype html><html><body style="margin:0;background:#222;display:flex;justify-content:center;align-items:center;height:100vh">
<iframe id="g" src="/index.html?test=1" width="960" height="600" style="border:0" allow="autoplay; fullscreen"></iframe></body></html>"""

SEED = """(()=>{ if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded','1');
const s={"v":4,"lang":"%s","lord":"老玩家","lordNamed":true,"gold":5200,"gems":420,
"heroes":[{"uid":"h1","defId":"kalan","level":9,"weapon":4,"armor":4,"trinket":2,"drill":3,"extra":1}],
"formation":["h1",null,null,null,null,null],"clears":{"1":1,"2":1},"stageStars":{},"seenHint":true,"firstSkillLearned":true,
"tutorial":{"done":true,"step":"done","heroUid":null},"newbieGift":true};
localStorage.setItem('canglan-lang','%s'); localStorage.setItem('canglan-junji-save-v1', JSON.stringify(s));
localStorage.setItem('canglan-install-hint-v1','1'); })();"""

async def run_fresh(p, label, vp, mobile, locale, iframe=False, shots=False):
    print(f"\n=== {label} {vp} mobile={mobile} locale={locale} iframe={iframe}", flush=True)
    b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--autoplay-policy=user-gesture-required"])
    ctx = await b.new_context(viewport={"width": vp[0], "height": vp[1]}, is_mobile=mobile, has_touch=mobile, device_scale_factor=2 if mobile else 1, locale=locale)
    pg = await ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.on("console", lambda m: m.type == "error" and "Failed to load resource" not in m.text and errs.append(m.text))
    t0 = time.time()
    await pg.goto(BASE + ("/_iframe.html" if iframe else "/index.html?test=1"))
    if iframe:
        await pg.wait_for_selector("iframe#g")
        fr = None
        for _ in range(100):
            fr = next((f for f in pg.frames if f.url.endswith("index.html?test=1")), None)
            if fr: break
            await asyncio.sleep(0.05)
    else:
        fr = pg.main_frame
    await fr.wait_for_selector("#battle-canvas", state="visible", timeout=10000)
    t_battle = time.time() - t0
    ok(t_battle < 3.0, f"{label}: battle canvas visible in {t_battle:.2f}s (<3s)")
    ok(await fr.locator("#lord-input").count() == 0, f"{label}: no name screen before battle")
    ok(await fr.locator(".lang-card, .lang-layer").count() == 0, f"{label}: no language picker")
    # 画布铺满可视区（不被缩成小框/黑边）
    box = await fr.evaluate("()=>{const c=document.querySelector('#battle-canvas').getBoundingClientRect();return {w:c.width,h:c.height,iw:innerWidth,ih:innerHeight}}")
    cover = (box["w"] * box["h"]) / (box["iw"] * box["ih"])
    print(f"  canvas {box}", flush=True)
    ok(cover > 0.7, f"{label}: canvas covers {cover:.0%} of viewport")
    await pg.wait_for_timeout(1200)
    if shots: await pg.screenshot(path=f"{SHOTS}/{label}-1-battle.png")
    # 技能提示 → 点技能（桌面用鼠标，手机用触摸）
    clicked = False
    for _ in range(80):
        rdy = fr.locator(".skill-btn.tutorial-ready")
        if await rdy.count():
            if shots: await pg.screenshot(path=f"{SHOTS}/{label}-2-skill-hint.png")
            if mobile: await rdy.first.tap()
            else: await rdy.first.click()
            clicked = True
            break
        if await fr.locator("#result-layer:not(.hidden)").count(): break
        await asyncio.sleep(0.25)
    ok(clicked, f"{label}: skill hint appeared and was clicked")
    await fr.wait_for_selector("#result-layer:not(.hidden)", timeout=90000)
    t_end = time.time() - t0
    win = await fr.locator("#result-layer .modal.win").count()
    ok(win == 1, f"{label}: first battle won ({t_end:.1f}s after load)")
    await fr.wait_for_selector(".onb-continue", timeout=3000)
    loot = await fr.locator("#result-layer .loot").inner_text()
    ok(bool(loot.strip()), f"{label}: victory rewards shown: {loot.strip()!r}")
    if shots: await pg.screenshot(path=f"{SHOTS}/{label}-3-victory.png")
    await fr.locator(".onb-continue").click(force=True)
    await fr.wait_for_selector("#lord-input", timeout=3000)
    name = await fr.locator("#lord-input").input_value()
    enabled = await fr.locator(".lord-go").is_enabled()
    ok(len(name) >= 2 and enabled, f"{label}: name screen prefilled {name!r}, confirm enabled")
    await pg.wait_for_timeout(500)
    if shots: await pg.screenshot(path=f"{SHOTS}/{label}-4-name.png")
    await fr.locator(".lord-go").click()
    await fr.wait_for_selector(".onb-gift-btn", timeout=4000)
    await pg.wait_for_timeout(400)
    if shots: await pg.screenshot(path=f"{SHOTS}/{label}-5-newbie-10pull.png")
    await fr.locator(".onb-gift-btn").click(force=True)
    await fr.wait_for_selector('[data-layer="reveal"]', timeout=3000)
    await fr.locator('[data-x="all"]').click()
    await fr.wait_for_selector('[data-x="close"]:not([hidden])', timeout=8000)
    await pg.wait_for_timeout(600)
    if shots: await pg.screenshot(path=f"{SHOTS}/{label}-6-10pull-result.png")
    await fr.locator('[data-x="close"]').click()
    await pg.wait_for_timeout(800)
    save = json.loads(await fr.evaluate("()=>localStorage.getItem('canglan-junji-save-v1')"))
    ok(save["lord"] == name and save["lordNamed"], f"{label}: lord saved {save['lord']!r}")
    ok(save["newbieGift"] is True and len(save["heroes"]) >= 10, f"{label}: newbie 10-pull granted ({len(save['heroes'])} heroes)")
    ok(save["tutorial"]["step"] == "after" and not save["tutorial"]["done"], f"{label}: tutorial step after ({save['tutorial']})")
    scr = await fr.evaluate("()=>window.__canglanScreen")
    bubble = await fr.locator("#tut-layer .tut-bubble:not([hidden])").count()
    ok(scr == "menu" and bubble == 1, f"{label}: home with short skippable tip (screen={scr}, bubble={bubble})")
    if shots: await pg.screenshot(path=f"{SHOTS}/{label}-7-home-tip.png")
    # 提示可跳过
    await fr.locator("#tut-layer .tut-skip").click()
    await pg.wait_for_timeout(400)
    save = json.loads(await fr.evaluate("()=>localStorage.getItem('canglan-junji-save-v1')"))
    ok(save["tutorial"]["done"], f"{label}: tip skippable")
    evs = [e["e"] for e in json.loads(await fr.evaluate("()=>localStorage.getItem('canglan-analytics-v1')"))["events"]]
    need = ["first_open", "lang_select", "onboard_battle_start", "stage_start", "stage_win", "onboard_battle_win", "onboard_continue", "lord_name_shown", "name_confirmed", "lord_name_set", "newbie_pull_shown", "newbie_pull_done", "recruit", "tutorial_skip"]
    missing = [n for n in need if n not in evs]
    ok(not missing, f"{label}: analytics events present (missing={missing})")
    lang = await fr.evaluate("()=>window.__LANG")
    ok(lang == ("zh" if locale.startswith("zh") else "en"), f"{label}: language {lang}")
    ok(not errs, f"{label}: no page errors {errs[:3]}")
    await b.close()

async def run_existing(p, label, vp, mobile, lang):
    print(f"\n=== {label} existing save", flush=True)
    b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = await b.new_context(viewport={"width": vp[0], "height": vp[1]}, is_mobile=mobile, has_touch=mobile, locale="en-US" if lang == "en" else "zh-CN")
    await ctx.add_init_script(SEED % (lang, lang))
    pg = await ctx.new_page()
    await pg.goto(BASE + "/index.html?test=1")
    await pg.wait_for_timeout(2000)
    scr = await pg.evaluate("()=>window.__canglanScreen")
    ok(scr == "menu", f"{label}: goes to home (screen={scr})")
    ok(await pg.locator("#battle-canvas").count() == 0 and await pg.locator("#lord-input").count() == 0, f"{label}: no battle, no name screen")
    evs = [e["e"] for e in json.loads(await pg.evaluate("()=>localStorage.getItem('canglan-analytics-v1')") or '{"events":[]}')["events"]]
    ok(not any(e.startswith("onboard") for e in evs), f"{label}: no onboard events")
    save = json.loads(await pg.evaluate("()=>localStorage.getItem('canglan-junji-save-v1')"))
    ok(save["tutorial"]["step"] == "done" and save["lord"] == "老玩家", f"{label}: save untouched")
    await pg.screenshot(path=f"/workspace/onb/{label}.png")
    # 老的“没进度但已取名”存档：保持旧流程（不进首战）
    await b.close()

async def run_reload(p):
    # 首战打到一半刷新：继续首战；胜利后刷新：回到取名
    print("\n=== reload mid-battle", flush=True)
    b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = await b.new_context(viewport={"width": 1280, "height": 720}, locale="en-US")
    pg = await ctx.new_page()
    await pg.goto(BASE + "/index.html?test=1")
    await pg.wait_for_selector("#battle-canvas", timeout=8000)
    await pg.wait_for_timeout(1000)
    await pg.reload()
    await pg.wait_for_selector("#battle-canvas", timeout=8000)
    ok(await pg.locator("#lord-input").count() == 0, "reload: back in first battle")
    await pg.wait_for_selector("#result-layer:not(.hidden)", timeout=90000)
    await pg.wait_for_selector(".onb-continue", timeout=3000)
    await pg.reload()
    await pg.wait_for_selector("#lord-input", timeout=5000)
    ok(True, "reload after win (before continue): battle replays or name shown")
    await b.close()

async def main():
    shutil.copy  # noqa
    open(REL + "/_iframe.html", "w").write(IFRAME)
    srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "-d", REL], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1.2)
    try:
        async with async_playwright() as p:
            only = sys.argv[1:] or ["all"]
            runs = [
                ("desktop-1280x720-en", (1280, 720), False, "en-US", False),
                ("iframe-960x600-en", (1280, 800), False, "en-US", True),
                ("mobile-844x390-zh", (844, 390), True, "zh-CN", False),
                ("desktop-1280x720-zh", (1280, 720), False, "zh-CN", False),
                ("mobile-844x390-en", (844, 390), True, "en-US", False),
                ("iframe-960x600-zh", (1280, 800), False, "zh-CN", True),
            ]
            for label, vp, mob, loc, ifr in runs:
                if "all" in only or label in only:
                    try:
                        await run_fresh(p, label, vp, mob, loc, ifr, shots=True)
                    except Exception as e:
                        ok(False, f"{label}: exception {e}")
            if "all" in only or "existing" in only:
                await run_existing(p, "existing-desktop-en", (1280, 720), False, "en")
                await run_existing(p, "existing-mobile-zh", (844, 390), True, "zh")
            if "all" in only or "reload" in only:
                try: await run_reload(p)
                except Exception as e: ok(False, f"reload: exception {e}")
    finally:
        srv.kill()
        try:
            import os; os.remove(REL + "/_iframe.html")
        except Exception: pass
    print("\nFAILS:", len(fails))
    for f in fails: print(" -", f)
asyncio.run(main())
