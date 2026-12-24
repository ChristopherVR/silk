"""The orchestra: one player per instrument, made from real recordings where there are good ones.

A sampler rather than a synthesiser. Notes are recordings of somebody playing them; what this file adds is what
a player does between the notes: leaning into a line, slurring, swelling through a long note, and not quite
landing where the metronome did. See README.md for where the recordings come from.
"""
import re
from functools import lru_cache
from pathlib import Path

import numpy as np
import soundfile as sf
import tinysoundfont
from scipy.signal import butter, resample_poly, sosfilt

RATE = 48000
NOTE = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}

# name: (folder, semitones to add to the name, how it speaks). `sus` is blown or bowed; `ring` is struck or plucked.
RECORDED = {
    'piano': ('salamander', 0, 'ring'),
    **{n: (f'vsco/{n}', 12, 'sus') for n in ('violins', 'celli', 'horn', 'trombone', 'tuba')},
    **{n: (f'tonejs/{n}', 0, 'sus') for n in ('violin', 'cello', 'contrabass', 'clarinet', 'flute', 'trumpet', 'bassoon', 'saxophone', 'harmonium')},
    **{n: (f'tonejs/{n}', 0, 'ring') for n in ('harp', 'xylophone', 'guitar-nylon', 'guitar-acoustic')},
}


def pitch(x, sr):
    """What note is this really? Names are only roughly right, and players are never at 440."""
    s = x[int(0.12 * sr): int(0.45 * sr)]
    if len(s) < 4096:
        return None
    ac = np.fft.irfft(np.abs(np.fft.rfft(s - s.mean(), 1 << 17)) ** 2)[: len(s)]
    lo, hi = int(sr / 2200), min(int(sr / 28), len(s) - 2)
    ac /= ac[0] + 1e-12
    best = ac[lo:hi].max()
    for k in range(lo, hi):
        if ac[k] > 0.88 * best and ac[k] >= ac[k - 1] and ac[k] >= ac[k + 1]:
            # Between samples matters up here: a parabola through the peak.
            a, b, c = ac[k - 1], ac[k], ac[k + 1]
            return 69 + 12 * np.log2(sr / (k + 0.5 * (a - c) / (a - 2 * b + c + 1e-12)) / 440)
    return None


class Recorded:
    """One instrument's recordings, trimmed, tuned and evened out."""

    def __init__(self, kit: Path, name: str):
        folder, up, self.speaks = RECORDED[name]
        self.zones: dict[int, list] = {}
        order = lambda f: [int(d) if d.isdigit() else d for d in re.split(r'(\d+)', f.name)]
        for f in sorted((kit / folder).iterdir(), key=order):
            m = re.search(r'(?:^|_)([A-G])(#|s)?(-?\d)', f.name)
            if f.suffix not in ('.wav', '.ogg') or not m:
                continue
            key = NOTE[m[1]] + bool(m[2]) + (int(m[3]) + 1) * 12 + up
            x, sr = sf.read(f, always_2d=True, dtype='float32')
            loud = np.abs(x.mean(1))
            x = x[max(0, int(np.argmax(loud > 0.06 * loud.max())) - int(0.004 * sr)):]
            heard = pitch(x.mean(1), sr)
            off = heard - key if heard is not None and abs(heard - key) < 0.6 else 0.0
            # How long it takes to speak. Bows are slow; a tune at two hundred beats a minute is not.
            swell = np.sqrt(np.convolve(x[: int(0.8 * sr)].mean(1) ** 2, np.ones(sr // 50) / (sr // 50), 'same'))
            bloom = float(np.argmax(swell > 0.6 * swell.max()) / sr) if self.speaks == 'sus' else 0.0
            # Even loudness from note to note; the player puts the dynamics back.
            body = x[: int((1.2 if self.speaks == 'sus' else 0.35) * sr)]
            self.zones.setdefault(key, []).append((x[: int(9 * sr)] / (np.sqrt((body**2).mean()) + 1e-9) * 0.1, sr, off, bloom))
        self.keys = np.array(sorted(self.zones))

    @lru_cache(maxsize=400)
    def note(self, key: int, layer: int, cents: int) -> tuple[np.ndarray, float]:
        """The recording nearest this note, retuned to it, and how long it takes to speak. `layer` is 0..9, soft to loud."""
        near = int(self.keys[np.argmin(np.abs(self.keys - key))])
        takes = self.zones[near]
        x, sr, off, bloom = takes[layer * len(takes) // 10]
        ratio = 2 ** ((key - near - off + cents / 100) / 12) * sr / RATE
        # Oversample before stepping through at a new speed, so high notes stay clean.
        up = resample_poly(x, 2, 1, axis=0)
        at = np.arange(0, len(up) - 2, ratio * 2)
        i = at.astype(int)
        f = (at - i)[:, None].astype(np.float32)
        return (up[i] * (1 - f) + up[i + 1] * f).astype(np.float32), bloom * sr / RATE / ratio


def shade(x: np.ndarray, vel: float) -> np.ndarray:
    """Playing softly is darker, not just quieter."""
    top = 2200 + 13000 * vel**1.5
    return x if top > 13500 else sosfilt(butter(1, top, 'lowpass', fs=RATE, output='sos'), x, axis=0)


class Orchestra:
    def __init__(self, kit: Path):
        self.kit = kit
        self.synth = tinysoundfont.Synth(gain=-6, samplerate=RATE)
        self.font = self.synth.sfload(str(kit / 'MuseScore_General_Full.sf2'))
        self.made: dict[str, Recorded] = {}

    def play(self, name: str, notes: list, seconds: float, rng, cents=0, late=0.0) -> np.ndarray:
        """notes: (when, how long, key, 0..1 loudness), in order."""
        inst = self.made.get(name) or self.made.setdefault(name, Recorded(self.kit, name))
        out = np.zeros((int(seconds * RATE) + RATE, 2), np.float32)
        sus = inst.speaks == 'sus'
        lo, hi = inst.keys[0] - 5, inst.keys[-1] + 7
        # A line is slurred where one note runs into the next, and nothing else is being played.
        line = sus and all(b[0] - a[0] > 0.03 for a, b in zip(notes, notes[1:]))
        end = -9.0
        for i, (on, length, key, vel) in enumerate(notes):
            while key < lo:
                key += 12
            while key > hi:
                key -= 12
            slur = line and 0 <= on - end < 0.045
            joins = line and i + 1 < len(notes) and notes[i + 1][0] - on - length < 0.05
            x, bloom = inst.note(int(key), int(min(9, vel * 10)), cents + int(rng.integers(-1, 2)) * 3)
            # Long notes start early and bloom onto the beat; quick ones cut straight to the sound.
            early = min(0.09, bloom * 0.5) if length > 0.5 and not slur else 0.0
            skip = int((max(bloom, 0.07) if slur else bloom - early) * RATE)
            hold = length + early + (0.05 if joins else 0)
            tail = 0.09 if sus else 0.22
            at = max(0, int((on + late - early) * RATE))
            n = min(int((hold + tail * 4) * RATE), len(x) - skip, len(out) - at)
            if n < 64:
                continue
            t = np.arange(n) / RATE
            env = np.where(t < hold, 1, np.exp(-(t - hold) / tail)) * np.clip((n / RATE - t) / 0.02, 0, 1)
            env *= np.clip(t / (0.03 if slur else 0.014 + early * 0.6 if sus else 0.0015), 0, 1)
            if sus and length > 0.45:
                # Lean in, grow, and let go.
                env *= 0.8 + 0.28 * np.sin(np.pi * np.clip(t / hold, 0, 1) ** 0.8)
            y = shade(x[skip: skip + n], vel) * env[:, None] * (0.12 + 0.88 * vel) ** 1.6
            out[at: at + n] += y
            end = on + length
        return out[: int(seconds * RATE)]

    def general(self, program: int, bank: int, notes: list, seconds: float) -> np.ndarray:
        """Whoever we have no recordings of."""
        s = self.synth
        s.sounds_off(0)
        s.program_select(0, self.font, bank, program, bank == 128)
        events = sorted([(on, 1, k, int(np.clip(26 + v * 100, 20, 126))) for on, _, k, v in notes] + [(on + max(0.04, n), 0, k, 0) for on, n, k, _ in notes])
        out = np.zeros((int(seconds * RATE), 2), np.float32)
        at = 0
        for t, on, key, v in [*events, (seconds, 2, 0, 0)]:
            to = min(int(t * RATE), len(out))
            if to > at:
                out[at:to] = np.frombuffer(s.generate(to - at), np.float32).reshape(-1, 2)
                at = to
            if on == 1:
                s.noteon(0, key, v)
            elif on == 0:
                s.noteoff(0, key)
        return out

    def part(self, program: int, bank: int, notes: list, seconds: float, rng) -> np.ndarray:
        play = lambda name, some=notes, **k: self.play(name, some, seconds, rng, **k)
        low = lambda key: [n for n in notes if n[2] < key]
        high = lambda key: [n for n in notes if n[2] >= key]
        solo = {0: 'piano', 40: 'violin', 42: 'cello', 46: 'harp', 13: 'xylophone', 24: 'guitar-nylon', 25: 'guitar-acoustic', 56: 'trumpet', 57: 'trombone', 58: 'tuba',
                65: 'saxophone', 66: 'saxophone', 70: 'bassoon', 71: 'clarinet', 72: 'flute', 73: 'flute', 20: 'harmonium'}
        if bank == 128:
            return self.general(program, bank, notes, seconds)
        if program == 3:
            # Two strings to a note, and neither quite in tune.
            return play('piano', cents=9) * 0.7 + play('piano', cents=-10, late=0.004) * 0.7 + self.general(3, 0, notes, seconds) * 0.25
        if program == 48:
            # Two passes of the same desks, a breath apart, spread across the room.
            a, b = [play('violins', high(55), cents=c, late=t) + play('celli', low(62), cents=-c, late=t) for c, t in ((-4, 0.0), (6, 0.014))]
            return np.stack([a[:, 0] * 0.8 + b[:, 1] * 0.5, b[:, 0] * 0.8 + a[:, 1] * 0.5], 1) + play('contrabass', low(46)) * 0.5
        if program == 60:
            return play('horn', cents=-3) + play('horn', cents=5, late=0.011)[:, ::-1] * 0.8
        if program == 61:
            top, bottom = high(60), low(67)
            return play('trumpet', top) * 0.7 + play('trumpet', top, cents=8, late=0.008) * 0.45 + play('trombone', bottom, late=0.004) * 0.8 + play('horn', bottom, late=0.01) * 0.4
        return play(solo[program]) if program in solo else self.general(program, bank, notes, seconds)
