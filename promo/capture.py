#!/usr/bin/env python3
"""Capture high-res promo screenshots from the LIVE site. Blocks supabase.co analytics."""
import asyncio, json, os, time, uuid
from playwright.async_api import async_playwright

URL = "https://feizai1204123-alt.github.io/canglan-junji/"
OUT = "/workspace/canglan-playtest/promo/raw"
BURST = "/workspace/canglan-playtest/promo/battle-burst"
W, H, SCALE = 932, 430, 3
DEV = "TEST-PROMO-UI-" + uuid.uuid4().hex[:10]

# Claims already seen so no achievement toast; enough progress for map/arena.
ACH_DONE = ["clear1", "clear5", "clear10", "stars15", "five1", "level10", "heroes10"]
HEROES = [
    {"uid": "h1", "defId": "kalan", "level": 12, "weapon": 5, "armor": 5, "trinket": 3, "drill": 4, "extra": 2},
    {"uid": "h2", "defId": "milei", "level": 11, "weapon": 4, "armor": 3, "trinket": 3, "drill": 4, "extra": 1},
    {"uid": "h3", "defId": "reven", "level": 12, "weapon": 5, "armor": 4, "trinket": 3, "drill": 4, "extra": 2},
    {"uid": "h4", "defId": "sewen", "level": 11, "weapon": 4, "armor": 4, "trinket": 3, "drill": 3, "extra": 1},
    {"uid": "h5", "defId": "canglan", "level": 12, "weapon": 5, "armor": 5, "trinket": 3, "drill": 4, "extra": 2},
    # other 5-stars except zhuri, so a pity pull prefers a new 逐日 more often if we filter — still random
    {"uid": "h6", "defId": "shuangxian", "level": 10, "weapon": 4, "armor": 3, "trinket": 2, "drill": 3, "extra": 1},
    {"uid": "h7", "defId": "leiji", "level": 10, "weapon": 4, "armor": 3, "trinket": 2, "drill": 3, "extra": 1},
    {"uid": "h8", "defId": "shenghui", "level": 10, "weapon": 3, "armor": 4, "trinket": 3, "drill": 3, "extra": 1},
    {"uid": "h9", "defId": "lieyue", "level": 10, "weapon": 4, "armor": 4, "trinket": 2, "drill": 3, "extra": 1},
    {"uid": "h10", "defId": "iora", "level": 9, "weapon": 3, "armor": 3, "trinket": 2, "drill": 2, "extra": 0},
    {"uid": "h11", "defId": "velan", "level": 9, "weapon": 3, "armor": 3, "trinket": 2, "drill": 2, "extra": 0},
    {"uid": "h12", "defId": "hoke", "level": 9, "weapon": 3, "armor": 3, "trinket": 2, "drill": 2, "extra": 0},
]
SAVE = {
    "v": 4,
    "lord": "青岚",
    "lordNamed": True,
    "gold": 6800,
    "gems": 520,
    "heroes": HEROES,
    "formation": ["h1", "h3", "h5", "h4", "h2", "h6"],
    "clears": {str(i): 1 for i in range(1, 13)},
    "stageStars": {**{str(i): 3 for i in range(1, 11)}, **{str(i): 2 for i in range(11, 13)}},
    "pityGold": 0,
    "pityGem": 19,  # next gem pull is a guaranteed 5★
    "muted": True,
    "seenHint": True,
    "firstSkillLearned": True,
    "tutorial": {"done": True, "step": "done", "heroUid": None},
    "newbieGift": True,
    "lang": "zh",
    "ach": {"claimed": {k: True for k in ACH_DONE}, "seen": {k: True for k in ACH_DONE}},
    "stats": {"recruits": 16, "trains": 12, "dbossRuns": 2},
    "tower": {"best": 8, "dayBest": 6},
}

def lineup():
    return [
        {"slot": 0, "defId": "kalan", "stars": 4, "level": 12},
        {"slot": 1, "defId": "reven", "stars": 4, "level": 12},
        {"slot": 2, "defId": "canglan", "stars": 5, "level": 12},
        {"slot": 3, "defId": "sewen", "stars": 4, "level": 11},
        {"slot": 4, "defId": "milei", "stars": 3, "level": 11},
        {"slot": 5, "defId": "shuangxian", "stars": 5, "level": 10},
    ]

def arena_status():
    ends = "2026-12-07T16:00:00+00:00"
    return {
        "me": {
            "id": "promo-me",
            "name": "青岚",
            "rating": 1420,
            "tier": "黄金",
            "peak": 1420,
            "rank": 3,
            "wins": 14,
            "losses": 5,
            "defWins": 6,
            "defLosses": 3,
            "power": 18500,
            "hasDefense": True,
            "lineup": lineup(),
        },
        "attacks": {"used": 1, "max": 5, "left": 4},
        "daily": {"reward": {"gold": 200, "gems": 12}, "claimed": False, "claimable": True},
        "season": {"id": "2026-11-30", "endsAt": ends},
        "lastSeason": None,
        "unreadDefenses": 0,
    }

def arena_opponents():
    def opp(oid, name, rating, power, bot, lu):
        return {"id": oid, "name": name, "rating": rating, "tier": "黄金" if rating >= 1300 else "白银",
                "power": power, "bot": bot, "lineup": lu}
    lu_a = [
        {"slot": 0, "defId": "hoke", "stars": 4, "level": 11},
        {"slot": 1, "defId": "reven", "stars": 4, "level": 12},
        {"slot": 3, "defId": "iora", "stars": 4, "level": 11},
        {"slot": 4, "defId": "velan", "stars": 4, "level": 11},
    ]
    lu_b = [
        {"slot": 0, "defId": "kalan", "stars": 4, "level": 13},
        {"slot": 1, "defId": "zhuri", "stars": 5, "level": 12},
        {"slot": 2, "defId": "lieyue", "stars": 5, "level": 12},
        {"slot": 3, "defId": "sewen", "stars": 4, "level": 12},
        {"slot": 5, "defId": "leiji", "stars": 5, "level": 12},
    ]
    lu_c = [
        {"slot": 0, "defId": "tobin", "stars": 3, "level": 10},
        {"slot": 1, "defId": "duncan", "stars": 3, "level": 10},
        {"slot": 3, "defId": "oran", "stars": 3, "level": 10},
        {"slot": 4, "defId": "lina", "stars": 3, "level": 10},
        {"slot": 5, "defId": "naya", "stars": 3, "level": 10},
    ]
    return {"opponents": [
        opp("bot-iron", "铁炉镇长", 1388, 16420, True, lu_a),
        opp("bot-mist", "雾港船主", 1476, 20110, True, lu_b),
        opp("bot-frost", "霜原女猎", 1330, 12140, True, lu_c),
    ], "me": {"rating": 1420, "power": 18500}}

ANALYTICS = {
    "v": 1,
    "installId": DEV,
    "firstOpen": int(time.time() * 1000),
    "sessions": 1,
    "totalSeconds": 0,
    "activeDays": [],
    "events": [],
    "sentUpTo": 0,
    "seq": 0,
}

async def block_and_mock(page):
    async def handler(route):
        url = route.request.url
        if "supabase.co" in url:
            if "canglan_arena_register" in url or "canglan_arena_status" in url or "canglan_arena_set_defense" in url:
                await route.fulfill(status=200, content_type="application/json", body=json.dumps(arena_status()))
            elif "canglan_arena_opponents" in url:
                await route.fulfill(status=200, content_type="application/json", body=json.dumps(arena_opponents()))
            elif "canglan_arena_leaderboard" in url:
                rows = [
                    {"rank": 1, "id": "a", "name": "黑鹫摄政", "rating": 1710, "power": 24000},
                    {"rank": 2, "id": "b", "name": "霜原女猎", "rating": 1580, "power": 21000},
                    {"rank": 3, "id": "promo-me", "name": "青岚", "rating": 1420, "power": 18500},
                ]
                await route.fulfill(status=200, content_type="application/json",
                                    body=json.dumps({"season": "2026-11-30", "endsAt": "2026-12-07T16:00:00+00:00", "rows": rows}))
            else:
                # analytics, feedback, cloud — do not pollute production
                await route.abort()
            return
        await route.continue_()
    await page.route("**/*", handler)

async def seed_save(page):
    await page.evaluate(
        """([s, a]) => {
            localStorage.clear();
            localStorage.setItem('canglan-junji-save-v1', JSON.stringify(s));
            localStorage.setItem('canglan-analytics-v1', JSON.stringify(a));
            localStorage.setItem('canglan-install-hint-v1', '1');
            localStorage.setItem('canglan-lang', 'zh');
        }""",
        [SAVE, ANALYTICS],
    )

async def tidy(page):
    await page.evaluate(
        """() => {
            document.querySelectorAll('.ach-toast,[data-layer="cloud-code"],[data-layer="cloud-prompt"],.install-banner,.sw-toast,.update-toast').forEach(e => e.remove());
            const st = document.getElementById('promo-hide');
            if (!st) {
                const s = document.createElement('style');
                s.id = 'promo-hide';
                s.textContent = '.ach-toast{display:none!important}.home-foot{visibility:hidden}';
                document.head.appendChild(s);
            }
        }"""
    )

async def shot(page, name, wait=400):
    await page.wait_for_timeout(wait)
    await tidy(page)
    path = f"{OUT}/{name}.png"
    await page.screenshot(path=path, type="png")
    print(f"  saved {name}.png  ({os.path.getsize(path)} bytes)  screen=",
          await page.evaluate("() => window.__canglanScreen || document.body.innerText.slice(0,60).replace(/\\n/g,' | ')"))
    return path

async def main():
    os.makedirs(OUT, exist_ok=True)
    os.makedirs(BURST, exist_ok=True)
    async with async_playwright() as p:
        browser = await p.chromium.launch(
            executable_path="/usr/bin/google-chrome",
            args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"],
        )
        ctx = await browser.new_context(
            viewport={"width": W, "height": H},
            device_scale_factor=SCALE,
            has_touch=True,
            is_mobile=True,
            locale="zh-CN",
            user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
            service_workers="block",
        )
        page = await ctx.new_page()
        page.on("pageerror", lambda e: print("PAGEERR", e))
        await block_and_mock(page)

        # ----- 1. Language screen (fresh, no save) -----
        print("== language ==")
        await page.goto(URL, wait_until="domcontentloaded", timeout=60000)
        await page.wait_for_timeout(600)
        await page.evaluate("() => localStorage.clear()")
        await page.goto(URL, wait_until="domcontentloaded", timeout=60000)
        await page.wait_for_selector(".lang-card", timeout=20000)
        await page.wait_for_timeout(800)
        await shot(page, "01-lang", 200)

        # ----- 2. Lord-name screen -----
        print("== lord name ==")
        await page.locator('.lang-btn[data-lang="zh"]').click()
        await page.wait_for_selector("#lord-input", timeout=15000)
        await page.wait_for_timeout(500)
        await page.fill("#lord-input", "青岚")
        await page.evaluate("() => { const i=document.getElementById('lord-input'); i && i.blur(); }")
        await page.wait_for_timeout(400)
        await shot(page, "02-lordname", 200)

        # ----- Seed mid-game save and reload -----
        print("== seed save ==")
        await seed_save(page)
        await page.goto(URL, wait_until="domcontentloaded", timeout=60000)
        await page.wait_for_timeout(1500)
        # If language/name somehow appears, skip
        if await page.locator(".lang-card").count():
            await page.locator('.lang-btn[data-lang="zh"]').click()
            await page.wait_for_timeout(800)
        if await page.locator("#lord-input").count():
            await page.fill("#lord-input", "青岚")
            await page.locator(".lord-go").click()
            await page.wait_for_timeout(1200)
        await tidy(page)
        await page.wait_for_selector(".btn-march, .home-brand, #diorama", timeout=20000)
        # let the diorama animate into a nice pose
        await page.wait_for_timeout(1800)
        await shot(page, "03-home-a", 200)
        await page.wait_for_timeout(900)
        await shot(page, "03-home-b", 100)
        await page.wait_for_timeout(900)
        await shot(page, "03-home-c", 100)

        # ----- 3. 5★ gacha reveal (pity 19 + force zhuri via Math.random) -----
        print("== gacha ==")
        # Bias Math.random so the 5★ pool pick lands on 逐日 (index 3 of 6) when possible.
        await page.evaluate(
            """() => {
                const orig = Math.random;
                Math.random = function () {
                    if (window.__forceZhuri) return 0.58;
                    return orig();
                };
            }"""
        )
        if await page.locator('[data-action="go-tavern"]').count():
            await page.locator('[data-action="go-tavern"]').first.click()
        else:
            await page.locator(".home-ico, .nav [data-action='go-tavern']").first.click()
        await page.wait_for_timeout(800)
        await shot(page, "03b-tavern", 200)
        await page.evaluate("() => { window.__forceZhuri = true; }")
        btn = page.locator('[data-action="recruit-gems"]')
        if await btn.count():
            await btn.click()
        else:
            print("  no recruit-gems button, text:", (await page.locator("body").inner_text())[:400])
        await page.wait_for_selector(".rv-card, .rv-stage", timeout=15000)
        # wait for auto-flip (~1500ms) + fanfare/info (~700ms)
        await page.wait_for_timeout(2800)
        await shot(page, "04-gacha-a", 200)
        await page.wait_for_timeout(400)
        await shot(page, "04-gacha-b", 100)
        # close reveal
        closer = page.locator('.rv-info [data-x="close"], [data-x="close"]')
        if await closer.count():
            await closer.first.click()
            await page.wait_for_timeout(500)
        await page.evaluate("() => { window.__forceZhuri = false; }")

        # back to menu if needed
        back = page.locator('[data-action="go-menu"], .nav [data-action="go-menu"], [data-action="back"]')
        # ----- 4. Chapter map -----
        print("== campaign map ==")
        # try sidebar or home
        if await page.locator('[data-action="go-campaign"]').count():
            await page.locator('[data-action="go-campaign"]').first.click()
        await page.wait_for_selector(".node, .chapter-tab", timeout=15000)
        await page.wait_for_timeout(400)
        if await page.locator('.chapter-tab[data-id="1"]').count():
            await page.locator('.chapter-tab[data-id="1"]').click()
            await page.wait_for_timeout(600)
        await shot(page, "05-map-ch1", 300)
        if await page.locator('.chapter-tab[data-id="2"]').count():
            await page.locator('.chapter-tab[data-id="2"]').click()
            await page.wait_for_timeout(600)
            await shot(page, "05-map-ch2", 200)

        # ----- 5. Battle mid-fight with VFX -----
        print("== battle ==")
        # open a cinematic stage: 5 鸦鸣谷 or 1 暮色农庄. Prefer stage 5 (more units + boss).
        # If we're on chapter 2, switch back to ch1.
        if await page.locator('.chapter-tab[data-id="1"]').count():
            await page.locator('.chapter-tab[data-id="1"]').click()
            await page.wait_for_timeout(400)
        node = page.locator('.node[data-id="5"]')
        if await node.count():
            await node.click()
            await page.wait_for_timeout(500)
        else:
            print("  node 5 missing, falling back to any node")
            await page.locator(".node").first.click()
            await page.wait_for_timeout(500)
        await shot(page, "05b-sheet", 200)
        tof = page.locator('[data-action="to-formation"]')
        if await tof.count():
            await tof.click()
            await page.wait_for_timeout(700)
        start = page.locator('[data-action="start-battle"]')
        await start.click()
        await page.wait_for_selector("#battle-canvas", timeout=20000)
        await page.wait_for_timeout(1800)
        await shot(page, "06-battle-approach", 100)
        # fire skills when ready; keep bursting frames
        fired = 0
        for i in range(40):
            ready = page.locator(".skill-btn.ready")
            n = await ready.count()
            if n and fired < 4:
                # skip heal if we can (圣愈) to prefer offensive VFX
                picked = None
                for k in range(n):
                    t = (await ready.nth(k).inner_text()).replace("\n", "")
                    if "圣愈" in t or "heal" in t.lower():
                        continue
                    picked = ready.nth(k)
                    break
                if picked is None and n:
                    picked = ready.first
                if picked:
                    try:
                        await picked.click(timeout=600)
                        fired += 1
                        print(f"  fired skill #{fired}")
                    except Exception as e:
                        print("  skill click fail", e)
            if i >= 6:
                await page.screenshot(path=f"{BURST}/b{i:02d}.png", type="png")
            # also keep a couple named mid shots
            if i in (8, 12, 16, 20, 24):
                await shot(page, f"06-battle-{i}", 0)
            # stop if result screen
            if await page.locator("#result-layer:not(.hidden), .result-panel").count():
                print("  battle ended at frame", i)
                await shot(page, "06-battle-result", 200)
                break
            await page.wait_for_timeout(180)
        # copy a mid burst also as 06-battle-pick later

        # ----- 6. Arena -----
        print("== arena ==")
        # leave battle if still in it
        if await page.locator("#result-layer:not(.hidden) [data-battle], .result-panel [data-battle], [data-battle='map']").count():
            await page.locator("[data-battle='map'], [data-battle='menu']").first.click()
            await page.wait_for_timeout(1000)
        elif await page.locator("#pause-btn, [data-action='pause'], #pause").count() and await page.locator("#battle-canvas").count():
            # give up / back
            try:
                pause = page.locator("#pause-btn, [data-action='pause'], button:has-text('暂停')")
                if await pause.count():
                    await pause.first.click()
                    await page.wait_for_timeout(400)
                leave = page.locator("[data-action='surrender'], [data-action='give-up'], button:has-text('放弃'), button:has-text('退出'), [data-battle='map']")
                if await leave.count():
                    await leave.first.click()
                    await page.wait_for_timeout(800)
            except Exception as e:
                print("  leave battle", e)
        # navigate to arena from wherever
        for sel in ['.home-ico[data-action="go-arena"]', '[data-action="go-arena"]', '[data-action="go-menu"]']:
            if "go-menu" in sel and await page.locator(sel).count():
                await page.locator(sel).first.click()
                await page.wait_for_timeout(800)
                break
        if await page.locator('[data-action="go-arena"]').count():
            await page.locator('[data-action="go-arena"]').first.click()
        await page.wait_for_selector(".arena-card, .arena-opp, .arena-screen", timeout=20000)
        await page.wait_for_timeout(1000)
        await tidy(page)
        await shot(page, "07-arena", 300)

        print("DONE. files:")
        for fn in sorted(os.listdir(OUT)):
            print(" ", fn, os.path.getsize(f"{OUT}/{fn}"))
        await browser.close()

if __name__ == "__main__":
    asyncio.run(main())
