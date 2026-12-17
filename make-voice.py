#!/usr/bin/env python3
"""Records every line the kids' games say into kids-voice.bin.

Needs: pip install kokoro-onnx soundfile, ffmpeg, and kokoro-v1.0.onnx + voices-v1.0.bin from
https://github.com/thewh1teagle/kokoro-onnx/releases (open-source Kokoro voice, Apache 2.0).
Usage: python3 make-voice.py lines.json model-folder [--all]   (only new lines are recorded unless --all)
lines.json is the output of LW._lines() in the browser console of a kids' game.
File layout: 4 bytes header length, JSON {line: [offset, size]}, then one small MP3 per line."""
import json, re, struct, subprocess, sys, os
import numpy as np
from kokoro_onnx import Kokoro
VOICE, SPEED = "bf_emma", 0.88
NAMES = dict(A="ay", B="bee", C="see", D="dee", E="ee", F="eff", G="jee", H="aitch", I="eye", K="kay", L="ell", M="em", N="en",
             O="oh", P="pee", R="are", S="ess", T="tee", U="you", V="vee", W="double you", Z="zed")
def spoken(t):
    """spell letter names out so A is not read as 'uh'"""
    t = re.sub(r"^Find the letter ([A-Z])\. ([A-Z]) is", lambda m: f"Find the letter {NAMES[m[1]]}. {NAMES[m[2]].capitalize()} is", t)
    t = re.sub(r"^([A-Z]) is for", lambda m: f"{NAMES[m[1]].capitalize()} is for", t)
    t = re.sub(r"starts with ([A-Z])\.$", lambda m: f"starts with {NAMES[m[1]]}.", t)
    return t[0].upper() + t[1:]
def trim(a, sr):
    h = sr // 100  # cut the faint breath the voice leaves after the last word
    e = np.sqrt(np.add.reduceat(a * a, np.arange(0, len(a), h)) / h); q = np.where(e > .018)[0]
    a = a[max(0, q[0] * h - int(.04 * sr)): (q[-1] + 1) * h + int(.04 * sr)]
    rms = np.sqrt(np.mean(a[np.abs(a) > .02] ** 2))
    a = np.clip(a * min(.16 / rms, .97 / np.abs(a).max()), -1, 1)
    n = int(.015 * sr); a[:n] *= np.linspace(0, 1, n); a[-n:] *= np.linspace(1, 0, n)
    return a
def main(lines, models):
    k = Kokoro(os.path.join(models, "kokoro-v1.0.onnx"), os.path.join(models, "voices-v1.0.bin"))
    index, blob, secs, old = {}, b"", 0, {}
    if os.path.exists("kids-voice.bin") and "--all" not in sys.argv:  # keep clips that exist, record only new lines
        b = open("kids-voice.bin", "rb").read(); n = struct.unpack("<I", b[:4])[0]
        old = {t: b[4 + n + o:4 + n + o + z] for t, (o, z) in json.loads(b[4:4 + n]).items()}
    for i, t in enumerate(json.load(open(lines, encoding="utf-8"))):
        if t in old:
            index[t] = [len(blob), len(old[t])]; blob += old[t]; continue
        a, sr = k.create(spoken(t), voice=VOICE, speed=SPEED, lang="en-gb")
        a = trim(a, sr); secs += len(a) / sr
        mp3 = subprocess.run(["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(sr), "-ac", "1", "-i", "-", "-b:a", "40k", "-write_xing", "0", "-map_metadata", "-1", "-f", "mp3", "-"],
                             input=a.astype("<f4").tobytes(), capture_output=True, check=True).stdout
        index[t] = [len(blob), len(mp3)]; blob += mp3
        if i % 100 == 0: print(i, flush=True)
    h = json.dumps(index, ensure_ascii=False, separators=(",", ":")).encode()
    open("kids-voice.bin", "wb").write(struct.pack("<I", len(h)) + h + blob)
    print(len(index), "lines", round(secs), "seconds", len(h) + len(blob), "bytes")
if __name__ == "__main__": main(sys.argv[1], sys.argv[2])
