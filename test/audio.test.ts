import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { FX } from '../src/client/fx.gen.ts';
import { HOT, PLATES, ROOMS, Score, shot } from '../src/client/score.ts';
import type { View } from '../src/client/session.ts';
import { BOSSES } from '../src/sim/enemies/bosses/index.ts';
import { MOBS } from '../src/sim/enemies/mobs/index.ts';
import { LINES, SCENES } from '../src/sim/story.ts';
import { VOICE_TICKS } from '../src/sim/voice.gen.ts';
import { PLACE_IDS } from '../src/sim/voyage.ts';
import { ZONES } from '../src/sim/zone.ts';

const root = join(import.meta.dirname, '../public/audio');

test('every line is recorded, and nothing recorded is left over', () => {
  expect(Object.keys(VOICE_TICKS).sort()).toEqual(Object.keys(LINES).sort());
  expect(readdirSync(join(root, 'voice')).sort()).toEqual(Object.keys(LINES).map((id) => `${id}.opus`).sort());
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
  expect(s.read(view({ scene: { id: 'intro', t: 0, votes: [] } }), 0.1)).toMatchObject({ track: 'story', air: 'lane', heat: 0 });
  expect(s.read(view({ scene: { id: 'red', t: 0, votes: [] } }), 0.1).air).toBe('drawer');
  expect(s.read(view({}), 0.1)).toMatchObject({ track: 'drawer', air: 'drawer' });
});
