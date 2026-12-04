#!/usr/bin/env python3
import asyncio, json, os, importlib.util
from playwright.async_api import async_playwright

spec = importlib.util.spec_from_file_location("cap", "/workspace/canglan-playtest/promo/capture.py")
cap = importlib.util.module_from_spec(spec)
spec.loader.exec_module(cap)
cap.SAVE["pityGem"] = 29
cap.SAVE["gems"] = 800
OUT = cap.OUT
URL = cap.URL
CORS = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS, PUT, DELETE, PATCH",
    "Access-Control-Allow-Headers": "*",
    "Access-Control-Max-Age": "86400",
}

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        ctx = await browser.new_context(
            viewport={"width": cap.W, "height": cap.H},
            device_scale_factor=cap.SCALE,
            has_touch=True, is_mobile=True, locale="zh-CN",
            user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
            service_workers="block",
        )
        page = await ctx.new_page()
        page.on("pageerror", lambda e: print("PAGEERR", e))
        page.on("request", lambda r: "supabase" in r.url and print("REQ", r.method, r.url[0:140]))
        page.on("requestfailed", lambda r: "supabase" in r.url and print("FAIL", r.method, r.failure, r.url[0:140]))

        async def handler(route):
            req = route.request
            url = req.url
            if "supabase.co" not in url:
                await route.continue_()
                return
            print("  HIT", req.method, url.split("/rpc/")[-1][:100] if "/rpc/" in url else url[-90:])
            if req.method == "OPTIONS":
                await route.fulfill(status=204, headers=CORS)
                return
            body = None
            if "canglan_arena_register" in url or "canglan_arena_status" in url or "canglan_arena_set_defense" in url:
                body = cap.arena_status()
            elif "canglan_arena_opponents" in url:
                body = cap.arena_opponents()
            elif "canglan_arena_leaderboard" in url:
                body = {"season": "2026-11-30", "endsAt": "2026-12-07T16:00:00+00:00", "rows": [
                    {"rank": 1, "id": "a", "name": "黑鹫摄政", "rating": 1710, "power": 24000},
                    {"rank": 2, "id": "b", "name": "霜原女猎", "rating": 1580, "power": 21000},
                    {"rank": 3, "id": "promo-me", "name": "青岚", "rating": 1420, "power": 18500},
                ]}
            if body is not None:
                await route.fulfill(status=200, content_type="application/json", headers={**CORS, "Content-Type": "application/json"}, body=json.dumps(body))
            else:
                print("  ABORT", url)
                await route.abort()

        await page.route(lambda url: True, handler)
        await page.goto(URL, wait_until="domcontentloaded", timeout=60000)
        await page.wait_for_timeout(300)
        await cap.seed_save(page)
        await page.reload(wait_until="domcontentloaded", timeout=60000)
        await page.wait_for_timeout(1500)
        if await page.locator(".lang-card").count():
            await page.locator('.lang-btn[data-lang="zh"]').click(); await page.wait_for_timeout(800)
        if await page.locator("#lord-input").count():
            await page.fill("#lord-input", "青岚"); await page.locator(".lord-go").click(); await page.wait_for_timeout(1200)
        await cap.tidy(page)
        await page.wait_for_selector('[data-action="go-arena"]', timeout=20000)
        await page.locator('[data-action="go-arena"]').first.click()
        await page.wait_for_timeout(3000)
        print("BODY:", (await page.locator("body").inner_text())[:700].replace("\n"," | "))
        await cap.tidy(page)
        path = f"{OUT}/07-arena.png"
        await page.screenshot(path=path, type="png")
        print("saved", path, os.path.getsize(path), "cards", await page.locator(".arena-card").count())
        await browser.close()

asyncio.run(main())
