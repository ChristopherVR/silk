import type { AllyId } from '../src/sim/allies.ts';
import { cleanProfile } from '../src/net/protocol.ts';
import { random, setEnemy } from '../src/sim/combat.ts';
import { HEROES, STATS, newBag } from '../src/sim/data.ts';
import { BOSSES } from '../src/sim/enemies/bosses/index.ts';
import { angleDiff, dist, normalize, segmentDistance } from '../src/sim/math.ts';
import { Btn, type BossKind, type Campaign, type Enemy, type HeroId, type Player, type PlayerInput, type World } from '../src/sim/types.ts';
import { addPlayer, arenaOf, createWorld, embark, newCampaign, stepWorld, zoneOf } from '../src/sim/world.ts';
import { PLACES, PLACE_IDS, isVoyage, setSail } from '../src/sim/voyage.ts';
import { ZONES, zoneById, type Zone } from '../src/sim/zone.ts';

export const input = (o: Partial<PlayerInput> = {}): PlayerInput => ({ seq: 0, mx: 0, my: 0, ax: 0, ay: 0, buttons: 0, ...o });

/** A party in a given zone with the prologue already seen. */
export function party(heroes: HeroId[], lamp = 'drawer', o: Partial<Campaign> & { level?: number; sharp?: number } = {}): { w: World; ps: Player[] } {
  const { level = 0, sharp = 0, ...campaign } = o;
  const w = createWorld(7, { ...newCampaign(), lamp, ...campaign, flags: ['seen:intro', 'seen:door', ...(campaign.flags ?? [])] });
  const ps = heroes.map((hero, i) => {
    const bag = newBag(hero);
    bag.weapons[HEROES[hero].start] = sharp;
    const stats = Object.fromEntries(STATS.map((s, k) => [s, Math.floor((level + 2 - k) / 3)]));
    return addPlayer(w, cleanProfile({ name: `P${i}`, hero, stats, bag }))!;
  });
  return { w, ps };
}

export function run(w: World, ticks: number, brain: (p: Player, t: number) => Partial<PlayerInput> = () => ({})): void {
  for (let t = 0; t < ticks; t++) {
    stepWorld(w, new Map(w.players.map((p) => [p.id, [input({ seq: p.lastSeq + 1, ...brain(p, t) })]])));
  }
}

export const bossOf = (w: World, kind?: BossKind) => w.enemies.find((e) => (kind ? e.kind === kind : e.kind in BOSSES))!;
export const zoneWith = (kind: BossKind): Zone => {
  const place = PLACE_IDS.find((p) => PLACES[p].boss === kind || PLACES[p].mini === kind);
  return place ? zoneById(setSail(0.5, place))! : Object.values(ZONES).find((z) => z.arenas.some((a) => a.id === kind))!;
};

/** Level and sharpening a party has roughly reached by the time it meets each boss. */
export const MET_AT: Record<BossKind, [level: number, sharp: number]> = {
  biglint: [1, 0], baron: [3, 0], measure: [3, 0], snapper: [6, 1], marshal: [6, 1], crust: [7, 1], mangle: [8, 1], kettle: [8, 1],
  vane: [10, 2], cactus: [10, 1], prima: [17, 2], metronome: [17, 2], crackjaw: [12, 2], roly: [13, 2], jack: [15, 2], stitcher: [22, 3], unpicker: [22, 3], mothking: [22, 3],
  slump: [8, 1], humps: [8, 1], pinch: [8, 1], stag: [8, 1], comet: [8, 1],
  tusk: [8, 1], cayenne: [8, 1], octavo: [8, 1], flora: [8, 1], lune: [8, 1],
  // Strays: whatever the island or the level they are beside expects.
  cuckoo: [6, 1], eight: [6, 1], oddsock: [8, 1], wobble: [8, 1], soak: [8, 1], cheese: [8, 1], fortune: [10, 2],
  brolly: [12, 2], enough: [12, 2], underbed: [13, 2], dapple: [13, 2], goose: [15, 2], bunny: [15, 2], tape: [22, 3],
};
const EARLY: AllyId[] = ['lather', 'dolly', 'crumb', 'cosy'];
/** Whoever has usually been cut loose by then, helping. */
export const HELPED: Partial<Record<BossKind, AllyId[]>> = {
  crackjaw: EARLY, roly: EARLY, jack: [...EARLY, 'tuppence'],
  ...Object.fromEntries(['prima', 'metronome', 'stitcher', 'unpicker', 'mothking', 'tape'].map((k) => [k, [...EARLY, 'tuppence', 'colette']])),
};

/** Drop the party into a boss's arena and start the fight. */
export function duel(kind: BossKind, heroes: HeroId[], o: Parameters<typeof party>[2] = {}): { w: World; ps: Player[]; e: Enemy } {
  const z = zoneWith(kind);
  const a = z.arenas.find((q) => q.id === kind)!;
  const away = isVoyage(z.id);
  // Whatever wall they are behind is already down.
  const { w, ps } = party(heroes, away ? 'box' : z.lamps[0]!.id, { ...o, flags: [...(o.flags ?? []), ...(away ? ['boss:baron'] : []), ...(a.needs ? [a.needs] : [])] });
  if (away) embark(w, z.id);
  w.enemies = w.enemies.filter((e) => e.kind === kind);
  ps.forEach((p, i) => Object.assign(p, { x: a.x + (i - 0.5) * 90, y: a.y + a.r * 0.6 }));
  run(w, 2);
  return { w, ps, e: bossOf(w, kind) };
}

/** Put a boss at the start of an attack, facing a player. */
export function startMove(e: Enemy, move: string, at: Player, gap: number): void {
  Object.assign(e, { x: at.x, y: at.y - gap, dx: 0, dy: 1, target: at.id });
  setEnemy(e, 'windup', move);
}

/**
 * A middling player who knows no boss in particular, only the grammar they all share: floor
 * marks mean move, tells mean roll, pink rites mean cooperate, recovery means hit it.
 * `skill` is the chance of reacting to any given threat.
 */
export function bot(w: World, skill: number, seed: number) {
  const dice = { rng: seed };
  const read = new Map<number, string>();
  const press = new Map<number, boolean>();
  return (p: Player): Partial<PlayerInput> => {
    const tap = (b: number) => {
      const on = !press.get(p.id);
      press.set(p.id, on);
      return on ? b : 0;
    };
    const arena = arenaOf(w);
    const e = w.enemies.find((o) => o.kind === w.arena);
    if (!e || !arena) return {};
    const [ax, ay] = normalize(e.x - p.x, e.y - p.y);
    const d = dist(p.x, p.y, e.x, e.y);
    const side = { mx: -ay, my: ax };
    if (p.state === 'pinned') return { buttons: tap(Btn.Dodge) };
    const walk = (x: number, y: number): Partial<PlayerInput> => {
      const [mx, my] = normalize(x - p.x, y - p.y);
      return { mx, my, ax, ay };
    };
    const react = (key: string, act: Partial<PlayerInput>): Partial<PlayerInput> | null => {
      if (read.get(p.id) === key) return null;
      read.set(p.id, key);
      if (random(dice) >= skill) return null;
      press.set(p.id, true);
      return { ...act, buttons: Btn.Dodge };
    };

    const rite = w.rites[0];
    if (rite && skill > 0.2) {
      const team = w.players.filter((o) => o.state !== 'down' && o.state !== 'dead');
      // The marked player keeps fighting and lets friends come to them.
      if (rite.kind === 'soak' && !rite.who.includes(p.id) && rite.t > rite.life * 0.45 && dist(p.x, p.y, rite.pts[0]!.x, rite.pts[0]!.y) > 90) return walk(rite.pts[0]!.x, rite.pts[0]!.y);
      if (rite.kind === 'pads') {
        const c = rite.pts[Math.min(team.indexOf(p), rite.pts.length - 1)];
        if (c) return dist(c.x, c.y, p.x, p.y) > 30 ? walk(c.x, c.y) : {};
      } else if (rite.kind === 'tether' && rite.who.includes(p.id)) {
        const mate = w.players.find((o) => o !== p && rite.who.includes(o.id)) ?? rite.pts[0]!;
        const [mx, my] = normalize(p.x - mate.x + 0.01, p.y - mate.y);
        const inward = dist(p.x, p.y, arena.x, arena.y) > arena.r - 80;
        return inward ? { mx: -my, my: mx } : { mx, my };
      }
    }
    // Anything drawn on the floor under your feet: leave.
    for (const h of w.hazards) {
      if (h.kind === 'mend' || h.kind === 'ember' || h.delay > 45) continue;
      const gap = segmentDistance(p.x, p.y, h.x, h.y, h.x2, h.y2) - h.r;
      if (gap > 20) continue;
      if (h.delay > 0 && h.delay <= 8 && gap < 5) {
        const a = react(`hz${h.id}`, side);
        if (a) return a;
      }
      const line = h.x !== h.x2 || h.y !== h.y2;
      const [hx, hy] = line ? normalize(-(h.y2 - h.y), h.x2 - h.x) : normalize(p.x - h.x + 0.01, p.y - h.y);
      const s = line && (p.x - h.x) * hx + (p.y - h.y) * hy < 0 ? -1 : 1;
      if (((h.id * 31 + p.id * 7) % 100) / 100 < 0.35 + skill * 0.65) return { mx: hx * s, my: hy * s, ax, ay };
    }

    const m = BOSSES[e.kind as BossKind].moves[e.move];
    const aimed = Math.abs(angleDiff(Math.atan2(e.dy, e.dx), Math.atan2(p.y - e.y, p.x - e.x))) < 1.4;
    if (m && e.state === 'windup' && m.tell && aimed && d < m.tell.range + 60 && e.t > m.windup * 0.86 - 7) {
      const r = react(`w${e.move}${w.tick - e.t}`, side);
      if (r) return r;
    }
    if (m && e.state === 'active' && (m.pose === 'spin' || m.pose === 'roll') && d < e.radius + 120) {
      const r = react(`s${Math.floor(w.tick / 26)}`, side);
      if (r) return r;
      return { mx: -ax, my: -ay };
    }
    if (e.state === 'active' && m?.pose === 'leap' && e.t > 40 && dist(e.tx, e.ty, p.x, p.y) < 200) {
      const r = react(`l${w.tick - e.t}`, { mx: -ax, my: -ay });
      if (r) return r;
    }
    for (const r of w.rings) {
      const gap = dist(p.x, p.y, r.x, r.y) - r.r;
      if (r.delay === 0 && gap > 0 && gap < 60) {
        const a = react(`r${r.id}`, { mx: ax, my: ay });
        if (a) return a;
      }
    }
    for (const b of w.projectiles) {
      if (b.owner || dist(p.x, p.y, b.x, b.y) > 85) continue;
      const a = react(`b${Math.floor(b.id / 5)}`, side);
      if (a) return a;
    }

    const fallen = w.players.find((o) => o !== p && (o.state === 'down' || o.state === 'pinned'));
    if (fallen && (fallen.state === 'pinned' || (e.state !== 'windup' && e.state !== 'active'))) {
      return dist(p.x, p.y, fallen.x, fallen.y) < 70 ? { buttons: Btn.Interact } : walk(fallen.x, fallen.y);
    }
    const safe = e.state === 'recover' || e.state === 'stagger' || e.state === 'roar' || e.state === 'wake';
    if (p.hp < p.mods.hp * 0.45 && p.flasks > 0 && (safe || d > 380)) return { buttons: tap(Btn.Heal) };
    if (p.meter >= p.mods.specialCost && safe && d < 200 && p.hero !== 'patch') return { ax, ay, buttons: tap(Btn.Special) };
    if (safe || e.state === 'stalk') {
      if (d > e.radius + 70) return { mx: ax, my: ay, ax, ay };
      // Two quick ones, then a finisher if there is still time for it.
      const finish = safe && skill > 0.5 && p.state === 'attack' && p.combo >= 1;
      if (p.stamina > 30) return { ax, ay, buttons: tap(finish || e.state === 'stagger' ? Btn.Heavy : Btn.Attack) };
    }
    return d < 260 ? { mx: -ax, my: -ay, ax, ay } : { ax, ay };
  };
}

export { zoneOf };
