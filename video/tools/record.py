"""Record walkthrough clips of the live Ballast site for the demo video.

Headless Chromium screencasts at ~18 fps, which is too choppy for scrolling. So every clip runs slowed down:
CSS animations, transitions and the View Transition run at 1/SLOW speed (CDP Animation.setPlaybackRate), the page's
setTimeout delays are stretched by SLOW, and our own cursor, scroll and typing motion is SLOW times longer. Frame
timestamps divided by SLOW give content time, so the compositor gets ~SLOW x 18 frames per content second.

The board is recorded on the saved snapshot (the one stamped on Solana devnet, /data/snapshot.json): /api/snapshot is
blocked so the numbers on screen match the voice-over. The token check and wallet lookups call the live API.

Usage: python video/tools/record.py [clip ...]     (default: all clips)
Output: video/build/rec/<clip>/f00001.jpg ... and video/build/rec/<clip>/frames.json
"""
import asyncio, base64, json, sys, time
from pathlib import Path

from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "build" / "rec"
BASE = "https://ballast-yield.vercel.app/"
SLOW = 4
W, H = 1920, 1080
WALLET = "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM"  # public exchange wallet (Bitquery labels it a Binance cold wallet)
CHECK_MINT = "85VBFQZC9TZkfaptBWjvUw7YbZjy52A6mjtPGjstQAmQ"  # Wormhole (W), not on the board

INIT = """
(() => {
  const S = %d;
  const st = window.setTimeout.bind(window);
  window.setTimeout = (fn, ms, ...a) => st(fn, (Number(ms) || 0) * S, ...a);
  const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
  // Wall clock on purpose: the rAF timestamp follows the document timeline, which CDP slows down for the
  // recording, so tweens timed with it would run SLOW times too long (or stall while nothing else animates).
  const tween = (ms, step) => new Promise((r) => {
    const t0 = performance.now(), T = Math.max(1, ms * S);
    const f = () => { const k = Math.min(1, (performance.now() - t0) / T); step(ease(k)); k < 1 ? requestAnimationFrame(f) : r(); };
    requestAnimationFrame(f);
  });
  const css = `
    #__cur { position: fixed; left: 0; top: 0; z-index: 2147483647; pointer-events: none; will-change: transform; transform: translate(-200px, -200px); }
    #__cur svg { display: block; filter: drop-shadow(0 3px 6px rgba(0,0,0,.35)); }
    #__cur i { position: absolute; left: -17px; top: -17px; width: 34px; height: 34px; border-radius: 50%%; border: 2.5px solid #e0aa45; opacity: 0; }
    input, textarea { caret-color: transparent !important; }
  `;
  const mk = () => {
    if (document.getElementById("__cur")) return document.getElementById("__cur");
    const s = document.createElement("style"); s.textContent = css; document.documentElement.appendChild(s);
    const c = document.createElement("div"); c.id = "__cur";
    c.innerHTML = '<i></i><svg width="30" height="30" viewBox="0 0 30 30"><path d="M6 3.5l17 10-7.6 1.7-3.9 6.9z" fill="#ffffff" stroke="#0b1a20" stroke-width="1.7" stroke-linejoin="round"/></svg>';
    document.documentElement.appendChild(c);
    return c;
  };
  window.__cur = { x: -200, y: -200 };
  window.__place = (x, y) => { const c = mk(); __cur.x = x; __cur.y = y; c.style.transform = `translate(${x}px, ${y}px)`; };
  window.__move = (x, y, ms) => { const c = mk(); const x0 = __cur.x, y0 = __cur.y;
    // a slight arc reads as a hand, not a robot
    const bend = Math.min(60, Math.hypot(x - x0, y - y0) * 0.08);
    return tween(ms, (e) => { const k = Math.sin(e * Math.PI); __cur.x = x0 + (x - x0) * e; __cur.y = y0 + (y - y0) * e - bend * k;
      c.style.transform = `translate(${__cur.x}px, ${__cur.y}px)`; }); };
  window.__pulse = () => { const c = mk(); c.querySelector("i").animate(
      [{ opacity: 0.95, transform: "scale(.35)" }, { opacity: 0, transform: "scale(1.5)" }],
      { duration: 520, easing: "cubic-bezier(.22,1,.36,1)" });
    c.querySelector("svg").animate([{ transform: "scale(1)" }, { transform: "scale(.86)" }, { transform: "scale(1)" }],
      { duration: 240, easing: "ease-out" }); };
  window.__scroll = (y, ms) => { const y0 = scrollY; return tween(ms, (e) => scrollTo(0, y0 + (y - y0) * e)); };
})();
""" % SLOW


class Clip:
    def __init__(self, page, cdp, name):
        self.page, self.cdp, self.name = page, cdp, name
        self.dir = OUT / name
        self.frames, self.t0, self.marks = [], None, []
        self._tasks = []

    async def start(self):
        self.dir.mkdir(parents=True, exist_ok=True)
        for f in self.dir.glob("f*.jpg"):
            f.unlink()
        self.cdp.on("Page.screencastFrame", self._on)
        await self.cdp.send("Page.startScreencast", {"format": "jpeg", "quality": 93, "maxWidth": W, "maxHeight": H, "everyNthFrame": 1})
        self.t_wall = time.time()

    def _on(self, ev):
        ts = ev["metadata"]["timestamp"]
        if self.t0 is None:
            self.t0 = ts
        n = len(self.frames) + 1
        fn = f"f{n:05d}.jpg"
        (self.dir / fn).write_bytes(base64.b64decode(ev["data"]))
        self.frames.append([round((ts - self.t0) / SLOW, 4), fn])
        self._tasks.append(asyncio.ensure_future(self.cdp.send("Page.screencastFrameAck", {"sessionId": ev["sessionId"]})))

    def mark(self, label):
        """Content-time marker, used to place voice lines and sound effects on visible actions."""
        if self.t0 is not None and self.frames:
            self.marks.append([label, round((time.time() - self.t_wall) / SLOW, 3)])

    async def stop(self):
        await asyncio.sleep(0.3)
        await self.cdp.send("Page.stopScreencast")
        await asyncio.gather(*self._tasks, return_exceptions=True)
        meta = {"name": self.name, "slow": SLOW, "size": [W, H], "frames": self.frames, "marks": self.marks,
                "duration": self.frames[-1][0] if self.frames else 0}
        (self.dir / "frames.json").write_text(json.dumps(meta), encoding="utf-8")
        fps = len(self.frames) / max(0.001, meta["duration"])
        print(f"{self.name}: {len(self.frames)} frames, {meta['duration']:.2f}s content, {fps:.0f} fps effective", flush=True)


T0 = time.time()


def log(msg):
    print(f"[{time.time() - T0:7.1f}s] {msg}", flush=True)


# ---- helpers in content time -------------------------------------------------------------
async def hold(s):
    await asyncio.sleep(s * SLOW)


async def center(page, sel, nth=0):
    loc = page.locator(sel).nth(nth)
    box = await loc.bounding_box()
    if not box:
        raise RuntimeError(f"no box for {sel}")
    return box["x"] + box["width"] / 2, box["y"] + box["height"] / 2


async def move(page, x, y, s=0.8):
    await page.evaluate("([x, y, ms]) => __move(x, y, ms)", [x, y, s * 1000])
    await page.mouse.move(x, y)


async def click(page, sel, s=0.8, nth=0, dx=0, dy=0):
    x, y = await center(page, sel, nth)
    await move(page, x + dx, y + dy, s)
    await hold(0.12)
    await page.evaluate("__pulse()")
    await page.mouse.click(x + dx, y + dy)


async def scroll_to(page, y, s=1.2):
    await page.evaluate("([y, ms]) => __scroll(y, ms)", [y, s * 1000])


async def section_top(page, sel, offset=96):
    return await page.evaluate("([s, o]) => document.querySelector(s).getBoundingClientRect().top + scrollY - o", [sel, offset])


async def jump(page, y):
    await page.evaluate("y => scrollTo(0, y)", y)
    await page.wait_for_timeout(400)


# ---- clips -------------------------------------------------------------------------------------
# Each clip is timed to its voice line (video/assets/vo/<id>.words.json, from tools/vo.py): the mark named after the
# line is where tools/edit.py starts that line, and the cursor reaches each thing as the voice names it.
VO_DIR = ROOT / "assets" / "vo"


def sents(lid):
    """Start of each sentence of a voice line, seconds from the start of the line."""
    words = json.loads((VO_DIR / f"{lid}.words.json").read_text(encoding="utf-8"))["words"]
    return [max(0.0, w["t"]) for w in words]


def vdur(lid):
    return json.loads((VO_DIR / f"{lid}.words.json").read_text(encoding="utf-8"))["duration"]


async def at(c, t):
    """Wait until content time t, in seconds since the clip started."""
    await asyncio.sleep(max(0.0, c.t_wall + t * SLOW - time.time()))


async def clip_hero(page, c):
    await c.start()
    await page.reload(wait_until="load")
    await page.wait_for_selector(".hero .picker button", timeout=60000)
    await page.evaluate("__place(1560, 1010)")
    L = 0.6
    await at(c, L)
    c.mark("l06")
    s = sents("l06")
    await at(c, L + s[1] - 0.2)
    await click(page, '.picker button:has-text("RAY")', 0.7)
    await at(c, L + s[1] + 2.0)
    await click(page, '.picker button:has-text("ORE")', 0.6)
    await at(c, L + vdur("l06") + 1.6)
    await c.stop()


async def clip_board(page, c):
    await jump(page, 0)
    await page.evaluate("__place(1500, 760)")
    await c.start()
    L = 0.3
    await at(c, L)
    c.mark("l07")
    s = sents("l07")
    await scroll_to(page, await section_top(page, "#board", 84), 1.4)
    rows = page.locator(".board tbody tr")
    for i, (sym, t) in enumerate([("RAY", s[1]), ("JUP", s[2]), ("ORCA", s[3]), ("MPLX", s[3] + 0.9)]):
        await at(c, L + t - 0.45)
        await move(page, *(await center(page, f'.board tbody tr:has-text("{sym}")')), 0.45)
    L8 = L + vdur("l07") + 0.35
    await at(c, L8 - 0.5)
    await click(page, ".seg button.f-trap", 0.5)
    await at(c, L8)
    c.mark("l08")
    s8 = sents("l08")
    await at(c, L8 + s8[2] - 0.5)
    await move(page, *(await center(page, '.board tbody tr:has-text("Meteora")')), 0.5)
    await at(c, L8 + vdur("l08") + 0.9)
    await c.stop()


async def clip_sheet(page, c):
    await jump(page, await section_top(page, "#board", 84))
    await page.click(".seg button.f-trap")
    await page.wait_for_timeout(600)
    x, y = await center(page, '.board tbody tr:has-text("ORE") .tok')
    await page.evaluate("([x, y]) => __place(x + 220, y + 120)", [x, y])
    await c.start()
    L = 0.3
    await at(c, L)
    c.mark("l09")
    await click(page, '.board tbody tr:has-text("ORE") .tok', 0.5)
    await page.wait_for_selector(".sheet", timeout=10000)
    await at(c, L + 2.4)
    await move(page, *(await center(page, ".sheet-stats")), 0.7)
    await at(c, L + 4.6)
    await move(page, *(await center(page, ".sheet .mini")), 0.6)
    await at(c, L + vdur("l09") + 1.0)
    await c.stop()


async def clip_check(page, c):
    await jump(page, await section_top(page, "#check", 110))
    await page.evaluate("__place(1450, 820)")
    await c.start()
    L = 0.3
    await at(c, L)
    c.mark("l10")
    s = sents("l10")
    await click(page, "#mint", 0.6)
    await at(c, L + s[1] + 0.2)
    await page.fill("#mint", CHECK_MINT)
    await at(c, L + s[1] + 1.6)
    await click(page, '#check button[type="submit"]', 0.5)
    await page.wait_for_selector(".check-card", timeout=60000)
    c.mark("result")
    await hold(0.5)
    await move(page, *(await center(page, ".check-card .sheet-stats")), 0.7)
    await at(c, L + vdur("l10") + 1.0)
    await c.stop()


async def clip_wallet(page, c):
    await jump(page, await section_top(page, "#wallet", 110))
    await page.evaluate("__place(1450, 820)")
    await c.start()
    L = 0.3
    await at(c, L)
    c.mark("l11")
    s = sents("l11")
    await click(page, "#addr", 0.6)
    await at(c, L + s[1] + 0.15)
    await page.fill("#addr", WALLET)
    # "or connect Phantom, Solflare...": open the wallet list while the voice names them
    await at(c, L + s[1] + 1.3)
    await click(page, ".wallet-btn", 0.6)
    await page.wait_for_selector(".wm", timeout=10000)
    await hold(0.7)
    await move(page, *(await center(page, ".wm-row", 0)), 0.5)
    await hold(0.5)
    await move(page, *(await center(page, ".wm-row", 1)), 0.35)
    await at(c, s[2] + L - 0.9)
    await click(page, ".wm-x", 0.45)
    # "Ballast reads your balances from Solana mainnet and scores what you hold"
    await at(c, L + s[2] - 0.1)
    await page.wait_for_selector(".wm-overlay", state="detached", timeout=10000)
    await click(page, '#wallet button[type="submit"]', 0.45)
    try:
        await page.wait_for_selector(".bag-list li", timeout=12000)
    except Exception:
        log("wallet: submit fallback")
        await page.evaluate("document.querySelector('#wallet form').requestSubmit()")
        await page.wait_for_selector(".bag-list li", timeout=60000)
    c.mark("result")
    await hold(0.6)
    await move(page, *(await center(page, ".bag-list li", 0)), 0.6)
    await at(c, L + vdur("l11") + 1.0)
    await c.stop()


async def clip_backtest(page, c):
    await jump(page, await section_top(page, "#backtest", 100))
    await page.evaluate("__place(1500, 900)")
    await c.start()
    L = 0.3
    await at(c, L)
    c.mark("l12")
    s = sents("l12")
    await at(c, L + s[1])
    await move(page, *(await center(page, ".bt-pair")), 0.8)
    await at(c, L + s[1] + 4.2)
    await move(page, *(await center(page, ".bt-chart .bars")), 0.8)
    await at(c, L + s[2] - 0.2)
    await scroll_to(page, await section_top(page, "#backtest .caveat", 300), 1.2)
    await at(c, L + vdur("l12") + 1.0)
    await c.stop()


async def clip_proof(page, c):
    await jump(page, await section_top(page, ".proof", 220))
    await page.evaluate("__place(1450, 900)")
    await c.start()
    L = 0.3
    await at(c, L)
    c.mark("l13")
    s = sents("l13")
    await at(c, L + s[1] - 0.7)
    await click(page, ".proof-actions .btn.primary", 0.6)
    await page.wait_for_selector(".proof-result .pos, .proof-result .neg", timeout=60000)
    c.mark("result")
    await hold(0.3)
    await move(page, *(await center(page, ".proof-result")), 0.6)
    await at(c, L + vdur("l13") + 1.2)
    await c.stop()


async def clip_theme(page, c):
    await jump(page, 0)
    await page.evaluate("__place(1300, 560)")
    await c.start()
    L = 0.3
    await at(c, L)
    c.mark("l14")
    await click(page, ".theme-toggle", 0.5)
    await at(c, L + 1.3)
    await click(page, ".lp-btn", 0.5)
    await page.wait_for_selector(".lp-pop", timeout=10000)
    await hold(0.35)
    for ch in "Espa":
        await page.keyboard.type(ch)
        await hold(0.08)
    await hold(0.35)
    c.mark("pick")
    await page.keyboard.press("Enter")
    await hold(2.2)
    await c.stop()


CLIPS = {"hero": clip_hero, "board": clip_board, "sheet": clip_sheet, "check": clip_check, "wallet": clip_wallet,
         "backtest": clip_backtest, "proof": clip_proof, "theme": clip_theme}


async def main():
    names = [a for a in sys.argv[1:] if a in CLIPS] or list(CLIPS)
    async with async_playwright() as p:
        browser = await p.chromium.launch(args=["--force-color-profile=srgb", "--hide-scrollbars", "--disable-features=Translate"])
        ctx = await browser.new_context(viewport={"width": W, "height": H}, device_scale_factor=1, color_scheme="dark",
                                        locale="en-US", timezone_id="UTC")
        await ctx.route("**/api/snapshot*", lambda route: route.abort())
        # This machine's IP is Indonesian, so /api/locale would open the site in Indonesian. Record what a
        # visitor from the US sees.
        await ctx.route("**/api/locale*", lambda route: route.fulfill(status=200, content_type="application/json", body='{"country":"US"}'))
        await ctx.add_init_script(INIT)
        # warm the edge caches the clips depend on
        warm = await ctx.new_page()
        log("warm: goto")
        await warm.goto(BASE, wait_until="load")
        log("warm: loaded")
        await warm.wait_for_selector(".board tbody tr", timeout=60000)
        log("warm: board ready")
        for u in (f"{BASE}api/check?mint={CHECK_MINT}", f"{BASE}api/wallet?owner={WALLET}"):
            st = await warm.evaluate("u => fetch(u).then(r => r.status)", u)
            log(f"warm: {u.split('/api/')[1][:40]} -> {st}")
        await warm.close()
        for name in names:
            page = await ctx.new_page()
            errors = []
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.on("console", lambda m: m.type == "error" and errors.append(m.text))
            log(f"{name}: goto")
            await page.goto(BASE, wait_until="load")
            await page.evaluate("() => localStorage.clear()")
            await page.reload(wait_until="load")
            await page.wait_for_selector(".board tbody tr", timeout=60000)
            log(f"{name}: ready, recording")
            await page.wait_for_timeout(1200)
            cdp = await ctx.new_cdp_session(page)
            await cdp.send("Animation.enable")
            await cdp.send("Animation.setPlaybackRate", {"playbackRate": 1 / SLOW})
            c = Clip(page, cdp, name)
            await CLIPS[name](page, c)
            noise = [e for e in errors if "api/snapshot" not in e and "ERR_FAILED" not in e]
            if noise:
                print(f"  console errors in {name}: {noise[:3]}")
            await page.close()
        await browser.close()


asyncio.run(main())
