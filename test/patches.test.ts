import { expect, test } from 'vitest';
import { Visit } from '../src/client/saves.ts';
import { cleanCampaign } from '../src/net/protocol.ts';
import { parseServerMsg } from '../src/net/trust.ts';
import { isFlag } from '../src/sim/flags.ts';
import { fullBook, PATCHES, patchFlag, withPatches } from '../src/sim/patches.ts';
import { scrapbook } from '../src/sim/scrapbook.ts';
import { snagFlag } from '../src/sim/snags.ts';
import { campaignOf, createWorld, newCampaign } from '../src/sim/world.ts';
import { ZONES } from '../src/sim/zone.ts';
import { party, run } from './helpers.ts';

const drawer = ZONES.drawer!.snags!;
const area = drawer.map(snagFlag);
const read = (flags: string[]) => scrapbook('Patches', flags).filter(e => e.found).map(e => e.id);

test('the last pair of runners earns one shared patch that survives the wire and a reload', () => {
  const race = drawer.find(s => s.id === 'pearls')!;
  const { w, ps } = party(['bobbin', 'patch'], 'drawer', { flags: area.filter(f => f !== snagFlag(race)) });
  w.enemies = [];
  expect(read(w.flags)).toEqual([]);
  for (let i = 0; i < race.points.length / 2; i++) {
    expect(w.flags).not.toContain('patch:drawer');
    Object.assign(ps[0]!, race.points[i]);
    Object.assign(ps[1]!, race.points.at(-1 - i));
    run(w, 1);
  }
  run(w, 10);
  expect(w.flags.filter(f => f.startsWith('patch:'))).toEqual(['patch:drawer']);
  expect(read(w.flags)).toEqual(['drawer']);
  const c = campaignOf(w);
  expect(parseServerMsg(JSON.stringify({ t: 'story', campaign: c }))).toMatchObject({ campaign: c });
  const again = createWorld(8, cleanCampaign(c));
  expect(read(again.flags)).toEqual(['drawer']);
  expect(again.flags).toEqual(w.flags);
});

test('a guest can finish a patch across visits and still earn all the snags again next time', () => {
  const v = new Visit({ ...newCampaign(), flags: ['ended', ...area.slice(0, 2)] });
  const together = v.hear({ ...newCampaign(), flags: area.slice(2) });
  expect(together.flags).toContain(patchFlag('drawer'));
  const next = v.hear({ ...newCampaign(), loop: 1 });
  expect(next.flags).toContain('patch:drawer');
  expect(next.flags.some(f => f.startsWith('snag:'))).toBe(false);
  expect(read(next.flags)).toEqual(['drawer']);
  const part = new Visit({ ...newCampaign(), flags: ['ended', ...area.slice(0, 2)] });
  const split = part.hear({ ...newCampaign(), loop: 1, flags: area.slice(2) });
  expect(read(split.flags)).toEqual([]);
});

test('Golden Shears need all eight distinct areas, and cannot be claimed directly as a flag', () => {
  const ids = PATCHES.map(p => p.id);
  const areas = Object.values(ZONES).filter(z => z.snags?.length).map(z => z.id);
  expect(ids.slice().sort()).toEqual(areas.sort());
  expect(ids.every(id => isFlag(patchFlag(id)))).toBe(true);
  expect(isFlag('patch:shears')).toBe(false);
  expect(isFlag('patch:box')).toBe(false);
  const flags = ids.map(patchFlag);
  expect(read([...flags.slice(0, -1), flags[0]!, 'patch:shears'])).toHaveLength(7);
  const cleared = withPatches(ids.flatMap(id => ZONES[id]!.snags!.map(snagFlag)));
  expect(fullBook(cleared)).toBe(true);
  expect(read(cleared)).toEqual([...ids, 'shears']);
  expect(read(flags)).toEqual([...ids, 'shears']);
});
