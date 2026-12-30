import { captivesIn, type AllyId, type Captive } from './allies.ts';
import { clamp, dist } from './math.ts';
import type { CharmId, ItemId, WeaponId } from './items.ts';
import { PLACES } from './places/index.ts';
import type { Puzzle } from './puzzles.ts';
import type { Snag } from './snags.ts';
import { nearestInside, type Shape } from './shape.ts';
import { blinkLeft, rideAt, type Blink, type Ride, type Spill, type Trap, type Zip } from './terrain.ts';
import type { Boards } from './stage.ts';
import type { BossKind, MobKind } from './types.ts';
import { chart } from './voyage.ts';

export type { Shape };
/** Floor that may only exist once a flag is set: shortcuts and secrets. */
export type Floor = Shape & { needs?: string; /** What it is made of, if not what the rest of the place is: see SKINS in art/ground.ts. */ skin?: string };

export interface Arena {
  id: BossKind;
  x: number;
  y: number;
  r: number;
  /** Nobody is home until this flag is set. */
  needs?: string;
}
/** Something odd to look at. Its words are in story.ts, under the same id. */
export interface Curio {
  id: string;
  /** Drawing, if it is not the id. */
  look?: string;
  x: number;
  y: number;
  /** Where it turns up once you have looked at it. */
  then?: { x: number; y: number };
  loot?: Loot;
  /** What is said out loud when somebody looks. */
  line?: string;
  /** Only there once this flag is set. */
  needs?: string;
  /** It goes with whoever finds it. */
  takes?: true;
}
export interface Loot {
  weapon?: WeaponId;
  charm?: CharmId;
  item?: ItemId;
  n?: number;
  wax?: number;
  buttons?: number;
}
export type Theme = 'box' | 'drawer' | 'laundry' | 'pantry' | 'attic' | 'machine' | 'jar' | 'floor' | 'musicbox' | 'sill' | 'quilt' | 'theatre'
  | 'globe' | 'spice' | 'reef' | 'jungle' | 'moon';

export interface Zone {
  id: string;
  name: string;
  /** Floor, colours and music. */
  theme: Theme;
  /** A line under its name when you arrive. */
  says?: string;
  /** How tough the regulars are here: [health, damage]. */
  depth?: [number, number];
  /** The boss whose fall gives the place its colour back. */
  keeper?: BossKind;
  /** The pack it came in. It is not there at all for a party that has the pack switched off. */
  pack?: string;
  /** Walkable space is the union of these. Neighbours must overlap by more than a body width. */
  floor: Floor[];
  /** Round obstacles. The drawing grows with `r`. `of`: somebody's home, sewn shut until they are free to live in it. */
  props: { kind: string; x: number; y: number; r: number; of?: AllyId }[];
  arenas: Arena[];
  /** The first lamp is where you arrive. */
  lamps: { id: string; x: number; y: number; name?: string }[];
  /** Parts of a big place that have names of their own. */
  isles?: Isle[];
  /** `walk`: goes up and down between home and there until it sees somebody. */
  mobs: { kind: MobKind; x: number; y: number; walk?: { x: number; y: number } }[];
  /** Pulled with Interact (lever), broken open with any attack (crack) or lit the same way (wick). `faint`: a crack that hardly shows. */
  switches: { kind: 'lever' | 'crack' | 'wick'; x: number; y: number; sets: string; faint?: true }[];
  /** Where feet have worn the floor. Follow one and you get to the boss; the good things are elsewhere. */
  trails?: [number, number][][];
  /** Optional encounters on the way through a place. */
  snags?: Snag[];
  /** `guard`: will not open while anything nearby is alive. */
  chests: { id: string; x: number; y: number; guard?: boolean; needs?: string[]; locked?: string; loot: Loot }[];
  /** `secret`: not there, and not mentioned, until this flag is set. */
  exits: { x: number; y: number; to: string; lamp?: string; needs?: string[]; label: string; locked?: string; secret?: string; art?: string; after?: BossKind }[];
  /** `needs`: only there once this flag is set. */
  npcs: { id: string; x: number; y: number; needs?: string }[];
  captives: Captive[];
  puzzles?: Puzzle[];
  curios?: Curio[];
  /** 0 to 1: how little you can see past your own light. */
  dark?: number;
  // Everything below goes by the tick or never changes, so the client can predict it exactly. See terrain.ts.
  rides?: Ride[];
  spills?: Spill[];
  blinks?: Blink[];
  traps?: Trap[];
  zips?: Zip[];
  /** Floor that turns, and everyone on it with it. `spin` is radians a second; minus is anticlockwise. */
  discs?: { x: number; y: number; r: number; spin: number; /** Only from this far out. */ r0?: number }[];
  /** Floor that slides. */
  belts?: { x0: number; y0: number; x1: number; y1: number; vx: number; vy: number }[];
  /** Step on it and it throws you at tx, ty. The only way over a gap. */
  springs?: { x: number; y: number; tx: number; ty: number }[];
  /** Wind that comes and goes. Both in ticks. */
  gusts?: { every: number; lasts: number; x: number; y: number };
  /** Seen from the front row: x along the boards, y for height. See stage.ts. */
  stage?: Boards;
  /** Packs: its own song, instead of the theme's. */
  song?: string;
}
/** A place as it is drawn up. Whoever its bosses keep is worked out from them. */
export type ZonePlan = Omit<Zone, 'captives'>;
export type Patch = 'middle' | 'baize' | 'wash' | 'crumbs' | 'moonlit' | 'cove' | 'rock' | 'step';
export interface Isle {
  id: Patch;
  name: string;
  /** The lamp there. */
  lamp: string;
  x: number;
  y: number;
  r: number;
}
export const SPRING_R = 40;
/** Where a new story begins: the back of a drawer with only one way out. */
export const START = 'drawer';

export const ZONES: Record<string, Zone> = {};
export const LAMPS: { id: string; x: number; y: number; name?: string; zone: string }[] = [];
/** Adds a place to the house. Packs call this too. */
export function addZone(plan: ZonePlan): void {
  const z: Zone = { ...plan, captives: captivesIn(plan.arenas) };
  ZONES[z.id] = z;
  LAMPS.push(...z.lamps.map((l) => ({ ...l, zone: z.id })));
}
PLACES.forEach((p) => addZone(p.plan()));

const charted = new Map<string, Zone>();
/** Any zone by id: the house, or a stop on a voyage, which is laid out the first time it is asked for. */
export function zoneById(id: string): Zone | undefined {
  // Asked for by name, and names come from strangers: 'constructor' is no place.
  const known = Object.hasOwn(ZONES, id) ? ZONES[id] : charted.get(id);
  if (known) return known;
  const made = chart(id);
  if (!made) return undefined;
  // A server hosts many voyages; remember the recent ones.
  if (charted.size > 60) charted.delete(charted.keys().next().value!);
  charted.set(id, made);
  return made;
}
export const lampAt = (id: string) => LAMPS.find((l) => l.id === id) ?? LAMPS[0]!;
export const isleAt = (z: Zone, x: number, y: number): Isle | undefined => z.isles?.find((i) => dist(i.x, i.y, x, y) < i.r + 40);
/** Whether an arena is somewhere you can go yet. */
export const isOpen = (a: Arena, flags: readonly string[]) => !a.needs || flags.includes(a.needs);
/** Whether there is any floor here yet. */
export const isFloored = (z: Zone, x: number, y: number, flags: readonly string[]) => z.floor.some((f) => {
  if (f.needs && !flags.includes(f.needs)) return false;
  const [cx, cy] = nearestInside(f, x, y, 0);
  return Math.abs(cx - x) + Math.abs(cy - y) < 0.5;
});
/** Is this part of the house there for this party? */
export const stands = (z: { pack?: string } | undefined, flags: string[]): boolean => !!z && (!z.pack || flags.includes(`pack:${z.pack}`));
export const exitsOf = (z: Zone, flags: string[]) => z.exits.filter((e) =>
  (!e.secret || flags.includes(e.secret)) && (!e.after || flags.includes(`boss:${e.after}`)));
/** Curios move about when nobody is looking. */
export const curioAt = (c: Curio, flags: string[]) => (c.then && flags.includes(`curio:${c.id}`) ? c.then : c);

/** How fast the floor is carrying whatever stands here. */
export function driftAt(z: Zone, x: number, y: number): [number, number] {
  let [vx, vy] = [0, 0];
  for (const d of z.discs ?? []) {
    const q = dist(x, y, d.x, d.y);
    if (q >= d.r || q < (d.r0 ?? 0)) continue;
    vx -= (y - d.y) * d.spin;
    vy += (x - d.x) * d.spin;
  }
  for (const b of z.belts ?? []) {
    if (x < b.x0 || x > b.x1 || y < b.y0 || y > b.y1) continue;
    vx += b.vx;
    vy += b.vy;
  }
  return [vx, vy];
}
export const springAt = (z: Zone, x: number, y: number) => z.springs?.find((s) => dist(x, y, s.x, s.y) < SPRING_R);
/** The weather, at a given tick. It builds up and dies away. */
export function gustAt(z: Zone, tick: number): { x: number; y: number } {
  const g = z.gusts;
  const t = g ? tick % g.every : 0;
  const k = g ? clamp(Math.min(t - (g.every - g.lasts), g.every - t) / 40, 0, 1) : 0;
  return { x: k * (g?.x ?? 0), y: k * (g?.y ?? 0) };
}

/** One bit for each floor that is not always there, in the order they are listed. */
export const openMask = (z: { floor: Floor[] }, flags: string[]) =>
  z.floor.filter((f) => f.needs).reduce((m, f, i) => (flags.includes(f.needs!) ? m | (1 << i) : m), 0);
/** The floors that are there. */
export function floorsOf(z: { floor: Floor[] }, open: number): Floor[] {
  let bit = 0;
  return z.floor.filter((f) => !f.needs || open & (1 << bit++));
}

/** Closest legal spot for a body of radius r. `sealed` confines it to one arena. Only those who say what time it is may use floors that come and go. */
export function confine(zone: Zone, x: number, y: number, r: number, open: number, sealed: Arena | null, tick?: number): [number, number] {
  if (sealed) return nearestInside({ kind: 'circle', x: sealed.x, y: sealed.y, r: sealed.r }, x, y, r);
  for (const p of zone.props) {
    const d = dist(x, y, p.x, p.y);
    const min = p.r + r;
    if (d < min) {
      const k = d > 0.01 ? min / d : 0;
      x = k ? p.x + (x - p.x) * k : p.x + min;
      y = k ? p.y + (y - p.y) * k : p.y;
    }
  }
  let best: [number, number] = [x, y];
  let bestD = Infinity;
  const on = (f: Shape) => {
    const q = nearestInside(f, x, y, r);
    const d = dist(x, y, q[0], q[1]);
    if (d < bestD) {
      bestD = d;
      best = q;
    }
    return d === 0;
  };
  let bit = 0;
  for (const f of zone.floor) {
    if (f.needs && !(open & (1 << bit++))) continue;
    if (on(f)) return best;
  }
  if (tick === undefined) return best;
  for (const f of zone.rides ?? []) if (!f.hits && on({ kind: 'circle', ...rideAt(f, tick), r: f.r })) return best;
  for (const f of zone.blinks ?? []) if (blinkLeft(f, tick) && on(f.at)) return best;
  return best;
}
