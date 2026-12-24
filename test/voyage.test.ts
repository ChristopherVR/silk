import { expect, test } from 'vitest';
import { cleanCampaign } from '../src/net/protocol.ts';
import { TRIMS, TRIM_IDS, TRIM_MAX, derive } from '../src/sim/data.ts';
import { Btn, type World } from '../src/sim/types.ts';
import { STOPS, isVoyage, setSail, stopOf } from '../src/sim/voyage.ts';
import { applyAct, campaignOf, embark, zoneOf } from '../src/sim/world.ts';
import { bossOf, party, run } from './helpers.ts';

const tap = (w: World, button: number) => {
  run(w, 1, () => ({ buttons: button }));
  run(w, 1);
};
const put = (w: World, x: number, y: number) => w.players.forEach((p, i) => Object.assign(p, { x: x + i * 24, y, state: 'free', t: 0 }));
const use = (w: World, x: number, y: number) => {
  put(w, x, y);
  run(w, 2);
  tap(w, Btn.Interact);
};
function beat(w: World, which: 0 | 1): void {
  const a = zoneOf(w).arenas[which]!;
  put(w, a.x, a.y + a.r * 0.5);
  run(w, 5);
  expect(w.fight).toBe('active');
  bossOf(w, a.id).hp = 0;
  run(w, 5);
}
const away = (heroes: Parameters<typeof party>[0] = ['bobbin', 'patch']) => {
  const made = party(heroes, 'box', { flags: ['boss:baron'] });
  embark(made.w, setSail(0.3));
  return made;
};

test('the trunk is strapped shut until the Baron falls', () => {
  for (const [flags, open] of [[[], false], [['boss:baron'], true]] as const) {
    const { w } = party(['bobbin'], 'box', { flags: [...flags] });
    const trunk = zoneOf(w).exits.find((e) => e.to === 'trunk')!;
    use(w, trunk.x, trunk.y);
    expect(isVoyage(w.zone)).toBe(open);
  }
});

test('a whole voyage: three places, trimmings after every boss, and home without them', () => {
  const { w, ps } = away();
  const [a, b] = [ps[0]!, ps[1]!];
  const seen: string[] = [];
  for (let stop = 0; stop < STOPS; stop++) {
    expect(stopOf(w.zone)).toBe(stop);
    seen.push(zoneOf(w).theme);
    const way = zoneOf(w).exits.find((e) => e.needs)!;
    for (const which of [1, 0] as const) {
      use(w, way.x, way.y - (which ? 9000 : 0));
      expect(stopOf(w.zone), 'the way on is shut until the keeper falls').toBe(stop);
      w.fight = 'none';
      beat(w, which);
      for (const p of ps) {
        expect(new Set(p.offer).size).toBe(3);
        const before = p.trims.length;
        const refused = TRIM_IDS.find((id) => !p.offer.includes(id))!;
        expect(applyAct(w, p, { a: 'trim', id: refused })).toBe(false);
        expect(applyAct(w, p, { a: 'trim', id: p.offer[0]! })).toBe(true);
        expect(p.trims.length).toBe(before + 1);
        expect(p.offer).toEqual([]);
      }
    }
    use(w, way.x, way.y);
  }
  expect(w.zone).toBe('box');
  expect(new Set(seen).size).toBe(STOPS);
  expect(w.flags).toContain('trunk:done');
  expect([a.trims, b.trims]).toEqual([[], []]);
  expect(a.mods).toEqual({ ...derive(a.hero, a.stats, w.bags.get(a.id)!.bag), flasks: a.mods.flasks });
  expect(w.bags.get(a.id)!.bag.wax).toBeGreaterThan(8);
});

test('keepers in the trunk are back next time, unlike the ones in the house', () => {
  const { w } = away();
  beat(w, 1);
  const kind = zoneOf(w).arenas[1]!.id;
  expect(w.flags).toContain(`boss:${kind}`);
  embark(w, w.zone);
  expect(w.enemies.some((e) => e.kind === kind && e.hp > 0)).toBe(true);
});

test('losing ends the voyage but not your savings', () => {
  const { w, ps } = away();
  ps.forEach((p) => Object.assign(p, { buttons: 500, trims: ['lining'], hp: 0, state: 'dead' }));
  run(w, 300);
  expect(w.zone).toBe('box');
  expect(w.graves).toEqual([]);
  for (const p of ps) expect(p).toMatchObject({ buttons: 500, trims: [], state: 'free' });
});

test('each lamp has one rest in it, and resting brings nothing back', () => {
  const { w, ps } = away(['bobbin']);
  const p = ps[0]!;
  const lamp = zoneOf(w).lamps[0]!;
  w.enemies.forEach((e) => e.maxPoise < 80 && (e.hp = 0));
  run(w, 3);
  const left = w.enemies.length;
  p.hp = 10;
  use(w, lamp.x + 60, lamp.y);
  expect(p.hp).toBe(p.mods.hp);
  p.hp = 10;
  use(w, lamp.x + 60, lamp.y);
  expect(p.hp).toBeLessThan(40);
  expect(w.enemies.length).toBe(left);
});

test('nothing about a voyage in progress is saved', () => {
  const { w } = away();
  beat(w, 1);
  const kept = cleanCampaign(campaignOf(w));
  expect(kept.lamp).toBe('box');
  expect(kept.flags.filter((f) => /run/.test(f))).toEqual([]);
  expect(kept.flags).toContain('boss:baron');
});

test('trimmings stack, and stay within reason', () => {
  const { w, ps } = away(['zip']);
  const { bag } = w.bags.get(ps[0]!.id)!;
  const everything = TRIM_IDS.flatMap((id) => Array(TRIM_MAX).fill(id) as typeof TRIM_IDS);
  const m = derive('zip', ps[0]!.stats, bag, everything);
  const plain = derive('zip', ps[0]!.stats, bag);
  expect(derive('zip', ps[0]!.stats, bag, ['lining', 'lining']).hp).toBe(plain.hp + 2 * TRIMS.lining.mod.hp);
  expect(m.armor).toBeLessThanOrEqual(0.5);
  expect(m.dodgeCost).toBeGreaterThan(5);
  expect(m.specialCost).toBeGreaterThan(10);
  expect(m.iframes).toBeLessThan(28);
});
