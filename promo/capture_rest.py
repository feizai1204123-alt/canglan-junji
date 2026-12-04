#!/usr/bin/env python3
"""Recapture 5-star gacha + arena from the live site. Block supabase analytics."""
import asyncio, json, os, time, uuid, importlib.util
from playwright.async_api import async_playwright

spec = importlib.util.spec_from_file_location("cap", "/workspace/canglan-playtest/promo/capture.py")
cap = importlib.util.module_from_spec(spec)
spec.loader.exec_module(cap)

# Live build appears to use a 30-pull gem pity (UI said 还差 11 次 with pityGem=19).
cap.SAVE["pityGem"] = 29
cap.SAVE["pityGold"] = 0
cap.SAVE["gems"] = 800

OUT = cap.OUT
URL = cap.URL

async def shot(page, name, wait=400):
    await page.wait_for_timeout(wait)
    await cap.tidy(page)
    path = f"{OUT}/{name}.png"
    await page.screenshot(path=path, type="png")
    print(f"  saved {name}.png ({os.path.getsize(path)} bytes)")
    return path

async def boot():
    p = await async_playwright().start()
    browser = await p.chromium.launch(
        executable_path="/usr/bin/google-chrome",
        args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"],
    )
    ctx = await browser.new_context(
        viewport={"width": cap.W, "height": cap.H},
        device_scale_factor=cap.SCALE,
        has_touch=True,
        is_mobile=True,
        locale="zh-CN",
        user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
        service_workers="block",
    )
    page = await ctx.new_page()
    page.on("pageerror", lambda e: print("PAGEERR", e))
    await cap.block_and_mock(page)
    return p, browser, page

async def load_save(page):
    await page.goto(URL, wait_until="domcontentloaded", timeout=60000)
    await page.wait_for_timeout(400)
    await cap.seed_save(page)
    # Force a real reload so the seeded save is the one the app boots with
    await page.reload(wait_until="domcontentloaded", timeout=60000)
    await page.wait_for_timeout(1500)
    if await page.locator(".lang-card").count():
        await page.locator('.lang-btn[data-lang="zh"]').click()
        await page.wait_for_timeout(800)
    if await page.locator("#lord-input").count():
        await page.fill("#lord-input", "青岚")
        await page.locator(".lord-go").click()
        await page.wait_for_timeout(1200)
    await cap.tidy(page)
    await page.wait_for_selector(".btn-march, .home-brand, #diorama", timeout=20000)

async def main():
    p, browser, page = await boot()

    print("== gacha 5-star ==")
    await load_save(page)
    await page.locator('[data-action="go-tavern"]').first.click()
    await page.wait_for_selector('[data-action="recruit-gems"]', timeout=15000)
    await page.wait_for_timeout(400)
    pity = await page.evaluate("() => document.body.innerText")
    for line in pity.splitlines():
        if "保底" in line or "宝石" in line:
            print("  UI:", line)
    ls = await page.evaluate("() => JSON.parse(localStorage.getItem('canglan-junji-save-v1')).pityGem")
    print("  localStorage pityGem", ls)
    await shot(page, "03b-tavern-pity", 200)

    await page.evaluate(
        """() => {
            const orig = Math.random;
            Math.random = function () {
                // Always used for the 5★ hero pick once pity fires; 0.58 → index 3 of 6 = 逐日
                if (window.__forceZhuri) return 0.58;
                return orig();
            };
            window.__forceZhuri = true;
        }"""
    )
    await page.locator('[data-action="recruit-gems"]').click()
    await page.wait_for_selector(".rv-card, .rv-stage", timeout=15000)
    await page.wait_for_timeout(2800)
    txt = await page.locator(".rv-stage").first.inner_text()
    print("  reveal:", txt.replace("\n", " | ")[:300])
    await shot(page, "04-gacha", 200)
    await page.wait_for_timeout(400)
    await shot(page, "04-gacha-alt", 100)

    print("== arena ==")
    # New page so we don't carry tavern state / leftover overlays
    await browser.close()
    await p.stop()
    p, browser, page = await boot()
    await load_save(page)
    await page.locator('[data-action="go-arena"]').first.click()
    try:
        await page.wait_for_selector(".arena-card, .arena-opp", timeout=20000)
    except Exception:
        print("  arena text:", (await page.locator("body").inner_text())[:500].replace("\n", " | "))
        await shot(page, "07-arena-debug", 100)
        raise
    await page.wait_for_timeout(800)
    await cap.tidy(page)
    await shot(page, "07-arena", 300)
    # if still loading opponents, wait a bit more
    if await page.locator(".arena-spin, .arena-empty").count():
        await page.wait_for_timeout(2000)
        await shot(page, "07-arena", 200)
    print("  arena text:", (await page.locator(".arena-card, .arena-screen").first.inner_text()).replace("\n", " | ")[:400])

    await browser.close()
    await p.stop()
    print("DONE")

if __name__ == "__main__":
    asyncio.run(main())
