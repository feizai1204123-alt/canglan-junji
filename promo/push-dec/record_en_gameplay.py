#!/usr/bin/env python3
"""Record English desktop gameplay of the live build for short clips. Analytics blocked."""
import asyncio, json, os, sys, time, uuid
from pathlib import Path

sys.path.insert(0, "/workspace/canglan-playtest/promo")
import capture as cap

URL = "https://feizai1204123-alt.github.io/canglan-junji/?src=promo_record"
OUT = Path("/tmp/ab-record")
W, H = 1280, 720

SAVE = dict(cap.SAVE)
SAVE.update({
    "lang": "en",
    "lord": "Northwind",
    "muted": False,
    "newbieGift": True,
})

async def block(page):
    async def handler(route):
        if "supabase.co" in route.request.url:
            await route.abort()
            return
        await route.continue_()
    await page.route("**/*", handler)

async def seed(page):
    await page.evaluate(
        """([s, a]) => {
            localStorage.clear();
            localStorage.setItem('canglan-junji-save-v1', JSON.stringify(s));
            localStorage.setItem('canglan-analytics-v1', JSON.stringify(a));
            localStorage.setItem('canglan-install-hint-v1', '1');
            localStorage.setItem('canglan-lang', 'en');
        }""",
        [SAVE, cap.ANALYTICS],
    )

async def tidy(page):
    await page.evaluate(
        """() => {
            document.querySelectorAll('.ach-toast,[data-layer="cloud-code"],[data-layer="cloud-prompt"],.install-banner,.sw-toast,.update-toast').forEach(e => e.remove());
            if (!document.getElementById('promo-hide')) {
                const s = document.createElement('style');
                s.id = 'promo-hide';
                s.textContent = '.ach-toast{display:none!important}.home-foot{visibility:hidden}';
                document.head.appendChild(s);
            }
        }"""
    )

async def skip_onboarding(page):
    if await page.locator(".lang-card").count():
        btn = page.locator('.lang-btn[data-lang="en"]')
        if await btn.count():
            await btn.click()
        else:
            await page.locator(".lang-btn").first.click()
        await page.wait_for_timeout(800)
    if await page.locator("#lord-input").count():
        await page.fill("#lord-input", "Northwind")
        go = page.locator(".lord-go")
        if await go.count():
            await go.click()
        await page.wait_for_timeout(1200)

async def start_battle(page):
    if await page.locator('[data-action="go-campaign"]').count():
        await page.locator('[data-action="go-campaign"]').first.click()
        await page.wait_for_timeout(600)
    await page.wait_for_selector(".node, .chapter-tab", timeout=20000)
    if await page.locator('.chapter-tab[data-id="1"]').count():
        await page.locator('.chapter-tab[data-id="1"]').click()
        await page.wait_for_timeout(400)
    node = page.locator('.node[data-id="5"]')
    if await node.count():
        await node.click()
    else:
        await page.locator(".node").first.click()
    await page.wait_for_timeout(500)
    tof = page.locator('[data-action="to-formation"]')
    if await tof.count():
        await tof.click()
        await page.wait_for_timeout(700)
    await page.locator('[data-action="start-battle"]').click()
    await page.wait_for_selector("#battle-canvas", timeout=20000)
    print("battle started", flush=True)

async def fire_skills_until_result(page, max_ms=45000):
    fired = 0
    t0 = time.time()
    while (time.time() - t0) * 1000 < max_ms:
        if await page.locator("#result-layer:not(.hidden), .result-panel").count():
            print("result appeared after", round(time.time()-t0,1), "s", flush=True)
            await page.wait_for_timeout(2500)
            return True
        ready = page.locator(".skill-btn.ready")
        n = await ready.count()
        if n and fired < 5:
            picked = None
            for k in range(n):
                t = (await ready.nth(k).inner_text()).replace("\n", "")
                if "heal" in t.lower() or "圣愈" in t:
                    continue
                picked = ready.nth(k)
                break
            if picked is None and n:
                picked = ready.first
            if picked:
                try:
                    await picked.click(timeout=600)
                    fired += 1
                    print(f"  fired skill #{fired}", flush=True)
                except Exception as e:
                    print("  skill click fail", e, flush=True)
        await page.wait_for_timeout(200)
    print("no result in time", flush=True)
    return False

async def do_gacha(page):
    # back to menu
    for sel in ["[data-battle='menu']", "[data-battle='map']", "[data-action='go-menu']"]:
        if await page.locator(sel).count():
            try:
                await page.locator(sel).first.click()
                await page.wait_for_timeout(1000)
            except Exception:
                pass
    # leave battle if needed
    if await page.locator("#battle-canvas").count() and await page.locator("#pause-btn, [data-action='pause']").count():
        try:
            await page.locator("#pause-btn, [data-action='pause']").first.click()
            await page.wait_for_timeout(400)
            leave = page.locator("[data-action='surrender'], [data-action='give-up'], button:has-text('Retreat'), button:has-text('Quit')")
            if await leave.count():
                await leave.first.click()
                await page.wait_for_timeout(800)
        except Exception as e:
            print("leave battle", e, flush=True)
    if await page.locator('[data-action="go-menu"]').count():
        await page.locator('[data-action="go-menu"]').first.click()
        await page.wait_for_timeout(800)
    if await page.locator('[data-action="go-tavern"]').count():
        await page.locator('[data-action="go-tavern"]').first.click()
        await page.wait_for_timeout(800)
        print("in tavern", flush=True)
        await page.evaluate("() => { window.__forceZhuri = true; }")
        btn = page.locator('[data-action="recruit-gems"]')
        if await btn.count():
            await btn.click()
            try:
                await page.wait_for_selector(".rv-card, .rv-stage", timeout=12000)
                await page.wait_for_timeout(3500)
                print("gacha reveal captured", flush=True)
            except Exception as e:
                print("gacha wait", e, flush=True)
        else:
            print("no recruit-gems", flush=True)

async def main():
    OUT.mkdir(parents=True, exist_ok=True)
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        browser = await p.chromium.launch(
            executable_path="/usr/bin/google-chrome",
            args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required", "--disable-dev-shm-usage"],
        )
        ctx = await browser.new_context(
            viewport={"width": W, "height": H},
            device_scale_factor=1,
            locale="en-US",
            record_video_dir=str(OUT),
            record_video_size={"width": W, "height": H},
            service_workers="block",
        )
        page = await ctx.new_page()
        page.on("pageerror", lambda e: print("PAGEERR", e, flush=True))
        await block(page)
        print("goto", URL, flush=True)
        await page.goto(URL, wait_until="domcontentloaded", timeout=60000)
        await page.wait_for_timeout(800)
        await seed(page)
        await page.goto(URL, wait_until="domcontentloaded", timeout=60000)
        await page.wait_for_timeout(1500)
        await skip_onboarding(page)
        await tidy(page)
        await page.wait_for_selector(".btn-march, .home-brand, #diorama, [data-action='go-campaign']", timeout=25000)
        await page.wait_for_timeout(800)
        print("home ready, starting battle", flush=True)
        await start_battle(page)
        await page.wait_for_timeout(1200)
        await fire_skills_until_result(page, max_ms=50000)
        await tidy(page)
        await page.wait_for_timeout(1500)
        try:
            await do_gacha(page)
        except Exception as e:
            print("gacha failed", e, flush=True)
        await page.wait_for_timeout(1500)
        await page.close()
        await ctx.close()
        await browser.close()
    print("videos:", list(OUT.glob("*")), flush=True)
    for pth in OUT.glob("*"):
        print(pth, pth.stat().st_size, flush=True)

if __name__ == "__main__":
    asyncio.run(main())
