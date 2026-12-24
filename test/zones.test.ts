import { describe, expect, test } from 'vitest';
import { PLAYER } from '../src/sim/data.ts';
import { dist } from '../src/sim/math.ts';
import { party, run } from './helpers.ts';
import { ZONES, confine, openMask, type Zone } from '../src/sim/zone.ts';

const STEP = 20;
/** Every place a player's feet can get to from a zone's first lamp. */
function reach(z: Zone, flags: string[]): Set<string> {
  const open = openMask(z, flags);
  const ok = (x: number, y: number) => {
    const [cx, cy] = confine(z, x, y, PLAYER.radius, open, null);
    return dist(cx, cy, x, y) < 0.5;
  };
  const start = z.lamps[0]!;
  const [sx, sy] = [Math.round(start.x / STEP), Math.round(start.y / STEP)];
  const seen = new Set([`${sx},${sy}`]);
  const todo = [[sx, sy]];
  while (todo.length) {
    const [x, y] = todo.pop()!;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const key = `${x! + dx},${y! + dy}`;
      if (seen.has(key) || !ok((x! + dx) * STEP, (y! + dy) * STEP)) continue;
      seen.add(key);
      todo.push([x! + dx, y! + dy]);
    }
  }
  return seen;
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
  const plain = reach(z, []);
  const all = reach(z, flags);

  test('everything that matters can be walked to without using a shortcut', () => {
    for (const o of [...z.arenas, ...z.lamps, ...z.switches, ...z.npcs]) expect(gets(plain, o), JSON.stringify(o)).toBe(true);
    const secret = (o: { to?: string }) => o.to === 'jar' || o.to === 'floor';
    for (const o of [...z.chests, ...z.exits.filter((e) => !secret(e))]) expect(gets(plain, o), JSON.stringify(o)).toBe(true);
    for (const o of z.exits) expect(gets(reach(z, cracked), o), JSON.stringify(o)).toBe(true);
  });

  test('secrets stay shut until cracked', () => {
    for (const o of z.exits.filter((e) => e.to === 'jar' || e.to === 'floor')) expect(gets(plain, o)).toBe(false);
  });

  test('nothing stands in a wall', () => {
    for (const m of z.mobs) {
      const [x, y] = confine(z, m.x, m.y, 28, openMask(z, flags), null);
      expect(dist(x, y, m.x, m.y), JSON.stringify(m)).toBeLessThan(6);
    }
    expect(all.size).toBeGreaterThan(plain.size - 1);
  });

  test('exits lead somewhere', () => {
    for (const e of z.exits) {
      expect(ZONES[e.to]).toBeDefined();
      if (e.lamp) expect(ZONES[e.to]!.lamps.some((l) => l.id === e.lamp)).toBe(true);
    }
  });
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
