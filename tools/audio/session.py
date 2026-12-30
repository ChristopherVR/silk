"""Spot, mix and press the Sound recordings for SILK. No network or voice models required.

    python tools/audio/session.py [reel ...]
    python tools/audio/session.py --spot path/to/timings.json
    python tools/audio/session.py --hatbox

The private stereo WAVs stay beside their continuation files in takes/silk.
The edit list records sample-accurate cuts and the version of the game script
they were checked against. See README.md for the timing sheet format.
"""
import argparse
import hashlib
import json
import subprocess
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy.ndimage import uniform_filter1d
from scipy.signal import butter, resample_poly, sosfilt

import voices

RATE = 48000
DIR = voices.HERE / 'takes' / 'silk'
CUTS = voices.HERE / 'session.json'
RECIPE = 3

# Playback speed in percent. Keep the same register across a character's
# scenes, with a few adjustments where a pickup ran high or low.
COMPANY = {'baron': 94, 'penny': 109, 'seamstress': 94, 'stitcher': 96, 'specs': 94, 'iron': 93}
SPEED = {'intro1': 94, 'intro11': 96, 'intro12': 98, 'prisoner': 109, 'warning': 111,
         'stitcher_phase3': 93, 'stitcher_win': 97, 'caught': 106, 'wake3': 96,
         'red1': 97, 'red3': 97, 'door1': 96, 'specs4': 92, 'specs11': 91,
         'cayenne_phase2': 93, 'cayenne_win': 104, 'dolly_free': 107,
         'dolly1': 109, 'dolly2': 109, 'tuppence1': 105, 'tuppence2': 105,
         'bulb_free': 92, 'bulb1': 113, 'bulb2': 112, 'wick2': 109, 'measure_intro': 109}

# Keep the reveal or retort within the opening exchange of blows.
# These cuts are in seconds from the start of the original studio reel.
CUT_GAPS = {
    # Lose the extra consonant between "eaten" and "it" on the first read.
    'silver3': [(9.152, 9.213)],
    'soak_intro': [(0, .20), (3.03, 3.52), (4.17, 4.51), (5.09, 5.47), (6.96, 7.69)],
    'dapple_intro': [(2.81, 3.13), (5.62, 6.29), (7.05, 7.32)],
    'crackjaw_intro': [(.82, 1.40), (4.32, 5.06)],
    'enough_intro': [(12.68, 13.33), (14.65, 15.07), (15.70, 15.95)],
    'brolly_intro': [(2.50, 3.01), (8.10, 8.51)],
}


def source(key):
    file = DIR / f'{key}.wav'
    stereo, rate = sf.read(file, always_2d=True)
    if rate != RATE:
        raise ValueError(f'{key}: expected {RATE} Hz, found {rate}')
    return stereo.mean(axis=1)


def boundary(power, time):
    """Find a quiet 140 ms either side of the cut, favouring the written pause."""
    mid = round(time * RATE)
    low, high = max(mid - 26400, 0), min(mid + 26400, len(power))
    rms = np.sqrt(np.maximum(0, power[low:high:240]))
    cost = rms + 0.00045 * ((np.arange(len(rms)) * 240 + low - mid) / 24000) ** 2
    return low + 240 * np.argmin(cost).item()


def spot(wave, cues, lines):
    power = uniform_filter1d(wave ** 2, round(.28 * RATE))
    stops = [0] + [boundary(power, (a[2] + b[1]) / 2) for a, b in zip(cues, cues[1:])] + [len(wave)]
    result = {}
    for i, (name, _, _, *manual) in enumerate(cues):
        if not name:
            continue
        if name in result:
            raise ValueError(f'Two takes selected for {name}')
        a, b = stops[i:i+2]
        if manual and manual[0] is not None:
            a = round(manual[0] * RATE)
        if len(manual) > 1 and manual[1] is not None:
            b = round(manual[1] * RATE)
        if not 0 <= a < b <= len(wave):
            raise ValueError(f'{name}: bad timing')
        region = wave[a:b]
        rms = np.sqrt(np.maximum(0, uniform_filter1d(region ** 2, 480)))
        # Keep the Moth King's trailing whisper.
        gate = .0025 if name == 'mothking_intro' else .022
        live = np.flatnonzero(rms > rms.max() * gate)
        if not len(live):
            raise ValueError(f'Silent line: {name}')
        start = max(a, a + live[0].item() - 4080)
        end = min(b, a + live[-1].item() + 8640)
        if (live[0] < 960 or len(region) - live[-1] < 1200) and (a or b < len(wave)):
            print(f'Check edge {name} at {a / RATE:.3f} to {b / RATE:.3f}')
        result[name] = [start, end, voices.words_of(lines[name])]
    return result


def bell(frequency, quality, db):
    """One peaking EQ band as a normalized second-order section."""
    w = 2 * np.pi * frequency / RATE
    gain = 10 ** (db / 40)
    x = -2 * np.cos(w)
    y = np.sin(w) / (2 * quality)
    return np.array([1 + y * gain, x, 1 - y * gain,
                     1 + y / gain, x, 1 - y / gain]) / (1 + y / gain)


def stage(announcer):
    # The announcer speaks through the cinema horn. Keep the company a
    # little wider, so the ends of words stay clear against the orchestra.
    return np.vstack((
        butter(2, 195 if announcer else 143, 'high', fs=RATE, output='sos'),
        bell(358, .72, 1.65),
        bell(1320, 1, 2.8 if announcer else 1.85),
        bell(2420, 1, .96),
        bell(4350, 1, -2.24),
        butter(3, 4600 if announcer else 5780, 'low', fs=RATE, output='sos'),
    ))


def mix(raw, announcer=False):
    """One room, preamp and optical print for the entire company."""
    dry = sosfilt(stage(announcer), raw)
    wave = dry.copy()
    # Short, quiet stage reflections. No tail across a cut or a skip.
    for ms, gain in [(13, .084), (19, -.062), (28, .048), (34, .042),
                     (41, -.031), (57, .021), (74, .012)]:
        delay = round(ms * RATE / 1000)
        wave[delay:] += dry[:-delay] * gain * (.72 if announcer else 1.23)

    env = np.sqrt(np.maximum(uniform_filter1d(wave ** 2, 6000), 1e-10))
    speech = env > np.max(env) * .055
    mean = np.sqrt(np.mean(wave[speech] ** 2))
    wave *= np.clip(env / mean, .4, 4) ** -.25
    wave *= .149 / np.sqrt(np.mean(wave[speech] ** 2))
    drive = 2.25 if announcer else 1.95
    wave = (np.tanh(wave * drive + .075) - np.tanh(.075)) / drive
    wave = sosfilt(butter(2, 74, 'high', fs=RATE, output='sos'), wave)
    wave[:576] *= np.linspace(0, 1, 576)
    wave[-1320:] *= np.linspace(1, 0, 1320)
    wave *= .127 / np.sqrt(np.mean(wave[speech] ** 2))
    return wave.astype('<f4')


def splice(wave, name, lo, hi):
    """Join readings at quiet breaths with 10 ms tapers on both sides."""
    if lo == 0 and name not in CUT_GAPS:
        # The first 25 ms of a reel can contain a short click in the
        # leader. Silence it in place so the dialogue stays on its marks.
        take = wave[:hi].copy()
        take[:1440] = 0
        take[1440:2400] *= np.linspace(0, 1, 960)
        return take
    if name == 'measure_intro':
        # Repeat the clean "you" from "You rang?" for the verdict.
        pieces = [wave[lo:round(1.04 * RATE)], wave[round(2.02 * RATE):round(3.065 * RATE)],
                  wave[round(3.68 * RATE):round(5.65 * RATE)], wave[lo:round(.421 * RATE)],
                  wave[round(6.72 * RATE):hi]]
    elif name in CUT_GAPS:
        pieces = []
        for start, end in CUT_GAPS[name]:
            if start:
                pieces.append(wave[lo:round(start * RATE)])
            lo = round(end * RATE)
        pieces.append(wave[lo:hi])
    elif name == 'marshal_intro':
        # Use the clearer 'Do step up' from her first reading.
        insert = source('marshal')
        pieces = [wave[lo:round(2.65 * RATE)], insert[round(2.84 * RATE):round(4.39 * RATE)],
                  wave[round(3.96 * RATE):hi]]
    else:
        return wave[lo:hi]
    pieces = [p.copy() for p in pieces]
    fade = np.linspace(0, 1, 480)
    for first, second in zip(pieces, pieces[1:]):
        first[-480:] *= 1 - fade
        second[:480] *= fade
    return np.concatenate(pieces)


def press(path, wave):
    codec = ['libmp3lame', '-b:a', '96k'] if path.suffix == '.mp3' else ['libopus', '-b:a', '80k', '-application', 'audio']
    # Encoding can overshoot on sibilants even if the input stays below 0 dBFS.
    # Check the actual decoded peak before accepting a cut.
    for _ in range(3):
        subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '1',
                        '-i', 'pipe:0', '-c:a', *codec, str(path)],
                       input=wave.tobytes(), check=True)
        decoded, rate = sf.read(path)
        peak = np.max(np.abs(decoded))
        if 0 < peak < .97:
            return round(len(decoded) / rate * 60)
        if peak == 0:
            break
        wave *= .86 / peak
    raise ValueError(f'Bad recording level: {path}')


def validate(cuts, keys, lines):
    """Reject the entire selection before overwriting any of the shipped audio."""
    selected = set()
    for key, take in cuts.items():
        info = sf.info(DIR / f'{key}.wav') if key in keys else None
        if info and info.samplerate != RATE:
            raise ValueError(f'{key}: expected {RATE} Hz, found {info.samplerate}')
        for name, (lo, hi, words) in take.items():
            if name in selected:
                raise ValueError(f'Two takes selected for {name}')
            selected.add(name)
            if name not in lines or words != voices.words_of(lines[name]):
                raise ValueError(f'{name}: script changed since spotting')
            if not 0 <= lo < hi or (info and hi > info.frames):
                raise ValueError(f'{key}: bad cut for {name}')
    return selected


def hatbox():
    mods = voices.ROOT / 'mods'
    pack = json.loads((mods / 'hatbox.json').read_text(encoding='utf-8'))
    lines = {cue['voice']: dict(who='milliner', text=cue['text'], how='')
             for cue in pack['bosses']['milliner']['says'].values()}
    cuts = json.loads((voices.HERE / 'hatbox.json').read_text())
    if validate(cuts, cuts, lines) != set(lines):
        raise ValueError('Incomplete recording for The Hatbox')
    wave = source('milliner')
    for name, (lo, hi, _) in cuts['milliner'].items():
        ticks = press(mods / 'hatbox' / f'{name}.mp3', mix(wave[lo:hi]))
        print(f'{name:8} {ticks / 60:5.2f}s')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    group = parser.add_mutually_exclusive_group()
    group.add_argument('--spot', type=Path)
    group.add_argument('--hatbox', action='store_true')
    parser.add_argument('reels', nargs='*')
    args = parser.parse_args()
    if args.reels and (args.spot or args.hatbox):
        parser.error('Give reel names only when using existing cuts from the main session')
    if args.hatbox:
        return hatbox()
    lines = voices.script()
    cuts = json.loads(CUTS.read_text()) if CUTS.exists() else {}
    timing = json.loads(args.spot.read_text(encoding='utf-8')) if args.spot else {}
    ledger = voices.read_ledger()
    keys = args.reels or list(timing or cuts)
    for key, cues in timing.items():
        cuts[key] = spot(source(key), cues, lines)
    # Recasting an actor can move a line between reels. Remove the previous
    # choice only when its replacement has been spotted in this very session.
    if timing:
        fresh = {name for key in timing for name in cuts[key]}
        for key in list(cuts):
            if key not in timing:
                cuts[key] = {n: c for n, c in cuts[key].items() if n not in fresh}
                if not cuts[key]:
                    del cuts[key]
    edited = validate(cuts, keys, lines)
    if edited != set(lines):
        raise ValueError(f'Incomplete cast, check {edited ^ set(lines)}')
    for key in keys:
        wave = source(key)
        for name, (lo, hi, words) in cuts[key].items():
            take = splice(wave, name, lo, hi)
            role = lines[name]['who']
            speed = SPEED.get(name, COMPANY.get(role, 100))
            if speed != 100:
                take = resample_poly(take, 100, speed)
            stamp = hashlib.sha256(bytes([RECIPE, role == 'narrator']) + take.tobytes()).hexdigest()[:16]
            path = voices.OUT / f'{name}.opus'
            if ledger.get(name, {}).get('stamp') == stamp and path.exists():
                continue
            ticks = press(path, mix(take, role == 'narrator'))
            ledger[name] = dict(stamp=stamp, words=words, ticks=ticks, by='sound')
            print(f'{key:14} {name:18} {lo / RATE:7.3f} - {hi / RATE:7.3f}  {ticks / 60:5.2f}s')
    if timing:
        data = ',\n'.join(' ' + json.dumps(key) + ': {\n' + ',\n'.join(
            '  ' + json.dumps(name) + ': ' + json.dumps(bounds) for name, bounds in take.items()) + '\n }'
            for key, take in cuts.items())
        CUTS.write_text('{\n' + data + '\n}\n', newline='\n')
    voices.write_ledger({name: ledger[name] for name in lines if name in ledger})
    mouth_tracks(lines)
    print(f'{len(edited)} lines in {len(cuts)} reels, {len(lines)} lines in script')


def mouth_tracks(lines):
    """Four drawing levels at 15 Hz. The game can seek them on the scene
    clock even with sound off or on a guest a few frames behind the host."""
    tracks = {}
    for name in lines:
        wave, rate = sf.read(voices.OUT / f'{name}.opus')
        width = rate // 15
        power = np.pad(wave ** 2, (0, (-len(wave)) % width)).reshape(-1, width)
        level = np.sqrt(power.mean(axis=1))
        # Centre on voiced vowels without making the loudest shout the only
        # fully open mouth. The first step also catches softer consonants.
        ref = max(.05, np.percentile(level, 90))
        gated = np.searchsorted([.085, .36, .81], level / ref)
        tracks[name] = ''.join(str(k) for k in gated)
    dst = voices.ROOT / 'src/client/mouths.gen.ts'
    body = ''.join(f"  {name}: '{track}',\n" for name, track in tracks.items())
    dst.write_text('/** From tools/audio/session.py. One mouth shape every four ticks. */\n'
                   f'export const MOUTHS: Record<string, string> = {{\n{body}}};\n', newline='\n')


if __name__ == '__main__':
    main()
