import { dist } from '../math.ts';
import type { Ride, Trap } from '../terrain.ts';
import type { MobKind } from '../types.ts';
import type { Floor } from '../zone.ts';

// Short ways of saying what every place has some of.

export const rect = (x0: number, y0: number, x1: number, y1: number): Floor => ({ kind: 'rect', x0, y0, x1, y1 });
export const prop = (kind: string, r: number, ...at: [number, number][]) => at.map(([x, y]) => ({ kind, x, y, r }));
/** The way back out to the island a place stands on. */
export const home = (p: { x: number; y: number }, lamp: string) => ({ ...p, to: 'quilt', lamp, label: 'Back to the Patchwork' });
export const disc = (x: number, y: number, r: number): Floor => ({ kind: 'circle', x, y, r });
export const mob = (kind: MobKind, ...at: [number, number][]) => at.map(([x, y]) => ({ kind, x, y }));
/** A row of puzzle parts, left to right. */
export const row = (p: { x: number; y: number }, ...xs: number[]) => xs.map((x) => ({ x: p.x + x, y: p.y }));
export const lever = (p: { x: number; y: number }, id: string) => ({ kind: 'lever' as const, ...p, sets: `lever:${id}` });
/** A wall that is not one, for those who hit walls. */
export const falseWall = (p: { x: number; y: number }, id: string) => ({ kind: 'crack' as const, ...p, sets: `crack:${id}`, faint: true as const });

/** Things that go off by the clock: how far across, how often, and where, each with its own head start. */
export const beat = (kind: Trap['kind'], r: number, every: number, ...at: [x: number, y: number, from: number][]): Trap[] => at.map(([x, y, from]) => ({ kind, x, y, r, every, from }));
export const wick = (p: { x: number; y: number }, id: string) => ({ kind: 'wick' as const, ...p, sets: `wick:${id}` });
/** So many trains sharing one line, each an engine you do not want to meet and some trucks that you do. */
export function trains(stops: [number, number][], n: number, trucks: number): Ride[] {
  const speed = 300;
  const lap = stops.reduce((s, a, i) => s + Math.round((dist(a[0], a[1], ...stops[(i + 1) % stops.length]!) / speed) * 60), 0);
  return Array.from({ length: n }, (_, i) => {
    const from = Math.round((i * lap) / n);
    const car = (k: number) => ({ stops, speed, wait: 0, loop: true as const, from: from - k * 44 });
    return [{ look: 'engine', r: 92, hits: 16, ...car(0) }, ...Array.from({ length: trucks }, (_, k) => ({ look: 'truck', r: 112, ...car(k + 1) }))];
  }).flat();
}
