"""python tools/audio/test_eleven.py: checks eleven.py against a pretend ElevenLabs. Spends nothing, changes nothing."""
import base64, json, os, subprocess, sys, tempfile, threading, unittest
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path

import numpy as np

import eleven
from eleven import CAST, COMPANY, PLAYED_BY, RATE, TAGS, Company, Refused, Studio, directed, paced, record, script


class Pretend(BaseHTTPRequestHandler):
    seen, busy, refuse = [], 0, None

    def do_POST(self):
        body = json.loads(self.rfile.read(int(self.headers['Content-Length'])))
        Pretend.seen.append((self.path, body, self.headers['xi-api-key']))
        if self.path == '/redirect':
            self.send_response(302)
            self.send_header('Location', '/other')
            self.end_headers()
            return
        if Pretend.busy:
            Pretend.busy -= 1
            return self.reply(429, {'detail': {'message': 'slow down'}})
        if Pretend.refuse:
            return self.reply(*Pretend.refuse)
        if self.path == '/v1/text-to-voice/design':
            return self.reply(200, {'previews': [{'audio_base_64': base64.b64encode(b'mp3').decode(), 'generated_voice_id': f'g{i}'} for i in range(3)]})
        if self.path == '/v1/text-to-voice':
            return self.reply(200, {'voice_id': 'voice-' + body['generated_voice_id']})
        text = body['text']
        n = int(RATE * 0.06 * len(text))
        t = np.arange(n) / RATE
        wave = (np.sin(2 * np.pi * 140 * t) * 0.3 + np.sin(2 * np.pi * 280 * t) * 0.2) * 32767
        at = [i * 0.06 for i in range(len(text) + 1)]
        self.reply(200, {'audio_base64': base64.b64encode(wave.astype('<i2').tobytes()).decode(),
                         'alignment': {'characters': list(text), 'character_start_times_seconds': at[:-1], 'character_end_times_seconds': at[1:]}})

    def do_GET(self):
        Pretend.seen.append((self.path, None, self.headers.get('xi-api-key')))
        self.reply(200, {})

    def reply(self, code, body):
        data = json.dumps(body).encode()
        self.send_response(code)
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def log_message(self, *a):
        pass


class Checks(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = HTTPServer(('127.0.0.1', 0), Pretend)
        threading.Thread(target=cls.server.serve_forever, daemon=True).start()
        cls.url = f'http://127.0.0.1:{cls.server.server_port}'

    def setUp(self):
        Pretend.seen, Pretend.busy, Pretend.refuse = [], 0, None
        self.dir = tempfile.TemporaryDirectory()
        eleven.TAKES = Path(self.dir.name) / 'takes'
        self.company = Company(Studio('secret', self.url, wait=0.01), Path(self.dir.name) / 'eleven.json')

    def tearDown(self):
        self.dir.cleanup()

    def test_everybody_is_cast(self):
        self.assertEqual(set(PLAYED_BY), set(CAST))
        self.assertLessEqual(len(COMPANY), 30)
        self.assertEqual([who for who, a in PLAYED_BY.items() if a == 'seamstress'], ['seamstress'])
        self.assertEqual(set(TAGS), set(eleven.voices.MOODS))
        for name, line in script().items():
            text, stops = directed(line)
            self.assertLess(len(text), 5000, name)
            self.assertTrue(all(text[end - 1] != ' ' and text[end] == ' ' for end, _ in stops), name)

    def test_designs_a_voice_once_and_never_pays_twice(self):
        line = script()['undertow_end']
        a = record(self.company, 'undertow_end', line)
        self.assertGreater(len(a), RATE)
        self.assertTrue(np.isfinite(a).all() and np.abs(a).max() <= 1)
        self.assertEqual([p for p, *_ in Pretend.seen], ['/v1/text-to-voice/design', '/v1/text-to-voice', '/v1/text-to-speech/voice-g0/with-timestamps?output_format=pcm_24000'])
        self.assertIn('[voice breaking]', Pretend.seen[-1][1]['text'])
        record(self.company, 'undertow_end', line)
        self.assertEqual(len(Pretend.seen), 3)
        self.assertNotIn('secret', self.company.book.read_text())

    def test_holds_the_silences(self):
        text = 'One. Two.'
        timing = {'characters': list(text), 'character_start_times_seconds': [i * 0.1 for i in range(9)], 'character_end_times_seconds': [i * 0.1 + 0.1 for i in range(9)]}
        wave = np.ones(int(RATE * 0.9))
        self.assertAlmostEqual(len(paced(wave, timing, text, [(4, 0.7)])) / RATE, 1.6, 2)
        wave[int(RATE * 0.4):int(RATE * 0.6)] = 0
        self.assertAlmostEqual(len(paced(wave, timing, text, [(4, 0.7)])) / RATE, 1.4, 2)

    def test_a_direction_is_not_a_silence_of_its_own(self):
        text = 'One. [softly] Two.'
        at = [i * 0.1 for i in range(len(text) + 1)]
        timing = {'characters': list(text), 'character_start_times_seconds': at[:-1], 'character_end_times_seconds': at[1:]}
        wave = np.ones(int(RATE * 1.8))
        wave[int(RATE * 0.5):int(RATE * 1.1)] = 0  # the next word begins before the timings say so
        self.assertAlmostEqual(len(paced(wave, timing, text, [(4, 0.7)])) / RATE, 1.9, 2)

    def test_a_silence_counts_whole(self):
        text = 'One. Two.'
        timing = {'characters': list(text), 'character_start_times_seconds': [i * 0.1 for i in range(9)], 'character_end_times_seconds': [i * 0.1 + 0.1 for i in range(9)]}
        wave = np.ones(int(RATE * 0.9))
        wave[int(RATE * 0.1):int(RATE * 0.5)] = 0  # the word was over long before the timings say so
        self.assertAlmostEqual(len(paced(wave, timing, text, [(4, 0.7)])) / RATE, 1.2, 2)

    def test_two_silences(self):
        text = 'One. Two.'
        timing = {'characters': list(text), 'character_start_times_seconds': [i * 0.1 for i in range(9)], 'character_end_times_seconds': [i * 0.1 + 0.1 for i in range(9)]}
        wave = np.ones(int(RATE * 0.9))
        self.assertEqual(len(paced(wave, None, text, [(4, 0.7)])), len(wave))

    def test_waits_when_busy_and_stops_when_refused(self):
        Pretend.busy = 2
        self.assertTrue(self.company.voice('baron'))
        Pretend.refuse = (402, {'detail': {'message': 'out of credits'}})
        with self.assertRaisesRegex(Refused, 'out of credits'):
            self.company.studio.say('v', 'Hello.')

    def test_credentials_stop_at_the_original_endpoint(self):
        with self.assertRaisesRegex(Refused, '302'):
            self.company.studio.ask('/redirect', {})
        self.assertEqual(Pretend.seen, [('/redirect', {}, 'secret')])

    def test_rejects_untrusted_endpoints_before_a_request(self):
        for url in ['http://api.elevenlabs.io', 'https://api.elevenlabs.io.example.org', 'http://127.0.0.1:80@example.org']:
            with self.subTest(url=url), self.assertRaises(Refused):
                Studio('secret', url)

    def test_errors_do_not_repeat_the_key(self):
        Pretend.refuse = (401, {'detail': {'message': 'invalid key secret'}})
        with self.assertRaisesRegex(Refused, '401') as error:
            self.company.studio.ask('/record', {})
        self.assertNotIn('secret', str(error.exception))

    def test_spends_nothing_unless_told(self):
        env = {**os.environ, 'ELEVENLABS_URL': self.url, 'ELEVENLABS_API_KEY': 'secret', 'PYTHONIOENCODING': 'utf-8'}
        out = subprocess.run([sys.executable, str(eleven.HERE / 'eleven.py')], env=env, capture_output=True, text=True, check=True).stdout
        self.assertIn('Nothing sent', out)
        self.assertEqual(Pretend.seen, [])
        self.assertNotIn('secret', out)


if __name__ == '__main__':
    unittest.main()
