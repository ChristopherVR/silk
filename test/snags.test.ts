import { expect, test } from 'vitest';
import { cleanCampaign } from '../src/net/protocol.ts';
import { snapshot } from '../src/net/room.ts';
import { parseServerMsg } from '../src/net/trust.ts';
import { levelCost } from '../src/sim/data.ts';
import { isFlag } from '../src/sim/flags.ts';
import { dist, normalize } from '../src/sim/math.ts';
import { SNAG_WARN, snagFlag } from '../src/sim/snags.ts';
import { Btn, type Player } from '../src/sim/types.ts';
import { campaignOf, createWorld } from '../src/sim/world.ts';
import { confine, floorsOf, openMask, ZONES } from '../src/sim/zone.ts';
import { party, run, zoneOf } from './helpers.ts';

const drawer = ZONES.drawer!;
const find = (id: string) => drawer.snags!.find((s) => s.id === id)!;
const stand = (p: Player, q: { x: number; y: number }, dx = 0) => Object.assign(p, { x: q.x + dx, y: q.y });

test('every challenge and wave is playable on the floor, with a distinct persistent reward', () => {
  const seen = new Set<string>();
  for (const z of Object.values(ZONES).filter((z) => z.keeper)) {
    const open = openMask(z, z.floor.map((f) => f.needs ?? ''));
    expect(new Set(z.snags?.map((s) => s.kind)), z.id).toEqual(new Set(['fight', 'run', 'cut']));
    for (const s of z.snags!) {
      const id = snagFlag(s);
      expect(isFlag(id), id).toBe(true);
      expect(seen.has(id), id).toBe(false);
      expect(isFlag(id + ':extra')).toBe(false);
      seen.add(id);
      expect(s.points.length, id).toBeLessThanOrEqual(16);
      expect(s.buttons, id).toBeGreaterThan(0);
      if (s.kind === 'fight') expect(s.waves.every((wave) => wave.length > 0 && wave.length <= 12) && s.waves.length >= 2, id).toBe(true);
      for (const q of [...s.points, ...s.waves.flat()]) {
        const [x, y] = confine(z, q.x, q.y, 28, open, null);
        expect(dist(x, y, q.x, q.y), id).toBeLessThan(1);
      }
    }
  }
});

test('walk straight up, fight both waves with normal attacks, earn the first upgrade and keep it after a rest', () => {
  const { w, ps } = party(['bobbin']);
  const p = ps[0]!;
  const a = w.snags[0]!;
  const up = () => ({ mx: -Math.SQRT1_2, my: -Math.SQRT1_2 });
  run(w, 80, up);
  expect(a.left).toBeGreaterThan(0);
  expect(a.wave).toBe(0);
  run(w, a.left, up);
  expect(a.wave).toBe(1);
  const first = snapshot(w, [], true);
  let two = false;
  for (let t = 0; t < 900 && !a.mask; t++) {
    if (a.foes.length === 2) two = true;
    run(w, 1, () => {
      const gap = (e: { x: number; y: number }) => dist(e.x, e.y, p.x, p.y);
      const e = w.enemies.filter((e) => e.hp > 0 && a.foes.includes(e.id)).sort((l, r) => gap(l) - gap(r))[0];
      if (!e) return {};
      const [ax, ay] = normalize(e.x - p.x, e.y - p.y);
      return gap(e) < 110 ? { ax, ay, buttons: t % 4 ? 0 : Btn.Attack } : { mx: ax, my: ay, ax, ay };
    });
  }
  expect(two).toBe(true);
  expect(w.flags).toContain('snag:fluff');
  expect(p.buttons).toBeGreaterThanOrEqual(levelCost(p.stats));
  expect(first.snags[0]).toMatchObject({ mask: 0, wave: 1 });
  run(w, 90);
  stand(p, drawer.lamps[1]!);
  run(w, 1, () => ({ buttons: Btn.Interact }));
  expect(w.lamp).toBe('baste');
  stand(p, find('fluff').points[0]!);
  run(w, SNAG_WARN * 2);
  expect(w.snags[0]!.wave).toBe(0);
  expect(w.events.filter((e) => e.e === 'snag')).toHaveLength(1);
  expect(createWorld(7, cleanCampaign(campaignOf(w))).flags).toContain('snag:fluff');
});

test('a warning can be walked away from and co-op guards have more health', () => {
  const { w, ps } = party(['bobbin', 'thimble']);
  const at = find('fluff').points[0]!;
  stand(ps[0]!, at);
  run(w, 10);
  stand(ps[0]!, drawer.lamps[0]!);
  run(w, SNAG_WARN);
  expect(w.snags[0]).toMatchObject({ left: 0, wave: 0, foes: [] });
  stand(ps[1]!, at);
  run(w, SNAG_WARN + 1);
  const guard = w.enemies.find((e) => w.snags[0]!.foes.includes(e.id))!;
  const single = party(['bobbin']).w.enemies.find((e) => e.kind === guard.kind)!;
  expect(guard.maxHp).toBeGreaterThan(single.maxHp);
});

test('turning back for a swing across an ambush boundary does not replay its warning', () => {
  const { w, ps } = party(['thimble'], 'attic');
  const i = zoneOf(w).snags!.findIndex(s => s.id === 'parade');
  w.enemies = [];
  for (let t = 0; t <= SNAG_WARN; t++) {
    stand(ps[0]!, { x: t ? 854 : 619, y: 2206 });
    run(w, 1);
  }
  expect(w.snags[i]!.wave).toBe(1);
  expect(w.snags[i]!.foes.length).toBeGreaterThan(0);
});

test('cutting cancels the live seam, the second strike unrolls a shortcut and a saved game retains it', () => {
  const { w, ps } = party(['bobbin']);
  const p = ps[0]!;
  w.enemies = [];
  const [q, r] = find('bow').points;
  const open = () => floorsOf(zoneOf(w), w.open).some((f) => f.needs === 'snag:bow');
  stand(p, q!, -65);
  run(w, 1);
  expect(w.hazards.some((h) => h.kind === 'seam' && h.delay > 0)).toBe(true);
  const swing = () => run(w, 55, (_p, t) => ({ ax: 1, buttons: t === 0 ? Btn.Attack : 0 }));
  swing();
  expect(w.hazards.some((h) => h.kind === 'seam')).toBe(false);
  expect(open()).toBe(false);
  stand(p, r!, -65);
  swing();
  expect(open()).toBe(true);
  expect(p.buttons).toBe(find('bow').buttons);
  expect(createWorld(123, cleanCampaign(campaignOf(w))).open).toBe(w.open);
  swing();
  expect(w.events.filter((e) => e.e === 'snag')).toHaveLength(1);
});

test('a taut thread between players snips the bows and shares healing and buttons', () => {
  const { w, ps } = party(['bobbin', 'zip']);
  w.enemies = [];
  for (const p of ps) p.hp = 10;
  for (const q of find('bow').points) {
    ps.forEach((p, i) => stand(p, q, i ? 100 : -100));
    run(w, 5, () => ({ buttons: Btn.Thread }));
  }
  expect(w.flags).toContain('snag:bow');
  for (const p of ps) {
    expect(p.buttons).toBe(find('bow').buttons);
    expect(p.hp).toBe(10 + Math.round(p.mods.hp * 0.2));
  }
});

test.each([true, false])('a race can be shared from opposite ends. Bonus in time = %s', (swift) => {
  const { w, ps } = party(['bobbin', 'patch']);
  const race = find('pearls');
  w.enemies = [];
  const visit = (i: number) => {
    stand(ps[0]!, race.points[i]!);
    stand(ps[1]!, race.points.at(-i - 1)!);
    run(w, 1);
  };
  visit(0);
  if (!swift) run(w, race.par);
  visit(1);
  const snap = snapshot(w, [], true);
  const parse = () => parseServerMsg(JSON.stringify({ t: 'snap', s: snap }));
  expect(parse()).toMatchObject({ s: { snags: snap.snags } });
  visit(2);
  visit(2);
  const buttons = Math.round(race.buttons * (swift ? 1.5 : 1));
  expect(ps.map((p) => p.buttons)).toEqual([buttons, buttons]);
  const events = w.events.filter((e) => e.e === 'snag');
  expect(events).toHaveLength(1);
  expect(parseServerMsg(JSON.stringify({ t: 'news', tick: w.tick, events }))).toMatchObject({ events: [{ e: 'snag', swift, buttons }] });
  snap.snags[0]!.mask = 2;
  expect(parse()).toBeNull();
  snap.snags = [];
  expect(parse()).toBeNull();
});
