"""Check recordings by ear, or the nearest thing: transcribe each one and report the words that went missing.

    python tools/audio/listen.py <whisper> [folder] [line ...]

<whisper> is a sherpa-onnx whisper folder (sherpa-onnx-whisper-small.en). Prints, for each line,
the share of words heard wrong, the pace, how far the voice moves in semitones, and the
transcript when it differs. Shaky lines come last, so the end of the list is what to listen to.
"""
import difflib, re, sys
from pathlib import Path

import numpy as np
import parselmouth
import sherpa_onnx
import soundfile as sf
from scipy.signal import resample_poly

from voices import OUT, script

SPELT = {'centre': 'center', 'colours': 'colors', 'colour': 'color', 'for ever': 'forever', 'grey': 'gray', 'all right': 'alright'}


def plain(text):
    text = re.sub(r"[^a-z ]", '', text.lower().replace('’', "'").replace('...', ' ').replace('-', ' ').replace("'", ''))
    for a, b in SPELT.items():
        text = text.replace(a, b)
    return text.split()


def main():
    asr = Path(sys.argv[1])
    folder = Path(sys.argv[2]) if len(sys.argv) > 2 else OUT
    ear = sherpa_onnx.OfflineRecognizer.from_whisper(str(asr / 'small.en-encoder.int8.onnx'), str(asr / 'small.en-decoder.int8.onnx'), str(asr / 'small.en-tokens.txt'), num_threads=2)
    rows = []
    for name, line in script().items():
        path = next((p for p in (folder / f'{name}.wav', folder / f'{name}.opus') if p.exists()), None)
        if not path or (len(sys.argv) > 3 and name not in sys.argv[3:]):
            continue
        wave, rate = sf.read(path, dtype='float32')
        s = ear.create_stream()
        s.accept_waveform(16000, resample_poly(wave, 16000, rate).astype(np.float32))
        ear.decode_stream(s)
        want, got = plain(line['text']), plain(s.result.text)
        # Joined letters, so "hold still" heard as "holdstill" is not a fault.
        match = difflib.SequenceMatcher(None, ''.join(want), ''.join(got), autojunk=False)
        miss = 1 - sum(m.size for m in match.get_matching_blocks()) / max(len(''.join(want)), len(''.join(got)), 1)
        f0 = parselmouth.Sound(wave.astype(np.float64), rate).to_pitch(0.01, 60, 600).selected_array['frequency']
        f0 = 12 * np.log2(f0[f0 > 0]) if (f0 > 0).any() else np.zeros(1)
        print(name, end=' ', file=sys.stderr, flush=True)
        rows.append((miss, name, len(want) / (len(wave) / rate), np.percentile(f0, 90) - np.percentile(f0, 10), s.result.text.strip() if miss > 0.04 else ''))
    for miss, name, pace, moves, text in sorted(rows):
        print(f'{name:18} missed {miss:4.0%}  {pace:3.1f} words/s  moves {moves:4.1f} st  {text}')
    print(f'{len(rows)} lines, average missed {np.mean([r[0] for r in rows]):.1%}, average movement {np.mean([r[3] for r in rows]):.1f} st')


main()
