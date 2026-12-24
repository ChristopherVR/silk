import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { BOSSES } from '../src/sim/enemies/bosses.ts';
import { LINES, SCENES, trackFor } from '../src/sim/story.ts';
import { VOICE_TICKS } from '../src/sim/voice.gen.ts';
import { PLACE_IDS } from '../src/sim/voyage.ts';
import { ZONES } from '../src/sim/zone.ts';

const root = join(import.meta.dirname, '../public/audio');

test('every line is recorded, and nothing recorded is left over', () => {
  expect(Object.keys(VOICE_TICKS).sort()).toEqual(Object.keys(LINES).sort());
  expect(readdirSync(join(root, 'voice')).sort()).toEqual(Object.keys(LINES).map((id) => `${id}.opus`).sort());
});

test('every place, boss and scene has its music', () => {
  const need = ['title', 'mini', 'win', 'lose', ...Object.keys(ZONES), ...PLACE_IDS, ...Object.entries(BOSSES).flatMap(([id, b]) => (b.mini ? [] : [id])), ...Object.values(SCENES).map((s) => s.music)];
  expect(need.filter((id) => !existsSync(join(root, `music/${trackFor(id)}.opus`)))).toEqual([]);
});
