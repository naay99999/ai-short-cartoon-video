"""Synthesized music bed + SFX stems for the sugar-gate short -> music.wav, sfx.wav (mix with kit/tools/mix.py).

Rewrite the cue table (MUSIC_END and the place(sfx, ...) lines) for each story; keep the synths.
Times are frames/30 from web/story.js. Length comes from work/phrases.json (the voice), else 592 frames.
"""
import json, os
import numpy as np, subprocess, wave

SR = 48000
DUR = (json.load(open("work/phrases.json"))["frames30"] if os.path.exists("work/phrases.json") else 592) / 30
N = int(DUR * SR)
rng = np.random.default_rng(7)
t_all = np.arange(N) / SR

def env(n, a=0.005, r=0.2, sus=None):
    t = np.arange(n) / SR
    e = np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / r)
    return e

def lp(x, k):  # one-pole low-pass, k in (0,1)
    y = np.empty_like(x); acc = 0.0
    for i in range(len(x)): acc += k * (x[i] - acc); y[i] = acc
    return y

def lp_fast(x, cutoff):
    # FFT brick-ish low-pass (fast, fine for beds)
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 / (1 + (f / cutoff) ** 4); return np.fft.irfft(X, len(x)).astype(np.float32)

def hp_fast(x, cutoff):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 - 1 / (1 + (f / cutoff) ** 4); return np.fft.irfft(X, len(x)).astype(np.float32)

def place(buf, sig, t0, gain=1.0):
    i = int(t0 * SR); j = min(N, i + len(sig))
    if i < N and j > i: buf[i:j] += sig[: j - i] * gain

midi = lambda m: 440 * 2 ** ((m - 69) / 12)

# ---------------- music ----------------
music = np.zeros(N, np.float32)
BPM = 112; beat = 60 / BPM
prog = [(48, [60, 64, 67]), (45, [57, 60, 64]), (41, [53, 57, 60]), (43, [55, 59, 62])]  # C Am F G (sly 60s bounce)
def pluck(f, dur=0.35, bright=0.5):
    n = int(dur * SR); t = np.arange(n) / SR
    s = sum((bright ** k) * np.sin(2 * np.pi * f * (k + 1) * t) / (k + 1) for k in range(6))
    return (s * env(n, 0.003, dur * 0.35)).astype(np.float32)
def brass(fs, dur):
    n = int(dur * SR); t = np.arange(n) / SR; s = np.zeros(n)
    for f in fs:
        ph = 2 * np.pi * f * t + 0.003 * np.sin(2 * np.pi * 5 * t)
        s += sum(np.sin((k + 1) * ph) / (k + 1) ** 1.3 for k in range(8))
    a = np.minimum(1, t / 0.08) * np.minimum(1, (dur - t) / 0.15).clip(0)
    return lp_fast((s * a).astype(np.float32), 1800) / len(fs)
def drum(kind):
    if kind == "kick":
        n = int(0.35 * SR); t = np.arange(n) / SR; f = 50 + 90 * np.exp(-t * 30)
        return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9)).astype(np.float32)
    n = int(0.18 * SR); t = np.arange(n) / SR
    s = rng.standard_normal(n) * np.exp(-t * 28) * 0.6 + np.sin(2 * np.pi * 190 * t) * np.exp(-t * 20) * 0.5
    return hp_fast(s.astype(np.float32), 300)

MUSIC_END = 1486 / 30  # music stops on "เพราะมีคนเถียงแทนให้" (the twist)
QUIET = (1313 / 30, 1404 / 30)  # "gone": pad only, no drums or plucks
bar = 0; tt = 0.0
while tt < MUSIC_END:
    root, ch = prog[bar % 4]
    quiet = QUIET[0] <= tt < QUIET[1]
    place(music, brass([midi(m) for m in ch], beat * 4 * 0.98), tt, 0.10 if not quiet else 0.08)
    for b in range(4):
        tb = tt + b * beat
        if tb >= MUSIC_END: break
        if QUIET[0] <= tb < QUIET[1]: continue
        place(music, drum("kick" if b % 2 == 0 else "snare"), tb, 0.55 if b % 2 == 0 else 0.32)
        place(music, pluck(midi(root - 12), 0.4, 0.4), tb, 0.35)
        place(music, pluck(midi(ch[(b + bar) % 3] + 12), 0.22, 0.6), tb + beat / 2, 0.13)
    if bar % 2 == 1 and not quiet:  # little fanfare figure
        for k, m in enumerate([ch[0] + 12, ch[1] + 12, ch[2] + 12]):
            place(music, brass([midi(m)], beat * 0.45), tt + 2 * beat + k * beat * 0.5, 0.07)
    bar += 1; tt += beat * 4
# fade the bed at the stop
i0 = int((MUSIC_END - 0.08) * SR); music[i0:] *= np.linspace(1, 0, N - i0) ** 8
# low drone from the sting to the end
dn = int((DUR - MUSIC_END) * SR); td = np.arange(dn) / SR
drone = (np.sin(2 * np.pi * 55 * td) + 0.5 * np.sin(2 * np.pi * 82.4 * td) + 0.3 * np.sin(2 * np.pi * 110.3 * td)) * np.minimum(1, td / 1.2)
drone = lp_fast(drone.astype(np.float32), 600)
place(music, drone, MUSIC_END, 0.09)

# ---------------- sfx ----------------
sfx = np.zeros(N, np.float32)
def noise(d): return rng.standard_normal(int(d * SR)).astype(np.float32)
def thunk(f0=90, d=0.3):
    n = int(d * SR); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * f0 * t * (1 + 0.6 * np.exp(-t * 40))) * np.exp(-t * 14) + lp_fast(noise(d), 1200) * np.exp(-t * 30) * 0.5).astype(np.float32)
def rumble(d):
    n = int(d * SR); t = np.arange(n) / SR
    s = lp_fast(noise(d), 160) * 3 * np.minimum(1, t / 0.15) * np.exp(-t / (d * 0.45))
    return s.astype(np.float32)
def crash(d=1.2):
    n = int(d * SR); t = np.arange(n) / SR; s = np.zeros(n, np.float32)
    for k in range(14):
        tk = rng.uniform(0, d * 0.6); i = int(tk * SR); g = thunk(rng.uniform(60, 160), 0.35) * rng.uniform(0.3, 0.9)
        s[i:i + len(g)] += g[: n - i]
    s += lp_fast(noise(d), 2500) * np.exp(-t * 3) * 0.25
    return s
def cuckoo():
    out = []
    for f, d in [(740, 0.16), (587, 0.24)]:
        n = int(d * SR); t = np.arange(n) / SR
        out.append(np.sin(2 * np.pi * f * t) * np.minimum(1, t / 0.01) * np.exp(-t * 6)); out.append(np.zeros(int(0.06 * SR)))
    return np.concatenate(out).astype(np.float32)
def scrape(d=0.8):
    n = int(d * SR); t = np.arange(n) / SR
    s = noise(d) * (0.5 + 0.5 * np.sin(2 * np.pi * 13 * t)) * np.sin(np.pi * t / d)
    s = hp_fast(lp_fast(s, 5000), 1500)
    ring = np.sin(2 * np.pi * 1870 * t) * np.exp(-t * 3) * 0.2
    return (s * 0.6 + ring).astype(np.float32)
def ting():
    n = int(1.2 * SR); t = np.arange(n) / SR
    return (sum(np.sin(2 * np.pi * f * t) * np.exp(-t * k) for f, k in [(2093, 4), (3136, 6), (4186, 8)]) * 0.3).astype(np.float32)
def sting():
    n = int(2.0 * SR); t = np.arange(n) / SR
    low = np.sin(2 * np.pi * 41 * t) * np.exp(-t * 1.5) * 1.2
    hit = lp_fast(noise(2.0), 900) * np.exp(-t * 6) * 0.8
    stab = brass([midi(45), midi(48), midi(51)], 1.4); s = low + hit; s[: len(stab)] += stab * 2.2 * np.exp(-np.arange(len(stab)) / SR * 2)
    return s.astype(np.float32)
def creak(d=0.6, f0=140):
    n = int(d * SR); t = np.arange(n) / SR
    rate = f0 * (1 + 0.35 * np.sin(2 * np.pi * 1.3 * t / d))
    ph = np.cumsum(rate) / SR; pulses = (np.mod(ph, 1) < 0.08).astype(np.float32)
    s = lp_fast(pulses * (0.6 + 0.4 * rng.random(n).astype(np.float32)), 2200) * np.sin(np.pi * t / d)
    return hp_fast(s, 200) * 2.5
def snap():
    d = 0.5; n = int(d * SR); t = np.arange(n) / SR
    return (hp_fast(noise(d), 800) * np.exp(-t * 18) * 1.4 + np.pad(thunk(120, 0.4), (0, n - int(0.4 * SR))) * 0.6).astype(np.float32)
def splash(d=1.0):
    n = int(d * SR); t = np.arange(n) / SR
    s = lp_fast(noise(d), 4000) * (np.exp(-t * 4) * np.minimum(1, t / 0.01)) + lp_fast(noise(d), 400) * np.exp(-t * 7) * 1.5
    return s.astype(np.float32)
def whoosh(d=0.5):
    n = int(d * SR); t = np.arange(n) / SR
    return (lp_fast(noise(d), 1500) * np.sin(np.pi * t / d) ** 2 * 0.6).astype(np.float32)
def snore(d=1.1):
    n = int(d * SR); t = np.arange(n) / SR
    buzz = (np.mod(np.cumsum(60 + 25 * np.sin(np.pi * t / d)) / SR, 1) < 0.3).astype(np.float32)
    return (lp_fast(buzz * 0.5 + noise(d) * 0.15, 700) * np.sin(np.pi * t / d) ** 2).astype(np.float32)
def leaves(d):
    n = int(d * SR); t = np.arange(n) / SR
    return (hp_fast(lp_fast(noise(d), 6000), 2500) * (0.3 + 0.3 * np.sin(2 * np.pi * 0.7 * t) ** 2) * np.minimum(1, t / 0.4) * np.minimum(1, (d - t) / 0.4)).astype(np.float32)
def water(d):
    n = int(d * SR); t = np.arange(n) / SR
    return (lp_fast(noise(d), 900) * 0.5 + hp_fast(lp_fast(noise(d), 3000), 1200) * 0.15 * (0.6 + 0.4 * np.sin(2 * np.pi * 0.4 * t))).astype(np.float32)

def click():  # camera flash: shutter + whine
    d = 0.35; n = int(d * SR); t = np.arange(n) / SR
    return (hp_fast(noise(d), 2500) * np.exp(-t * 60) * 0.9 + np.sin(2 * np.pi * (3000 + 4000 * t) * t) * np.exp(-t * 8) * 0.12).astype(np.float32)
def pop():
    d = 0.18; n = int(d * SR); t = np.arange(n) / SR; f = 300 + 900 * np.exp(-t * 30)
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 22) * 0.8).astype(np.float32)
def hiss(d):  # sugar pouring
    n = int(d * SR); t = np.arange(n) / SR
    return (hp_fast(lp_fast(noise(d), 7000), 1800) * 0.4 * np.minimum(1, t / 0.1) * np.minimum(1, (d - t) / 0.3)).astype(np.float32)
def rub(d):  # eraser
    n = int(d * SR); t = np.arange(n) / SR
    return (lp_fast(noise(d), 1400) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 5.5 * t))) * np.sin(np.pi * t / d) * 0.6).astype(np.float32)
def page():
    d = 0.12; n = int(d * SR); t = np.arange(n) / SR
    return (hp_fast(noise(d), 1500) * np.sin(np.pi * t / d) * 0.5).astype(np.float32)
def clank():
    d = 0.25; n = int(d * SR); t = np.arange(n) / SR
    return (thunk(140, d) * 0.6 + np.sin(2 * np.pi * 1240 * t) * np.exp(-t * 25) * 0.25).astype(np.float32)

F = lambda f: f / 30
place(sfx, click(), F(3), 0.8); place(sfx, click(), F(30), 0.7)     # mugshot flashes
place(sfx, whoosh(0.45), F(58), 0.55)                                # whip to the baron
place(sfx, whoosh(0.5), F(125), 0.6)                                 # flash to 1965
place(sfx, whoosh(0.9), F(160), 0.35)                                # crane down
for f0 in (240, 247, 254, 261): place(sfx, thunk(320, 0.12), F(f0 + 9), 0.35)  # sugar cubes land
place(sfx, snap(), F(270), 0.8)                                       # heart cracks
place(sfx, whoosh(0.5), F(370), 0.35)
for f0 in (487, 500, 513): place(sfx, pop(), F(f0), 0.7)              # scientists pop in
place(sfx, scrape(0.5) * 0.5, F(541), 0.5)                            # bag slides
place(sfx, ting(), F(562), 0.5)                                       # price tag
place(sfx, whoosh(0.35), F(604), 0.35)                                # finger up
place(sfx, thunk(70, 0.5), F(652), 0.8)                               # "new villain"
place(sfx, whoosh(0.5), F(694), 0.6)                                  # flash to 1967
place(sfx, whoosh(0.5), F(776), 0.3); place(sfx, thunk(80, 0.45), F(794), 1.0)  # stamp
place(sfx, rub(1.6), F(862), 0.6)                                     # eraser
place(sfx, whoosh(0.4), F(936), 0.4)                                  # people recoil
for k in range(int((1165 - 984) / 15)): place(sfx, clank(), F(984 + k * 15), 0.3)  # conveyor
place(sfx, whoosh(0.4), F(1114), 0.45); place(sfx, hiss(1.4), F(1122), 0.7)       # sack tips, sugar pours
place(sfx, whoosh(0.5), F(1163), 0.6)                                 # flash: fifty years
for k in range(11): place(sfx, page(), F(1168 + k * 3.6), 0.4)        # calendar flips
place(sfx, creak(0.5, 150), F(1217), 0.7)                             # box lid
place(sfx, ting(), F(1273), 0.6); place(sfx, whoosh(0.6), F(1273), 0.5)  # the secret bursts out
place(sfx, leaves(2.8), F(1315), 0.35)                                # empty chairs
for k in range(11): place(sfx, page(), F(1440 + k * 10), 0.35)        # calendar flips to 2016
place(sfx, sting(), F(1486), 0.85)                                    # twist
place(sfx, ting() * 0.6, F(1553), 0.5)                                # teacup clink / smile

def write(name, x):
    pcm = (np.clip(x, -1, 1) * 32767).astype(np.int16)
    with wave.open(name, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())

# stems only: levels are set by mix.py (music and SFX at 50 % of the voice, no ducking)
write("music.wav", music); write("sfx.wav", sfx)
print("stems ok", round(N / SR, 2), "s -> music.wav, sfx.wav")
