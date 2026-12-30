import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { CALL_PICTURES, plates, sheets } from '../src/client/art/paint.ts';
import { FILMS } from '../src/client/programme.ts';
import { HERO_IDS } from '../src/sim/items.ts';
import { TALK, WAKE_LINES } from '../src/sim/story.ts';
import { PATCHES, SHEARS } from '../src/sim/patches.ts';
import { PLACE_IDS } from '../src/sim/voyage.ts';

const pieces = Object.values(sheets).flat().map(([name]) => name);

test('a sprite name resolves to the same drawing in every image decode order', () => {
  const seen = new Set<string>();
  for (const name of pieces) {
    expect(seen.has(name), name).toBe(false);
    seen.add(name);
  }
});

test('all the speakers in town have a resting pose and a greeting', () => {
  for (const npc of new Set(TALK.map(t => t.npc))) {
    for (const i of [0, 1]) expect(pieces).toContain('friend:' + npc + ':' + i);
  }
});

test('the heroes and principal bosses can act every expression and the bosses can sit down', () => {
  const bosses = ['baron', 'mangle', 'kettle', 'jack', 'mothking', 'stitcher'];
  for (const id of [...HERO_IDS, ...bosses]) {
    for (let i = 0; i < 6; i++) expect(pieces).toContain(id + '_head_' + i);
  }
  for (const id of bosses) expect(pieces).toContain('rest_' + id);
});

test('the title art and archived illustrations have distinct names from the sprite sheets', () => {
  const names = [...plates, ...Object.keys(sheets)];
  expect(new Set(names).size).toBe(names.length);
  for (const name of plates) {
    const b = readFileSync(new URL('../public/art/' + name + '.webp', import.meta.url));
    expect(b.toString('ascii', 8, 12), name).toBe('WEBP');
  }
});

test('the studio sheet retains one concept painting for each part of Auntie’s call', () => {
  expect(Object.keys(CALL_PICTURES)).toEqual(WAKE_LINES);
  for (const picture of Object.values(CALL_PICTURES)) expect(plates).toContain(picture);
});

test('the film menu has a distinct in-game frame for every replay', () => {
  const prints = FILMS.map(({ id }) => {
    const bytes = readFileSync(new URL('../public/art/film-' + id + '.webp', import.meta.url));
    expect(bytes.toString('ascii', 8, 12), id).toBe('WEBP');
    expect(bytes.byteLength, id).toBeGreaterThan(4096);
    return bytes.toString('base64');
  });
  expect(new Set(prints).size).toBe(FILMS.length);
});

test('the shipped WebP files contain every source rectangle', () => {
  for (const [id, sprites] of Object.entries(sheets)) {
    const b = readFileSync(new URL(`../public/art/${id}.webp`, import.meta.url));
    expect(b.toString('ascii', 8, 12), id).toBe('WEBP');
    const codec = b.toString('ascii', 12, 16);
    const [w, h] = codec === 'VP8X' ? [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)]
      : codec === 'VP8L' ? [1 + (b.readUInt32LE(21) & 16383), 1 + ((b.readUInt32LE(21) >>> 14) & 16383)]
      : [b.readUInt16LE(26) & 16383, b.readUInt16LE(28) & 16383];
    for (const [name, l, t, r, bottom] of sprites) {
      expect(l >= 0 && l < r && r <= w && t >= 0 && t < bottom && bottom <= h, `${id}/${name} on ${w}×${h}`).toBe(true);
    }
  }
});

test('the map has every patch and the five possible voyage destinations', () => {
  for (const { id } of [...PATCHES, SHEARS]) expect(pieces).toContain('patch_' + id);
  for (const id of PLACE_IDS) {
    expect(pieces).toContain('gate_' + id);
    expect(pieces).toContain('below_' + id);
  }
});
