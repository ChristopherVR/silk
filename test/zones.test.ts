import { describe, expect, test } from 'vitest';
import { PLAYER } from '../src/sim/data.ts';
import { BOSSES } from '../src/sim/enemies/bosses/index.ts';
import { dist, segmentDistance } from '../src/sim/math.ts';
import { puzzleFlag } from '../src/sim/puzzles.ts';
import { rideAt, zipAt } from '../src/sim/terrain.ts';
import { PLACES, PLACE_IDS, STOPS, setSail, type Place } from '../src/sim/voyage.ts';
import { ZONES, confine, isOpen, openMask, zoneById, type Zone } from '../src/sim/zone.ts';
import { party, run } from './helpers.ts';
import { PACE, Reach, STEP } from './reach.ts';

describe.each(Object.values(ZONES))('$name', (z) => {
  const worked = (z.puzzles ?? []).map(puzzleFlag);
  // Wicks are part of the way, not a way round it, and so are the bridges the story lets down.
  const story = z.floor.flatMap((f) => (/^(boss|egg):/.test(f.needs ?? '') ? [f.needs!] : []));
  const lit = [...story, ...z.switches.filter((s) => s.kind === 'wick').map((s) => s.sets)];
  const flags = [...lit, ...z.switches.map((s) => s.sets), ...worked];
  const cracked = z.switches.filter((s) => s.kind === 'crack').map((s) => s.sets);
  const plain = new Reach(z, lit);
  const all = new Reach(z, flags);
  const solved = new Reach(z, [...lit, ...worked]);

  test('everything that matters can be walked to without using a shortcut', () => {
    for (const o of [...z.arenas.filter((a) => isOpen(a, lit)), ...z.captives.filter((c) => z.arenas.some((a) => a.id === c.guard && isOpen(a, lit))), ...z.lamps, ...z.switches, ...z.npcs, ...(z.puzzles ?? []).flatMap((p) => p.parts), ...(z.curios ?? []).flatMap((c) => [c, c.then ?? c])]) expect(plain.gets(o), JSON.stringify(o)).toBe(true);
    for (const o of [...z.chests, ...z.exits.filter((e) => !e.secret)]) expect(plain.gets(o) || (!('to' in o) && solved.gets(o)), JSON.stringify(o)).toBe(true);
    const through = new Reach(z, [...lit, ...cracked]);
    for (const o of z.exits) expect(through.gets(o), JSON.stringify(o)).toBe(true);
  });

  test('secrets stay shut until cracked', () => {
    for (const o of z.exits.filter((e) => e.secret)) expect(plain.gets(o)).toBe(false);
  });

  test('a hidden arena opens for its own secret and nothing else', () => {
    for (const a of z.arenas.filter((q) => q.needs)) {
      // The practice dummy's patience opens one, and that is not a thing on the floor.
      expect(new Reach(z, flags.filter((f) => f !== a.needs)).gets(a), a.id).toBe(false);
      expect(new Reach(z, [...lit, a.needs!]).gets(a), a.id).toBe(true);
    }
    // The new floor joins on where the gate is, and is not also a short cut past something.
    const others = [...z.arenas.filter((q) => !q.needs), ...z.lamps, ...z.chests.filter(plain.gets), ...z.exits.filter((e) => !e.secret)];
    for (const [x, y] of solved.beyond(plain)) if (others.some((o) => dist(x, y, o.x, o.y) < 60)) throw new Error(`secret floor beside something at ${x}, ${y}`);
  });

  test('two arenas never overlap', () => {
    for (const a of z.arenas) for (const b of z.arenas) if (a !== b) expect(dist(a.x, a.y, b.x, b.y), `${a.id} ${b.id}`).toBeGreaterThan(a.r + b.r);
  });

  test('nothing stands in a wall', () => {
    for (const m of z.mobs) {
      const [x, y] = confine(z, m.x, m.y, 28, openMask(z, flags), null);
      expect(dist(x, y, m.x, m.y), JSON.stringify(m)).toBeLessThan(6);
    }
    expect(all.size).toBeGreaterThan(plain.size - 1);
  });

  test('every wick can be reached by the light of the ones before', () => {
    const left = z.switches.filter((s) => s.kind === 'wick');
    const on: string[] = [];
    while (left.length) {
      const by = new Reach(z, on);
      const i = left.findIndex((s) => by.gets(s));
      expect(i, `cannot get to ${left[0]!.sets}`).toBeGreaterThan(-1);
      on.push(...left.splice(i, 1).map((s) => s.sets));
    }
  });

  test('ferries dock, ribbons end over a floor, and nobody rests under a press', () => {
    const solid = (x: number, y: number, r = PLAYER.radius) => {
      const [cx, cy] = confine(z, x, y, r, openMask(z, flags), null);
      return dist(cx, cy, x, y);
    };
    for (const r of z.rides ?? []) if (!r.loop) for (const [x, y] of r.stops) expect(solid(x, y), `${x}, ${y}`).toBeLessThan(r.r - PLAYER.radius - 20);
    for (const l of z.zips ?? []) for (const [x, y] of [[l.x, l.y], [l.tx, l.ty]] as const) {
      expect(solid(x, y), `post at ${x}, ${y}`).toBeLessThan(1);
      const to = zipAt(z, x, y)!;
      expect(solid(to.x, to.y), `landing from ${x}, ${y}`).toBeLessThan(1);
      expect(zipAt(z, to.x, to.y)).toBeUndefined();
    }
    for (const t of z.traps ?? []) for (const o of [...z.lamps, ...z.chests, ...z.exits]) expect(dist(t.x, t.y, o.x, o.y)).toBeGreaterThan(t.r + 60);
    for (const r of (z.rides ?? []).filter((q) => q.hits)) for (const o of [...z.lamps, ...z.chests, ...z.exits]) for (let t = 0; t < 6000; t += 20) expect(dist(o.x, o.y, rideAt(r, t).x, rideAt(r, t).y)).toBeGreaterThan(r.r + 90);
  });

  test('exits lead somewhere', () => {
    for (const e of z.exits) {
      if (e.to === 'trunk') continue;
      // The way out of the house is sewn up until there is something out there.
      if (e.to === 'outside') {
        expect(e.needs).toEqual(['outside']);
        continue;
      }
      expect(ZONES[e.to]).toBeDefined();
      if (e.lamp) expect(ZONES[e.to]!.lamps.some((l) => l.id === e.lamp)).toBe(true);
    }
  });
});

describe.each(Object.values(ZONES).filter((z) => z.keeper))('$name is a big place', (z) => {
  const lit = z.switches.filter((s) => s.kind === 'wick').map((s) => s.sets);
  const plain = new Reach(z, lit);
  const keeper = z.arenas.find((a) => a.id === z.keeper)!;
  const minis = z.arenas.filter((a) => a !== keeper);

  test('the boss is a long way from the door, however you go', () => {
    expect(plain.to(keeper) / PACE).toBeGreaterThan(35);
    expect(dist(keeper.x, keeper.y, z.lamps[0]!.x, z.lamps[0]!.y)).toBeGreaterThan(5500);
  });

  test('there is open ground, not only corridors', () => {
    // Either several wide places or one enormous one.
    const wide = z.floor.filter((f) => !f.needs && (f.kind === 'circle' ? f.r > 640 : f.kind === 'ring' ? f.r - f.r0 > 800 : f.kind === 'rect' && Math.min(f.x1 - f.x0, f.y1 - f.y0) > 1100));
    expect(wide.length).toBeGreaterThan(3);
    // Square units a pair of feet can stand on. The first maps had about four million.
    expect((plain.size * STEP * STEP) / 1e6).toBeGreaterThan(18);
  });

  test('nobody meets a mini-boss by accident', () => {
    for (const a of minis) {
      expect(BOSSES[a.id].mini, a.id).toBe(true);
      expect(a.needs, a.id).toBeTruthy();
      // Not near the start, not in sight of the trail, and not on the way to anything.
      expect(new Reach(z, [...lit, a.needs!]).to(a) / PACE, a.id).toBeGreaterThan(15);
      for (const t of z.trails!) t.forEach((q, i) => i && expect(segmentDistance(a.x, a.y, ...t[i - 1]!, ...q) - a.r, a.id).toBeGreaterThan(1200));
      for (const b of minis) if (b !== a) expect(dist(a.x, a.y, b.x, b.y)).toBeGreaterThan(4000);
    }
  });

  test('there is somewhere to rest on the way, and a short cut back to it', () => {
    expect(z.lamps.length).toBeGreaterThan(1);
    expect(z.lamps.every((l) => l.name)).toBe(true);
    const last = z.lamps.at(-1)!;
    expect(dist(last.x, last.y, keeper.x, keeper.y)).toBeLessThan(2600);
    const levers = z.switches.filter((s) => s.kind === 'lever');
    expect(levers.length).toBeGreaterThan(0);
    expect(new Reach(z, [...lit, ...levers.map((s) => s.sets)]).to(keeper)).toBeLessThan(plain.to(keeper) * 0.85);
  });
});

test('no two places share a trick, a floor or a cast', () => {
  const big = Object.values(ZONES).filter((z) => z.keeper && !z.pack);
  expect(new Set(big.map((z) => z.theme)).size).toBe(big.length);
  const cast = big.map((z) => [...new Set(z.mobs.map((m) => m.kind))].sort().join());
  expect(new Set(cast).size).toBe(big.length);
  const skins = big.map((z) => new Set(z.floor.flatMap((f) => f.skin ?? [])));
  skins.forEach((a, i) => skins.forEach((b, j) => i < j && expect([...a].filter((s) => b.has(s)).length, `${big[i]!.id} ${big[j]!.id}`).toBeLessThan(2)));
  const tricks = (z: Zone) => [z.rides?.some((r) => r.loop) && 'train', z.rides?.some((r) => !r.loop) && 'boat', z.zips && 'ribbon', z.dark && 'dark', z.blinks && 'blink', ...new Set((z.traps ?? []).map((t) => t.kind)), ...new Set((z.spills ?? []).map((s) => s.kind))].filter(Boolean).join();
  expect(new Set(big.map(tricks)).size).toBe(big.length);
  expect(big.every(tricks)).toBe(true);
});

/** Every stop a voyage could make from a few seeds, by always taking each door in turn. */
function voyages(place: Place, seeds: number): Zone[] {
  const out: Zone[] = [];
  for (let s = 0; s < seeds; s++) {
    let z = zoneById(setSail((s + 0.5) / seeds, place))!;
    for (let stop = 0; stop < STOPS; stop++) {
      out.push(z);
      const on = z.exits.filter((e) => e.needs);
      z = zoneById(on[s % on.length]!.to)!;
    }
  }
  return out;
}

describe.each(PLACE_IDS)('voyages from the %s', (place) => {
  const stops = voyages(place, 9);

  test('every layout can be walked, end to end', () => {
    for (const z of stops) {
      const plain = new Reach(z, []);
      const all = new Reach(z, ['run:crack']);
      const hidden = z.switches.length > 0;
      for (const o of [...z.arenas, ...z.lamps, ...z.switches, ...z.npcs, ...z.exits, ...z.captives]) expect(plain.gets(o), `${z.id} ${JSON.stringify(o)}`).toBe(true);
      for (const o of z.chests) expect(all.gets(o), `${z.id} ${JSON.stringify(o)}`).toBe(true);
      expect(z.chests.filter((o) => !plain.gets(o)).length, `${z.id} hides one chest behind its crack`).toBe(hidden ? 1 : 0);
    }
  });

  test('nothing stands in a wall, on a lamp or in the way of a door', () => {
    for (const z of stops) {
      for (const m of z.mobs) {
        const [x, y] = confine(z, m.x, m.y, 28, openMask(z, ['run:crack']), null);
        expect(dist(x, y, m.x, m.y), `${z.id} ${JSON.stringify(m)}`).toBeLessThan(6);
      }
      for (const l of z.lamps) expect(z.props.every((p) => dist(p.x, p.y, l.x, l.y) > p.r + 60), z.id).toBe(true);
    }
  });

  test('rooms never overlap by accident, and the map stays a paintable size', () => {
    for (const z of stops) {
      const rooms = z.floor.filter((f) => f.kind === 'circle' || (f.kind === 'rect' && f.x1 - f.x0 > 300 && f.y1 - f.y0 > 300)).map((f) => (f.kind === 'circle' ? [f.x - f.r, f.y - f.r, f.x + f.r, f.y + f.r] : f.kind === 'rect' ? [f.x0, f.y0, f.x1, f.y1] : []));
      for (const [i, a] of rooms.entries()) for (const b of rooms.slice(i + 1)) expect(a[0]! < b[2]! + 200 && a[2]! + 200 > b[0]! && a[1]! < b[3]! + 200 && a[3]! + 200 > b[1]!, `${z.id} ${a} ${b}`).toBe(false);
      expect(z.floor.length).toBeLessThan(31);
      const [l, t] = [Math.min(...rooms.map((q) => q[0]!)), Math.min(...rooms.map((q) => q[1]!))];
      expect(Math.max(...rooms.map((q) => q[2]!)) - l).toBeLessThan(4200);
      expect(Math.max(...rooms.map((q) => q[3]!)) - t).toBeLessThan(4900);
    }
  });

  test('the doors offer places not yet seen, then home', () => {
    for (const z of stops) {
      const path = z.id.split('~')[0]!;
      const on = z.exits.filter((e) => e.needs);
      if (path.length === STOPS) expect(on.map((e) => e.to)).toEqual(['box']);
      else {
        expect(on.length).toBe(2);
        for (const e of on) expect(path).not.toContain(zoneById(e.to) && e.to.split('~')[0]!.at(-1));
      }
      expect(z.arenas.map((a) => a.id)).toEqual([PLACES[z.theme as Place].boss, PLACES[z.theme as Place].mini]);
    }
  });
});

test('the Patchwork is walkable from island to island, and every doorstep is clear', () => {
  const z = ZONES.quilt!;
  // From the first morning: the middle, the hill, and the front door.
  const first = new Reach(z, []);
  expect(z.isles!.filter((i) => first.gets(i, 120)).map((i) => i.id)).toEqual(['middle', 'baize', 'step']);
  for (const o of [...z.lamps, ...z.exits, ...z.npcs, ...z.chests, ...z.curios!]) for (const p of z.props) expect(dist(o.x, o.y, p.x, p.y), JSON.stringify([o, p])).toBeGreaterThan(p.r + 24);
  for (const [i, a] of z.props.entries()) for (const b of z.props.slice(i + 1)) expect(dist(a.x, a.y, b.x, b.y), JSON.stringify([a, b])).toBeGreaterThan(a.r + b.r);
  // Nobody meets a stray without going looking: it is a long walk out past the last thing anybody needs.
  const later = new Reach(z, z.floor.flatMap((f) => f.needs ?? []));
  for (const a of z.arenas) {
    expect(BOSSES[a.id].mini, a.id).toBe(true);
    const near = Math.min(...z.isles!.map((i) => dist(a.x, a.y, i.x, i.y) - i.r));
    expect(near - a.r, a.id).toBeGreaterThan(380);
    expect(later.gets(a), a.id).toBe(true);
    const from = z.isles!.reduce((p, i) => (dist(a.x, a.y, i.x, i.y) - i.r < dist(a.x, a.y, p.x, p.y) - p.r ? i : p));
    expect(new Reach({ ...z, exits: [], lamps: [z.lamps.find((l) => l.id === from.lamp)!] }, z.floor.flatMap((f) => f.needs ?? [])).to(a) / PACE, a.id).toBeGreaterThan(6);
  }
  // Nobody has to fight anything on the way past: rings keep clear of lamps, doors, homes and one another.
  for (const a of z.arenas) {
    for (const o of [...z.lamps, ...z.exits, ...z.chests, ...z.curios!, ...z.props]) expect(dist(a.x, a.y, o.x, o.y), JSON.stringify([a, o])).toBeGreaterThan(a.r + ('r' in o ? o.r : 0));
    for (const b of z.arenas) if (a !== b) expect(dist(a.x, a.y, b.x, b.y), `${a.id} ${b.id}`).toBeGreaterThan(a.r + b.r + 20);
  }
  for (const i of z.isles!) expect(z.lamps.some((l) => l.id === i.lamp && dist(l.x, l.y, i.x, i.y) < i.r), i.name).toBe(true);
});

test('nonsense is not a voyage', () => {
  for (const id of ['', '~', 'x~1', 'gsrj~1', 'g~<b>', 'g', '~abc', 'nowhere']) expect(zoneById(id), id).toBeUndefined();
});

test('regulars stay out of boss fights, and are home when one starts', () => {
  const { w } = party(['bobbin', 'thimble']);
  const mob = w.enemies.find((e) => e.kind === 'lint')!;
  const a = ZONES.drawer!.arenas[0]!;
  Object.assign(mob, { x: a.x, y: a.y + 340, state: 'stalk' });
  w.players.forEach((p, i) => Object.assign(p, { x: a.x + i * 60, y: a.y + 440 }));
  run(w, 30);
  expect(w.fight).toBe('active');
  expect([mob.x, mob.y, mob.state]).toEqual([mob.homeX, mob.homeY, 'sleep']);
});
