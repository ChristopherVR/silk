"""Master the four short, through-composed Sound cues for the reels.

Run from the project root with the source recordings in takes/silk.
They are played once from a shared clock, including across camera cuts.
"""
from pathlib import Path
import subprocess

import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt

HERE = Path(__file__).resolve().parent
DEST = HERE.parent.parent / 'public/audio/music'
RATE = 48000
# Source take, trim at a rest, attenuation relative to the dialogue.
CUES = {
    'tailor': ('filmtailor', 9.30, -19.6),
    'pomposo': ('filmpomposo', 11.24, -19.9),
    'upandat': ('filmupandat', 8.27, -19.5),
    'fencing': ('filmfencing', 18.04, -19.4),
}


def press(title, reel, seconds, level):
    x, sr = sf.read(HERE / 'takes/silk' / f'{reel}.wav', always_2d=True)
    if sr != RATE or len(x) < round(seconds * RATE) or x.shape[1] != 2:
        raise ValueError(f'Wrong master for {title}')
    x = x[:round(seconds * RATE)]
    # A narrow band in the pit. Leave the dialogue clear in the centre.
    x = .72 * x + .28 * x.mean(axis=1, keepdims=True)
    x = sosfilt(butter(2, [61, 10800], btype='band', fs=RATE, output='sos'), x, axis=0)
    x *= 10 ** (level / 20) / np.sqrt(np.mean(x ** 2))
    x = .902 * np.tanh(x / .902)
    x[:960] *= np.linspace(0, 1, 960)[:, None]
    x[-7680:] *= np.linspace(1, 0, 7680)[:, None]
    path = DEST / f'{title}.opus'
    subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '2',
                    '-i', 'pipe:0', '-c:a', 'libopus', '-b:a', '128k', '-application', 'audio', str(path)],
                   input=x.astype('<f4').tobytes(), check=True)
    audio, rate = sf.read(path)
    peak = np.max(np.abs(audio))
    if not 0 < peak < .99 or abs(len(audio) / rate - seconds) > .005:
        raise ValueError(f'Check decoded peak or duration of {title}')
    print(f'{title} {len(audio)/rate:.2f}s peak {peak:.3f}')


if __name__ == '__main__':
    for key, values in CUES.items():
        press(key, *values)
