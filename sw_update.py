#!/usr/bin/env python3
"""Simulate: SW installed -> new build deployed -> visibilitychange -> page reloads once."""
import asyncio
import json
import re
from pathlib import Path
from playwright.async_api import async_playwright

ROOT = Path("/workspace/canglan-playtest/release")
URL = "http://127.0.0.1:8765/index.html?test=1"
OUT = Path("/workspace/canglan-playtest/shots")

def current_version():
    return json.loads((ROOT / "version.json").read_text())["version"]

def deploy_new(old, new):
    """Pretend a new ./deploy.sh landed, bumping hash in index/sw/version only."""
    idx = (ROOT / "index.html").read_text()
    if old not in idx:
        raise SystemExit(f"old hash {old} not in index.html")
    (ROOT / "index.html").write_text(idx.replace(old, new))
    sw = (ROOT / "sw.js").read_text().replace(old, new, 2)
    (ROOT / "sw.js").write_text(sw)
    (ROOT / "version.json").write_text(json.dumps({"version": new}) + "\n")

async def boot_page(ctx):
    page = await ctx.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: m.type == "error" and errors.append("CONSOLE " + m.text))
    await page.goto(URL, wait_until="domcontentloaded")
    await page.wait_for_timeout(2500)
    return page, errors

async def info(page):
    return await page.evaluate("""async () => {
      const regs = await navigator.serviceWorker.getRegistrations();
      const caches_ = await caches.keys();
      const v = await fetch('version.json', {cache:'no-store'}).then(r=>r.json()).catch(()=>null);
      const toast = !!document.querySelector('.sw-toast');
      const toastText = document.querySelector('.sw-toast')?.textContent || '';
      return {
        build: window.__CANGLAN_BUILD__,
        controlled: !!navigator.serviceWorker.controller,
        script: (regs[0] && (regs[0].active || regs[0].waiting || regs[0].installing) || {}).scriptURL || '',
        caches: caches_,
        versionFile: v && v.version,
        toast, toastText,
        screen: window.__canglanScreen || null,
        rel: sessionStorage.getItem('canglan-sw-reloaded'),
      };
    }""")

async def main():
    old = current_version()
    new = "upd" + old[:7]
    print("old", old, "-> new", new)
    errors = []
    async with async_playwright() as p:
        browser = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        ctx = await browser.new_context(viewport={"width": 844, "height": 390}, device_scale_factor=2)
        save = {"v":4,"lord":"老玩家","lordNamed":True,"gold":100,"gems":10,"heroes":[],
                "formation":[],"muted":False,"seenHint":True,"firstSkillLearned":True}
        await ctx.add_init_script(
            "localStorage.setItem('canglan-junji-save-v1', %s);" % json.dumps(json.dumps(save, ensure_ascii=False))
        )
        page, err = await boot_page(ctx)
        errors += err
        i1 = await info(page)
        print("after first load", i1)
        if i1["build"] != old:
            raise SystemExit("first load build mismatch")
        if not i1["controlled"]:
            # give SW a bit more time to claim
            await page.wait_for_timeout(2000)
            i1 = await info(page)
            print("retry control", i1)
        if not i1["controlled"]:
            raise SystemExit("SW did not take control")

        # settings shows hash
        gear = page.locator('.home-top button[data-action="open-settings"]:not(.home-lord), [data-action="open-settings"].tool, header [aria-label="设置"]')
        if await page.locator('.settings-btn, [data-action="open-settings"]').count():
            await page.evaluate("document.getElementById('lord-layer')?.remove()")
            loc = page.locator('[data-action="open-settings"]').last
            await loc.click(force=True)
            await page.wait_for_timeout(400)
            foot = await page.locator(".set-foot").first.text_content()
            print("settings foot:", foot)
            await page.screenshot(path=str(OUT / "settings-version-844.png"))
            if old not in (foot or ""):
                raise SystemExit("settings missing build hash")
            await page.locator('[data-x="close"]').first.click()
            await page.wait_for_timeout(200)

        # --- mid-battle deferral ---
        await page.evaluate("window.__canglanScreen = 'battle'")
        deploy_new(old, new)
        await page.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
        # also poke the registration update directly in case visibilityState is still 'visible'
        await page.evaluate("""() => {
          Object.defineProperty(document, 'visibilityState', {configurable:true, get:() => 'visible'});
          document.dispatchEvent(new Event('visibilitychange'));
        }""")
        await page.wait_for_timeout(2500)
        i2 = await info(page)
        print("while 'battle' after deploy", i2)
        if i2["build"] != old:
            raise SystemExit("reloaded during battle — should have deferred")

        # leave battle, flush
        await page.evaluate("""() => {
          window.__canglanScreen = 'menu';
          if (window.__canglanFlushUpdate) window.__canglanFlushUpdate();
        }""")
        # wait for reload
        try:
            await page.wait_for_function("() => window.__CANGLAN_BUILD__ === %s" % json.dumps(new), timeout=15000)
        except Exception as e:
            i3 = await info(page)
            print("no reload yet, info", i3, e)
            # try a second visibility poke
            await page.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
            await page.wait_for_function("() => window.__CANGLAN_BUILD__ === %s" % json.dumps(new), timeout=10000)
        await page.wait_for_timeout(800)
        i3 = await info(page)
        print("after leaving battle", i3)
        if i3["build"] != new:
            raise SystemExit("did not update to new build")
        # toast should be visible (3.2s)
        toast_ok = i3["toast"] or i3["toastText"] == "已更新到新版本"
        if not toast_ok:
            # maybe already dismissed timing; check it appeared via a flag
            print("toast not in DOM at snapshot, checking session / late paint")
            # screenshot anyway
        await page.screenshot(path=str(OUT / "sw-updated-toast-844.png"))
        if not i3["toast"]:
            # If toast already expired, that's only ok if we waited too long; 800ms should still show it
            raise SystemExit("expected toast 「已更新到新版本」 after reload")

        # one more visibility should NOT loop-reload
        build_now = i3["build"]
        await page.evaluate("""() => {
          document.dispatchEvent(new Event('visibilitychange'));
        }""")
        await page.wait_for_timeout(1500)
        i4 = await info(page)
        print("second visibility", i4)
        if i4["build"] != build_now:
            raise SystemExit("reload loop detected")
        await browser.close()
    print("ERRORS", errors)
    if errors:
        raise SystemExit("page errors")
    print("OK")

asyncio.run(main())
