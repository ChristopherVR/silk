"""Record the script with ElevenLabs, in place of the free voices voices.py makes.

    python tools/audio/eleven.py                      what it would record, and roughly what that costs
    python tools/audio/eleven.py --try baron_intro    one line, to tools/audio/takes, nothing in the game changes
    python tools/audio/eleven.py --record [who ...]   record what has changed: everybody, or only the characters or lines named

Wants the key in ELEVENLABS_API_KEY and never writes it down. Nothing is spent without --try or --record.

A company of eleven actors plays everybody, because plans only keep so many voices (Starter ten, Creator thirty).
The Seamstress has hers to herself. The first time an actor is
needed their voice is designed from its description below, and its id kept in eleven.json. Put the id of any voice
you like better there, under "actors", or give one character a voice of their own under "characters".

The moods in story.ts become audio tags, and its silences are put back between the sentences. Each character then
goes through the same throat, room and desk as in voices.py. Every take is kept in tools/audio/takes, so changing a
room costs nothing.
"""
import base64, hashlib, json, os, re, sys, time, urllib.error, urllib.request
from pathlib import Path

import numpy as np
import parselmouth
import soundfile as sf
from parselmouth.praat import call

import voices
from voices import CAST, RATE, cues, finish, loudness, press, read_ledger, script, speaker, trim, words_of, write_ledger

HERE = Path(__file__).resolve().parent
BOOK = HERE / 'eleven.json'
TAKES = HERE / 'takes'
MODEL = 'eleven_v4'
DESIGNER = 'eleven_ttv_v4'
# Dollars for a thousand characters, for the estimate only. Plans differ: your own page has the last word.
PRICE = 0.08
RECIPE = 1

COMPANY = {
    'gent': 'An elderly English gentleman storyteller, warm baritone, dry humour, unhurried, close to the microphone. Studio quality.',
    'major': 'A pompous middle-aged English officer, booming plummy baritone, rolls his Rs, theatrical, a stage villain who enjoys himself. Studio quality.',
    'gravel': 'A gruff old Northern English workman, very deep gravelly voice, slow, tired, kind underneath. Studio quality.',
    'barker': 'A fast-talking 1930s American fairground barker, bright brassy tenor, cheeky and excitable. Studio quality.',
    'imp': 'A mischievous cartoon imp, high reedy nasal voice, giggling, quick and unpredictable, a grown man playing a small creature. Studio quality.',
    'giant': 'An enormous slow-witted creature, extremely deep breathy bass, simple and childlike, sad more than frightening. Studio quality.',
    'dame': 'A grand English stage actress of sixty, rich contralto, icy and elegant, every word a performance. Studio quality.',
    'aunt': 'A cosy English aunt in her fifties, warm mezzo, motherly, a little breathless, always putting the kettle on. Studio quality.',
    'belle': 'A glamorous 1930s American film star, smoky low alto, sly, amused, takes her time. Studio quality.',
    'spark': 'A bright young English woman, light clear soprano, eager, sincere, plays a tiny brave creature. Studio quality.',
    'seamstress': 'A kind English seamstress in her seventies, soft low warm voice with a little age in it, fond and gently amused, unhurried, reading a letter aloud to an old friend. Studio quality.',
}
ACTS = {
    'gent': 'narrator nod lune crust metronome', 'major': 'announcer baron marshal octavo stag brolly vane rumble',
    'gravel': 'iron cork tusk eight cheese soak undertow cactus', 'barker': 'tuppence crackjaw kettle dapple enough tape panto',
    'imp': 'crumb jack snapper pinch oddsock goose roly', 'giant': 'mothking biglint slump underbed humps unpicker basil',
    'seamstress': 'seamstress', 'dame': 'stitcher colette prima measure cuckoo', 'aunt': 'cosy lather salt specs wobble',
    'belle': 'mangle cayenne fortune flora penny', 'spark': 'dolly wick flurry bulb comet rightsock bunny',
}
PLAYED_BY = {who: actor for actor, parts in ACTS.items() for who in parts.split()}
TAGS = {
    'plain': '', 'warm': '[warmly]', 'slow': '[slowly]', 'quick': '[quickly]', 'low': '[quietly, under the breath]', 'soft': '[softly]', 'whisper': '[whispers]',
    'sly': '[mischievously]', 'sad': '[sadly]', 'breaking': '[voice breaking]', 'bright': '[cheerfully]', 'loud': '[loudly]', 'shout': '[shouting]',
}


class Refused(Exception):
    """ElevenLabs said no, and asking again will not help."""


class NoRedirect(urllib.request.HTTPRedirectHandler):
    """The API key and recording script belong only at the original endpoint."""

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


class Studio:
    """The far end of the line: one place that knows the address, the key and when to be patient."""

    def __init__(self, key, url='https://api.elevenlabs.io', wait=2.0):
        if url != 'https://api.elevenlabs.io' and not re.fullmatch(r'http://127\.0\.0\.1:[0-9]{1,5}', url):
            raise Refused('use the ElevenLabs API or the local test server')
        self.key, self.url, self.wait = key, url, wait
        self.client = urllib.request.build_opener(NoRedirect)

    def ask(self, path, body=None):
        if not self.key:
            raise Refused('put your key in ELEVENLABS_API_KEY first')
        if not re.fullmatch(r'[!-~]+', self.key):
            raise Refused('check ELEVENLABS_API_KEY for spaces or invalid characters')
        data = None if body is None else json.dumps(body).encode()
        for attempt in range(5):
            req = urllib.request.Request(self.url + path, data, {'xi-api-key': self.key, 'Content-Type': 'application/json'})
            try:
                with self.client.open(req, timeout=120) as r:
                    return json.load(r)
            except urllib.error.HTTPError as e:
                with e:
                    said = e.read().decode('utf-8', 'replace')
                if e.code not in (429, 500, 502, 503, 504) or attempt == 4:
                    message = reason(said).replace(self.key, '[redacted]')[:200]
                    raise Refused(f'{e.code}: {message}') from None
            except (urllib.error.URLError, TimeoutError):
                if attempt == 4:
                    raise Refused('could not reach ElevenLabs') from None
            time.sleep(self.wait * 2 ** attempt)

    def design(self, actor):
        """A new voice from its description. The first of the three offered; the others are in takes/ to compare."""
        made = self.ask('/v1/text-to-voice/design', {'voice_description': COMPANY[actor], 'model_id': DESIGNER, 'auto_generate_text': True})
        TAKES.mkdir(exist_ok=True)
        for i, p in enumerate(made['previews']):
            (TAKES / f'actor-{actor}-{i + 1}.mp3').write_bytes(base64.b64decode(p['audio_base_64']))
        kept = self.ask('/v1/text-to-voice', {'voice_name': f'Silk: {actor}', 'voice_description': COMPANY[actor], 'generated_voice_id': made['previews'][0]['generated_voice_id']})
        return kept['voice_id']

    def say(self, voice, text):
        """(sound, when each letter ends) for one line."""
        got = self.ask(f'/v1/text-to-speech/{voice}/with-timestamps?output_format=pcm_{RATE}',
                       {'text': text, 'model_id': MODEL, 'voice_settings': {'stability': 0.5, 'similarity_boost': 0.75}})
        wave = np.frombuffer(base64.b64decode(got['audio_base64']), '<i2').astype(np.float64) / 32768
        return wave, got.get('alignment')


def reason(said):
    try:
        detail = json.loads(said)['detail']
        if isinstance(detail, str):
            return detail
        if isinstance(detail, dict) and isinstance(detail.get('message'), str):
            return detail['message']
    except (ValueError, KeyError, TypeError):
        pass
    return 'request refused'


def directed(line):
    """The line with its tags, and for each sentence but the last: (where it ends in that text, the silence after it)."""
    text, stops = '', []
    said = cues(line)
    for i, (words, moods, rest) in enumerate(said):
        tags = ' '.join(TAGS[m] for m in moods if TAGS[m])
        text += f"{' ' if text else ''}{tags}{' ' if tags else ''}{words}"
        if i < len(said) - 1:
            stops.append((len(text), rest))
    return text, stops


def lull(wave, start, stop):
    """The longest silence that touches the time between two words, whole: (where it begins, where it ends).
    Timings slip, by a tag or by a long last letter. The sound does not."""
    step, level = RATE // 100, 0.06 * loudness(wave)
    quiet = [np.sqrt(np.mean(wave[i:i + step] ** 2)) < level for i in range(0, len(wave) - step + 1, step)]
    best, since = None, None
    for i, q in enumerate([*quiet, False]):
        if q and since is None:
            since = i
        elif not q and since is not None:
            if since < stop * 100 and i > start * 100 and (not best or i - since > best[1] - best[0]):
                best = (since, i)
            since = None
    return best and (best[0] * step, best[1] * step)


def paced(wave, timing, text, stops):
    """Hold each silence for as long as the script asks. Without timings, the actor's own pauses stand."""
    if not timing or ''.join(timing['characters']) != text:
        return wave
    starts, ends = timing['character_start_times_seconds'], timing['character_end_times_seconds']
    out, at = [], 0
    for end, rest in stops:
        after = end + 1
        while after < len(text) and text[after] == '[':
            after = text.index(']', after) + 2
        found = lull(wave, ends[end - 1] - 0.15, (starts[after] if after < len(starts) else ends[-1]) + 0.15)
        begin, stop = found or [min(len(wave), int(ends[end - 1] * RATE))] * 2
        cut = (begin + stop) // 2
        out += [wave[at:cut], np.zeros(int(RATE * max(0, rest - (stop - begin) / RATE)))]
        at = max(at, cut)
    return np.concatenate([*out, wave[at:]])


def throat(wave, who):
    """A small company plays sixty: each part gets a body and a pitch of its own, but gently, because the acting is in the take."""
    size, pitch = who['size'] ** 0.6, who['pitch'] * 0.35
    if abs(size - 1) > 0.01 or abs(pitch) > 0.1:
        snd = parselmouth.Sound(wave, RATE)
        middle = call(call(snd, 'To Pitch', 0, 60, 600), 'Get quantile', 0, 0, 0.5, 'Hertz')
        wave = call(snd, 'Change gender', 60, 600, size, 0 if np.isnan(middle) else middle * 2 ** (pitch / 12), 1, 1).values[0]
    return wave * (0.12 / loudness(wave))


class Company:
    """Who has which voice, remembered in eleven.json."""

    def __init__(self, studio, book=BOOK):
        self.studio, self.book = studio, book
        self.known = json.loads(book.read_text()) if book.exists() else {'actors': {}, 'characters': {}}

    def voice(self, who):
        own = self.known.get('characters', {}).get(who)
        actor = PLAYED_BY[who]
        if not own and actor not in self.known['actors']:
            print(f'designing a voice for {actor}', flush=True)
            self.known['actors'][actor] = self.studio.design(actor)
            self.book.write_text(json.dumps(self.known, indent=1) + '\n', newline='\n')
        return own or self.known['actors'][actor]


def record(company, name, line):
    who = speaker(name, line)
    voice = company.voice(who)
    text, stops = directed(line)
    take = TAKES / f"{name}-{hashlib.sha256(json.dumps([MODEL, voice, text]).encode()).hexdigest()[:12]}"
    if not take.with_suffix('.wav').exists():
        wave, timing = company.studio.say(voice, text)
        TAKES.mkdir(exist_ok=True)
        take.with_suffix('.json').write_text(json.dumps(timing))
        sf.write(take.with_suffix('.wav'), wave, RATE)
    wave, _ = sf.read(take.with_suffix('.wav'))
    wave = paced(wave, json.loads(take.with_suffix('.json').read_text()), text, stops)
    return finish(throat(trim(wave), CAST[who]), name, CAST[who])


def stamp(name, line, company):
    who = speaker(name, line)
    voice = company.known.get('characters', {}).get(who) or company.known['actors'].get(PLAYED_BY[who])
    return hashlib.sha256(json.dumps([RECIPE, MODEL, voice, directed(line)[0], CAST[who], voices.ROOMS[CAST[who]['room']]]).encode()).hexdigest()[:16]


def wanted(lines, ledger, company, only):
    def due(name, line):
        old = ledger.get(name)
        return not old or old.get('by') != 'eleven' or old['stamp'] != stamp(name, line, company) or not (voices.OUT / f'{name}.opus').exists()
    unknown = [o for o in only if o not in lines and o not in PLAYED_BY]
    if unknown:
        raise SystemExit(f"no line or character called {', '.join(unknown)}")
    return {n: l for n, l in lines.items() if (not only or n in only or speaker(n, l) in only) and due(n, l)}


def main() -> None:
    args = sys.argv[1:]
    mode = args[0] if args else ''
    if mode not in ('', '--try', '--record'):
        raise SystemExit(__doc__)
    only = args[1:]
    # Node and FFmpeg do not need to inherit the key.
    key = os.environ.pop('ELEVENLABS_API_KEY', '')
    lines, ledger = script(), read_ledger()
    company = Company(Studio(key, os.environ.get('ELEVENLABS_URL', 'https://api.elevenlabs.io')))
    jobs = {n: lines[n] for n in only if n in lines} if mode == '--try' else wanted(lines, ledger, company, only)
    if mode == '--try' and (not only or len(jobs) < len(only)):
        raise SystemExit('--try wants the names of lines, such as baron_intro')
    cost = sum(len(directed(l)[0]) for l in jobs.values())
    new = sorted({PLAYED_BY[speaker(n, l)] for n, l in jobs.items() if speaker(n, l) not in company.known.get('characters', {})} - set(company.known['actors']))
    print(f'{len(jobs)} lines, {cost} characters with their directions, about ${cost * PRICE / 1000:.2f}. {len(new)} voices to design first, which costs a little more.')
    if not mode:
        return print('Nothing sent. --try <line> to hear one, --record to do them all.')
    try:
        for name, line in jobs.items():
            wave = record(company, name, line)
            if mode == '--try':
                sf.write(TAKES / f'try-{name}.wav', wave, RATE)
                print(TAKES / f'try-{name}.wav')
                continue
            ledger[name] = {'stamp': stamp(name, line, company), 'words': words_of(line), 'by': 'eleven', 'ticks': press(wave, name)}
            print(f"{name:18} {speaker(name, line):10} {ledger[name]['ticks'] / 60:5.1f}s", flush=True)
    except Refused as e:
        raise SystemExit(f'ElevenLabs stopped us: {e}\nWhat was recorded so far is kept. Run it again to go on from there.')
    finally:
        # In the order of the script, whatever happened: half a company is still a working game.
        if mode == '--record':
            write_ledger({n: ledger[n] for n in lines if n in ledger})


if __name__ == '__main__':
    main()
