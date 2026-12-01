#!/usr/bin/env python3
"""Find flicker in rendered frames: pixels that go bright-dark-bright-dark (or the reverse) over four frames in a row.
Motion moves an edge across a pixel once; z-fighting, a strobing prop (a fan turning ~1 blade step a frame), an
alternating shake or a layer the ink covers on some frames and not others flips it back and forth.

From a video folder:  $PY $K/flicker.py [frames dir=frames] [--min 60] [--scale 0.5]
Prints the spans (frames and seconds), how many pixels flipped at worst and where on the 1080x1920 frame (a 3x4 grid
cell), then the total. Look at the worst spans as crops of consecutive frames before deciding the cause."""
import argparse, glob, os
import numpy as np
from PIL import Image

ap = argparse.ArgumentParser()
ap.add_argument("dir", nargs="?", default="frames")
ap.add_argument("--min", type=int, default=60, help="flipping pixels (at --scale) for a frame to count")
ap.add_argument("--scale", type=float, default=0.5)
ap.add_argument("--th", type=int, default=30, help="grey-level step that counts as a flip")
a = ap.parse_args()
fs = sorted(glob.glob(os.path.join(a.dir, "f*.jpg")) + glob.glob(os.path.join(a.dir, "f*.png")))
if len(fs) < 4: raise SystemExit("need at least 4 frames in " + a.dir)
num = lambda p: int(os.path.basename(p)[1:].split(".")[0])
def load(p):
    im = Image.open(p).convert("L")
    return np.asarray(im.resize((int(im.width * a.scale), int(im.height * a.scale))), dtype=np.int16)
win = [load(p) for p in fs[:4]]
hits = []
for i in range(3, len(fs)):
    if i > 3: win = win[1:] + [load(fs[i])]
    d1, d2, d3 = win[1] - win[0], win[2] - win[1], win[3] - win[2]
    m = (np.abs(d1) > a.th) & (np.abs(d2) > a.th) & (np.abs(d3) > a.th) & (np.sign(d1) != np.sign(d2)) & (np.sign(d2) != np.sign(d3))
    n = int(m.sum())
    if n >= a.min:
        ys, xs = np.nonzero(m); h, w = m.shape
        cell = f"{'top mid bottom low'.split()[min(3, int(np.median(ys) / h * 4))]}-{'left centre right'.split()[min(2, int(np.median(xs) / w * 3))]}"
        hits.append((num(fs[i - 2]), n, cell))
runs = []
for f, n, cell in hits:
    if runs and f - runs[-1][1] <= 4: r = runs[-1]; r[1] = f; r[2] += 1; r[3], r[4] = (n, cell) if n > r[3] else (r[3], r[4])
    else: runs.append([f, f, 1, n, cell])
for f0, f1, k, n, cell in runs:
    print(f"{f0:6d}-{f1:<6d} {f0 / 30:7.2f}-{f1 / 30:<7.2f}s  frames {k:3d}  worst {n:5d} px  at {cell}")
print("flicker spans:", len(runs), f"({len(fs)} frames, threshold {a.min} px at scale {a.scale})")
