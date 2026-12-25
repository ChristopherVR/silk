import { describe, expect, test } from 'vitest';
import { PLAYER } from '../src/sim/data.ts';
import { BOSSES } from '../src/sim/enemies/bosses.ts';
import { dist, segmentDistance } from '../src/sim/math.ts';
import { puzzleFlag } from '../src/sim/puzzles.ts';
import { rideAt, zipAt } from '../src/sim/terrain.ts';
import { party, run } from './helpers.ts';
import { SPRING_R, ZONES, confine, openMask, type Zone } from '../src/sim/zone.ts';

const STEP = 24;
/** Ordinary walking pace, in units a second. */
const PACE = 285;
/** Everywhere a player's feet can get to from a zone's first lamp, and how far it is to walk there. */
class Reach {
  private readonly far = new Map<number, number>();
  constructor(z: Zone, flags: string[], without: string[] = []) {
    // Leaving somewhere out means nobody may set foot in it.
    const barred = z.arenas.filter((a) => without.includes(a.id));
    const open = openMask(z, flags);
    // Floor that is there now and then can be waited for.
    const whole = { ...z, floor: [...z.floor, ...(z.blinks ?? []).map((b) => b.at)] };
    const ok = (x: number, y: number) => {
      const [cx, cy] = confine(whole, x, y, PLAYER.radius, open, null);
      return Math.abs(cx - x) + Math.abs(cy - y) < 0.5 && !barred.some((a) => dist(a.x, a.y, x, y) < a.r - 50);
    };
    const start = z.lamps[0]!;
    let edge = [Reach.key(Math.round(start.x / STEP), Math.round(start.y / STEP))];
    this.far.set(edge[0]!, 0);
    let springs = [...(z.springs ?? [])];
    // A ride is a line of places that only its passengers can be. It runs one way round, or both ways along.
    // Everything on the same track goes to the same places, so one of them will do.
    const lines = (z.rides ?? []).filter((r, i, all) => !r.hits && all.findIndex((o) => !o.hits && String(o.stops) === String(r.stops)) === i).map((r) => {
      const path = r.loop ? [...r.stops, r.stops[0]!] : r.stops;
      const pts = path.slice(1).flatMap(([x, y], i) => {
        const [ax, ay] = path[i]!;
        const n = Math.ceil(dist(ax, ay, x, y) / STEP);
        return Array.from({ length: n }, (_, k): [number, number] => [ax + ((x - ax) * k) / n, ay + ((y - ay) * k) / n]);
      });
      if (!r.loop) pts.push(r.stops.at(-1)!);
      return { r, pts, seen: new Set<number>() };
    });
    // Which places aboard each cell of the grid is a step away from.
    const near = new Map<number, [number, number][]>();
    lines.forEach(({ r, pts }, l) => pts.forEach(([px, py], i) => {
      const n = Math.floor((r.r - PLAYER.radius) / STEP);
      for (let x = Math.ceil(px / STEP - n); x <= px / STEP + n; x++) for (let y = Math.ceil(py / STEP - n); y <= py / STEP + n; y++) {
        const k = Reach.key(x, y);
        if (Math.hypot(x - px / STEP, y - py / STEP) <= n) near.set(k, [...(near.get(k) ?? []), [l, i]]);
      }
    }));
    let last = 0;
    const later = new Map<number, [number, number][]>();
    let aboard: [number, number][] = [];
    for (let d = 1; edge.length || aboard.length || last >= d; d++) {
      const next: number[] = [];
      const add = (x: number, y: number) => {
        const k = Reach.key(x, y);
        if (this.far.has(k) || !ok(x * STEP, y * STEP)) return;
        this.far.set(k, d * STEP);
        next.push(k);
      };
      for (const [x, y] of later.get(d) ?? []) add(x, y);
      const sailing = aboard;
      aboard = [];
      const board = (l: number, i: number) => {
        const { r, pts, seen } = lines[l]!;
        const at = r.loop ? (i + pts.length) % pts.length : i;
        if (at < 0 || at >= pts.length || seen.has(at)) return;
        seen.add(at);
        aboard.push([l, at]);
      };
      for (const [l, i] of sailing) {
        const { r, pts } = lines[l]!;
        board(l, i + 1);
        if (!r.loop) board(l, i - 1);
        const [px, py] = [pts[i]![0] / STEP, pts[i]![1] / STEP];
        const n = Math.floor((r.r - PLAYER.radius) / STEP);
        for (let x = Math.ceil(px - n); x <= px + n; x++) for (let y = Math.ceil(py - n); y <= py + n; y++) if (Math.hypot(x - px, y - py) <= n) add(x, y);
      }
      for (const k of edge) {
        const [x, y] = Reach.at(k);
        for (const [l, i] of near.get(k) ?? []) board(l, i);
        const zip = zipAt(z, x * STEP, y * STEP);
        if (zip) {
          const when = d + Math.ceil((dist(x * STEP, y * STEP, zip.x, zip.y) / STEP) * (PACE / PLAYER.zip));
          last = Math.max(last, when);
          later.set(when, [...(later.get(when) ?? []), [Math.round(zip.x / STEP), Math.round(zip.y / STEP)]]);
        }
        // Anywhere near a spring is as good as being where it lands.
        springs = springs.filter((s) => {
          if (dist(x * STEP, y * STEP, s.x, s.y) > SPRING_R) return true;
          const [tx, ty] = [Math.round(s.tx / STEP), Math.round(s.ty / STEP)];
          expect(ok(tx * STEP, ty * STEP), `a spring should land on a floor ${JSON.stringify(s)}`).toBe(true);
          add(tx, ty);
          return false;
        });
        add(x + 1, y);
        add(x - 1, y);
        add(x, y + 1);
        add(x, y - 1);
      }
      edge = next;
    }
  }
  private static key = (x: number, y: number) => (x + 2000) * 4096 + y + 2000;
  private static at = (k: number): [number, number] => [Math.floor(k / 4096) - 2000, (k % 4096) - 2000];
  get size(): number {
    return this.far.size;
  }
  /** Steps along the grid to get within `r` of something. Infinity if you cannot. */
  to(o: { x: number; y: number }, r = 70): number {
    const n = Math.ceil(r / STEP);
    const [cx, cy] = [Math.round(o.x / STEP), Math.round(o.y / STEP)];
    let best = Infinity;
    for (let x = cx - n; x <= cx + n; x++) for (let y = cy - n; y <= cy + n; y++) if (dist(x * STEP, y * STEP, o.x, o.y) < r) best = Math.min(best, this.far.get(Reach.key(x, y)) ?? Infinity);
    return best;
  }
  gets = (o: { x: number; y: number }) => this.to(o) < Infinity;
  /** Places this can get to and another cannot. */
  *beyond(o: Reach): Generator<[number, number]> {
    for (const k of this.far.keys()) if (!o.far.has(k)) yield Reach.at(k).map((v) => v * STEP) as [number, number];
  }
}

describe.each(Object.values(ZONES))('$name', (z) => {
  const worked = (z.puzzles ?? []).map(puzzleFlag);
  // Wicks are part of the way, not a way round it.
  const lit = z.switches.filter((s) => s.kind === 'wick').map((s) => s.sets);
  const flags = [...z.switches.map((s) => s.sets), ...worked];
  const cracked = z.switches.filter((s) => s.kind === 'crack').map((s) => s.sets);
  const plain = new Reach(z, lit);
  const all = new Reach(z, flags);
  const solved = new Reach(z, [...lit, ...worked]);

  test('everything that matters can be walked to without using a shortcut', () => {
    for (const o of [...z.arenas.filter((a) => !a.needs), ...z.lamps, ...z.switches, ...z.npcs, ...(z.puzzles ?? []).flatMap((p) => p.parts), ...(z.curios ?? []).flatMap((c) => [c, c.then ?? c])]) expect(plain.gets(o), JSON.stringify(o)).toBe(true);
    for (const o of [...z.chests, ...z.exits.filter((e) => !e.secret)]) expect(plain.gets(o) || (!('to' in o) && solved.gets(o)), JSON.stringify(o)).toBe(true);
    const through = new Reach(z, [...lit, ...cracked]);
    for (const o of z.exits) expect(through.gets(o), JSON.stringify(o)).toBe(true);
  });

  test('secrets stay shut until cracked', () => {
    for (const o of z.exits.filter((e) => e.secret)) expect(plain.gets(o)).toBe(false);
  });

  test('a hidden arena opens for its own secret and nothing else', () => {
    for (const a of z.arenas.filter((q) => q.needs)) {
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
