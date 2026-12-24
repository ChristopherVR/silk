"""Record the exported score and write public/audio/music/*.opus.

    cd tools/audio/strudel && pnpm export ../score.json
    python tools/audio/music.py <kit> tools/audio/score.json [song ...]

<kit> is made by tools/audio/kit.sh. players.py is the orchestra; this file is the hall, the microphones and
the mastering. A song with a hot layer makes two files of exactly the same length: <song>.opus and <song>.heat.opus.
"""
import json, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
from scipy.fft import irfft, next_fast_len, rfft
from scipy.ndimage import maximum_filter1d, uniform_filter1d
from scipy.signal import butter, fftconvolve, sosfilt

from players import RATE, Orchestra

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'public/audio/music'
TAIL = 4.5

# Where everyone sits: (how far back 0..1, stereo width 0..1, lowest useful frequency, brightness in dB).
SEATS = {
    'drums': (0.3, 1.0, 35, 1), 32: (0.12, 0.2, 38, 0), 0: (0.3, 0.8, 60, 1), 3: (0.3, 0.7, 90, 1), 48: (0.6, 1.0, 45, 1.5), 44: (0.65, 1.0, 120, 0), 52: (0.8, 1.0, 120, 1), 60: (0.7, 0.8, 80, 0),
    61: (0.5, 0.8, 90, 0.5), 56: (0.4, 0.4, 150, 0), 57: (0.45, 0.4, 70, 0), 58: (0.5, 0.4, 38, 0), 47: (0.65, 0.7, 35, 0), 46: (0.45, 0.9, 60, 1), 40: (0.35, 0.4, 170, -1), 42: (0.35, 0.4, 55, 0),
    71: (0.35, 0.4, 130, 0), 73: (0.4, 0.4, 220, 0), 72: (0.5, 0.4, 400, -2), 10: (0.5, 0.8, 300, 0), 8: (0.5, 0.8, 200, 0), 9: (0.55, 0.8, 400, -2), 14: (0.75, 0.9, 100, -2),
}
SEAT = (0.4, 0.6, 90, 0)
# The bottom of the band needs less level than a meter thinks to be felt.
HEAVY = {32: -5, 58: -4, 47: -4, 67: -3, 42: -1.5, 57: -1, 'drums': -1.5}


def tone(x: np.ndarray, floor=0.0, low=0.0, lows=120.0, high=0.0, highs=5000.0) -> np.ndarray:
    """Every tone control at once: nothing below `floor`, and shelves of `low` and `high` dB."""
    n = next_fast_len(len(x) + RATE // 4, real=True)
    f = np.fft.rfftfreq(n, 1 / RATE) + 1e-9
    curve = np.ones_like(f)
    if floor:
        curve /= np.sqrt(1 + (floor / f) ** 4)
    curve *= 1 + (10 ** (low / 20) - 1) / np.sqrt(1 + (f / lows) ** 2)
    curve *= 1 + (10 ** (high / 20) - 1) / np.sqrt(1 + (highs / f) ** 2)
    return irfft(rfft(x, n, axis=0) * curve[:, None], n, axis=0)[: len(x)]


def hall(seconds: float) -> np.ndarray:
    """A concert hall with nobody in it: a few clear reflections off the walls, then a tail whose highs die first."""
    rng = np.random.default_rng(7)
    n = int(RATE * seconds * 1.25)
    t = np.arange(n) / RATE
    ir = np.zeros((n, 2))
    white = rng.standard_normal((n, 2))
    for lo, hi, life in ((60, 250, 1.1), (250, 1000, 1.0), (1000, 3500, 0.78), (3500, 9000, 0.42), (9000, 16000, 0.2)):
        ir += sosfilt(butter(2, [lo, hi], 'bandpass', fs=RATE, output='sos'), white, axis=0) * np.exp(-6.9 * t / (seconds * life))[:, None]
    ir *= (np.clip((t - 0.018) / 0.06, 0, 1) ** 1.5)[:, None]
    ir /= np.sqrt((ir**2).sum(0))
    for ms, gain, left in ((11, 0.5, 0.8), (17, 0.42, 0.2), (23, 0.36, 0.65), (31, 0.3, 0.3), (41, 0.24, 0.75), (53, 0.18, 0.25)):
        ir[int(ms / 1000 * RATE)] += gain * np.array([left, 1 - left])
    return ir


def loudness(x: np.ndarray) -> float:
    """How loud it sounds, roughly as broadcasters measure it."""
    k = tone(x, floor=60, high=4, highs=1700)
    p = uniform_filter1d((k**2).sum(1), int(0.4 * RATE))[:: int(0.1 * RATE)]
    p = p[p > 1e-7]
    if not len(p):
        return -99.0
    return -0.69 + 10 * np.log10(p[p > p.mean() * 0.1].mean())


def perform(notes: list, vel: float, beat: float, beats: int, drums: bool, arc, rng) -> list:
    """Turn dots on a page into somebody playing them."""
    out = []
    drift = 0.0
    keys = [k for _, _, k in notes]
    middle, spread = np.mean(keys), np.std(keys) + 1e-6
    for on, length, key in sorted(notes):
        # Wander a little ahead or behind, and always come back.
        drift = 0.85 * drift + rng.normal(0, 0.0022)
        bar = on / (beat * beats)
        off_beat = 0.1 < on / beat % 1 < 0.9
        v = 0.34 + 0.56 * vel + (0.07 if bar % 1 < 0.02 or bar % 1 > 0.98 else 0)
        v -= (0.13 if drums else 0.045) if off_beat else 0
        # Phrases rise to their third bar, and lines get keener as they climb.
        v += 0.07 * np.sin(np.pi * min(1, bar % 4 / 3.4)) + (0 if drums else 0.035 * np.clip((key - middle) / spread, -1.5, 1.5))
        v = float(np.clip((v + rng.normal(0, 0.03)) * 10 ** (arc(on) / 28), 0.08, 1))
        out.append((max(0.0, on + drift + rng.normal(0, 0.0015 if drums else 0.003)), length, key, v))
    return sorted(out)


def band(who: Orchestra, song: dict, parts: list, rng) -> np.ndarray:
    """Everyone in the room, unlevelled, with the room."""
    length = song['seconds'] + TAIL
    dry, wet = np.zeros((2, int(length * RATE), 2))
    marks = song['marks']

    def arc(t):
        """Loudness in dB: the record grows from its first section to its last, and leans into every join."""
        if song['sting']:
            return 0.0
        i = max(k for k, m in enumerate(marks[:-1]) if m <= t + 1e-6)
        k = (t - marks[i]) / (marks[i + 1] - marks[i])
        return -3 + 3 * i / max(1, len(marks) - 2) + 6.4 * max(0, k - 0.75)

    for p in parts:
        if not p['notes']:
            continue
        drums = p['program'] < 0
        notes = perform(p['notes'], p['vel'], song['beat'], song['beats'], drums, arc, rng)
        # Most parts sit out most of the record, so only record them where they play.
        first = max(0, int((notes[0][0] - 0.05) * RATE))
        last = min(len(dry), int((max(on + n for on, n, _, _ in notes) + 4) * RATE))
        notes = [(on - first / RATE, n, k, v) for on, n, k, v in notes]
        x = who.part((40 if p['kit'] else 32) if drums else p['program'], 128 if drums else 0, notes, (last - first) / RATE, rng).astype(np.float64)
        far, width, floor, bright = SEATS.get('drums' if drums else p['program'], SEAT)
        x = tone(x, floor=floor, high=bright)
        loud = loudness(x)
        if loud < -90:
            print(f'  program {p["program"]} is silent')
            continue
        # Instruments are recorded at all sorts of levels, so balance by loudness and let the chart decide who leads.
        x *= 10 ** ((-26 - loud + HEAVY.get('drums' if drums else p['program'], 0)) / 20) * (p['vel'] / 0.6) ** 1.7
        middle, side = x.mean(1), (x[:, 0] - x[:, 1]) / 2 * width
        angle = (p['pan'] * 0.9 + 1) * np.pi / 4
        x = np.stack([middle * np.cos(angle) * 1.41 + side, middle * np.sin(angle) * 1.41 - side], 1)
        here = slice(first, first + len(x))
        dry[here] += x * (1 - 0.35 * far * song['wet'])
        wet[here] += x * (0.25 + far) * song['wet']
    ir = hall(1.3 + 1.9 * song['wet'])
    mix = dry + 0.55 * np.stack([fftconvolve(wet[:, c], ir[:, c])[: len(wet)] for c in (0, 1)], 1)
    if not song['sting']:
        # Fold the ringing end over the beginning, so the record loops without a seam.
        n = round(song['seconds'] * RATE)
        loop = mix[:n].copy()
        loop[: len(mix) - n] += mix[n:]
        mix = loop
    return mix


def master(mix: np.ndarray, target: float, looped: bool) -> np.ndarray:
    """Glue, warmth and level."""
    # Run a few seconds round the join first, so the compressor is already breathing when the loop comes back.
    lead = min(3 * RATE, len(mix)) if looped else 0
    x = np.concatenate([mix[len(mix) - lead:], mix, mix[:RATE if looped else 0]])
    x = tone(tone(x, floor=34, high=3, highs=1500), high=1.5, highs=7000)
    # Open up a soft, dark piece, so a quiet scene doesn't sound like it is next door.
    power = np.abs(rfft(x.mean(1))) ** 2
    dark = -13 - 10 * np.log10(power[int(2500 * len(x) / RATE):].sum() / power.sum())
    x = tone(x, high=float(np.clip(dark, 0, 7)), highs=3000)
    x *= 10 ** ((-18 - loudness(x)) / 20)
    # Two to one, slowly, on both sides together.
    level = 10 * np.log10(uniform_filter1d((x**2).sum(1), int(0.12 * RATE)) + 1e-9)
    x *= 10 ** (-uniform_filter1d(np.maximum(0, level + 19) * 0.45, int(0.08 * RATE)) / 20)[:, None]
    x *= 10 ** ((target - loudness(x)) / 20)
    # Tape: rounds the tops off before the limiter has to.
    x = np.tanh(x * 1.1) / 1.1
    top = maximum_filter1d(np.abs(x).max(1), int(0.006 * RATE))
    x *= uniform_filter1d(np.minimum(1, 0.84 / (top + 1e-9)), int(0.004 * RATE))[:, None]
    return x[lead: lead + len(mix)]


def press(name: str, x: np.ndarray) -> str:
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '2', '-i', '-', '-c:a', 'libopus', '-b:a', '96k', str(OUT / f'{name}.opus')],
                   input=x.astype(np.float32).tobytes(), check=True)
    return f"{name:16} {len(x) / RATE:5.1f}s  peak {np.abs(x).max():.2f}  {loudness(x):.1f} dB  {(OUT / f'{name}.opus').stat().st_size // 1024} KB"


orchestra = None


def record(job: tuple) -> str:
    global orchestra
    kit, name, song = job
    orchestra = orchestra or Orchestra(Path(kit))
    rng = np.random.default_rng(sum(map(ord, name)))
    loops = not song['sting']
    said = [press(name, master(band(orchestra, song, song['parts'], rng), -17, loops))]
    if 'heat' in song:
        # A little under the band it joins, so the tune still leads.
        said.append(press(f'{name}.heat', master(band(orchestra, song, song['heat'], rng), -19.5, loops)))
    return '\n'.join(said)


def main() -> None:
    kit, score = sys.argv[1], json.loads(Path(sys.argv[2]).read_text())
    only = sys.argv[3:]
    OUT.mkdir(parents=True, exist_ok=True)
    with ProcessPoolExecutor(max_workers=3) as pool:
        for said in pool.map(record, [(kit, n, s) for n, s in score.items() if not only or n in only]):
            print(said, flush=True)


if __name__ == '__main__':
    main()
