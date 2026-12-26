import { PLAYER } from './data.ts';
import { dist, inArc, segmentDistance } from './math.ts';
import { isInvulnerable } from './player.ts';
import type { Enemy, Ghost, Player, Shape, Threat, World } from './types.ts';

/**
 * Playing from far away. Half a second lies between a boss swinging and an answer to it getting
 * back, so a guest is always judged by the moment they were looking at, and never by the one the
 * room has got to. Each input says which tick that was (`seen`), and two things follow from it:
 *
 *  - Whatever could hurt them is written down as a Threat, and tried against them when they get to
 *    that tick. Their own browser has the same list and the same rules, so it knows the answer
 *    at once and the room comes to the same one later.
 *  - Whatever they hit is looked up where it was at that tick: see `ghost`.
 *
 * People who are in the room itself have `seen` 0, and everything happens to them right away.
 */

/** As far back as anyone may be. Past this, things catch up with you whether you have seen them or not. */
export const MAX_PAST = 90;
/** Only what could come near somebody is written down. A roll and a dash cover less than this. */
const NEAR = 450;
/** How far a thing may stray from its course before that is a new course. Shots that home in do. */
const STRAY = 1.5;

export const isAway = (p: Player) => p.seen > 0;

const tenth = (v: number) => Math.round(v * 10) / 10;
const fine = (v: number) => Math.round(v * 1000) / 1000;
/** Both ends have to try exactly the same shape, so it is rounded before either does. */
const drawn = (s: Shape): Shape =>
  s.k === 'arc' ? { ...s, x: tenth(s.x), y: tenth(s.y), a: fine(s.a), range: tenth(s.range), half: fine(s.half) }
  : s.k === 'ring' ? { ...s, x: tenth(s.x), y: tenth(s.y), r: tenth(s.r) }
  : { ...s, x: tenth(s.x), y: tenth(s.y), x2: tenth(s.x2), y2: tenth(s.y2), r: tenth(s.r) };

/** Where a threat had got to by some tick. */
export function shapeAt(t: Threat, tick: number): Shape {
  const n = tick - t.from;
  const { shape: s, vx, vy, vr } = t;
  if (!n || !(vx || vy || vr)) return s;
  if (s.k === 'line') return { ...s, x: s.x + vx * n, y: s.y + vy * n, x2: s.x2 + vx * n, y2: s.y2 + vy * n };
  return s.k === 'ring' ? { ...s, r: s.r + vr * n } : s;
}
/** The same thing, a tick later? */
function follows(t: Threat, s: Shape, tick: number): boolean {
  const was = shapeAt(t, tick);
  if (was.k === 'line' && s.k === 'line') return Math.abs(was.x - s.x) < STRAY && Math.abs(was.y - s.y) < STRAY && Math.abs(was.x2 - s.x2) < STRAY && Math.abs(was.y2 - s.y2) < STRAY && was.r === s.r;
  if (was.k === 'ring' && s.k === 'ring') return was.x === s.x && was.y === s.y && Math.abs(was.r - s.r) < STRAY;
  return was.k === 'arc' && s.k === 'arc' && was.x === s.x && was.y === s.y && was.a === s.a && was.range === s.range && was.half === s.half;
}

export function touches(s: Shape, p: Player): boolean {
  if (s.k === 'arc') return inArc(s.x, s.y, s.a, s.range, s.half, p.x, p.y, PLAYER.radius);
  // A wave on the floor passes under a roll, and nobody makes a fuss about it.
  if (s.k === 'ring') return !isInvulnerable(p) && Math.abs(dist(p.x, p.y, s.x, s.y) - s.r) <= 20;
  return segmentDistance(p.x, p.y, s.x, s.y, s.x2, s.y2) < s.r;
}
function reaches(s: Shape, p: Player): boolean {
  if (s.k === 'line') return segmentDistance(p.x, p.y, s.x, s.y, s.x2, s.y2) < s.r + NEAR;
  const d = dist(p.x, p.y, s.x, s.y);
  return s.k === 'arc' ? d < s.range + NEAR : Math.abs(d - s.r) < NEAR;
}

/** One blow is one list of who it has struck, however many ticks it lasts. */
const groups = new WeakMap<object, number>();
let groupsMade = 0;
const groupOf = (blow: object): number => {
  let n = groups.get(blow);
  if (!n) groups.set(blow, (n = ++groupsMade));
  return n;
};

/** Write it down for whoever will see it later. `blow` is anything that stays the same for as long as it may only connect once. */
export function warn(w: World, shape: Shape, hit: Threat['hit'], blow: object | null, o: { shot?: number; vx?: number; vy?: number; vr?: number } = {}): void {
  const { shot = 0 } = o;
  const away = w.players.filter(isAway);
  if (!away.some((p) => reaches(shape, p))) return;
  const s = drawn(shape);
  const group = blow ? groupOf(blow) : 0;
  // A fire that stays where it is, or a pin that flies straight, is one threat that lasts, and not sixty a second.
  const same = w.threats.findLast((t) => t.group === group && t.to >= w.tick - 1 && t.shot === shot && t.hit.enemy === hit.enemy && follows(t, s, w.tick));
  if (same) return void (same.to = w.tick);
  w.threats.push({ id: w.nextThreat++, from: w.tick, to: w.tick, group, shot, shape: s, vx: fine(o.vx ?? 0), vy: fine(o.vy ?? 0), vr: fine(o.vr ?? 0), hit: { ...hit, damage: fine(hit.damage), x: tenth(hit.x), y: tenth(hit.y) } });
}

/** Blows that have connected with somebody, newest last. They cannot connect again. */
export const mark = (p: Player, group: number) => {
  if (group) p.marks = [...p.marks, group].slice(-16);
};

/** Remember where everything was, for anyone who is yet to see it. */
export function remember(w: World): void {
  if (!w.players.some(isAway)) {
    if (w.threats.length) w.threats = [];
    return;
  }
  w.threats = w.threats.filter((t) => t.to >= w.tick - MAX_PAST);
  for (const { x, y, z, dx, dy, state, t, mem } of w.enemies) {
    // It has to be one for every tick, and a cinematic makes a gap.
    if (!mem.trail || mem.trail.at(-1)?.tick !== w.tick - 1) mem.trail = [];
    mem.trail.push({ tick: w.tick, x, y, z, dx, dy, state, t });
    // Now and then, rather than one at a time.
    if (mem.trail.length > MAX_PAST * 2) mem.trail.splice(0, MAX_PAST);
  }
}

/** An enemy as it was at `tick`. What has happened to it since (its health, above all) still has. */
export function ghost(e: Enemy, tick: number): Enemy {
  const { trail } = e.mem;
  const last = trail?.at(-1);
  if (!trail || !last || tick >= last.tick) return e;
  const was: Ghost = trail[Math.max(0, trail.length - 1 - (last.tick - tick))]!;
  const { tick: _, ...then } = was;
  return e.state === 'dead' ? e : { ...e, ...then };
}
/** An enemy as this player sees it. */
export const sight = (p: Player, e: Enemy): Enemy => (isAway(p) ? ghost(e, p.seen) : e);

/** How far behind the furthest guest is. Things that end for everybody at once wait for them. */
export const slack = (w: World): number => Math.min(MAX_PAST, w.players.reduce((s, p) => (isAway(p) ? Math.max(s, w.tick - p.seen) : s), 0));
