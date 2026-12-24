"""Play the exported score on a General MIDI soundfont and write public/audio/music/*.opus.

    cd tools/audio/strudel && pnpm export score.json
    python tools/audio/music.py <kit> <score.json> [song ...]

<kit> is a folder holding gm.sf2 (see README.md here).
"""
import json, subprocess, sys
from pathlib import Path

import numpy as np
import tinysoundfont

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'public/audio/music'
RATE = 48000
TAIL = 3.5


def reverb(seed: int, seconds: float = 1.7) -> np.ndarray:
    """A small wooden hall, made of fading noise."""
    rng = np.random.default_rng(seed)
    n = int(RATE * seconds)
    t = np.arange(n) / RATE
    ir = rng.standard_normal((n, 2)) * np.exp(-t * 4.6)[:, None]
    # Highs die first.
    k = np.hanning(9)
    dull = np.stack([np.convolve(ir[:, c], k / k.sum(), 'same') for c in (0, 1)], 1)
    mix = np.clip(t / 0.25, 0, 1)[:, None]
    ir = ir * (1 - mix) * 0.4 + dull * (0.4 + 0.6 * mix)
    ir[: int(0.012 * RATE)] = 0
    return ir / np.sqrt((ir**2).sum(0))


def convolve(x: np.ndarray, ir: np.ndarray) -> np.ndarray:
    n = 1 << int(np.ceil(np.log2(len(x) + len(ir))))
    return np.fft.irfft(np.fft.rfft(x, n, axis=0) * np.fft.rfft(ir, n, axis=0), n, axis=0)[: len(x)]


def stem(synth, font: int, program: int, kit: int, notes: list, vel: float, seconds: float, rng) -> np.ndarray:
    """One instrument, start to finish."""
    synth.sounds_off(0)
    synth.program_select(0, font, 128 if program < 0 else 0, kit if program < 0 else program, program < 0)
    events = []
    for on, length, key in notes:
        # Players are not machines: a few milliseconds and a few shades of loudness either way.
        on = max(0.0, on + rng.normal(0, 0.004))
        v = int(np.clip(58 + vel * 52 + rng.normal(0, 5), 30, 124))
        events.append((on, 1, key, v))
        events.append((on + max(0.04, length), 0, key, 0))
    events.sort()
    out = np.zeros((int(seconds * RATE), 2), np.float32)
    at = 0
    for t, on, key, v in events:
        to = min(int(t * RATE), len(out))
        if to > at:
            out[at:to] = np.frombuffer(synth.generate(to - at), np.float32).reshape(-1, 2)
            at = to
        synth.noteon(0, key, v) if on else synth.noteoff(0, key)
    if at < len(out):
        out[at:] = np.frombuffer(synth.generate(len(out) - at), np.float32).reshape(-1, 2)
    return out


def main() -> None:
    kit, score = Path(sys.argv[1]), json.loads(Path(sys.argv[2]).read_text())
    only = sys.argv[3:]
    synth = tinysoundfont.Synth(gain=-6, samplerate=RATE)
    font = synth.sfload(str(kit / 'gm.sf2'))
    halls = reverb(1)
    OUT.mkdir(parents=True, exist_ok=True)
    for name, song in score.items():
        if only and name not in only:
            continue
        rng = np.random.default_rng(sum(map(ord, name)))
        length = song['seconds'] + TAIL
        mix = np.zeros((int(length * RATE), 2))
        for p in song['parts']:
            if not p['notes']:
                continue
            x = stem(synth, font, p['program'], p['kit'], p['notes'], p['vel'], length, rng).astype(np.float64)
            mono = x.mean(1)
            # Soundfont presets differ wildly in level, so balance by ear-like loudness, not by preset.
            loud = np.abs(mono) > 0.05 * (np.abs(mono).max() + 1e-9)
            rms = np.sqrt((mono[loud] ** 2).mean()) if loud.any() else 0
            if rms < 1e-6:
                print(f'  {name}: program {p["program"]} is silent')
                continue
            mono *= 0.1 * p['vel'] ** 1.6 / rms
            angle = (p['pan'] + 1) * np.pi / 4
            mix += np.stack([mono * np.cos(angle), mono * np.sin(angle)], 1) * np.sqrt(2)
        mix += convolve(mix, halls) * song['wet'] * 0.5
        n = int(song['seconds'] * RATE)
        if song['sting']:
            pass
        else:
            # Fold the ringing end over the beginning, so the record loops without a seam.
            loop = mix[:n].copy()
            loop[: len(mix) - n] += mix[n:]
            mix = loop
        mix *= 0.115 / np.sqrt((mix**2).mean())
        mix = np.tanh(mix * 1.15) / 1.15
        # Old records have no floor-shaking bass and no sparkle, but these are not that old.
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '2', '-i', '-',
                        '-af', 'highpass=f=70:p=1,equalizer=f=1400:t=q:w=0.8:g=1.5,lowpass=f=9500:p=1',
                        '-c:a', 'libopus', '-b:a', '72k', str(OUT / f'{name}.opus')], input=mix.astype(np.float32).tobytes(), check=True)
        print(f"{name:10} {song['seconds']:5.1f}s  peak {np.abs(mix).max():.2f}  {(OUT / f'{name}.opus').stat().st_size // 1024} KB", flush=True)


main()
