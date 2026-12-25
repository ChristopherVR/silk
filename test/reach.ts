import { expect } from 'vitest';
import { PLAYER } from '../src/sim/data.ts';
import { dist } from '../src/sim/math.ts';
import { zipAt } from '../src/sim/terrain.ts';
import { SPRING_R, confine, openMask, type Zone } from '../src/sim/zone.ts';

export const STEP = 24;
/** Ordinary walking pace, in units a second. */
export const PACE = 285;
/** Everywhere a player's feet can get to from a zone's first lamp, and how far it is to walk there. */
export class Reach {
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
    // A paper boat puts you down beside a lamp on another island.
    let boats = z.exits.filter((e) => e.to === z.id);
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
        boats = boats.filter((b) => {
          if (dist(x * STEP, y * STEP, b.x, b.y) > 70) return true;
          const l = z.lamps.find((o) => o.id === b.lamp)!;
          add(Math.round(l.x / STEP), Math.round(l.y / STEP));
          return false;
        });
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
  gets = (o: { x: number; y: number }, r = 70) => this.to(o, r) < Infinity;
  /** Places this can get to and another cannot. */
  *beyond(o: Reach): Generator<[number, number]> {
    for (const k of this.far.keys()) if (!o.far.has(k)) yield Reach.at(k).map((v) => v * STEP) as [number, number];
  }
}
