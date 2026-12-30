"""Record every line in src/sim/story.ts, acted the way its `how` says.

    python tools/audio/voices.py <kit> [--try id ...]

<kit> is a folder holding kokoro.onnx and voices.bin (see README.md here). Only lines whose
words, direction or casting changed are recorded again. Writes public/audio/voice/*.opus and
the durations the game waits for, src/sim/voice.gen.ts. With --try, the named lines (all of
them if none are named) go to <kit>/try as .wav and nothing in the repository changes.

A line is spoken one sentence at a time, each with its own cue, and joined with its own
silences. The voice itself is a blend of Kokoro voices, reshaped in Praat: `size` moves the
resonances (a bigger or smaller body) apart from the pitch, so characters do not sound like
one actor on a fast or slow tape.

Lines in the Sound and ElevenLabs sessions are left alone until their words or direction change.
"""
import hashlib, json, os, re, subprocess, sys
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy.signal import butter, fftconvolve, sosfilt

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
OUT = ROOT / 'public/audio/voice'
LEDGER = HERE / 'voices.json'
RATE = 24000
# Raise this when the way lines are made changes, to record everything again.
RECIPE = 1

# mood: pace, semitones, width of the melody, decibels, share of whisper, semitones the voice falls away by at the end
MOODS = {
    'plain': (1.0, 0, 1.1, 0, 0, 0),
    'warm': (0.97, -0.3, 1.25, 0, 0, 0),
    'slow': (0.88, 0, 1, 0, 0, 0),
    'quick': (1.17, 0.6, 1.2, 0.5, 0, 0),
    'low': (0.95, -1.4, 1.0, -0.5, 0, -0.6),
    'soft': (0.93, -0.4, 0.95, -3, 0.3, -0.3),
    'whisper': (0.9, -1.0, 0.75, -4.5, 0.7, -0.5),
    'sly': (0.94, -0.6, 1.55, 0, 0, 0.8),
    'sad': (0.88, -1.2, 0.8, -2, 0.12, -1.0),
    'breaking': (0.85, 0.4, 0.9, -2.5, 0.35, -1.6),
    'bright': (1.05, 1.2, 1.45, 1, 0, 0.6),
    'loud': (1.03, 1.2, 1.35, 2.5, 0, 0),
    'shout': (1.08, 2.6, 1.55, 3.5, 0, 0.5),
}


def cast(blend: dict, pace=1.0, pitch=0.0, size=1.0, melody=1.0, room='parlour', wet=0.1, fx=()):
    """size > 1 is a smaller body, < 1 a bigger one. fx: see `character`."""
    return dict(blend=blend, pace=pace, pitch=pitch, size=size, melody=melody, room=room, wet=wet, fx=list(fx))


CAST = {
    'narrator': cast({'bm_george': 0.75, 'bm_fable': 0.25}, 0.96, -0.8, 0.97, 1.15, 'booth', 0.05),
    'announcer': cast({'bm_george': 0.5, 'am_michael': 0.5}, 1.05, 2, 1.0, 1.3, 'hall', 0.22, ['horn']),
    'seamstress': cast({'bf_emma': 0.6, 'bf_isabella': 0.4}, 0.9, -1, 0.98, 1.1, 'parlour', 0.14),
    'specs': cast({'bf_alice': 0.7, 'bf_lily': 0.3}, 0.98, 1.5, 1.06, 1.3, 'parlour', 0.08),
    'iron': cast({'am_fenrir': 0.6, 'bm_lewis': 0.4}, 0.93, -3, 0.86, 1.0, 'parlour', 0.1, ['grit']),
    'penny': cast({'af_bella': 0.7, 'af_aoede': 0.3}, 1.05, 1.8, 1.08, 1.4, 'parlour', 0.08),
    'lather': cast({'bf_emma': 0.6, 'am_santa': 0.4}, 0.97, 1.5, 0.92, 1.3, 'parlour', 0.12),
    'dolly': cast({'af_heart': 0.6, 'bf_lily': 0.4}, 1.08, 2.5, 1.12, 1.5, 'parlour', 0.1),
    'crumb': cast({'bm_fable': 0.5, 'am_puck': 0.5}, 1.12, 4, 1.2, 1.4, 'parlour', 0.08),
    'cosy': cast({'bf_isabella': 0.7, 'bf_emma': 0.3}, 0.92, -0.5, 0.94, 1.25, 'parlour', 0.12),
    'tuppence': cast({'am_liam': 0.6, 'am_puck': 0.4}, 1.06, 1.5, 1.08, 1.35, 'box', 0.16),
    'colette': cast({'af_nicole': 0.3, 'bf_isabella': 0.7}, 0.92, 1, 1.05, 1.4, 'hall', 0.12),
    'wick': cast({'af_sky': 0.7, 'af_heart': 0.3}, 0.98, 4, 1.2, 1.3, 'cavern', 0.1),
    'flurry': cast({'bf_lily': 0.6, 'af_sky': 0.4}, 1.02, 3, 1.14, 1.4, 'parlour', 0.08),
    'salt': cast({'bf_alice': 0.6, 'af_kore': 0.4}, 0.92, -2.5, 0.93, 0.8, 'parlour', 0.1),
    'cork': cast({'bm_lewis': 0.5, 'am_fenrir': 0.5}, 1.02, -1, 0.9, 1.45, 'kettle', 0.22, ['grit']),
    'bulb': cast({'af_heart': 0.5, 'af_sky': 0.5}, 0.96, 5, 1.24, 1.4, 'box', 0.14),
    'nod': cast({'bm_george': 0.6, 'am_onyx': 0.4}, 0.86, -1.5, 0.98, 1.2, 'parlour', 0.14),
    'baron': cast({'bm_lewis': 0.6, 'bm_daniel': 0.4}, 1.0, -1.5, 0.88, 1.35, 'hall', 0.16),
    'mangle': cast({'bf_emma': 0.5, 'af_kore': 0.5}, 1.06, -1.5, 0.9, 1.4, 'hall', 0.14),
    'kettle': cast({'am_santa': 0.7, 'bm_lewis': 0.3}, 1.04, 1, 0.93, 1.45, 'kettle', 0.3),
    'jack': cast({'am_puck': 0.7, 'af_sky': 0.3}, 1.08, 5, 1.16, 1.6, 'box', 0.22),
    'stitcher': cast({'af_nicole': 0.35, 'bf_emma': 0.65}, 0.9, -2, 0.93, 1.25, 'cavern', 0.13, ['treadle']),
    'mothking': cast({'am_onyx': 0.6, 'bm_george': 0.4}, 0.88, -4, 0.85, 1.2, 'cavern', 0.16, ['dust']),
    'biglint': cast({'am_santa': 0.5, 'am_adam': 0.5}, 0.85, 2, 1.12, 1.0, 'hall', 0.1),
    'snapper': cast({'bm_fable': 0.8, 'am_puck': 0.2}, 1.1, 3.5, 1.12, 1.5, 'hall', 0.12),
    'marshal': cast({'bm_daniel': 0.7, 'bm_george': 0.3}, 0.93, -2, 0.94, 1.2, 'hall', 0.14),
    'crackjaw': cast({'am_eric': 0.7, 'am_adam': 0.3}, 1.1, -1, 0.92, 1.3, 'box', 0.18, ['grit']),
    'tusk': cast({'bm_lewis': 0.7, 'am_onyx': 0.3}, 0.98, -3.5, 0.82, 1.25, 'hall', 0.16, ['grit']),
    'cayenne': cast({'af_nova': 0.5, 'bf_isabella': 0.5}, 0.95, -1.5, 0.97, 1.5, 'hall', 0.12),
    'octavo': cast({'bm_daniel': 0.6, 'bm_fable': 0.4}, 1.05, -0.5, 0.95, 1.4, 'kettle', 0.38, ['helmet']),
    'flora': cast({'bf_isabella': 0.5, 'af_aoede': 0.5}, 0.97, 2, 0.94, 1.8, 'cavern', 0.24),
    'lune': cast({'bm_george': 0.5, 'bm_fable': 0.5}, 0.9, 1.0, 1.02, 1.35, 'cavern', 0.24),
    'slump': cast({'am_adam': 0.6, 'am_santa': 0.4}, 0.86, -3, 0.88, 0.9, 'hall', 0.14),
    'humps': cast({'am_fenrir': 0.5, 'bm_lewis': 0.5}, 0.95, -2, 0.9, 1.3, 'kettle', 0.24, ['grit']),
    'pinch': cast({'am_puck': 0.6, 'bm_fable': 0.4}, 1.12, 5.5, 1.22, 1.5, 'box', 0.28),
    'stag': cast({'bm_daniel': 0.5, 'bm_lewis': 0.5}, 0.96, -1, 0.9, 1.35, 'kettle', 0.26),
    'comet': cast({'af_sky': 0.6, 'af_heart': 0.4}, 1.12, 5, 1.2, 1.5, 'cavern', 0.16),
    'cuckoo': cast({'bf_emma': 0.5, 'bf_alice': 0.5}, 1.04, 3.5, 1.08, 1.6, 'box', 0.18),
    'eight': cast({'am_michael': 0.6, 'am_onyx': 0.4}, 0.95, -3, 0.88, 1.1, 'hall', 0.12),
    'oddsock': cast({'am_puck': 0.5, 'bm_george': 0.5}, 0.97, 1, 1.06, 1.45, 'parlour', 0.12),
    'rightsock': cast({'bf_lily': 0.6, 'af_bella': 0.4}, 1.05, 1.5, 1.08, 1.45, 'parlour', 0.1),
    'wobble': cast({'bf_isabella': 0.7, 'af_aoede': 0.3}, 0.94, 2.5, 0.9, 1.7, 'hall', 0.12),
    'underbed': cast({'am_onyx': 0.7, 'am_adam': 0.3}, 0.84, -5, 0.8, 0.9, 'cavern', 0.2, ['dust']),
    'fortune': cast({'af_nova': 0.4, 'bf_emma': 0.6}, 0.92, -1.5, 0.95, 1.6, 'box', 0.2),
    'goose': cast({'am_fenrir': 0.5, 'am_puck': 0.5}, 0.9, 4, 1.12, 1.6, 'hall', 0.14, ['horn']),
    'brolly': cast({'bm_daniel': 0.5, 'am_santa': 0.5}, 1.05, -1.5, 0.9, 1.4, 'hall', 0.14, ['grit']),
    'tape': cast({'bm_fable': 0.7, 'bm_lewis': 0.3}, 1.12, 1.5, 1.1, 1.5, 'kettle', 0.16),
    'soak': cast({'am_santa': 0.4, 'bm_lewis': 0.6}, 0.88, -2.5, 0.88, 1.1, 'kettle', 0.24),
    'cheese': cast({'am_adam': 0.5, 'am_eric': 0.5}, 0.95, -2.5, 0.88, 1.2, 'parlour', 0.12, ['grit']),
    'dapple': cast({'am_liam': 0.5, 'bf_alice': 0.5}, 1.04, 0.5, 0.92, 1.45, 'hall', 0.16),
    'bunny': cast({'af_sky': 0.7, 'af_heart': 0.3}, 0.96, 6, 1.26, 1.5, 'parlour', 0.08),
    'enough': cast({'am_eric': 0.6, 'bm_fable': 0.4}, 1.04, -0.5, 0.96, 1.4, 'parlour', 0.1),
    'measure': cast({'bf_isabella': 0.7, 'bf_alice': 0.3}, 1.02, 1, 0.97, 1.4, 'parlour', 0.12),
    'crust': cast({'bm_george': 0.6, 'bm_daniel': 0.4}, 0.95, 0.5, 1.03, 1.35, 'hall', 0.12),
    'roly': cast({'am_adam': 0.6, 'am_puck': 0.4}, 1.0, 3.5, 1.16, 1.5, 'box', 0.16),
    'unpicker': cast({'bm_fable': 0.6, 'am_onyx': 0.4}, 0.9, -2.5, 0.88, 1.1, 'cavern', 0.16, ['dust']),
    'prima': cast({'af_sarah': 0.6, 'af_nicole': 0.4}, 0.97, 2, 1.05, 1.55, 'hall', 0.2),
    'vane': cast({'bm_lewis': 0.6, 'bm_fable': 0.4}, 1.08, -0.5, 0.94, 1.45, 'hall', 0.16, ['horn']),
    'metronome': cast({'bm_daniel': 0.7, 'am_michael': 0.3}, 1.0, 0, 0.98, 0.9, 'box', 0.14),
    'cactus': cast({'am_fenrir': 0.6, 'am_santa': 0.4}, 0.96, 1.5, 1.06, 1.3, 'parlour', 0.1, ['grit']),
    'panto': cast({'bm_daniel': 0.6, 'am_puck': 0.4}, 1.08, 0.5, 0.98, 1.6, 'hall', 0.16),
    'basil': cast({'bm_lewis': 0.5, 'am_adam': 0.5}, 0.95, -2, 0.9, 1.15, 'box', 0.24, ['helmet']),
    'undertow': cast({'am_onyx': 0.5, 'bm_lewis': 0.5}, 0.95, -3, 0.84, 1.5, 'hall', 0.2),
    'rumble': cast({'bm_george': 0.5, 'bm_lewis': 0.5}, 0.97, -1, 0.92, 1.5, 'hall', 0.18, ['grit']),
}
ANNOUNCED = {'go1', 'go2', 'go3', 'win1', 'lose1'}
# seconds of tail, seconds before the first reflection, brightness of the tail in Hz
ROOMS = {'booth': (0.14, 0.004, 6000), 'parlour': (0.35, 0.009, 5000), 'hall': (0.9, 0.018, 4500), 'cavern': (1.9, 0.035, 3600),
         'box': (0.16, 0.002, 3000), 'kettle': (0.4, 0.002, 7000)}


def band(wave, kind, hz, order=2):
    return sosfilt(butter(order, hz, kind, fs=RATE, output='sos'), wave)


def db(n):
    return 10 ** (n / 20)


def loudness(wave):
    loud = wave[np.abs(wave) > 0.01]
    return float(np.sqrt(np.mean(loud ** 2))) if len(loud) else 1.0


def trim(wave):
    loud = np.flatnonzero(np.abs(wave) > 0.012)
    wave = wave[max(0, loud[0] - 480):loud[-1] + 1400].copy()
    wave[:120] *= np.linspace(0, 1, 120)
    wave[-900:] *= np.linspace(1, 0, 900)
    return wave


def cues(line):
    """[(sentence, moods, silence after)]. Sentences left over join the last cue."""
    text = line['text'].replace('’', "'").replace('“', '').replace('”', '')
    # A trail of dots only ends a sentence when a capital follows it.
    said = re.split(r'(?<=[!?])\s+|(?<=[^.]\.)\s+|(?<=\.\.\.)\s+(?=[A-Z])', text)
    plan = [c.split() for c in line['how'].split(',')]
    assert len(plan) <= len(said), f"more cues than sentences: {text}"
    said = said[:len(plan) - 1] + [' '.join(said[len(plan) - 1:])]
    out = []
    for words, cue in zip(said, plan):
        rest = [float(c) for c in cue if re.fullmatch(r'[\d.]+', c)]
        out.append((words, [c for c in cue if c in MOODS], rest[0] if rest else 0.0))
        assert len(out[-1][1]) + len(rest) == len(cue), f"unknown mood in '{' '.join(cue)}'"
    return out


def mix(kokoro, blend, whisper):
    style = sum(kokoro.get_voice_style(v) * k for v, k in blend.items())
    return style * (1 - whisper) + kokoro.get_voice_style('af_nicole') * whisper if whisper else style


def act(kokoro, words, moods, who):
    """One sentence, with the pitch line redrawn: moved, widened about its middle, and bent at the end."""
    import parselmouth
    from parselmouth.praat import call
    pace, up, wide, gain, whisper, fall = 1.0, 0.0, 1.0, 0.0, 0.0, 0.0
    for m in moods:
        a = MOODS[m]
        pace, up, wide, gain, whisper, fall = pace * a[0], up + a[1], wide * a[2], gain + a[3], max(whisper, a[4]), fall + a[5]
    male = next(iter(who['blend']))[1] == 'm'
    # The whispering voice is a woman's, so a man only borrows a little of it.
    wave, rate = kokoro.create(words, voice=mix(kokoro, who['blend'], whisper * (0.35 if male else 1)), speed=float(np.clip(who['pace'] * pace, 0.6, 1.4)),
                               lang='en-gb' if next(iter(who['blend']))[0] == 'b' else 'en-us')
    assert rate == RATE
    snd = parselmouth.Sound(trim(wave).astype(np.float64), RATE)
    low, high = (55, 380) if male else (90, 600)
    work = call(snd, 'To Manipulation', 0.01, low, high)
    tier = call(work, 'Extract pitch tier')
    n = call(tier, 'Get number of points')
    if n > 3:
        t = np.array([call(tier, 'Get time from index', i + 1) for i in range(n)])
        semis = 12 * np.log2(np.array([call(tier, 'Get value at index', i + 1) for i in range(n)]))
        mid = np.median(semis)
        # Trackers jump octaves; a jump made wider is a yelp, so keep the line within reach.
        line = np.clip(semis - mid, -6, 8) * min(1.7, wide * who['melody'])
        late = np.clip((t - (t[-1] - 0.45)) / 0.45, 0, 1)
        line = mid + up + who['pitch'] + np.clip(line, -7, 10) + fall * 1.6 * late
        call(tier, 'Remove points between', 0, snd.duration)
        for x, y in zip(t, line):
            call(tier, 'Add point', float(x), float(2 ** (y / 12)))
        call([tier, work], 'Replace pitch tier')
        snd = call(work, 'Get resynthesis (overlap-add)')
    if abs(who['size'] - 1) > 0.01:
        snd = call(snd, 'Change gender', low, min(900, high * 2), who['size'], 0, 1, 1)
    wave = snd.values[0]
    return wave * (0.12 / loudness(wave)) * db(gain)


def character(wave, fx, seed):
    r = np.random.default_rng(seed)
    t = np.arange(len(wave)) / RATE
    level = np.sqrt(np.maximum(band(wave ** 2, 'low', 18), 0))
    if 'treadle' in fx:
        # The Machine: a needle ticking under the words, and a second voice a hair behind the first.
        beat = 0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 13 * t))
        late = np.concatenate([np.zeros(int(RATE * 0.017)), wave])[:len(wave)]
        wave = wave * (0.86 + 0.14 * band(beat, 'low', 60)) + band(late, 'high', 700) * 0.3
        wave = wave + band(r.normal(0, 1, len(wave)), 'band', [1800, 5200]) * level * beat * 0.05
    if 'dust' in fx:
        wave = wave + band(r.normal(0, 1, len(wave)), 'band', [900, 6500]) * level * (0.09 + 0.04 * np.sin(2 * np.pi * 7 * t))
    if 'grit' in fx:
        wave = wave * 0.8 + band(np.tanh(wave * 9) * 0.1, 'band', [250, 3800]) * 0.35
    if 'helmet' in fx:
        wave = wave * 0.55 + band(wave, 'band', [420, 1500]) * 0.9
    if 'horn' in fx:
        wave = band(np.tanh(wave * 3) / 2.4, 'band', [320, 4600])
    return wave


def place(wave, room, wet):
    tail, first, bright = ROOMS[room]
    n = int(RATE * tail)
    r = np.random.default_rng(len(room))
    ir = np.concatenate([np.zeros(int(RATE * first)), r.normal(0, 1, n) * np.exp(-6.9 * np.arange(n) / n)])
    for gap, k in ((1.0, 5), (1.7, 4), (2.6, 3)):
        ir[min(len(ir) - 1, int(RATE * first * gap))] += k
    ir = band(ir, 'low', min(bright, RATE / 2.2))
    back = fftconvolve(np.concatenate([wave, np.zeros(int(n * 0.6))]), ir / np.sqrt((ir ** 2).sum()))
    dry = np.concatenate([wave, np.zeros(len(back) - len(wave))])
    return (dry + back * wet)[:len(wave) + int(n * 0.6)]


def record(kokoro, name, line, who):
    parts = []
    for words, moods, rest in cues(line):
        parts += [act(kokoro, words, moods, who), np.zeros(int(RATE * (0.12 + rest)))]
    return finish(np.concatenate(parts[:-1]), name, who)


def finish(wave, name, who):
    """Whatever is odd about the character, the room they are in, and the desk."""
    wave = character(wave, who['fx'], len(name))
    wave = band(place(wave, who['room'], who['wet']), 'high', 85)
    # A little presence, then even the line out without flattening the acting.
    wave = wave + band(wave, 'band', [2200, 5200]) * 0.22
    env = np.sqrt(np.maximum(band(wave ** 2, 'low', 6), 1e-9))
    wave = wave * np.clip(env / 0.12, 0.12, 6) ** -0.28
    return np.tanh(wave * (0.15 / loudness(wave)) * 1.05).astype(np.float32)


def script():
    env = {**os.environ, 'NODE_OPTIONS': ''}
    return json.loads(subprocess.run(['node', '--experimental-strip-types', '--no-warnings', str(HERE / 'lines.ts')],
                                     env=env, capture_output=True, check=True, encoding='utf-8').stdout)


def speaker(name, line):
    return 'announcer' if name in ANNOUNCED else line['who']


def words_of(line):
    """Changes when a line has to be said again, whoever says it."""
    return hashlib.sha256(json.dumps([line['who'], line['text'], line['how']]).encode()).hexdigest()[:16]


def press(wave, name):
    """Write the recording, and say how many ticks it runs."""
    target = OUT / f'{name}.opus'
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-',
                    '-af', 'aresample=48000,alimiter=limit=0.9', '-c:a', 'libopus', '-b:a', '56k', str(target)], input=wave.tobytes(), check=True)
    return round(sf.info(str(target)).duration * 60)


def read_ledger():
    return json.loads(LEDGER.read_text()) if LEDGER.exists() else {}


def write_ledger(done):
    """The ledger, and the times the server waits for."""
    LEDGER.write_text(json.dumps(done, indent=1) + '\n', newline='\n')
    names = {'kokoro': 'Kokoro', 'eleven': 'ElevenLabs', 'sound': 'OpenAI Sound'}
    by = list(dict.fromkeys(names[v.get('by', 'kokoro')] for v in done.values()))
    body = ''.join(f"  {k}: {v['ticks']},\n" for k, v in done.items())
    (ROOT / 'src/sim/voice.gen.ts').write_text(
        '/** Written by tools/audio/voices.py: how long each recording runs, in ticks. */\n'
        f'export const VOICE_TICKS: Record<string, number> = {{\n{body}}};\n'
        f'/** Whose voices they are, for the credits. */\nexport const VOICED_BY: string[] = {json.dumps(by)};\n'.replace('"', "'"), newline='\n')


def main() -> None:
    from kokoro_onnx import Kokoro
    kit = Path(sys.argv[1])
    lines = script()
    kokoro = None
    if '--try' in sys.argv:
        only = sys.argv[sys.argv.index('--try') + 1:] or list(lines)
        (kit / 'try').mkdir(exist_ok=True)
        kokoro = Kokoro(str(kit / 'kokoro.onnx'), str(kit / 'voices.bin'))
        for name in only:
            sf.write(kit / 'try' / f'{name}.wav', record(kokoro, name, lines[name], CAST[speaker(name, lines[name])]), RATE)
        return
    ledger = read_ledger()
    OUT.mkdir(parents=True, exist_ok=True)
    done = {}
    for name, line in lines.items():
        who = CAST[speaker(name, line)]
        moods = {m: MOODS[m] for _, ms, _ in cues(line) for m in ms}
        stamp = hashlib.sha256(json.dumps([RECIPE, line['who'], line['text'], line['how'], who, moods, ROOMS[who['room']]]).encode()).hexdigest()[:16]
        target = OUT / f'{name}.opus'
        old = ledger.get(name)
        if old and target.exists() and (old['words'] == words_of(line) if old.get('by') in ('eleven', 'sound') else old['stamp'] == stamp):
            done[name] = old
            continue
        kokoro = kokoro or Kokoro(str(kit / 'kokoro.onnx'), str(kit / 'voices.bin'))
        done[name] = {'stamp': stamp, 'ticks': press(record(kokoro, name, line, who), name)}
        print(f"{name:18} {line['who']:10} {done[name]['ticks'] / 60:5.1f}s", flush=True)
    for stray in OUT.glob('*.opus'):
        if stray.stem not in done:
            stray.unlink()
    write_ledger(done)


if __name__ == '__main__':
    main()
