import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { phrases } from '../src/client/captions.ts';
import { FX } from '../src/client/fx.gen.ts';
import { filmScore, HOT, PLATES, ROOMS, Score, shot } from '../src/client/score.ts';
import type { View } from '../src/client/session.ts';
import { BOSSES } from '../src/sim/enemies/bosses/index.ts';
import { MOBS } from '../src/sim/enemies/mobs/index.ts';
import { cardTicks, LINES, SCENES } from '../src/sim/story.ts';
import { VOICE_TICKS, VOICED_BY } from '../src/sim/voice.gen.ts';
import { PLACE_IDS } from '../src/sim/voyage.ts';
import { ZONES } from '../src/sim/zone.ts';

const root = join(import.meta.dirname, '../public/audio');

test('small-screen captions keep the whole script, in order, without cutting words', () => {
  for (const [id, line] of Object.entries(LINES)) {
    expect(phrases(line.text, Infinity)).toEqual([{ at: 0, text: line.text }]);
    for (const limit of [43, 66]) {
      const clips = phrases(line.text, limit);
      expect(clips.map(p => p.text).join(' '), id).toBe(line.text);
      expect(clips[0]!.at).toBe(0);
      for (const [i, p] of clips.entries()) {
        expect(p.text.length, id).toBeLessThanOrEqual(limit);
        expect(p.text.trim().length, id).toBeGreaterThan(0);
        expect(p.at, id).toBeLessThan(clips[i + 1]?.at ?? 1);
      }
    }
  }
  expect(phrases('LongUnbrokenName in a pack', 8)[0]!.text).toBe('LongUnbrokenName');
});

test('every line is recorded, and nothing recorded is left over', () => {
  expect(Object.keys(VOICE_TICKS).sort()).toEqual(Object.keys(LINES).sort());
  expect(readdirSync(join(root, 'voice')).sort()).toEqual(Object.keys(LINES).map((id) => `${id}.opus`).sort());
});

// Same three fields, whitespace and Unicode escaping as words_of in tools/audio/voices.py.
function wordsOf(who: string, text: string, how: string) {
  const words = '[' + [who, text, how].map(s => JSON.stringify(s)).join(', ') + ']';
  const ascii = words.replace(/[\u007f-\uffff]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
  return createHash('sha256').update(ascii).digest('hex').slice(0, 16);
}

function cutsFor(file: string) {
  const reels: Record<string, Record<string, [number, number, string]>> =
    JSON.parse(readFileSync(join(import.meta.dirname, '../tools/audio', file), 'utf8'));
  const words: Record<string, string> = {};
  for (const reel of Object.values(reels)) {
    for (const [id, [start, end, hash]] of Object.entries(reel)) {
      expect(words[id], id).toBeUndefined();
      expect(end > start && start >= 0, id).toBe(true);
      words[id] = hash;
    }
  }
  return words;
}

test('each recording matches the current speaker, words and direction, including The Hatbox', () => {
  const ledger = JSON.parse(readFileSync(join(import.meta.dirname, '../tools/audio/voices.json'), 'utf8'));
  const takes = cutsFor('session.json');
  const recorded = Object.entries(LINES).filter(([id]) => ledger[id]?.by === 'sound');
  expect(Object.keys(takes).sort()).toEqual(recorded.map(([id]) => id).sort());
  for (const [id, { who, text, how }] of recorded) {
    expect(takes[id], id).toBe(wordsOf(who, text, how!));
    expect(ledger[id].words, id).toBe(takes[id]);
  }
  const pack = JSON.parse(readFileSync(join(import.meta.dirname, '../mods/hatbox.json'), 'utf8'));
  const lines: { voice: string; text: string }[] = Object.values(pack.bosses.milliner.says);
  expect(cutsFor('hatbox.json')).toEqual(Object.fromEntries(lines.map(({ voice, text }) => [voice, wordsOf('milliner', text, '')])));
});

test('scene durations and in-game credits agree with the recording ledger', () => {
  const path = join(import.meta.dirname, '../tools/audio/voices.json');
  const takes: Record<string, { by?: string; ticks: number }> = JSON.parse(readFileSync(path, 'utf8'));
  const voices = new Set(Object.values(takes).map(take => take.by === 'sound' ? 'OpenAI Sound' : take.by === 'eleven' ? 'ElevenLabs' : 'Kokoro'));
  expect(new Set(VOICED_BY)).toEqual(voices);
  expect(Object.fromEntries(Object.entries(takes).map(([id, take]) => [id, take.ticks]))).toEqual(VOICE_TICKS);
});

test('every place, boss and scene has its music', () => {
  const need = ['title', 'mini', 'secret', 'win', 'lose', ...Object.keys(ZONES), ...PLACE_IDS, ...Object.entries(BOSSES).flatMap(([id, b]) => (b.mini ? [] : [id]))];
  expect(need.filter((id) => !existsSync(join(root, `music/${id}.opus`)))).toEqual([]);
});

test('every hot layer is recorded, and nothing recorded is left cold', () => {
  const files = readdirSync(join(root, 'music')).filter((f) => f.endsWith('.heat.opus')).map((f) => f.replace('.heat.opus', ''));
  expect(files.sort()).toEqual([...HOT].sort());
  // Somewhere with enemies in it has to be able to heat up.
  expect(Object.values(ZONES).filter((z) => z.mobs.some((m) => m.kind !== 'dummy') && !HOT.has(z.id)).map((z) => z.id)).toEqual([]);
});

test('every place has a noise and a size, and everybody in it has a voice', () => {
  expect([...Object.keys(ZONES), ...PLACE_IDS].filter((id) => !existsSync(join(root, `air/${id}.opus`)) || !ROOMS[id])).toEqual([]);
  expect(Object.keys(BOSSES).filter((id) => !(`boss_${id}` in FX))).toEqual([]);
  expect(Object.keys(MOBS).filter((id) => id !== 'dummy' && !(`mob_${id}` in FX))).toEqual([]);
  const poses = new Set(Object.values(BOSSES).flatMap((b) => Object.values(b.moves).map((m) => m.pose)));
  expect([...poses].filter((p) => !(`tell_${p}` in FX))).toEqual([]);
  const cues = Object.values(SCENES).flatMap((s) => s.cards.flatMap((c) => (c.cues ?? []).map(([name]) => name)));
  expect(cues.filter((id) => !(id in FX))).toEqual([]);
});

const foe = (o: object) => ({ id: 9, kind: 'lint', x: 100, y: 0, hp: 10, maxHp: 10, state: 'stalk', phase: 1, ...o });
const view = (o: object) => ({ zone: 'drawer', fight: 'none', arena: '', scene: null, wipe: 0, enemies: [], players: [{ x: 0, y: 0, state: 'free' }], ...o }) as unknown as View;

test('a scrap heats the music, and it cools once the danger has been gone a while', () => {
  const s = new Score();
  expect(s.read(view({ enemies: [foe({ state: 'sleep' })] }), 0.1).heat).toBe(0);
  const one = s.read(view({ enemies: [foe({})] }), 0.1);
  expect(one.track).toBe('drawer');
  expect(one.heat).toBeGreaterThan(0);
  expect(s.read(view({ enemies: [foe({}), foe({}), foe({})] }), 0.1).heat).toBe(1);
  expect(s.read(view({}), 1).heat).toBe(1);
  expect(s.read(view({}), 3).heat).toBe(0);
  expect(s.read(view({ enemies: [foe({ x: 5000 })] }), 0.1).heat).toBe(0);
});

test('a boss brings more of the band in with each phase', () => {
  const at = (o: object) => new Score().read(view({ fight: 'active', arena: 'stitcher', enemies: [foe({ kind: 'stitcher', hp: 90, maxHp: 100, ...o })] }), 0.1);
  expect(at({})).toMatchObject({ track: 'stitcher', heat: 0, speed: 1 });
  expect(at({ phase: 2 }).heat).toBe(0.5);
  expect(at({ phase: 3 }).heat).toBe(1);
  expect(at({ hp: 5 }).heat).toBe(1);
});

test('every shot of the storybook has its record and its noise, and both suit the picture', () => {
  const shots = Object.values(SCENES).flatMap((s) => s.cards.map((c) => ({ c, ...shot(c, 'attic') })));
  expect(shots.filter((s) => s.track && !existsSync(join(root, `music/${s.track}.opus`)))).toEqual([]);
  expect(shots.filter((s) => !existsSync(join(root, `air/${s.air}.opus`)) || !ROOMS[s.air])).toEqual([]);
  // Every picture is used, or its line in the table is a leftover.
  expect(Object.keys(PLATES).filter((art) => !shots.some((s) => s.c.art === art))).toEqual([]);
  const intro = SCENES.intro!.cards.map((c) => [c.art, shot(c, 'box').track, shot(c, 'box').air]);
  // It waits in silence, and only then does something start to go wrong.
  expect(intro.filter(([art]) => art === 'waiting').map(([, track]) => track)).toEqual(['', 'dread']);
  expect(new Set(intro.map(([, , air]) => air)).size).toBeGreaterThan(7);
});

test('a scene sounds of itself, and the place comes back when it ends', () => {
  const s = new Score();
  expect(s.read(view({ scene: { id: 'intro', t: 0, votes: [] } }), 0.1)).toMatchObject({ track: 'tailor', position: 0, air: 'lane', heat: 0 });
  expect(s.read(view({ scene: { id: 'red', t: 0, votes: [] } }), 0.1).air).toBe('drawer');
  expect(s.read(view({}), 0.1)).toMatchObject({ track: 'drawer', air: 'drawer' });
});

test('the band keeps its place through a cut and a visitor joins on the right beat', () => {
  for (const [id, titles] of [['intro', ['tailor', 'tailor', 'tailor', '', '', '', '', '', '', 'pomposo', 'upandat', 'upandat']],
    ['audience', ['fencing', 'fencing', 'fencing']], ['advice', ['', '', '']]] as const) {
    let t = 0, start = 0;
    for (const [i, card] of SCENES[id]!.cards.entries()) {
      const title = titles[i];
      if (titles[i - 1] !== title) start = t;
      const visitor = { id, t: t + 22 };
      const desk = filmScore(visitor, 'drawer');
      expect(new Score().read(view({ scene: visitor }), 0)).toEqual(desk);
      if (title) expect(desk).toMatchObject({ track: title, position: (visitor.t - start) / 60 });
      else expect(desk.position).toBeUndefined();
      t += cardTicks(card);
    }
  }
});
