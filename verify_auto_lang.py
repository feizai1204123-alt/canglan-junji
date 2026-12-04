import asyncio, json, subprocess, sys, time, re
from playwright.async_api import async_playwright

PORT = 8776
U = f"http://127.0.0.1:{PORT}/index.html?test=1"
fails = []
errors = []
CJK = re.compile(r"[\u3400-\u9fff]")

def ok(c, msg):
    print(("PASS " if c else "FAIL ") + msg)
    if not c:
        fails.append(msg)

def seed_script(lang, lord):
    return f"""
window.__SEED_LANG = {lang!r};
window.__SEED_LORD = {lord!r};
(function(){{
  if (sessionStorage.getItem('seeded')) return;
  sessionStorage.setItem('seeded','1');
  const lang = window.__SEED_LANG;
  const lord = window.__SEED_LORD;
  const s = {{"v":4,"lang":lang,"lord":lord,"lordNamed":true,"gold":5200,"gems":420,
    "heroes":[{{"uid":"h1","defId":"kalan","level":9,"weapon":4,"armor":4,"trinket":2,"drill":3,"extra":1}}],
    "formation":["h1",null,null,null,null,null],
    "clears":{{"1":1}},"stageStars":{{}},"seenHint":true,"firstSkillLearned":true,
    "tutorial":{{"done":true,"step":"done","heroUid":null}},"newbieGift":true}};
  localStorage.clear();
  localStorage.setItem('canglan-lang', lang);
  localStorage.setItem('canglan-junji-save-v1', JSON.stringify(s));
  localStorage.setItem('canglan-analytics-v1', JSON.stringify({{v:1,installId:'TEST-KEEP',firstOpen:Date.now(),sessions:1,totalSeconds:0,activeDays:[],events:[],sentUpTo:0,seq:0}}));
  localStorage.setItem('canglan-install-hint-v1','1');
}})();
"""

async def mk(p, locale, init=None):
    b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = await b.new_context(viewport={"width": 844, "height": 390}, device_scale_factor=2, has_touch=True, is_mobile=True, locale=locale)
    if init:
        await ctx.add_init_script(init)
    pg = await ctx.new_page()
    pg.on("pageerror", lambda e: errors.append(f"PAGEERR {e}"))
    pg.on("console", lambda m: m.type == "error" and "Failed to load resource" not in m.text and errors.append(f"CONSOLE {m.text}"))
    return b, pg

async def ls(pg, k):
    return await pg.evaluate("k=>localStorage.getItem(k)", k)

async def evs(pg):
    raw = await ls(pg, "canglan-analytics-v1")
    if not raw:
        return []
    return json.loads(raw).get("events") or []

def lang_events(events):
    return [e for e in events if e.get("e") in ("lang_select", "lang_screen_shown")]

async def fresh(p, locale, expect_lang, expect_html_lang, label):
    b, pg = await mk(p, locale)
    await pg.goto(U)
    await pg.wait_for_timeout(1600)
    picker = await pg.locator(".lang-card").count()
    lang_key = await ls(pg, "canglan-lang")
    cur = await pg.evaluate("()=>window.__LANG")
    html_lang = await pg.evaluate("()=>document.documentElement.lang")
    title = await pg.title()
    lord = await pg.locator("#lord-input").count()
    save = json.loads(await ls(pg, "canglan-junji-save-v1") or "{}")
    ev = lang_events(await evs(pg))
    has_auto = any(e.get("e") == "lang_select" and (e.get("d") or {}).get("auto") is True and (e.get("d") or {}).get("lang") == expect_lang for e in ev)
    shown = any(e.get("e") == "lang_screen_shown" for e in ev)
    print(f"  [{label}] picker={picker} key={lang_key} __LANG={cur} html={html_lang} title={title!r} lord={lord} save.lang={save.get('lang')} ev={json.dumps(ev, ensure_ascii=False)}")
    ok(picker == 0, f"{label}: no language picker")
    ok(lang_key == expect_lang, f"{label}: canglan-lang={expect_lang} (got {lang_key})")
    ok(cur == expect_lang, f"{label}: __LANG={expect_lang} (got {cur})")
    ok(save.get("lang") == expect_lang, f"{label}: save.lang={expect_lang} (got {save.get('lang')})")
    ok(lord == 1, f"{label}: lord-name screen follows")
    ok(html_lang == expect_html_lang, f"{label}: html lang={expect_html_lang} (got {html_lang})")
    if expect_lang == "en":
        ok(title == "Azure Banners", f"{label}: English title (got {title!r})")
        txt = await pg.locator(".lord-card").inner_text()
        ok(not CJK.search(txt.replace("岚", "")), f"{label}: lord screen English")
    else:
        txt = await pg.locator(".lord-card").inner_text()
        ok("选择君主名" in txt or "君主" in txt or CJK.search(txt), f"{label}: lord screen Chinese")
    ok(has_auto, f"{label}: lang_select auto:true lang={expect_lang}")
    ok(not shown, f"{label}: no lang_screen_shown")
    await b.close()

async def main():
    srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "-d", "/workspace/canglan-playtest/release"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(0.6)
    try:
        async with async_playwright() as p:
            print("=== 1 fresh locales ===")
            await fresh(p, "zh-CN", "zh", "zh-CN", "zh-CN")
            await fresh(p, "en-US", "en", "en", "en-US")
            await fresh(p, "fr-FR", "en", "en", "fr-FR")

            print("=== 2 saved language kept ===")
            b, pg = await mk(p, "en-US", seed_script("zh", "测试君"))
            await pg.goto(U)
            await pg.wait_for_timeout(1600)
            ok(await pg.locator(".lang-card").count() == 0, "saved zh on en-US: no picker")
            ok(await ls(pg, "canglan-lang") == "zh", "saved zh on en-US: key stays zh")
            ok(await pg.evaluate("()=>window.__LANG") == "zh", "saved zh on en-US: __LANG stays zh")
            ev = lang_events(await evs(pg))
            print("  saved zh ev", json.dumps(ev, ensure_ascii=False))
            ok(not any(e.get("e") == "lang_select" for e in ev), "saved zh: no lang_select (kept existing choice)")
            tbody = await pg.evaluate("()=>document.body.innerText")
            ok("出征" in tbody or "酒馆" in tbody or "设置" in tbody, "saved zh on en-US: Chinese home")
            await b.close()

            b, pg = await mk(p, "zh-CN", seed_script("en", "Aldric"))
            await pg.goto(U)
            await pg.wait_for_timeout(1600)
            ok(await pg.locator(".lang-card").count() == 0, "saved en on zh-CN: no picker")
            ok(await ls(pg, "canglan-lang") == "en", "saved en on zh-CN: key stays en")
            ok(await pg.evaluate("()=>window.__LANG") == "en", "saved en on zh-CN: __LANG stays en")
            ok(await pg.title() == "Azure Banners", "saved en on zh-CN: English title")
            ev = lang_events(await evs(pg))
            print("  saved en ev", json.dumps(ev, ensure_ascii=False))
            ok(not any(e.get("e") == "lang_select" for e in ev), "saved en: no lang_select (kept existing choice)")
            await b.close()

            print("=== 3 settings language switch ===")
            b, pg = await mk(p, "en-US", seed_script("en", "Aldric"))
            await pg.goto(U)
            await pg.wait_for_timeout(1600)
            btn = pg.locator('.tool-btn[data-action="open-settings"]')
            ok(await btn.count() > 0, "settings: button present")
            await btn.click()
            await pg.wait_for_timeout(500)
            await pg.locator('.lang-seg [data-lang="zh"]').click()
            await pg.wait_for_timeout(2200)
            ok(await ls(pg, "canglan-lang") == "zh", "settings switch: key=zh")
            sv = json.loads(await ls(pg, "canglan-junji-save-v1") or "{}")
            ok(sv.get("lang") == "zh", "settings switch: save.lang=zh")
            ok(await pg.evaluate("()=>window.__LANG") == "zh", "settings switch: __LANG=zh")
            tbody = await pg.evaluate("()=>document.body.innerText")
            ok("出征" in tbody or "酒馆" in tbody, "settings switch: Chinese home text")
            ok(sv.get("lord") == "Aldric", "settings switch: lord name kept")
            ev = lang_events(await evs(pg))
            manual = [e for e in ev if e.get("e") == "lang_select" and (e.get("d") or {}).get("source") == "settings"]
            ok(bool(manual) and not (manual[0].get("d") or {}).get("auto"), "settings switch: lang_select source=settings without auto")
            print("  settings ev", json.dumps(ev, ensure_ascii=False))
            await b.close()
    finally:
        srv.terminate()
    print("ERRORS", errors)
    print("FAILS", len(fails))
    if fails:
        sys.exit(1)

asyncio.run(main())
