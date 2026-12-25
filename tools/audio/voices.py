"""Record every line in src/sim/story.ts with Kokoro text-to-speech.

    python tools/audio/voices.py <kit>

<kit> is a folder holding kokoro.onnx and voices.bin (see README.md here). Only lines whose
words or casting changed are recorded again. Writes public/audio/voice/*.opus and the
durations the game waits for, src/sim/voice.gen.ts.
"""
import hashlib, json, os, subprocess, sys
from pathlib import Path

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
OUT = ROOT / 'public/audio/voice'
LEDGER = HERE / 'voices.json'
RATE = 24000

# voice, speed, pitch, extra ffmpeg filters
GRAMOPHONE = 'highpass=f=140,lowpass=f=7200'
ROOM = 'aecho=0.85:0.7:38:0.22'
CAST = {
    'narrator': ('bm_george', 0.93, 1.0, 'highpass=f=160,lowpass=f=6200'),
    'announcer': ('am_michael', 1.08, 1.06, 'highpass=f=260,lowpass=f=4800,' + ROOM),
    'specs': ('bf_alice', 0.96, 1.06, GRAMOPHONE),
    'iron': ('am_fenrir', 0.92, 0.86, GRAMOPHONE),
    'penny': ('af_bella', 1.04, 1.1, GRAMOPHONE),
    'baron': ('bm_lewis', 1.05, 0.95, GRAMOPHONE + ',' + ROOM),
    'mangle': ('bf_emma', 1.08, 0.93, GRAMOPHONE + ',' + ROOM),
    'kettle': ('am_santa', 1.08, 1.0, GRAMOPHONE + ',' + ROOM),
    'jack': ('am_puck', 1.08, 1.2, GRAMOPHONE + ',' + ROOM),
    'stitcher': ('af_nicole', 0.95, 0.9, GRAMOPHONE + ',aecho=0.85:0.7:55|91:0.3|0.18'),
    'mothking': ('am_onyx', 0.88, 0.85, GRAMOPHONE + ',aecho=0.85:0.7:70|130:0.32|0.2'),
    'biglint': ('am_santa', 0.8, 1.4, GRAMOPHONE),
    'snapper': ('bm_fable', 1.12, 1.12, GRAMOPHONE),
    'marshal': ('bm_daniel', 0.98, 0.9, GRAMOPHONE),
    'crackjaw': ('am_eric', 1.12, 0.88, GRAMOPHONE),
    'measure': ('bf_isabella', 1.0, 0.98, GRAMOPHONE),
    'oddsock': ('am_puck', 0.98, 0.9, GRAMOPHONE),
    'crust': ('bm_george', 1.0, 1.06, GRAMOPHONE),
    'roly': ('am_adam', 1.02, 1.24, GRAMOPHONE),
    'unpicker': ('bm_fable', 0.9, 0.8, GRAMOPHONE + ',aecho=0.85:0.7:60|100:0.28|0.16'),
    'prima': ('af_sarah', 1.0, 1.08, GRAMOPHONE + ',' + ROOM),
    'vane': ('bm_lewis', 1.12, 1.1, GRAMOPHONE + ',' + ROOM),
    'metronome': ('bm_daniel', 1.0, 1.0, GRAMOPHONE),
    'cactus': ('am_fenrir', 0.94, 1.12, GRAMOPHONE),
}
ANNOUNCED = {'go1', 'go2', 'go3', 'win1', 'lose1'}


def main() -> None:
    kit = Path(sys.argv[1])
    env = {**os.environ, 'NODE_OPTIONS': ''}
    lines = json.loads(subprocess.run(['node', '--experimental-strip-types', '--no-warnings', str(HERE / 'lines.ts')],
                                      env=env, capture_output=True, check=True, encoding='utf-8').stdout)
    ledger = json.loads(LEDGER.read_text()) if LEDGER.exists() else {}
    OUT.mkdir(parents=True, exist_ok=True)
    voice = None
    done = {}
    for name, line in lines.items():
        cast = CAST['announcer' if name in ANNOUNCED else line['who']]
        stamp = hashlib.sha256(json.dumps([line['text'], cast]).encode()).hexdigest()[:16]
        target = OUT / f'{name}.opus'
        old = ledger.get(name)
        if old and old['stamp'] == stamp and target.exists():
            done[name] = old
            continue
        voice = voice or Kokoro(str(kit / 'kokoro.onnx'), str(kit / 'voices.bin'))
        who, speed, pitch, effects = cast
        # Pitch is moved by playing the tape faster, so speak slower first and it comes out even.
        wave, rate = voice.create(line['text'], voice=who, speed=speed / pitch, lang='en-gb' if who[0] == 'b' else 'en-us')
        assert rate == RATE
        loud = np.flatnonzero(np.abs(wave) > 0.01)
        wave = wave[max(0, loud[0] - 600):loud[-1] + 2400]
        rms = float(np.sqrt(np.mean(wave[np.abs(wave) > 0.01] ** 2)))
        wave = np.tanh(wave * (0.16 / rms))
        raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-',
                              '-af', f'asetrate={int(RATE * pitch)},aresample=48000,{effects},alimiter=limit=0.9',
                              '-c:a', 'libopus', '-b:a', '40k', str(target)], input=wave.astype(np.float32).tobytes(), check=True)
        assert raw.returncode == 0
        done[name] = {'stamp': stamp, 'ticks': round(sf.info(str(target)).duration * 60)}
        print(f"{name:18} {who:10} {done[name]['ticks'] / 60:5.1f}s", flush=True)
    for stray in OUT.glob('*.opus'):
        if stray.stem not in done:
            stray.unlink()
    LEDGER.write_text(json.dumps(done, indent=1) + '\n', newline='\n')
    body = ''.join(f"  {k}: {v['ticks']},\n" for k, v in done.items())
    (ROOT / 'src/sim/voice.gen.ts').write_text(
        '/** Written by tools/audio/voices.py: how long each recording runs, in ticks. */\n'
        f'export const VOICE_TICKS: Record<string, number> = {{\n{body}}};\n', newline='\n')


main()
