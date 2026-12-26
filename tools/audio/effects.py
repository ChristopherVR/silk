"""Make the sound effects and the ambience of each place.

    python tools/audio/effects.py <kit> [fx | air [place ...]]

<kit> is a folder holding gm.sf2 (see README.md here).

Effects are done the way a 1930s studio did them, by a drummer with a table of junk: wood, tin, cloth,
springs, a slide whistle and a few real instruments. Everything goes into one file, fx.opus, with an index in
src/client/fx.gen.ts. Most have several takes, because the same sound twice running is what makes a game sound cheap.
Ambiences are loops, public/audio/air/<place>.opus.
"""
import subprocess, sys
from pathlib import Path

import numpy as np
import tinysoundfont
from scipy.signal import butter, sosfilt

ROOT = Path(__file__).resolve().parents[2]
AUDIO = ROOT / 'public/audio'
RATE = 48000
rng = np.random.default_rng(1931)

# ---- the junk table


def secs(d):
    return np.arange(int(d * RATE)) / RATE


def noise(d):
    return rng.standard_normal(int(d * RATE))


def band(x, lo, hi, order=2):
    return sosfilt(butter(order, [lo, min(hi, RATE * 0.47)], 'bandpass', fs=RATE, output='sos'), x)


def fade(d, attack=0.003, tau=0.1):
    """Quick in, exponential out, and silent by the end."""
    t = secs(d)
    return np.clip(t / attack, 0, 1) * np.exp(-t / tau) * np.clip((d - t) / 0.01, 0, 1)


def swell(d, peak=0.6, sharp=2.0):
    """Slow in, quick out."""
    x = secs(d) / d
    return np.where(x < peak, (x / peak) ** sharp, ((1 - x) / (1 - peak)) ** 1.2)


def slide(d, *freqs, wobble=0.0, rate=7.0):
    """A whistle or a voice: glides through the pitches given."""
    t = secs(d)
    f = np.exp(np.interp(t, np.linspace(0, d, len(freqs)), np.log(freqs))) * (1 + wobble * np.sin(2 * np.pi * rate * t))
    return np.cumsum(f) * 2 * np.pi / RATE


def whistle(d, *freqs, breath=0.12, wobble=0.012):
    ph = slide(d, *freqs, wobble=wobble)
    return (np.sin(ph) + 0.18 * np.sin(2 * ph) + 0.05 * np.sin(3 * ph) + breath * band(noise(d), 1500, 6000)) * np.clip(secs(d) / 0.02, 0, 1) * np.clip((d - secs(d)) / 0.05, 0, 1)


def ring(d, base, partials, tau, spread=1.0):
    """Something struck: `partials` are (ratio, loudness), the high ones dying first."""
    t = secs(d)
    out = np.zeros_like(t)
    for r, g in partials:
        out += g * np.sin(2 * np.pi * base * r * t * (1 + rng.normal(0, 0.002)) + rng.uniform(0, 6.28)) * np.exp(-t / (tau / r ** (0.5 * spread)))
    return out * np.clip(t / 0.001, 0, 1) * np.clip((d - t) / 0.01, 0, 1)


WOOD = [(1, 1), (2.57, 0.6), (4.95, 0.35), (7.1, 0.15)]
TIN = [(1, 0.8), (1.51, 0.9), (2.32, 0.8), (3.17, 0.7), (4.6, 0.5), (6.1, 0.4), (8.3, 0.25)]
BELL = [(1, 1), (2.0, 0.5), (2.76, 0.6), (5.4, 0.4), (8.9, 0.2)]
GLASS = [(1, 1), (2.32, 0.7), (4.25, 0.5), (6.63, 0.35), (9.38, 0.2)]

wood = lambda f, tau=0.05, d=0.22: ring(d, f, WOOD, tau) + 0.5 * band(noise(d), 800, 5000) * fade(d, 0.001, 0.006)
tin = lambda f, tau=0.16, d=0.5: ring(d, f, TIN, tau) + 0.4 * band(noise(d), 2000, 9000) * fade(d, 0.001, 0.01)
bell = lambda f, tau=0.5, d=1.1: ring(d, f, BELL, tau)
glass = lambda f, tau=0.2, d=0.5: ring(d, f, GLASS, tau)
thud = lambda f=90, tau=0.09, d=0.4: np.sin(slide(d, f * 1.9, f, f * 0.8, f * 0.75, f * 0.7)) * fade(d, 0.002, tau) + 0.5 * band(noise(d), 60, 420) * fade(d, 0.002, tau * 0.6)
puff = lambda lo=300, hi=2400, tau=0.07, d=0.3, a=0.006: band(noise(d), lo, hi) * fade(d, a, tau)


def rip(d, f0, f1, width=0.5):
    """Air moving: noise through a band that slides from f0 to f1."""
    n = 14
    x = noise(d)
    out = np.zeros_like(x)
    t = secs(d) / d
    for i in range(n):
        c = i / (n - 1)
        f = f0 * (f1 / f0) ** c
        out += band(x, f * (1 - width * 0.5), f * (1 + width * 0.5), 1) * np.exp(-(((t - c) * n / 2.2) ** 2))
    return out


def boing(d=0.6, f=170, rate=17, depth=0.5):
    """A ruler on the edge of a desk."""
    t = secs(d)
    ph = np.cumsum(f * (1 + depth * np.exp(-t * 3.5) * np.sin(2 * np.pi * rate * t))) * 2 * np.pi / RATE
    return (np.sin(ph) + 0.6 * np.sin(2.76 * ph) + 0.3 * np.sin(5.4 * ph)) * np.exp(-t * 5) * np.clip(t / 0.002, 0, 1) * np.clip((d - t) / 0.02, 0, 1)


def ratchet(d, rate0, rate1, f=1500, tau=0.012):
    out = np.zeros(int(d * RATE))
    t = 0.0
    while t < d - 0.05:
        put(out, wood(f * rng.uniform(0.92, 1.08), tau, 0.05) * rng.uniform(0.7, 1), t)
        t += 1 / (rate0 + (rate1 - rate0) * t / d)
    return out


def put(out, x, at, gain=1.0):
    i = int(at * RATE)
    n = min(len(x), len(out) - i)
    if n > 0:
        out[i:i + n] += x[:n] * gain


def mix(d, *parts):
    """mix(length, (sound, when, how loud), ...)"""
    out = np.zeros(int(d * RATE))
    for x, at, gain in parts:
        put(out, x, at, gain)
    return out


def blob(f0=300, f1=900, d=0.1):
    """One bubble."""
    return np.sin(slide(d, f0, f1)) * swell(d, 0.3, 1)


def horn(d, f, growl=0.3, bright=6):
    """A foghorn, or a boss clearing its throat."""
    t = secs(d)
    ph = slide(d, f * 0.92, f, f * 0.97, f * 0.85, wobble=0.012, rate=5)
    x = sum(np.sin(k * ph) / k ** 0.8 for k in range(1, bright + 1))
    return x * (1 - growl + growl * np.sin(2 * np.pi * 27 * t)) * swell(d, 0.25, 1)


class Band:
    """The real instruments."""

    def __init__(self, kit):
        self.synth = tinysoundfont.Synth(gain=-6, samplerate=RATE)
        self.font = self.synth.sfload(str(kit / 'gm.sf2'))

    def play(self, program, notes, d):
        """notes: (when, key, how long, 0..1). Program -1 is the drums."""
        s = self.synth
        s.sounds_off(0)
        s.program_select(0, self.font, 128 if program < 0 else 0, max(program, 0), program < 0)
        events = sorted([(w, 1, k, int(40 + v * 84)) for w, k, _, v in notes] + [(w + n, 0, k, 0) for w, k, n, _ in notes])
        out = np.zeros(int(d * RATE))
        at = 0
        for t, on, k, v in [*events, (d, 2, 0, 0)]:
            to = min(int(t * RATE), len(out))
            if to > at:
                out[at:to] = np.frombuffer(s.generate(to - at), np.float32).reshape(-1, 2).mean(1)
                at = to
            if on == 1:
                s.noteon(0, k, v)
            elif on == 0:
                s.noteoff(0, k)
        return out / (np.abs(out).max() + 1e-9) * np.clip((d - secs(d)) / 0.05, 0, 1)

    def run(self, program, keys, gap, hold=0.4, d=1.0, v=0.7):
        return self.play(program, [(i * gap, k, hold, v) for i, k in enumerate(keys)], d)


# ---- the effects. Each is (loudness, takes, maker); the maker gets the take's number.


def effects(b):
    r = rng.uniform
    pick = lambda xs, i: xs[i % len(xs)]
    steps = {
        'wood': lambda: wood(r(190, 260), 0.02, 0.12) + 0.6 * puff(200, 900, 0.02, 0.12),
        'soft': lambda: puff(150, 900, 0.03, 0.14, 0.008),
        'tile': lambda: wood(r(900, 1200), 0.012, 0.1) + 0.5 * puff(1500, 5000, 0.01, 0.1),
        'tin': lambda: tin(r(480, 640), 0.04, 0.16) * 0.7 + puff(300, 1200, 0.02, 0.16),
        'glass': lambda: glass(r(1500, 2300), 0.03, 0.14) * 0.6 + wood(r(700, 900), 0.012, 0.14),
        'snow': lambda: band(noise(0.17), 900, 4200) * np.repeat(rng.uniform(0.1, 1, 68), 120)[: int(0.17 * RATE)] * swell(0.17, 0.35, 1),
        'sand': lambda: band(noise(0.16), 1800, 7000) * swell(0.16, 0.3, 1),
        'paper': lambda: band(noise(0.12), 1200, 8000) * np.repeat(rng.uniform(0, 1, 96) ** 3, 60)[: int(0.12 * RATE)] * swell(0.12, 0.2, 1),
    }
    tells = {
        # Every wind-up says which way to dodge: an arm going back, a spring going down, a breath going in.
        'sweep': lambda: mix(0.5, (rip(0.45, 260, 1100, 0.8), 0, 1), (whistle(0.45, 330, 330, 620, breath=0.3) * 0.25, 0, 1)),
        'backhand': lambda: mix(0.6, (rip(0.55, 900, 240, 0.8), 0, 1), (ratchet(0.4, 26, 12, 820, 0.02), 0.05, 0.45)),
        'thrust': lambda: mix(0.55, (ratchet(0.4, 14, 42, 1300), 0, 0.8), (whistle(0.5, 420, 1150, breath=0.1) * 0.3, 0, 1)),
        'spit': lambda: mix(0.5, (band(noise(0.45), 300, 1300) * swell(0.45, 0.9, 2), 0, 1), (blob(180, 420, 0.4), 0.03, 0.4)),
        'leap': lambda: mix(0.5, (np.sin(slide(0.42, 420, 160, 120)) * swell(0.42, 0.7, 1), 0, 0.6), (ratchet(0.38, 34, 12, 700), 0, 0.5)),
        'roll': lambda: mix(0.65, *[(thud(110, 0.04, 0.12), t, 0.5 + t) for t in (0, 0.17, 0.31, 0.42, 0.5, 0.56)], (rip(0.6, 180, 600), 0, 0.4)),
        'clench': lambda: mix(0.8, (b.play(47, [(i * 0.045, 41 + i // 5, 0.2, 0.35 + i * 0.035) for i in range(16)], 0.8), 0, 1), (tin(210, 0.1, 0.4), 0.05, 0.2)),
        'cast': lambda: mix(0.7, (b.run(11, [61, 64, 67, 70, 73, 76], 0.07, 0.3, 0.7), 0, 0.8), (rip(0.6, 500, 2600), 0, 0.3)),
        'spin': lambda: mix(0.8, *[(rip(0.2, 300 + 90 * i, 900 + 160 * i), t, 0.6 + i * 0.1) for i, t in enumerate((0, 0.2, 0.36, 0.49, 0.6))]),
        'grab': lambda: mix(0.6, (whistle(0.5, 300, 360, 300, 500, breath=0.05, wobble=0.05) * 0.5, 0, 1), (band(noise(0.5), 500, 2500) * swell(0.5, 0.8, 2), 0, 0.5)),
    }
    # What each boss is made of. Heard when it wakes, reels, changes and falls.
    stuff = {
        'baron': lambda: mix(1.1, (horn(0.7, 98, 0.35), 0, 0.8), *[(tin(r(2600, 4200), 0.05, 0.15), 0.1 + i * r(0.03, 0.05), 0.35) for i in range(16)]),
        'mangle': lambda: mix(1.2, (horn(0.8, 82, 0.5), 0.05, 0.8), (ratchet(0.9, 10, 17, 520, 0.03), 0, 0.8), *[(blob(r(200, 400), r(500, 1000), 0.12), 0.1 + i * 0.09, 0.4) for i in range(9)]),
        'kettle': lambda: mix(1.3, (whistle(1.2, 700, 1500, 1900, 1850, 1200, breath=0.5, wobble=0.025), 0, 0.5), (band(noise(1.2), 1800, 8000) * swell(1.2, 0.4, 1), 0, 0.8), (horn(0.7, 92, 0.3), 0.1, 0.6)),
        'jack': lambda: mix(1.2, (ratchet(0.45, 16, 34, 1100), 0, 0.6), (boing(0.75, 180, 13, 0.7), 0.42, 1), (b.run(82, [72, 79, 84, 88], 0.05, 0.2, 0.6), 0.42, 0.4)),
        'stitcher': lambda: mix(1.4, (horn(1.1, 58, 0.6, 9), 0.05, 1), *[(tin(620 if i % 2 else 480, 0.03, 0.12), i * 0.055, 0.55) for i in range(22)]),
        'mothking': lambda: mix(1.3, *[(band(noise(0.1), 200, 1500) * swell(0.1, 0.4, 1), i * 0.062, 0.8 + 0.4 * np.sin(i)) for i in range(18)], (b.play(19, [(0, 45, 1, 0.8), (0, 51, 1, 0.7), (0, 57, 1, 0.6)], 1.3), 0, 0.7)),
        'biglint': lambda: mix(0.9, (horn(0.7, 130, 0.6, 3), 0, 0.8), (puff(200, 1100, 0.2, 0.8, 0.05), 0, 1)),
        'snapper': lambda: mix(0.8, *[(wood(r(520, 640), 0.04), t, 1) for t in (0, 0.09, 0.3, 0.38, 0.46)], (horn(0.5, 120, 0.7), 0.1, 0.5)),
        'marshal': lambda: mix(0.9, (ratchet(0.4, 20, 9, 900), 0, 0.7), (tin(330, 0.12), 0.42, 1), (boing(0.45, 260, 21), 0.42, 0.7)),
        'crackjaw': lambda: mix(0.8, *[(wood(f, 0.05), t, 1) for f, t in ((420, 0), (560, 0.1), (420, 0.24), (560, 0.34))], (b.run(56, [67, 72, 76], 0.09, 0.09, 0.7), 0.1, 0.6)),
        'tusk': lambda: mix(1.4, (horn(1.2, 73, 0.15, 8), 0, 1), (horn(1.2, 110, 0.1, 5), 0.02, 0.5), (band(noise(1), 200, 900) * swell(1, 0.5), 0.2, 0.4)),
        'cayenne': lambda: mix(1.0, *[(wood(r(1500, 1900), 0.02, 0.08), i * 0.036, 0.4 + i * 0.03) for i in range(20)], (whistle(0.35, 900, 1500, 1100, breath=0.5), 0.6, 0.35), (horn(0.6, 140, 0.4), 0.2, 0.5)),
        'octavo': lambda: mix(1.3, *[(blob(r(110, 260), r(300, 800), r(0.08, 0.18)), i * 0.075, r(0.5, 1)) for i in range(15)], (horn(0.9, 88, 0.2, 3), 0.1, 0.8)),
        'flora': lambda: mix(1.3, (b.play(52, [(0, 70, 0.5, 0.9), (0.2, 77, 0.8, 1), (0.2, 82, 0.8, 0.8)], 1.3), 0, 1), (wood(240, 0.05), 1.0, 0.9), (rip(0.4, 300, 1800), 0.6, 0.3)),
        'lune': lambda: mix(1.4, (b.run(48, [64, 71, 76], 0.16, 1, 1.4), 0, 0.7), (steps['paper'](), 0.1, 1), (steps['paper'](), 0.32, 1), (whistle(0.9, 660, 520, 700, breath=0.2, wobble=0.03), 0.3, 0.3)),
        'slump': lambda: mix(1.0, (horn(0.8, 104, 0.4, 4), 0, 0.8), (puff(300, 1600, 0.2, 0.7, 0.05), 0.05, 0.8), *[(steps['snow'](), t, 0.9) for t in (0.1, 0.35, 0.6)]),
        'humps': lambda: mix(1.1, (horn(0.8, 150, 0.75, 7), 0, 0.8), (whistle(0.6, 900, 1700, 1500, breath=0.6), 0.45, 0.4), (glass(900, 0.1, 0.3), 0.0, 0.5)),
        'pinch': lambda: mix(0.8, *[(glass(r(1100, 1500), 0.07, 0.25), t, 0.9) for t in (0, 0.12, 0.2, 0.42)], *[(wood(r(900, 1100), 0.02, 0.1), t, 1) for t in (0.06, 0.3, 0.36)]),
        'stag': lambda: mix(1.0, (tin(280, 0.18, 0.7), 0, 0.9), (tin(560, 0.12, 0.5), 0.16, 0.7), (horn(0.7, 116, 0.5), 0.15, 0.7), (ratchet(0.4, 34, 20, 1500, 0.008), 0.4, 0.4)),
        'comet': lambda: mix(0.9, (whistle(0.75, 700, 2400, 1500, breath=0.3), 0, 0.5), (band(noise(0.8), 900, 7000) * swell(0.8, 0.3, 1), 0, 0.9), *[(tin(r(3000, 5000), 0.02, 0.08), r(0.1, 0.7), 0.4) for _ in range(9)]),
        # Strays.
        'cuckoo': lambda: mix(1.2, *[(whistle(0.16, f, f, breath=0.25), t, 0.8) for f, t in ((880, 0), (698, 0.2), (880, 0.5), (698, 0.7))], (ratchet(0.4, 22, 14, 900), 0.1, 0.4), (bell(523, 0.4, 0.8), 0.4, 0.4)),
        'eight': lambda: mix(1.0, (wood(1250, 0.03, 0.12), 0, 1), (wood(1080, 0.03, 0.12), 0.05, 0.8), (wood(980, 0.03, 0.12), 0.13, 0.6), (band(noise(0.7), 70, 300) * swell(0.7, 0.5, 1), 0.15, 0.9), (thud(74, 0.1), 0.85, 0.9)),
        'oddsock': lambda: mix(1.0, (rip(0.4, 160, 800), 0, 0.8), (horn(0.8, 175, 0.55, 6), 0.1, 0.8), (whistle(0.5, 620, 480, 360, breath=0.3, wobble=0.04), 0.3, 0.3)),
        'wobble': lambda: mix(1.1, *[(blob(r(150, 210), r(320, 460), 0.16), i * 0.13, 0.9 - i * 0.08) for i in range(7)], (boing(0.9, 130, 7, 0.35), 0, 0.7)),
        'underbed': lambda: mix(1.5, (horn(1.4, 52, 0.4, 5), 0, 1), (np.sin(slide(1.0, 90, 130, 100, 150)) * band(noise(1.0), 120, 900) * 3 * swell(1.0, 0.5, 1), 0.1, 0.8), (puff(100, 700, 0.3, 1.0, 0.15), 0.3, 0.6)),
        'fortune': lambda: mix(1.3, (b.run(14, [70, 76, 82], 0.18, 0.8, 1.2, 0.5), 0, 0.5), (ratchet(0.5, 14, 26, 1200, 0.01), 0, 0.5), (horn(0.8, 155, 0.4, 5), 0.35, 0.6)),
        'goose': lambda: mix(0.8, (horn(0.32, 330, 0.85, 3), 0, 1), (horn(0.4, 294, 0.85, 4), 0.34, 1), (rip(0.3, 400, 2200), 0.3, 0.3)),
        'brolly': lambda: mix(1.1, (puff(150, 1800, 0.08, 0.4, 0.004), 0, 1), (rip(0.3, 300, 2400), 0, 0.7), *[(wood(r(700, 1300), 0.01, 0.05), 0.25 + i * 0.035, r(0.2, 0.6)) for i in range(18)], (horn(0.6, 122, 0.45), 0.2, 0.6)),
        'tape': lambda: mix(0.9, (ratchet(0.55, 20, 70, 1700, 0.006), 0, 0.8), (tin(1200, 0.05, 0.2), 0.55, 1), (rip(0.2, 2600, 700), 0.55, 0.6)),
        'soak': lambda: mix(1.2, *[(blob(r(100, 220), r(300, 700), r(0.1, 0.2)), i * 0.09, r(0.5, 1)) for i in range(9)], (puff(300, 2400, 0.25, 0.9, 0.08), 0.1, 0.6), (horn(0.8, 95, 0.4, 3), 0.1, 0.6)),
        'cheese': lambda: mix(1.0, (horn(0.8, 104, 0.55, 5), 0, 1), (rip(0.3, 200, 600), 0.05, 0.5), (wood(420, 0.04, 0.15), 0.75, 0.9)),
        'dapple': lambda: mix(1.2, (whistle(0.7, 900, 1500, 1200, 700, breath=0.4, wobble=0.06), 0, 0.6), (horn(0.7, 240, 0.5, 14), 0.05, 0.6), *[(wood(r(480, 560), 0.03, 0.12), 0.65 + t, 1) for t in (0, 0.1, 0.24, 0.34)]),
        'bunny': lambda: mix(0.9, (whistle(0.14, 1900, 2500, breath=0.05), 0, 0.5), (whistle(0.12, 2100, 2700, breath=0.05), 0.18, 0.5), (horn(0.5, 72, 0.7, 11), 0.36, 1)),
        'enough': lambda: mix(1.0, (rip(0.3, 300, 1400), 0, 0.8), *[(wood(r(240, 330), 0.05), t, 1) for t in (0.12, 0.24, 0.36)], (boing(0.5, 230, 15, 0.5), 0.4, 0.7), (horn(0.5, 128, 0.5), 0.35, 0.6)),
        # Behind the puzzles, and in the two places past the threads.
        'measure': lambda: mix(1.0, *[(bell(f, 0.3, 0.7), t, 0.8) for f, t in ((988, 0), (1175, 0.14), (988, 0.28))], (rip(0.35, 2400, 500), 0.4, 0.7), (tin(900, 0.05, 0.2), 0.72, 0.8)),
        'crust': lambda: mix(1.1, *[(puff(900, 5000, 0.006, 0.05, 0.001), r(0, 0.6), r(0.4, 1)) for _ in range(26)], (horn(0.8, 112, 0.35, 5), 0.1, 0.9), (puff(200, 1500, 0.15, 0.6, 0.03), 0.35, 0.5)),
        'roly': lambda: mix(1.3, (np.sin(slide(1.1, 210, 160, 220, 150, 200)) * swell(1.1, 0.4, 1), 0, 0.6), *[(bell(r(1700, 2300), 0.2, 0.5), 0.1 + i * 0.17, 0.4) for i in range(6)], (thud(78, 0.12), 0.9, 0.9)),
        'unpicker': lambda: mix(1.3, *[(wood(r(1500, 1900), 0.012, 0.06), i * 0.075, 0.5 + 0.03 * i) for i in range(12)], (rip(0.7, 500, 3200), 0.2, 0.6), (whistle(0.9, 240, 210, 180, breath=0.7), 0.3, 0.7)),
        'prima': lambda: mix(1.4, (b.run(10, [86, 81, 78, 74, 69, 66], 0.07, 0.6, 1.3), 0, 0.9), (ratchet(0.6, 40, 16, 1600, 0.008), 0.35, 0.5), (whistle(0.7, 700, 1000, 760, breath=0.15, wobble=0.03), 0.4, 0.35)),
        'vane': lambda: mix(1.4, (whistle(1.3, 300, 760, 420, 640, breath=0.8, wobble=0.03), 0, 0.7), (np.sin(slide(0.7, 330, 470, 390, 520)) * band(noise(0.7), 300, 2400) * 3 * swell(0.7, 0.5, 1), 0.1, 0.7), (horn(0.6, 208, 0.6, 9), 0.5, 0.8)),
        'metronome': lambda: mix(1.2, *[(wood(1500 if k % 2 else 1100, 0.02, 0.12), k * 0.24, 1) for k in range(5)], (bell(784, 0.5, 0.9), 0, 0.4), (horn(0.5, 131, 0.3, 4), 0.5, 0.5)),
        'cactus': lambda: mix(1.0, *[(wood(r(1700, 2300), 0.008, 0.04), r(0, 0.5), 0.6) for _ in range(20)], (horn(0.7, 148, 0.6, 8), 0.1, 0.9), (boing(0.4, 300, 22, 0.3), 0.55, 0.4)),
        # On the bill at the Penny Theatre.
        'panto': lambda: mix(1.2, (horn(0.7, 150, 0.6, 7), 0, 0.9), (horn(0.4, 104, 0.5, 5), 0.6, 0.7), *[(wood(r(480, 600), 0.03, 0.12), t, 0.9) for t in (0.1, 0.22, 0.4, 0.47, 0.8)], (rip(0.4, 300, 1600), 0.1, 0.4)),
        'undertow': lambda: mix(1.5, (np.sin(slide(1.3, 110, 190, 140, 230, 120)) * band(noise(1.3), 120, 1300) * 3 * swell(1.3, 0.5, 1), 0, 0.8), (horn(1.1, 70, 0.35, 6), 0.1, 1), (ratchet(1.0, 9, 15, 460, 0.03), 0.1, 0.5), (whistle(0.9, 240, 420, 300, breath=0.7), 0.3, 0.4)),
        'rumble': lambda: mix(1.8, *[(band(noise(0.22), 60, r(500, 1500)) * swell(0.22, 0.4, 1), k * 0.075, r(0.6, 1.1)) for k in range(18)], (tin(170, 0.5, 1.5), 0, 0.8), (tin(263, 0.4, 1.2), 0.3, 0.5), (horn(0.8, 84, 0.4), 0.15, 0.5)),
        'other': lambda: mix(1.1, (horn(0.9, 90, 0.5), 0, 1), (puff(150, 900, 0.2, 0.8, 0.04), 0, 0.6)),
    }
    mobs = {
        'lint': lambda: mix(0.4, (whistle(0.25, 700, 950, 800, breath=0.4), 0, 0.5), (puff(400, 2000, 0.06), 0.05, 0.6)),
        'moth': lambda: mix(0.4, *[(band(noise(0.045), 500, 3000) * swell(0.045, 0.4, 1), i * 0.045, 1) for i in range(8)]),
        'peg': lambda: mix(0.35, *[(wood(r(700, 900), 0.03, 0.12), t, 1) for t in (0, 0.07, 0.19)]),
        'soldier': lambda: mix(0.5, (ratchet(0.3, 30, 18, 1900, 0.008), 0, 0.7), (tin(900, 0.05, 0.2), 0.3, 0.8)),
        'sock': lambda: mix(0.5, (rip(0.45, 160, 700), 0, 1), (blob(120, 260, 0.35), 0.05, 0.5)),
        'popper': lambda: mix(0.6, *[(wood(1500 + 120 * i, 0.01, 0.05), 0.55 * (1 - (1 - i / 14) ** 0.6), 0.5 + i * 0.04) for i in range(14)], (band(noise(0.55), 3000, 9000) * swell(0.55, 0.9, 2), 0, 0.5)),
        'cog': lambda: mix(0.5, (ratchet(0.45, 12, 50, 1000, 0.02), 0, 1), (tin(420, 0.1, 0.4), 0, 0.3)),
        'waddle': lambda: mix(0.5, (ratchet(0.25, 26, 14, 1700, 0.008), 0, 0.8), (tin(760, 0.05, 0.2), 0.24, 0.7), (rip(0.2, 900, 300), 0.28, 0.5)),
        'scarab': lambda: mix(0.45, *[(wood(r(1100, 1300), 0.015, 0.08), t, 0.8) for t in (0, 0.06, 0.12)], (tin(1500, 0.1, 0.25), 0.18, 0.7)),
        'puffer': lambda: mix(0.55, (rip(0.4, 250, 900), 0, 0.8), (np.sin(slide(0.42, 160, 420)) * swell(0.42, 0.85, 1.5), 0, 0.7), *[(tin(r(2600, 3600), 0.02, 0.08), 0.38 + k * 0.03, 0.4) for k in range(3)]),
        'sprout': lambda: mix(0.45, (blob(220, 620, 0.2), 0, 0.8), (wood(420, 0.05, 0.2), 0.0, 0.7), (puff(800, 3500, 0.03, 0.15), 0.24, 0.7)),
        'twinkle': lambda: mix(0.5, *[(bell(f, 0.12, 0.3), k * 0.05, 0.7) for k, f in enumerate((1760, 2217, 2637, 3520))], (steps['paper'](), 0.05, 0.7)),
        'mouse': lambda: mix(0.45, (ratchet(0.3, 18, 40, 2000, 0.006), 0, 0.7), (whistle(0.12, 2300, 2900, breath=0.05), 0.28, 0.5)),
        'bee': lambda: mix(0.45, (horn(0.4, 196, 0.5, 11), 0, 0.7), (band(noise(0.4), 1500, 6000) * swell(0.4, 0.5, 1), 0, 0.4)),
        'snip': lambda: mix(0.4, *[(rip(0.09, 1800, 5200), t, 1) for t in (0, 0.16)], *[(tin(1900, 0.03, 0.1), t + 0.07, 0.8) for t in (0, 0.16)]),
        'duck': lambda: mix(0.45, (horn(0.16, 440, 0.8, 3), 0, 0.8), (horn(0.2, 392, 0.8, 3), 0.18, 0.8), (blob(300, 700, 0.1), 0.3, 0.5)),
        'ant': lambda: mix(0.3, *[(wood(r(2000, 2600), 0.008, 0.04), k * 0.035, 0.8) for k in range(7)]),
        'car': lambda: mix(0.55, (ratchet(0.45, 14, 60, 800, 0.014), 0, 0.9), (horn(0.16, 370, 0.4, 3), 0.36, 0.7)),
        'spark': lambda: mix(0.35, *[(tin(r(2500, 5000), 0.015, 0.06), r(0, 0.25), 0.7) for _ in range(9)], (rip(0.25, 1500, 6000), 0, 0.5)),
        'spider': lambda: mix(0.45, *[(wood(r(500, 700), 0.02, 0.08), k * 0.045, 0.8) for k in range(6)], (rip(0.3, 3000, 900), 0.1, 0.5)),
        'dancer': lambda: mix(0.5, (b.run(10, [84, 88, 91], 0.06, 0.2, 0.45), 0, 0.8), (ratchet(0.3, 30, 44, 1700, 0.006), 0.05, 0.4)),
        'snowman': lambda: mix(0.5, *[(steps['snow'](), t, 1) for t in (0, 0.14)], (blob(420, 240, 0.12), 0.26, 0.7)),
        'robin': lambda: mix(0.45, *[(whistle(0.1, f, f * 1.25, f * 0.9, breath=0.02), t, 0.6) for f, t in ((2300, 0), (2700, 0.12), (2500, 0.24))]),
        'flake': lambda: mix(0.6, *[(glass(1700 + 160 * i, 0.08, 0.2), 0.5 * (1 - (1 - i / 9) ** 0.6), 0.4 + i * 0.06) for i in range(9)]),
        'other': lambda: mix(0.35, (rip(0.3, 300, 1200), 0, 1)),
    }
    fx = {
        # ---- you
        'swing': (0.30, 4, lambda i: rip(0.2, r(700, 950), r(2200, 3000), 0.7) * swell(0.2, 0.5, 1)),
        'swingbig': (0.42, 3, lambda i: mix(0.36, (rip(0.34, r(260, 340), r(1100, 1500), 0.8) * swell(0.34, 0.6, 1.4), 0, 1), (whistle(0.3, 260, 420, breath=0.4), 0, 0.12))),
        'hit': (0.50, 5, lambda i: mix(0.24, (wood(r(230, 330), 0.03), 0, 0.8), (puff(500, 3200, 0.03, 0.2, 0.001), 0, 1), (thud(r(120, 150), 0.05, 0.2), 0, 0.7))),
        'hitbig': (0.72, 3, lambda i: mix(0.5, (thud(r(80, 95), 0.12), 0, 1), (wood(r(180, 230), 0.06), 0, 0.8), (puff(400, 4000, 0.06, 0.4, 0.001), 0, 0.9), (tin(r(300, 380), 0.1, 0.4), 0.01, 0.25))),
        'ouch': (0.62, 3, lambda i: mix(0.45, (puff(200, 1500, 0.06, 0.3, 0.002), 0, 1), (whistle(0.35, pick([900, 820, 1000], i), 420, breath=0.1), 0.03, 0.4), (thud(130, 0.06, 0.3), 0, 0.8))),
        'parry': (0.80, 3, lambda i: mix(1.0, (bell(pick([1320, 1400, 1250], i), 0.4, 1.0), 0, 1), (tin(2100, 0.1, 0.4), 0, 0.5), (whistle(0.18, 900, 2200, breath=0.05), 0.02, 0.3))),
        'hop': (0.26, 3, lambda i: mix(0.26, (np.sin(slide(0.2, r(190, 220), 430)) * swell(0.2, 0.3, 1), 0, 0.7), (steps['soft'](), 0, 0.9))),
        'land': (0.28, 3, lambda i: mix(0.25, (wood(r(150, 190), 0.03, 0.14), 0, 0.9), (thud(110, 0.05, 0.2), 0, 0.8), (steps['soft'](), 0.02, 0.6))),
        'evade': (0.26, 2, lambda i: whistle(0.14, 700, 1300 + 150 * i)),
        'dodge': (0.28, 3, lambda i: mix(0.36, (rip(0.3, 300, 1100, 0.9), 0, 1), (steps['soft'](), 0.2, 0.9), (steps['soft'](), 0.05, 0.5))),
        'heal': (0.48, 2, lambda i: mix(1.1, *[(blob(260 - 20 * k, 520 - 30 * k, 0.09), k * 0.11, 1) for k in range(3)], (b.run(46, [60, 64, 67, 72, 76, 79], 0.05, 0.5, 0.8), 0.32, 0.8))),
        'special': (0.75, 2, lambda i: mix(1.0, (b.play(61, [(0, k, 0.35, 1) for k in (60, 64, 67, 72)], 0.8), 0, 1), (rip(0.5, 300, 4200), 0, 0.7), (b.play(-1, [(0, 49, 0.8, 0.9)], 0.9), 0.02, 0.4))),
        'down': (0.62, 2, lambda i: mix(1.3, (whistle(0.95, 1100, 820, 260, wobble=0.03), 0, 0.7), (thud(80, 0.12), 0.93, 1), (steps['soft'](), 1.08, 0.7))),
        'revived': (0.55, 1, lambda i: mix(1.2, (whistle(0.35, 300, 1000), 0, 0.4), (b.run(9, [72, 76, 79, 84], 0.09, 0.5, 0.9), 0.25, 0.9))),
        'levelup': (0.55, 1, lambda i: mix(1.4, (b.run(46, [60, 64, 67, 72, 76, 79, 84], 0.045, 0.7, 1.2), 0, 0.9), (b.play(56, [(0.34, 72, 0.12, 0.7), (0.48, 76, 0.4, 0.9)], 1.2), 0, 0.7))),
        'pinned': (0.62, 2, lambda i: mix(0.5, *[(wood(r(800, 1000), 0.02, 0.1), t, 1) for t in (0, 0.07, 0.14)], (boing(0.35, 420, 26, 0.3), 0.14, 0.6))),
        'freed': (0.45, 1, lambda i: mix(0.4, (rip(0.2, 700, 4000), 0, 1), (whistle(0.2, 500, 1500), 0.08, 0.4))),
        'use': (0.42, 1, lambda i: mix(0.4, (blob(300, 700, 0.12), 0, 1), (glass(1800, 0.1, 0.3), 0.06, 0.5))),
        'shoot': (0.42, 3, lambda i: mix(0.3, (blob(500, 1500, 0.05), 0, 1), (puff(700, 3500, 0.03, 0.2, 0.001), 0, 0.9), (boing(0.25, r(300, 360), 30, 0.3), 0, 0.4))),
        'tired': (0.34, 2, lambda i: mix(0.6, (band(noise(0.25), 500, 1800) * swell(0.25, 0.4, 1), 0, 1), (band(noise(0.28), 350, 1300) * swell(0.28, 0.3, 1), 0.28, 1))),
        'ready': (0.40, 1, lambda i: mix(0.9, (bell(1568, 0.3, 0.8), 0, 0.7), (bell(2093, 0.35, 0.8), 0.09, 1))),
        'heart': (0.50, 1, lambda i: mix(0.5, (thud(62, 0.06, 0.25), 0, 1), (thud(54, 0.07, 0.25), 0.19, 0.75))),
        'stitch': (0.30, 3, lambda i: mix(0.2, (rip(0.15, 600, 2600), 0, 1), (wood(1500, 0.01, 0.06), 0.13, 0.5))),
        # ---- them
        'slam': (0.95, 3, lambda i: mix(0.9, (thud(r(46, 56), 0.2, 0.8), 0, 1), (puff(80, 700, 0.16, 0.7, 0.002), 0, 1), (wood(r(120, 150), 0.12, 0.5), 0, 0.8), *[(wood(r(300, 900), 0.02, 0.1), r(0.12, 0.5), 0.2) for _ in range(7)])),
        'bonk': (0.75, 2, lambda i: mix(1.1, (wood(330, 0.09, 0.3), 0, 1), (thud(100, 0.1), 0, 0.8), (boing(0.8, 210, 12, 0.6), 0.06, 0.6))),
        'break': (0.85, 2, lambda i: mix(1.2, (b.play(61, [(0, k, 0.4, 1) for k in (54, 60, 63, 69)], 0.7), 0, 0.9), (tin(260, 0.25, 0.8), 0, 0.8), *[(glass(r(1400, 3600), 0.08, 0.25), 0.03 + r(0, 0.4), 0.3) for _ in range(12)])),
        'dizzy': (0.32, 2, lambda i: mix(1.5, *[(whistle(0.13, r(2100, 2500), r(2700, 3200), r(2100, 2400), breath=0), 0.1 + k * 0.17, 0.5 + 0.5 * (k % 2)) for k in range(8)])),
        'roar': (0.95, 1, lambda i: mix(1.6, (horn(1.4, 66, 0.6, 10), 0, 1), (band(noise(1.4), 150, 1400) * swell(1.4, 0.3, 1), 0, 0.6), (b.play(47, [(k * 0.05, 36, 0.3, 0.5 + k * 0.015) for k in range(26)], 1.6), 0, 0.6))),
        'pins': (0.36, 4, lambda i: mix(0.25, *[(tin(r(2300, 3400), 0.03, 0.12), k * 0.03, 0.8) for k in range(3)], (rip(0.18, 1200, 4500), 0, 0.5))),
        'whoosh': (0.62, 2, lambda i: rip(0.8, 180, r(900, 1300), 1.0) * swell(0.8, 0.45, 1.2)),
        'poof': (0.48, 4, lambda i: mix(0.4, (puff(180, r(1200, 1800), 0.09, 0.4, 0.008), 0, 1), (blob(r(320, 420), 160, 0.12), 0, 0.5))),
        'snare': (0.55, 2, lambda i: mix(0.7, (b.play(45, [(0, 43 + 5 * i, 0.4, 1)], 0.6), 0, 1), (boing(0.6, 150, 9, 0.15), 0, 0.6))),
        'pickup': (0.34, 4, lambda i: mix(0.3, (glass(r(1900, 2500), 0.06, 0.2), 0, 1), (glass(r(2600, 3100), 0.06, 0.2), 0.05, 0.9))),
        'boom': (0.78, 4, lambda i: mix(0.7, (thud(r(58, 74), 0.14, 0.6), 0, 1), (puff(120, r(1400, 2200), 0.12, 0.6, 0.002), 0, 1))),
        'pop': (0.36, 5, lambda i: mix(0.12, (blob(r(350, 600), r(1100, 1700), 0.05), 0, 1), (puff(1000, 5000, 0.008, 0.08, 0.001), 0.03, 0.6))),
        'clank': (0.46, 4, lambda i: tin(r(700, 1000), 0.09, 0.35)),
        'snap': (0.62, 2, lambda i: mix(0.5, (wood(1200, 0.02, 0.1), 0, 1), (b.play(45, [(0, 64, 0.2, 1)], 0.4), 0, 0.8), (whistle(0.25, 1500, 500), 0.02, 0.2))),
        'wave': (0.50, 2, lambda i: rip(0.7, 500, 140, 1.0) * swell(0.7, 0.25, 1)),
        'pink': (0.72, 1, lambda i: mix(0.7, (bell(1760, 0.18, 0.6), 0, 1), (bell(2217, 0.2, 0.6), 0.08, 1))),
        # ---- the house
        'lever': (0.65, 1, lambda i: mix(1.6, (ratchet(0.35, 12, 20, 600, 0.03), 0, 0.8), (tin(240, 0.1), 0.38, 0.8), (band(noise(0.9), 60, 380) * swell(0.9, 0.5, 1), 0.5, 1), (thud(60, 0.14), 1.3, 1))),
        'reveal': (0.65, 1, lambda i: mix(1.5, (thud(70, 0.2, 0.6), 0, 0.9), *[(wood(r(200, 900), 0.04, 0.15), 0.04 + r(0, 0.6), 0.5) for _ in range(14)], (puff(200, 1500, 0.3, 1.1, 0.03), 0.05, 0.7))),
        'chest': (0.55, 1, lambda i: mix(0.9, (tin(1300, 0.04, 0.2), 0, 0.7), (np.sin(slide(0.45, 190, 260, 230, 330)) * band(noise(0.45), 200, 2000) * 3 * swell(0.45, 0.6, 1), 0.08, 0.7), (wood(170, 0.07, 0.3), 0.5, 0.9))),
        'loot': (0.40, 1, lambda i: b.run(9, [79, 84], 0.09, 0.5, 0.7)),
        'zone': (0.50, 1, lambda i: mix(1.2, (np.sin(slide(0.6, 130, 170, 150, 210)) * band(noise(0.6), 150, 1500) * 3 * swell(0.6, 0.6, 1), 0, 0.8), (thud(75, 0.14), 0.68, 1), (tin(700, 0.05, 0.3), 0.72, 0.4))),
        'bell': (0.85, 1, lambda i: b.play(-1, [(k * 0.11, 56, 0.4, 1 - 0.05 * (k % 2)) for k in range(4)], 1.1) * 0.5 + mix(1.1, *[(bell(1180, 0.35, 0.7), k * 0.11, 0.9) for k in range(4)])),
        'boing': (0.60, 2, lambda i: boing(0.6, 170 + 30 * i, 15, 0.6)),
        'lit': (0.45, 2, lambda i: mix(0.9, (puff(1500, 7000, 0.1, 0.35, 0.02), 0, 0.8), (b.run(46, [69, 73, 76], 0.07, 0.4, 0.7), 0.15, 0.7))),
        'honk': (0.60, 1, lambda i: mix(1.0, *[(whistle(d, f, f * 0.97, breath=0.15), t, 0.5) for t, d in ((0, 0.16), (0.22, 0.6)) for f in (740, 932, 1109)])),
        'chime': (0.50, 1, lambda i: bell(523, 0.5, 1.1)),
        'solved': (0.60, 1, lambda i: mix(1.7, (b.run(11, [67, 72, 76, 79, 84, 88], 0.1, 0.8, 1.6), 0, 1), (thud(70, 0.16, 0.5), 0.5, 0.5))),
        # ---- menus and pages
        'move': (0.18, 3, lambda i: wood(r(900, 1050), 0.012, 0.06)),
        'ok': (0.32, 1, lambda i: mix(0.2, (wood(620, 0.03, 0.12), 0, 1), (wood(930, 0.03, 0.12), 0.05, 0.9))),
        'back': (0.28, 1, lambda i: mix(0.2, (wood(760, 0.03, 0.12), 0, 1), (wood(500, 0.03, 0.12), 0.06, 0.9))),
        'buy': (0.45, 1, lambda i: mix(0.9, (tin(1500, 0.05, 0.2), 0, 0.5), (bell(1980, 0.35, 0.8), 0.07, 1), *[(glass(r(2200, 3000), 0.04, 0.12), 0.1 + k * 0.05, 0.4) for k in range(4)])),
        'page': (0.40, 3, lambda i: mix(0.5, (rip(0.4, 900, 5000, 1.0) * np.repeat(rng.uniform(0.3, 1, 200), 100)[: int(0.4 * RATE)], 0, 1), (steps['paper'](), 0.32, 0.7))),
        'match': (0.55, 1, lambda i: mix(1.5, (band(noise(0.16), 2500, 9000) * swell(0.16, 0.7, 1), 0, 0.8), (band(noise(1.3), 400, 5000) * fade(1.3, 0.05, 0.3), 0.15, 1), (bell(660, 0.5, 1.0), 0.45, 0.25))),
        'treadle': (0.60, 1, lambda i: mix(2.6, *[(tin(520 if k % 2 else 410, 0.03, 0.12), 0.1 + 2.2 * (1 - (1 - k / 34) ** 0.55), 0.5 + k * 0.015) for k in range(34)], (horn(1.4, 55, 0.6, 5), 1.0, 0.5))),
        'creak': (0.42, 2, lambda i: mix(1.1, (np.sin(slide(1.0, 120, 180 + 40 * i, 150, 230)) * band(noise(1.0), 200, 1800) * 3 * swell(1.0, 0.5, 1), 0, 1))),
        # Named by the shots in SCENES, through cue() in audio.ts.
        'wind': (0.55, 2, lambda i: rip(2.4, 220, 620 + 200 * i, 1.2) * swell(2.4, 0.45, 1.3)),
        'thunder': (0.85, 2, lambda i: mix(3.0, (puff(400, 6000, 0.05, 0.3, 0.001), 0, 0.7), *[(puff(35, r(140, 420), r(0.2, 0.5), 1.6, 0.03), r(0.02, 1.1), r(0.5, 1)) for _ in range(9)])),
        'needle': (0.40, 1, lambda i: mix(1.8, (thud(120, 0.03, 0.15), 0, 0.8), *[(puff(1500, 7000, 0.003, 0.03, 0.0005), 0.08 + r(0, 1.5), r(0.2, 0.9)) for _ in range(38)], (band(noise(1.6), 2500, 8000) * swell(1.6, 0.3, 1), 0.05, 0.08))),
        'clock': (0.55, 1, lambda i: mix(2.2, *[(wood(1500 if k % 2 else 1100, 0.02, 0.12), k * 0.5, 1) for k in range(4)], (bell(392, 0.6, 1.2), 1.0, 0.12))),
        'door': (0.70, 1, lambda i: mix(1.8, (np.sin(slide(1.0, 110, 170, 140, 240)) * band(noise(1.0), 150, 1600) * 3 * swell(1.0, 0.6, 1), 0, 0.7), (thud(62, 0.2, 0.7), 1.0, 1), (wood(160, 0.08, 0.4), 1.0, 0.7), (tin(700, 0.05, 0.3), 1.08, 0.3))),
        'spark': (0.50, 2, lambda i: mix(0.7, *[(tin(r(2500, 5000), 0.02, 0.08), r(0, 0.3), r(0.3, 0.9)) for _ in range(9)], (rip(0.3, 1500, 7000), 0, 0.6), (bell(2637, 0.2, 0.5), 0.12, 0.4))),
        'toll': (0.65, 1, lambda i: b.play(14, [(0, 48, 2.6, 0.9), (0, 60, 2.6, 0.5)], 3.0)),
        'curtain': (0.55, 1, lambda i: mix(1.8, (rip(1.5, 400, 2200, 1.0), 0, 1), *[(tin(r(1800, 2600), 0.02, 0.08), 0.1 + k * 0.09, 0.25) for k in range(15)])),
        'spool': (0.55, 1, lambda i: mix(2.6, (b.run(46, [48 + k for k in (0, 4, 7, 11, 12, 16, 19, 23, 24, 28, 31, 35, 36)], 0.08, 1.2, 2.6), 0, 1), (b.play(14, [(1.05, 72, 1.4, 0.7)], 2.6), 0, 0.6), (rip(1.0, 300, 3000), 0, 0.25))),
    }
    for id, make in steps.items():
        fx[f'step_{id}'] = (0.17, 5, lambda i, make=make: make())
    for id, make in tells.items():
        fx[f'tell_{id}'] = (0.58, 2, lambda i, make=make: make())
    for id, make in stuff.items():
        fx[f'boss_{id}'] = (0.72, 2, lambda i, make=make: make())
    for id, make in mobs.items():
        fx[f'mob_{id}'] = (0.34, 2, lambda i, make=make: make())
    return fx


def level(x, loud):
    """Match the loudest twentieth of a second, which is what the ear goes by for something short."""
    n = int(0.05 * RATE)
    power = np.convolve(x**2, np.ones(n) / n, 'same').max()
    return np.tanh(x * loud * 0.34 / np.sqrt(power + 1e-12) / 0.95) * 0.95


def record_fx(b):
    gap = np.zeros(int(0.12 * RATE))
    tape, index, at = [gap], {}, len(gap)
    for name, (loud, takes, make) in effects(b).items():
        index[name] = []
        for i in range(takes):
            x = make(i)
            x = level(x - x.mean(), loud)
            x[-96:] *= np.linspace(1, 0, 96)
            index[name].append((at / RATE, len(x) / RATE))
            tape += [x, gap]
            at += len(x) + len(gap)
    write(AUDIO / 'fx.opus', np.concatenate(tape), 1, '80k', 'highpass=f=45,lowpass=f=11000')
    body = ''.join(f"  {k}: [{', '.join(f'[{s:.3f}, {d:.3f}]' for s, d in v)}],\n" for k, v in index.items())
    (ROOT / 'src/client/fx.gen.ts').write_text(
        '/** Made by tools/audio/effects.py: where each take sits in public/audio/fx.opus, [start, length] in seconds. */\n'
        f'export const FX = {{\n{body}}} satisfies Record<string, [number, number][]>;\n', newline='\n')
    print(f'{len(index)} effects, {sum(map(len, index.values()))} takes, {at / RATE:.0f}s, {(AUDIO / "fx.opus").stat().st_size // 1024} KB')


def write(path, x, channels, rate, filters):
    path.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', str(channels), '-i', '-',
                    '-af', filters, '-c:a', 'libopus', '-b:a', rate, str(path)], input=x.astype(np.float32).tobytes(), check=True)


# ---- ambience

LOOP = 32.0
# How loud a place is beside the others, where it ought not to be as loud.
HUSH = {'lane': 0.85, 'workroom': 0.8, 'hearth': 0.6, 'house': 0.8, 'still': 0.3, 'dawn': 0.7, 'morning': 0.5}


def wind(lo=150, hi=700, gusts=3, calm=0.35):
    """Air, breathing in a whole number of gusts so the loop meets itself."""
    t = secs(LOOP + 2) / LOOP
    g = calm + (1 - calm) * (0.5 + 0.3 * np.sin(2 * np.pi * gusts * t) + 0.2 * np.sin(2 * np.pi * (gusts * 2 + 1) * t + 1.3))
    return band(noise(LOOP + 2), lo, hi, 1) * g * 3


def scatter(make, count, lo=0.3, hi=1.0, pan=1.0):
    """The odd thing, here and there, left and right."""
    out = np.zeros((int((LOOP + 2) * RATE), 2))
    for _ in range(count):
        x = make()
        i = int(rng.uniform(0, LOOP) * RATE)
        n = min(len(x), len(out) - i)
        a = (rng.uniform(-pan, pan) + 1) * np.pi / 4
        g = rng.uniform(lo, hi)
        out[i:i + n, 0] += x[:n] * np.cos(a) * g
        out[i:i + n, 1] += x[:n] * np.sin(a) * g
    return out


def beat(make, every, gain=1.0):
    out = np.zeros((int((LOOP + 2) * RATE), 2))
    for k in range(round(LOOP / every)):
        x = make(k) * gain
        i = int(k * every * RATE)
        n = min(len(x), len(out) - i)
        out[i:i + n] += x[:n, None]
    return out


def hum(*notes):
    """A house humming to itself. Every note goes round a whole number of times, so the loop has no seam."""
    t = secs(LOOP + 2)
    breath = 0.6 + 0.4 * np.sin(2 * np.pi * 4 * t / LOOP)
    return sum(np.sin(2 * np.pi * round(f * LOOP) / LOOP * t + 0.25 * np.sin(2 * np.pi * 5 * t)) / (k + 1) for k, f in enumerate(notes)) * breath


wide = lambda make: np.stack([make(), make()], 1)


def places(b):
    r = rng.uniform
    creak = lambda: np.sin(slide(0.9, r(90, 130), r(150, 210), r(120, 160))) * band(noise(0.9), 150, 1400) * 3 * swell(0.9, 0.5, 1)
    drip = lambda: mix(0.5, (blob(r(700, 1000), r(1400, 2000), 0.05), 0, 1), (blob(700, 1300, 0.04), 0.16, 0.25))
    tick = lambda k: wood(1500 if k % 2 else 1150, 0.012, 0.08)
    bubble = lambda: blob(r(160, 420), r(450, 1100), r(0.06, 0.16))
    cricket = lambda: mix(0.6, *[(np.sin(2 * np.pi * 4100 * secs(0.03)) * swell(0.03, 0.5, 1), k * 0.055, 1) for k in range(int(r(3, 9)))])
    chirp = lambda: whistle(0.2, r(1800, 2600), r(2600, 3400), r(1900, 2500), breath=0)
    sizzle = lambda: band(noise(1.4), 3000, 9000) * swell(1.4, 0.3, 1)
    flutter = lambda: mix(0.6, *[(band(noise(0.05), 300, 1600) * swell(0.05, 0.4, 1), k * 0.05, 1) for k in range(10)])
    sleigh = lambda k: tin(5200, 0.05, 0.2) if k % 4 in (0, 2, 3) else np.zeros(100)
    fire = lambda: puff(1500, 6000, 0.006, 0.04, 0.001)
    stitch = lambda k: mix(0.16, (puff(1500, 7000, 0.003, 0.03, 0.0005), 0, 0.5), (wood(1400, 0.01, 0.06), 0.01, 0.35), (thud(130, 0.025, 0.1), 0.05, 0.5))
    return {
        'title': 0.6 * wide(lambda: wind(120, 500, 2)) + scatter(fire, 160, 0.2, 0.9),
        'box': 0.35 * wide(lambda: wind(120, 420, 2)) + beat(tick, 1.0, 0.25) + scatter(fire, 220, 0.2, 0.9) + scatter(creak, 3, 0.3, 0.6),
        'quilt': 0.9 * wide(lambda: wind(220, 900, 3, 0.2)) + scatter(chirp, 14, 0.1, 0.35) + scatter(lambda: mix(0.7, *[(puff(150, 900, 0.05, 0.2, 0.01), n * 0.12, 1) for n in range(4)]), 9, 0.3, 0.8) + scatter(lambda: bell(r(1500, 2600), 0.6, 1.6), 7, 0.03, 0.12),
        'drawer': 0.8 * wide(lambda: wind(90, 330, 2)) + scatter(creak, 7, 0.4, 0.9) + scatter(lambda: glass(r(1800, 2600), 0.05, 0.2), 10, 0.1, 0.35) + scatter(lambda: puff(200, 900, 0.2, 0.7, 0.1), 8, 0.2, 0.5),
        'laundry': 1.3 * wide(lambda: wind(200, 1300, 4, 0.2)) + scatter(lambda: mix(0.8, *[(puff(120, 900, 0.05, 0.2, 0.01), k * 0.13, 1) for k in range(int(r(2, 6)))]), 14, 0.4, 1) + scatter(chirp, 9, 0.1, 0.3) + scatter(lambda: wood(r(500, 700), 0.03, 0.15), 10, 0.1, 0.3),
        'pantry': 0.3 * wide(lambda: wind(80, 260, 2)) + scatter(bubble, 260, 0.15, 0.6, 0.5) + scatter(sizzle, 6, 0.1, 0.3) + scatter(drip, 14, 0.2, 0.6) + scatter(lambda: tin(r(500, 900), 0.12, 0.5), 5, 0.1, 0.25),
        'attic': 1.0 * wide(lambda: wind(140, 620, 3)) + scatter(creak, 9, 0.4, 1) + scatter(lambda: b.run(10, [int(r(76, 88)) for _ in range(3)], 0.35, 0.5, 1.6, 0.4), 4, 0.15, 0.3) + scatter(lambda: puff(300, 2500, 0.01, 0.06, 0.001), 300, 0.05, 0.2),
        'machine': 0.8 * wide(lambda: band(noise(LOOP + 2), 45, 190)) + beat(lambda k: tin(300, 0.04, 0.2) if k % 2 else thud(70, 0.06, 0.2), 0.5, 0.5) + beat(lambda k: ratchet(0.4, 24, 24, 1300, 0.008), 2.0, 0.22) + scatter(lambda: band(noise(1.0), 1800, 7000) * swell(1.0, 0.15, 1), 6, 0.15, 0.4),
        'jar': 0.4 * wide(lambda: wind(300, 900, 2)) + scatter(lambda: glass(r(1300, 3200), 0.12, 0.5), 55, 0.08, 0.4) + scatter(lambda: mix(0.6, *[(wood(r(1200, 2200), 0.012, 0.06), k * r(0.03, 0.06), 0.8) for k in range(9)]), 8, 0.2, 0.5),
        'floor': 0.9 * wide(lambda: band(noise(LOOP + 2), 40, 150)) + scatter(drip, 26, 0.2, 0.8) + scatter(flutter, 16, 0.2, 0.7) + scatter(creak, 5, 0.3, 0.7),
        'globe': 1.0 * wide(lambda: wind(500, 1900, 3, 0.1)) + beat(sleigh, 0.5, 0.12) + scatter(lambda: glass(r(2400, 4800), 0.35, 0.9), 30, 0.05, 0.25),
        'spice': 1.2 * wide(lambda: wind(260, 1100, 3, 0.25)) + 0.35 * wide(lambda: band(noise(LOOP + 2), 3500, 9000, 1) * (0.5 + 0.5 * np.sin(2 * np.pi * 5 * secs(LOOP + 2) / LOOP))) + scatter(cricket, 18, 0.03, 0.12) + scatter(lambda: ratchet(0.5, 30, 45, 2600, 0.006), 5, 0.1, 0.3),
        'reef': 1.5 * wide(lambda: wind(60, 320, 4, 0.2)) + scatter(bubble, 200, 0.1, 0.5) + scatter(lambda: mix(1.2, *[(blob(200 + 50 * k, 500 + 70 * k, 0.09), k * 0.1, 1) for k in range(10)]), 9, 0.2, 0.6) + scatter(lambda: whistle(1.6, r(180, 240), r(300, 380), r(200, 260), breath=0, wobble=0.02), 3, 0.08, 0.2),
        'jungle': 0.5 * wide(lambda: wind(200, 800, 2)) + scatter(cricket, 110, 0.05, 0.22) + scatter(drip, 40, 0.15, 0.6) + scatter(chirp, 16, 0.1, 0.35) + scatter(lambda: whistle(0.7, 500, 760, 520, breath=0.1), 5, 0.1, 0.25) + scatter(flutter, 8, 0.1, 0.4),
        'moon': 0.8 * wide(lambda: wind(180, 620, 2, 0.5)) + scatter(lambda: bell(r(1500, 3400), 0.8, 1.8), 16, 0.03, 0.14) + scatter(lambda: band(noise(0.5), 1200, 7000) * np.repeat(rng.uniform(0, 1, 400) ** 3, 60) * swell(0.5, 0.4, 1), 12, 0.1, 0.4) + scatter(creak, 4, 0.2, 0.4),
        'musicbox': 0.5 * wide(lambda: band(noise(LOOP + 2), 60, 240)) + beat(lambda k: ratchet(0.3, 12, 12, 1500, 0.006), 1.0, 0.2) + scatter(lambda: b.play(10, [(0, int(r(72, 92)), 0.4, 0.5)], 1.0), 26, 0.08, 0.3) + scatter(creak, 4, 0.2, 0.5),
        'sill': 1.3 * wide(lambda: wind(240, 1500, 4, 0.15)) + scatter(lambda: glass(r(2200, 4200), 0.3, 0.8), 18, 0.05, 0.2) + scatter(chirp, 6, 0.08, 0.25) + scatter(creak, 5, 0.2, 0.6) + scatter(lambda: band(noise(0.9), 900, 4200) * swell(0.9, 0.3, 1), 7, 0.15, 0.4),
        # An empty theatre: ropes and sandbags aloft, gas in the footlights, and now and then a seat going up by itself.
        'theatre': 0.6 * wide(lambda: wind(90, 380, 2)) + scatter(creak, 12, 0.3, 0.9) + scatter(fire, 120, 0.1, 0.5) + scatter(lambda: mix(0.6, (wood(r(260, 340), 0.05, 0.2), 0, 1), (wood(r(260, 340), 0.04, 0.2), 0.12, 0.4)), 5, 0.15, 0.4) + scatter(lambda: b.run(0, [int(r(60, 80))], 0.1, 1.2, 1.4, 0.3), 3, 0.06, 0.16) + scatter(lambda: rip(1.1, 260, 700, 1.0) * swell(1.1, 0.5, 1), 6, 0.2, 0.5),
        # Behind the storybook: an empty house, and a clock nobody winds.
        'house': 0.8 * wide(lambda: wind(130, 560, 2)) + beat(tick, 1.0, 0.45) + scatter(creak, 5, 0.3, 0.8),
        # The storybook's other pictures (PLATES in client/score.ts). New ones go last, or the ones above come out different.
        # Snow at night, and the house that hummed.
        'lane': 0.9 * wide(lambda: wind(160, 900, 3, 0.25)) + 0.1 * wide(lambda: hum(98, 196, 392)) + beat(lambda k: band(stitch(k), 80, 500), 0.25, 0.12),
        # The two of them at work: her foot, its needle, a good fire.
        'workroom': 0.25 * wide(lambda: wind(80, 300, 2)) + beat(stitch, 0.25, 0.2) + beat(lambda k: wood(170 if k % 2 else 140, 0.05, 0.2), 0.5, 0.16) + beat(tick, 1.0, 0.12) + scatter(fire, 260, 0.2, 0.9),
        # The front door open on a winter evening.
        'doorway': 1.3 * wide(lambda: wind(190, 1300, 4, 0.3)) + beat(tick, 1.0, 0.14) + scatter(creak, 3, 0.2, 0.5),
        # A room with somebody's candle still burning in it.
        'hearth': 0.3 * wide(lambda: band(noise(LOOP + 2), 60, 220)) + scatter(fire, 420, 0.2, 1) + scatter(lambda: puff(200, 1200, 0.05, 0.2, 0.01), 10, 0.1, 0.3) + beat(tick, 1.0, 0.1),
        # It sewed, and it sewed.
        'sewing': 0.8 * wide(lambda: wind(160, 900, 3, 0.25)) + beat(stitch, 0.125, 0.5) + beat(lambda k: rip(0.6, 500, 2400) * swell(0.6, 0.5, 1), 2.0, 0.3),
        # The same, through a very thick door.
        'behind': 0.7 * wide(lambda: band(noise(LOOP + 2), 45, 160)) + beat(lambda k: thud(56 if k % 2 else 70, 0.12, 0.45), 0.8, 0.9) + beat(lambda k: band(stitch(k), 60, 420), 0.2, 0.5) + scatter(creak, 4, 0.2, 0.5),
        # Nothing going at all.
        'still': 1.0 * wide(lambda: wind(90, 320, 2, 0.6)) + scatter(creak, 2, 0.2, 0.4),
        'dawn': 0.6 * wide(lambda: wind(240, 900, 3, 0.3)) + scatter(chirp, 34, 0.1, 0.5) + scatter(lambda: mix(0.7, (chirp(), 0, 1), (chirp(), 0.2, 0.8), (chirp(), 0.38, 0.6)), 12, 0.1, 0.4),
        # The same birds, through the window.
        'morning': 0.4 * wide(lambda: wind(130, 500, 2)) + scatter(lambda: band(chirp(), 300, 1800), 34, 0.1, 0.5) + scatter(creak, 3, 0.2, 0.5) + scatter(lambda: puff(300, 2500, 0.01, 0.06, 0.001), 40, 0.05, 0.2),
    }


def record_air(b, only):
    n = int(LOOP * RATE)
    for name, x in places(b).items():
        if only and name not in only:
            continue
        # Crossfade the spare two seconds over the start, so the loop has no seam.
        k = len(x) - n
        w = np.linspace(0, 1, k)[:, None]
        loop = x[:n].copy()
        loop[:k] = loop[:k] * np.sqrt(w) + x[n:] * np.sqrt(1 - w)
        loop *= 0.07 * HUSH.get(name, 1) / np.sqrt((loop**2).mean())
        write(AUDIO / f'air/{name}.opus', np.tanh(loop), 2, '56k', 'highpass=f=50,lowpass=f=9000')
        print(f'{name:10} {(AUDIO / f"air/{name}.opus").stat().st_size // 1024} KB', flush=True)


def main():
    b = Band(Path(sys.argv[1]))
    what = sys.argv[2:3]
    if what != ['air']:
        record_fx(b)
    if what != ['fx']:
        record_air(b, sys.argv[3:])


if __name__ == '__main__':
    main()
