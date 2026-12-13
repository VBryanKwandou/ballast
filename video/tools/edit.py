"""Assemble the Ballast walkthrough video from title cards, recorded clips, voice-over and music.

Inputs
  video/script.json                     voice lines and on-screen captions
  video/assets/vo/<id>.wav, .words.json voice-over (tools/vo.py), sentence timings
  video/build/rec/<clip>/               screen recordings of the live site (tools/record.py)
  video/cards/cards.html                title cards, rendered frame by frame (deterministic, no screen capture)
  video/assets/music/mixkit-568.mp3     "Focus on Yourself" by Eugenio Mininni, Mixkit free licence (not in git)

Output
  video/out/ballast-walkthrough.mp4     1920x1080, 30 fps, H.264 High + AAC 48 kHz, -14 LUFS integrated, -1 dBTP
  video/out/ballast-walkthrough.srt     captions
  video/out/timeline.json               scene and line times (used for the README chapter list)
  video/out/poster.jpg                  poster frame

Usage: python video/tools/edit.py
"""
import json, math, re, shutil, subprocess
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BUILD = ROOT / "build" / "edit"
OUT = ROOT / "out"
FPS = 30
W, H = 1920, 1080
X = 0.4                      # crossfade between scenes, seconds
FX, FY, FW, FH = 160, 30, 1600, 900   # where the recorded site sits on the canvas
BG = "0x07151b"
MUSIC = ROOT / "assets" / "music" / "mixkit-568.mp3"
DROP = 84.216                # first drop in the track; it lands on the product reveal (scene "hero")
DUCK_DB = 11.0               # music sits this much lower while the voice speaks
MUSIC_REL = -5.0             # music level between lines, relative to the voice (LU)
LEAD, GAP = 0.35, 0.35       # clip scenes: silence before the first line, minimum pause between lines

SCRIPT = json.loads((ROOT / "script.json").read_text(encoding="utf-8"))
CAP = {l["id"]: l["caption"] for l in SCRIPT["lines"]}
VO = {l["id"]: json.loads((ROOT / "assets" / "vo" / f"{l['id']}.words.json").read_text(encoding="utf-8")) for l in SCRIPT["lines"]}

# Card scenes: (line, start) with start=None meaning "after the previous line plus gap".
# Clip scenes: (line, mark, offset): the line starts when the recording reaches that mark.
SCENES = [
    dict(id="hook", card=True, lines=[("l01", 0.55), ("l02", None)], gap=0.45, tail=0.9),
    dict(id="problem", card=True, lines=[("l03", 0.45), ("l04", None)], gap=0.6, tail=1.0),
    dict(id="formula", card=True, lines=[("l05", 0.45)], tail=1.1),
    dict(id="hero", clip="hero", lines=[("l06", "l06", 0.0)], label="The board"),
    dict(id="board", clip="board", lines=[("l07", "l07", 0.0), ("l08", "l08", 0.0)], label="Sorted by net yield"),
    dict(id="sheet", clip="sheet", lines=[("l09", "l09", 0.0)], label="Token sheet"),
    dict(id="check", clip="check", lines=[("l10", "l10", 0.0)], label="Any Solana mint"),
    dict(id="wallet", clip="wallet", lines=[("l11", "l11", 0.0)], label="Any wallet"),
    dict(id="backtest", clip="backtest", lines=[("l12", "l12", 0.0)], label="Backtest"),
    dict(id="proof", clip="proof", lines=[("l13", "l13", 0.0)], label="Proof on Solana devnet"),
    dict(id="theme", clip="theme", lines=[("l14", "l14", 0.0)], label="Theme and language"),
    dict(id="end", card=True, lines=[("l15", 0.5)], tail=3.0),
]


def run(cmd, **kw):
    r = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace", **kw)
    if r.returncode:
        raise RuntimeError(f"{cmd[0]} failed:\n{r.stderr[-3000:]}")
    return r


def dur(lid):
    return VO[lid]["duration"]


def sent(lid, i):
    return max(0.0, VO[lid]["words"][i]["t"])


def word_at(lid, i, needle):
    """Rough time of a phrase inside sentence i: proportional to its character offset."""
    w = VO[lid]["words"][i]
    text = w["w"]
    k = text.find(needle)
    return max(0.0, w["t"]) + (k / max(1, len(text))) * w["d"] if k >= 0 else max(0.0, w["t"])


# ---- timing ------------------------------------------------------------------------------------
def plan_card(sc):
    t, placed = 0.0, []
    for lid, at in sc["lines"]:
        start = at if at is not None else t + sc.get("gap", 0.5)
        placed.append((lid, round(start, 3)))
        t = start + dur(lid)
    sc["placed"] = placed
    sc["dur"] = round(t + sc["tail"], 3)
    p = dict(placed)
    if sc["id"] == "hook":
        sc["cues"] = {"num": p["l01"], "paper": p["l02"], "kept": p["l02"] + sent("l02", 1)}
    elif sc["id"] == "problem":
        minted = p["l03"] + sent("l03", 1)
        sc["cues"] = {"paid": p["l03"] + 0.3, "minted": minted, "gap": minted + 1.6, "leak": p["l04"],
                      "leak2": p["l04"] + sent("l04", 1), "side": p["l04"] + sent("l04", 2)}
    elif sc["id"] == "formula":
        b = p["l05"]
        sc["cues"] = {"brand": b, "t1": b + word_at("l05", 1, "pays its"), "t2": b + word_at("l05", 1, "subtracts"),
                      "t3": b + word_at("l05", 1, "divides"), "res": b + sent("l05", 2)}
    elif sc["id"] == "end":
        b = p["l15"]
        sc["cues"] = {"line": b, "brand": b + sent("l15", 1), "url": b + sent("l15", 2), "out": sc["dur"]}


def plan_clip(sc):
    meta = json.loads((ROOT / "build" / "rec" / sc["clip"] / "frames.json").read_text(encoding="utf-8"))
    marks = dict((m[0], m[1]) for m in meta["marks"])
    holds, shift, end, placed = [], 0.0, None, []
    for lid, mark, off in sc["lines"]:
        src = marks[mark] + off
        out = src + shift
        need = LEAD if end is None else end + GAP
        if out < need:
            holds.append((src, need - out))   # freeze the frame just before the action until the voice gets there
            shift += need - out
            out = need
        placed.append((lid, round(out, 3)))
        end = out + dur(lid)
    clip_out = meta["duration"] + shift
    sc.update(meta=meta, holds=holds, placed=placed)
    sc["dur"] = round(min(max(clip_out, end + 0.8), end + 2.4), 3)


def src_time(sc, tau):
    acc = 0.0
    for s, h in sc["holds"]:
        if tau < s + acc:
            return tau - acc
        if tau < s + acc + h:
            return s
        acc += h
    return min(tau - acc, sc["meta"]["duration"])


# ---- overlays rendered in the browser (same fonts as the site) --------------------------------
OVERLAY_HTML = """<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@500&display=swap" rel="stylesheet">
<style>
html,body{margin:0;width:1920px;height:1080px;background:transparent;overflow:hidden}
#mask{position:absolute;left:%dpx;top:%dpx;width:%dpx;height:%dpx;border-radius:18px;box-shadow:0 0 0 2400px #07151b;outline:1.5px solid #26505e;outline-offset:0}
#cap{position:absolute;left:0;right:0;top:%dpx;height:%dpx;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;font-family:Inter,system-ui,sans-serif;-webkit-font-smoothing:antialiased}
#cap .k{font-family:"JetBrains Mono",monospace;font-size:16px;letter-spacing:.16em;text-transform:uppercase;color:#e0aa45;margin-bottom:8px}
#cap .t{font-size:31px;font-weight:500;line-height:1.3;color:#e7f0ee;max-width:1560px}
</style></head><body><div id="mask" hidden></div><div id="cap" hidden><div class="k"></div><div class="t"></div></div></body></html>""" % (
    FX, FY, FW, FH, FY + FH, H - FY - FH)


def render_overlays(page, captions):
    d = BUILD / "overlay"
    d.mkdir(parents=True, exist_ok=True)
    page.set_content(OVERLAY_HTML, wait_until="networkidle")
    page.evaluate("document.fonts.ready")
    page.evaluate("() => { mask.hidden = false; cap.hidden = true; }")
    page.screenshot(path=str(d / "mask.png"), omit_background=True)
    for key, (kicker, text) in captions.items():
        page.evaluate("([k, t]) => { mask.hidden = true; cap.hidden = false; cap.querySelector('.k').textContent = k;"
                      " cap.querySelector('.k').style.display = k ? '' : 'none'; cap.querySelector('.t').textContent = t; }",
                      [kicker, text])
        page.screenshot(path=str(d / f"cap-{key}.png"), omit_background=True)


def render_card(page, sc):
    d = BUILD / "cards" / sc["id"]
    if d.exists():
        shutil.rmtree(d)
    d.mkdir(parents=True)
    n = int(round(sc["dur"] * FPS))
    for i in range(n):
        page.evaluate("([s, t, c]) => render(s, t, c)", [sc["id"], i / FPS, sc["cues"]])
        page.screenshot(path=str(d / f"f{i + 1:05d}.jpg"), type="jpeg", quality=95)
    out = BUILD / f"{sc['id']}.mp4"
    run(["ffmpeg", "-v", "error", "-y", "-framerate", str(FPS), "-i", str(d / "f%05d.jpg"), "-c:v", "libx264", "-preset", "medium",
         "-crf", "14", "-pix_fmt", "yuv420p", "-r", str(FPS), str(out)])
    return out


def build_clip(sc):
    meta = sc["meta"]
    rec = ROOT / "build" / "rec" / sc["clip"]
    frames = meta["frames"]
    times = [f[0] for f in frames]
    n = int(round(sc["dur"] * FPS))
    lst = BUILD / f"{sc['id']}.ffconcat"
    lines, j = ["ffconcat version 1.0"], 0
    for i in range(n):
        s = src_time(sc, i / FPS)
        while j + 1 < len(times) and times[j + 1] <= s:
            j += 1
        while j > 0 and times[j] > s:
            j -= 1
        lines.append(f"file '{(rec / frames[j][1]).as_posix()}'")
        lines.append(f"duration {1 / FPS:.6f}")
    lines.append(f"file '{(rec / frames[j][1]).as_posix()}'")
    lst.write_text("\n".join(lines) + "\n", encoding="utf-8")
    ov = BUILD / "overlay"
    args = ["ffmpeg", "-v", "error", "-y", "-safe", "0", "-f", "concat", "-i", str(lst),
            "-loop", "1", "-framerate", str(FPS), "-t", f"{sc['dur']:.3f}", "-i", str(ov / "mask.png")]
    fc = [f"[0:v]fps={FPS},scale={FW}:{FH}:flags=lanczos,pad={W}:{H}:{FX}:{FY}:color={BG},format=rgba[b]", "[b][1:v]overlay=0:0[v0]"]
    last = "v0"
    for k, (lid, start) in enumerate(sc["placed"]):
        a, b = start, min(sc["dur"], start + dur(lid) + 0.25)
        args += ["-loop", "1", "-framerate", str(FPS), "-t", f"{sc['dur']:.3f}", "-i", str(ov / f"cap-{lid}.png")]
        idx = k + 2
        fc.append(f"[{idx}:v]format=rgba,fade=t=in:st={a:.3f}:d=0.2:alpha=1,fade=t=out:st={b - 0.2:.3f}:d=0.2:alpha=1[c{k}]")
        fc.append(f"[{last}][c{k}]overlay=0:0[v{k + 1}]")
        last = f"v{k + 1}"
    fc.append(f"[{last}]format=yuv420p[out]")
    out = BUILD / f"{sc['id']}.mp4"
    run(args + ["-filter_complex", ";".join(fc), "-map", "[out]", "-t", f"{sc['dur']:.3f}", "-r", str(FPS),
                "-c:v", "libx264", "-preset", "medium", "-crf", "14", str(out)])
    return out


# ---- audio -------------------------------------------------------------------------------------
def loudness(path, extra=None):
    r = run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(path)] + (extra or []) + ["-af", "loudnorm=print_format=json", "-f", "null", "-"])
    js = r.stderr[r.stderr.rfind("{"): r.stderr.rfind("}") + 1]
    return json.loads(js)


def build_audio(total, cues):
    """cues: [(line id, absolute start)]. Returns a 48 kHz stereo wav, loudness-normalised."""
    vo_in, vo_f = [], []
    for k, (lid, t) in enumerate(cues):
        vo_in += ["-i", str(ROOT / "assets" / "vo" / f"{lid}.wav")]
        ms = int(round(t * 1000))
        vo_f.append(f"[{k}:a]aresample=48000,adelay={ms}:all=1[a{k}]")
    n = len(cues)
    vo_wav = BUILD / "vo.wav"
    run(["ffmpeg", "-v", "error", "-y"] + vo_in + ["-filter_complex",
        ";".join(vo_f) + ";" + "".join(f"[a{k}]" for k in range(n)) + f"amix=inputs={n}:normalize=0:dropout_transition=0,apad=whole_dur={total:.3f},atrim=0:{total:.3f}[o]",
        "-map", "[o]", "-ac", "1", "-ar", "48000", "-c:a", "pcm_s24le", str(vo_wav)])
    vo_l = float(loudness(vo_wav)["input_i"])
    off = max(0.0, DROP - next(s["start"] for s in PLAN if s["id"] == "hero"))
    mus_l = float(loudness(MUSIC, ["-ss", f"{off:.3f}", "-t", f"{total:.3f}"])["input_i"])
    gain = (vo_l + MUSIC_REL) - mus_l
    # ducking envelope: merge lines closer than 1 s, ramp 0.25 s down before speech and 0.6 s back up after it
    spans = []
    for lid, t in cues:
        a, b = t, t + dur(lid)
        if spans and a - spans[-1][1] < 1.0:
            spans[-1][1] = b
        else:
            spans.append([a, b])
    g = 10 ** (-DUCK_DB / 20)
    terms = [f"clip((t-{a - 0.25:.3f})/0.25,0,1)*clip(({b + 0.6:.3f}-t)/0.6,0,1)" for a, b in spans]
    env = terms[0]
    for tm in terms[1:]:
        env = f"max({env},{tm})"
    vol = f"1-{1 - g:.4f}*({env})"
    mix = BUILD / "mix.wav"
    run(["ffmpeg", "-v", "error", "-y", "-ss", f"{off:.3f}", "-t", f"{total:.3f}", "-i", str(MUSIC), "-i", str(vo_wav), "-filter_complex",
         f"[0:a]aresample=48000,aformat=channel_layouts=stereo,volume={gain:.2f}dB,volume='{vol}':eval=frame,"
         f"afade=t=in:st=0:d=1.2,afade=t=out:st={total - 3.2:.3f}:d=3.2[m];"
         f"[1:a]aformat=channel_layouts=stereo[v];[m][v]amix=inputs=2:normalize=0:duration=first[o]",
         "-map", "[o]", "-ar", "48000", "-c:a", "pcm_s24le", str(mix)])
    m = loudness(mix)
    final = BUILD / "mix-14.wav"
    run(["ffmpeg", "-v", "error", "-y", "-i", str(mix), "-af",
         f"loudnorm=I=-14:TP=-1.0:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:"
         f"measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true,aresample=48000",
         "-ar", "48000", "-c:a", "pcm_s24le", str(final)])
    return final, {"music_offset": round(off, 3), "music_gain_db": round(gain, 2), "vo_lufs": vo_l, "duck_db": DUCK_DB}


def srt_time(t):
    ms = int(round(t * 1000))
    return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"


PLAN = []


def main():
    BUILD.mkdir(parents=True, exist_ok=True)
    OUT.mkdir(parents=True, exist_ok=True)
    for sc in SCENES:
        (plan_card if sc.get("card") else plan_clip)(sc)
    t = 0.0
    for k, sc in enumerate(SCENES):
        sc["start"] = round(t, 3)
        t += sc["dur"] - (X if k < len(SCENES) - 1 else 0)
    total = round(t, 3)
    PLAN.extend(SCENES)
    cues = [(lid, round(sc["start"] + s, 3)) for sc in SCENES for lid, s in sc["placed"]]
    print(f"total {total:.2f}s  ({len(SCENES)} scenes)")
    for sc in SCENES:
        print(f"  {sc['start']:7.2f}  {sc['id']:9s} {sc['dur']:6.2f}s  lines {sc['placed']}  holds {[(round(a, 2), round(b, 2)) for a, b in sc.get('holds', [])]}")

    captions = {}
    for sc in SCENES:
        if sc.get("card"):
            continue
        for k, (lid, _) in enumerate(sc["placed"]):
            captions[lid] = (sc.get("label", "") if k == 0 else "", CAP[lid])
    with sync_playwright() as p:
        browser = p.chromium.launch(args=["--force-color-profile=srgb", "--hide-scrollbars"])
        page = browser.new_page(viewport={"width": W, "height": H}, device_scale_factor=1)
        render_overlays(page, captions)
        page.goto((ROOT / "cards" / "cards.html").as_uri(), wait_until="networkidle")
        page.evaluate("document.fonts.ready")
        parts = {}
        for sc in SCENES:
            if sc.get("card"):
                parts[sc["id"]] = render_card(page, sc)
                print(f"  card {sc['id']} done", flush=True)
        browser.close()
    for sc in SCENES:
        if not sc.get("card"):
            parts[sc["id"]] = build_clip(sc)
            print(f"  clip {sc['id']} done", flush=True)

    # video: chain of crossfades
    args, fc, last, acc = ["ffmpeg", "-v", "error", "-y"], [], "n0", 0.0
    for k, sc in enumerate(SCENES):
        args += ["-i", str(parts[sc["id"]])]
        fc.append(f"[{k}:v]fps={FPS},settb=AVTB,setsar=1,format=yuv420p[n{k}]")
    for k in range(1, len(SCENES)):
        acc += SCENES[k - 1]["dur"] - X
        fc.append(f"[{last}][n{k}]xfade=transition=fade:duration={X}:offset={acc:.3f}[x{k}]")
        last = f"x{k}"
    video = BUILD / "video.mp4"
    run(args + ["-filter_complex", ";".join(fc), "-map", f"[{last}]", "-c:v", "libx264", "-preset", "medium", "-crf", "12",
                "-pix_fmt", "yuv420p", "-r", str(FPS), str(video)])
    audio, amix = build_audio(total, cues)

    final = OUT / "ballast-walkthrough.mp4"
    run(["ffmpeg", "-v", "error", "-y", "-i", str(video), "-i", str(audio), "-map", "0:v", "-map", "1:a",
         "-c:v", "libx264", "-preset", "slow", "-crf", "19", "-profile:v", "high", "-pix_fmt", "yuv420p", "-r", str(FPS),
         "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-movflags", "+faststart", "-t", f"{total:.3f}",
         "-metadata", "title=Ballast: a buyback is not a yield", str(final)])

    srt = []
    for i, (lid, t0) in enumerate(cues, 1):
        srt += [str(i), f"{srt_time(t0)} --> {srt_time(t0 + dur(lid) + 0.2)}", CAP[lid], ""]
    (OUT / "ballast-walkthrough.srt").write_text("\n".join(srt), encoding="utf-8")
    tl = {"total": total, "audio": amix,
          "scenes": [{"id": s["id"], "start": s["start"], "dur": s["dur"], "lines": s["placed"]} for s in SCENES],
          "lines": [{"id": lid, "start": t0, "end": round(t0 + dur(lid), 3), "caption": CAP[lid]} for lid, t0 in cues]}
    (OUT / "timeline.json").write_text(json.dumps(tl, indent=1), encoding="utf-8")
    hero = next(s for s in SCENES if s["id"] == "board")
    run(["ffmpeg", "-v", "error", "-y", "-ss", f"{hero['start'] + 3.0:.2f}", "-i", str(final), "-frames:v", "1", "-q:v", "2", str(OUT / "poster.jpg")])
    print(f"wrote {final} ({final.stat().st_size / 1e6:.1f} MB, {total:.1f}s)")


if __name__ == "__main__":
    main()
