# Screenshot + console check: python scripts/shot.py <url> <outdir> [theme]
import sys, asyncio, json
from playwright.async_api import async_playwright
url, out = sys.argv[1], sys.argv[2]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        errs = []
        for theme, w, h, name in [("dark", 1440, 900, "desktop-dark"), ("light", 1440, 900, "desktop-light"), ("dark", 390, 844, "mobile-dark")]:
            pg = await b.new_page(viewport={"width": w, "height": h})
            pg.on("console", lambda m: errs.append(f"{name} {m.type}: {m.text}") if m.type in ("error", "warning") else None)
            pg.on("pageerror", lambda e: errs.append(f"{name} pageerror: {e}"))
            await pg.add_init_script(f"localStorage.setItem('ballast.theme','{theme}')")
            await pg.goto(url, wait_until="load", timeout=60000)
            await pg.wait_for_selector(".board tbody tr", timeout=60000)
            await pg.wait_for_timeout(2500)
            await pg.screenshot(path=f"{out}/{name}.png")
            if name == "desktop-dark":
                # scroll down in steps so every scroll-reveal section is triggered, then back to the top
                h = await pg.evaluate("document.body.scrollHeight")
                for y in range(0, h, 500):
                    await pg.evaluate(f"window.scrollTo(0, {y})")
                    await pg.wait_for_timeout(120)
                await pg.wait_for_timeout(1200)
                await pg.evaluate("window.scrollTo(0, 0)")
                await pg.wait_for_timeout(600)
                await pg.screenshot(path=f"{out}/{name}-full.png", full_page=True)
                n = await pg.evaluate("document.getAnimations().length")
                print("animations:", n)
                await pg.click(".board tbody tr >> nth=0")
                await pg.wait_for_timeout(1200)
                await pg.screenshot(path=f"{out}/detail.png")
            await pg.close()
        await b.close()
        print(json.dumps(errs, indent=1)[:3000])
asyncio.run(main())
