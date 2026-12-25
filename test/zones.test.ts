import { describe, expect, test } from 'vitest';
import { PLAYER } from '../src/sim/data.ts';
import { dist } from '../src/sim/math.ts';
import { party, run } from './helpers.ts';
import { PLACES, PLACE_IDS, STOPS, setSail, type Place } from '../src/sim/voyage.ts';
import { ZONES, confine, isOpen, openMask, zoneById, type Zone } from '../src/sim/zone.ts';

const STEP = 20;
/** Every place a player's feet can get to from a zone's first lamp, boats included. */
function reach(z: Zone, flags: string[]): Set<string> {
  const open = openMask(z, flags);
  const ok = (x: number, y: number) => {
    const [cx, cy] = confine(z, x, y, PLAYER.radius, open, null);
    return dist(cx, cy, x, y) < 0.5;
  };
  const seen = new Set<string>();
  const todo: number[][] = [];
  const land = (l: { x: number; y: number }) => {
    const [sx, sy] = [Math.round(l.x / STEP), Math.round(l.y / STEP)];
    if (seen.has(`${sx},${sy}`)) return;
    seen.add(`${sx},${sy}`);
    todo.push([sx, sy]);
  };
  land(z.lamps[0]!);
  const boats = z.exits.filter((e) => e.to === z.id);
  for (;;) {
    if (!todo.length) {
      const before = seen.size;
      for (const b of boats) if (gets(seen, b)) land(z.lamps.find((l) => l.id === b.lamp)!);
      if (seen.size === before) return seen;
    }
    const [x, y] = todo.pop()!;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const key = `${x! + dx},${y! + dy}`;
      if (seen.has(key) || !ok((x! + dx) * STEP, (y! + dy) * STEP)) continue;
      seen.add(key);
      todo.push([x! + dx, y! + dy]);
    }
  }
}
const gets = (cells: Set<string>, o: { x: number; y: number }, r = 70) => {
  for (const c of cells) {
    const [x, y] = c.split(',').map((n) => Number(n) * STEP);
    if (dist(x!, y!, o.x, o.y) < r) return true;
  }
  return false;
};

describe.each(Object.values(ZONES))('$name', (z) => {
  const flags = z.switches.map((s) => s.sets);
  const cracked = z.switches.filter((s) => s.kind === 'crack').map((s) => s.sets);
  // Bridges the story lets down are not shortcuts.
  const story = z.floor.flatMap((f) => (f.needs?.startsWith('boss:') ? [f.needs] : []));
  const plain = reach(z, story);
  const all = reach(z, [...story, ...flags]);

  test('everything that matters can be walked to without using a shortcut', () => {
    for (const o of [...z.arenas.filter((a) => isOpen(z, a, story)), ...z.lamps, ...z.switches, ...z.npcs, ...z.captives, ...(z.curios ?? [])]) expect(gets(plain, o), JSON.stringify(o)).toBe(true);
    const secret = (o: { to?: string }) => o.to === 'jar' || o.to === 'floor';
    for (const o of [...z.chests, ...z.exits.filter((e) => !secret(e))]) expect(gets(plain, o), JSON.stringify(o)).toBe(true);
    for (const o of z.exits) expect(gets(reach(z, [...story, ...cracked]), o), JSON.stringify(o)).toBe(true);
  });

  test('secrets stay shut until cracked', () => {
    for (const o of z.exits.filter((e) => e.to === 'jar' || e.to === 'floor')) expect(gets(plain, o)).toBe(false);
    for (const a of z.arenas.filter((o) => !isOpen(z, o, story))) {
      expect(gets(plain, a), a.id).toBe(false);
      const way = z.floor.find((f) => f.kind === 'circle' && f.x === a.x && f.y === a.y)!.needs!;
      expect(gets(reach(z, [...story, way]), a), a.id).toBe(true);
    }
  });

  test('nothing stands in a wall', () => {
    for (const m of z.mobs) {
      const [x, y] = confine(z, m.x, m.y, 28, openMask(z, [...story, ...flags]), null);
      expect(dist(x, y, m.x, m.y), JSON.stringify(m)).toBeLessThan(6);
    }
    expect(all.size).toBeGreaterThan(plain.size - 1);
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
      const plain = reach(z, []);
      const all = reach(z, ['run:crack']);
      const hidden = z.switches.length > 0;
      for (const o of [...z.arenas, ...z.lamps, ...z.switches, ...z.npcs, ...z.exits, ...z.captives]) expect(gets(plain, o), `${z.id} ${JSON.stringify(o)}`).toBe(true);
      for (const o of z.chests) expect(gets(all, o), `${z.id} ${JSON.stringify(o)}`).toBe(true);
      expect(z.chests.filter((o) => !gets(plain, o)).length, `${z.id} hides one chest behind its crack`).toBe(hidden ? 1 : 0);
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
      const rooms = z.floor.filter((f) => f.kind === 'circle' || (f.x1 - f.x0 > 300 && f.y1 - f.y0 > 300)).map((f) => (f.kind === 'circle' ? [f.x - f.r, f.y - f.r, f.x + f.r, f.y + f.r] : [f.x0, f.y0, f.x1, f.y1]));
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
  const first = reach(z, []);
  expect(z.isles!.filter((i) => gets(first, i, 120)).map((i) => i.id)).toEqual(['middle', 'baize', 'step']);
  for (const o of [...z.lamps, ...z.exits, ...z.npcs, ...z.chests, ...z.curios!]) for (const p of z.props) expect(dist(o.x, o.y, p.x, p.y), JSON.stringify([o, p])).toBeGreaterThan(p.r + 24);
  for (const [i, a] of z.props.entries()) for (const b of z.props.slice(i + 1)) expect(dist(a.x, a.y, b.x, b.y), JSON.stringify([a, b])).toBeGreaterThan(a.r + b.r);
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
  Object.assign(mob, { x: 0, y: -300, state: 'stalk' });
  w.players.forEach((p, i) => Object.assign(p, { x: i * 60, y: -200 }));
  run(w, 30);
  expect(w.fight).toBe('active');
  expect([mob.x, mob.y, mob.state]).toEqual([mob.homeX, mob.homeY, 'sleep']);
});
