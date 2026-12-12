"""Voice-over for the Ballast walkthrough: one file per line of video/script.json.

Writes video/assets/vo/<id>.mp3 (edge-tts), <id>.wav (48 kHz mono, silence trimmed to 40 ms),
<id>.words.json (sentence timings in seconds, relative to the trimmed wav) and vo-manifest.json with durations.
Re-run after editing script.json; unchanged lines are reused.

Usage: python video/tools/vo.py [--force]
"""
import asyncio, json, subprocess, sys, hashlib
from pathlib import Path

import edge_tts
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "assets" / "vo"
SR = 48000


async def synth(text, voice, rate, mp3, tries=4):
    """edge-tts sometimes drops a request (NoAudioReceived); retry with a growing pause."""
    for k in range(tries):
        try:
            return await synth_once(text, voice, rate, mp3)
        except Exception as e:  # noqa: BLE001 - any service hiccup gets the same retry
            if k == tries - 1:
                raise
            print(f"  retry {k + 1} after {type(e).__name__}", flush=True)
            await asyncio.sleep(5 * (k + 1))


async def synth_once(text, voice, rate, mp3):
    words = []
    kw = dict(rate=rate)
    # WordBoundary makes the service drop some lines for the multilingual voices (NoAudioReceived),
    # so captions are timed per sentence.
    com = edge_tts.Communicate(text, voice, boundary="SentenceBoundary", **kw)
    with open(mp3, "wb") as f:
        async for chunk in com.stream():
            if chunk["type"] == "audio":
                f.write(chunk["data"])
            elif chunk["type"] in ("WordBoundary", "SentenceBoundary"):
                words.append({"w": chunk["text"], "t": chunk["offset"] / 1e7, "d": chunk["duration"] / 1e7})
    return words


def decode(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"],
                         check=True, capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


def trim(x, pad=0.04, floor_db=-45):
    env = np.convolve(np.abs(x), np.ones(480) / 480, mode="same")
    thr = env.max() * 10 ** (floor_db / 20)
    idx = np.where(env > thr)[0]
    a = max(0, idx[0] - int(pad * SR))
    b = min(len(x), idx[-1] + int(pad * SR))
    return x[a:b], a / SR


def write_wav(path, x):
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-",
                    "-c:a", "pcm_s24le", str(path)], input=x.astype(np.float32).tobytes(), check=True)


async def main():
    force = "--force" in sys.argv
    spec = json.loads((ROOT / "script.json").read_text(encoding="utf-8"))
    OUT.mkdir(parents=True, exist_ok=True)
    manifest = {"voice": spec["voice"], "rate": spec["rate"], "lines": []}
    for line in spec["lines"]:
        lid, text = line["id"], line["text"]
        key = hashlib.sha1(f'{spec["voice"]}|{spec["rate"]}|{text}'.encode()).hexdigest()[:12]
        mp3, wav, wj = OUT / f"{lid}.mp3", OUT / f"{lid}.wav", OUT / f"{lid}.words.json"
        meta = json.loads(wj.read_text(encoding="utf-8")) if wj.exists() else {}
        if force or meta.get("key") != key or not wav.exists():
            words = await synth(text, spec["voice"], spec["rate"], mp3)
            x, lead = trim(decode(mp3))
            write_wav(wav, x)
            for w in words:
                w["t"] = round(w["t"] - lead, 3)
                w["d"] = round(w["d"], 3)
            meta = {"key": key, "text": text, "duration": round(len(x) / SR, 3), "words": words}
            wj.write_text(json.dumps(meta, indent=1), encoding="utf-8")
            print(f"{lid}: {meta['duration']:.2f}s  {len(words)} words  (new)")
        else:
            print(f"{lid}: {meta['duration']:.2f}s  (cached)")
        manifest["lines"].append({"id": lid, "scene": line["scene"], "duration": meta["duration"], "caption": line["caption"]})
    total = sum(l["duration"] for l in manifest["lines"])
    manifest["speech_total"] = round(total, 2)
    (OUT / "vo-manifest.json").write_text(json.dumps(manifest, indent=1), encoding="utf-8")
    print(f"speech total {total:.1f}s")


asyncio.run(main())
