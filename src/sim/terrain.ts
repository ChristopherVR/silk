import { dist } from './math.ts';
import { nearestInside, type Shape } from './shape.ts';
import type { Zone } from './zone.ts';

/**
 * What makes one place unlike another underfoot. Everything here goes by the tick alone, so the
 * client can work out where a boat is for itself and prediction holds.
 */

/** Floor that goes somewhere: between its stops and back, or round and round. */
export interface Ride {
  look: string;
  r: number;
  stops: [number, number][];
  /** Units a second. */
  speed: number;
  /** Ticks it waits at each stop. */
  wait: number;
  /** Distance to the left of the chord at mid-crossing. Opposing ferries pass in separate lanes. */
  arc?: number;
  /** After the last stop comes the first again. */
  loop?: true;
  /** A head start, in ticks: how several trains share a track. */
  from?: number;
  /** Not for riding: this is what it does to anyone in front of it. */
  hits?: number;
}
/** Something on the floor that changes how you walk. */
export interface Spill {
  kind: SpillKind;
  at: Shape;
}
/** grip: how quickly feet answer, 1 being at once. pace: how fast they go. */
export const SPILLS = {
  ice: { grip: 0.03, pace: 1.35 },
  suds: { grip: 0.06, pace: 1.25 },
  honey: { grip: 1, pace: 0.42 },
  jam: { grip: 1, pace: 0.55 },
  drift: { grip: 1, pace: 0.62 },
} as const;
export type SpillKind = keyof typeof SPILLS;
/** Floor that is only there some of the time. Be on it when it goes and you fall. */
export interface Blink {
  at: Shape;
  /** Ticks from one appearance to the next, how many of them it stays, and a head start. */
  every: number;
  on: number;
  from: number;
}
/** Something that goes off by the clock, whoever is under it. */
export interface Trap {
  kind: 'press' | 'burner' | 'steam' | 'icicle';
  x: number;
  y: number;
  r: number;
  every: number;
  from: number;
}
/** Warning ticks before a trap goes off. */
export const TRAP_WARN = 58;
/** A ribbon to swing along, either way. */
export interface Zip { x: number; y: number; tx: number; ty: number }
export const ZIP_R = 44;
/** How far past the post it puts you down. */
export const ZIP_LAND = 130;

interface Leg { from: [number, number]; to: [number, number]; ticks: number; wait: number }
const timetables = new WeakMap<Ride, { legs: Leg[]; cycle: number }>();
function timetable(r: Ride): { legs: Leg[]; cycle: number } {
  const known = timetables.get(r);
  if (known) return known;
  // Out and back again visits the ends once and everywhere between twice.
  const path = r.loop ? r.stops : [...r.stops, ...r.stops.slice(1, -1).reverse()];
  const legs = path.map((from, i): Leg => {
    const to = path[(i + 1) % path.length]!;
    return { from, to, ticks: Math.max(1, Math.round((dist(from[0], from[1], to[0], to[1]) / r.speed) * 60)), wait: r.wait };
  });
  const made = { legs, cycle: legs.reduce((s, l) => s + l.ticks + l.wait, 0) };
  timetables.set(r, made);
  return made;
}
export function rideAt(r: Ride, tick: number): { x: number; y: number } {
  const { legs, cycle } = timetable(r);
  let t = (((tick + (r.from ?? 0)) % cycle) + cycle) % cycle;
  for (const l of legs) {
    if (t < l.wait) return { x: l.from[0], y: l.from[1] };
    t -= l.wait;
    if (t < l.ticks) {
      // Casts off and docks gently. Without a stop there is nothing to be gentle about.
      const q = t / l.ticks;
      const k = l.wait ? q * q * (3 - 2 * q) : q;
      const dx = l.to[0] - l.from[0], dy = l.to[1] - l.from[1];
      const bow = r.arc ? r.arc * 4 * k * (1 - k) / Math.max(1, Math.hypot(dx, dy)) : 0;
      return { x: l.from[0] + dx * k - dy * bow, y: l.from[1] + dy * k + dx * bow };
    }
    t -= l.ticks;
  }
  return { x: r.stops[0]![0], y: r.stops[0]![1] };
}
/** How far whatever this spot is riding on moves this tick. */
export function carriedAt(z: Zone, x: number, y: number, tick: number): [number, number] {
  for (const r of z.rides ?? []) {
    if (r.hits) continue;
    const was = rideAt(r, tick - 1);
    if (Math.abs(x - was.x) > r.r || dist(x, y, was.x, was.y) > r.r) continue;
    const is = rideAt(r, tick);
    return [is.x - was.x, is.y - was.y];
  }
  return [0, 0];
}

/** Ticks it has left, or 0 if it is not there. Fractions are fine. */
export function blinkLeft(b: Blink, tick: number): number {
  const t = (((tick + b.from) % b.every) + b.every) % b.every;
  return t < b.on ? b.on - t : 0;
}
/** Whether a trap starts its warning on this tick. */
export const trapDue = (t: Trap, tick: number) => (tick + t.from) % t.every === 0;

export const contains = (s: Shape, x: number, y: number) => {
  const [qx, qy] = nearestInside(s, x, y, 0);
  return dist(qx, qy, x, y) < 0.01;
};
export const spillAt = (z: Zone, x: number, y: number): (typeof SPILLS)[SpillKind] | undefined => {
  const s = z.spills?.find((q) => contains(q.at, x, y));
  return s && SPILLS[s.kind];
};

/** Where a ribbon from here would put you down. */
export function zipAt(z: Zone, x: number, y: number): { x: number; y: number } | undefined {
  for (const l of z.zips ?? []) {
    for (const [ax, ay, bx, by] of [[l.x, l.y, l.tx, l.ty], [l.tx, l.ty, l.x, l.y]] as const) {
      if (dist(x, y, ax, ay) > ZIP_R) continue;
      const d = dist(ax, ay, bx, by);
      return { x: bx + ((bx - ax) / d) * ZIP_LAND, y: by + ((by - ay) / d) * ZIP_LAND };
    }
  }
  return undefined;
}
