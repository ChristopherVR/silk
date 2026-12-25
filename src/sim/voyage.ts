import { captivesIn } from './allies.ts';
import { dist } from './math.ts';
import type { BossKind, MobKind } from './types.ts';
import type { Floor, Loot, Theme, Zone } from './zone.ts';

/**
 * Voyages: the roguelike half of the game. The Seamstress's steamer trunk is full of souvenirs,
 * and each one is a place. A voyage visits three of the five, laid out afresh every time.
 *
 * A stop's whole map is worked out from its zone id, `<places so far>~<seed>`, for example
 * `gm~k3x9`: server and clients draw the same map without ever sending it.
 */
export type Place = 'globe' | 'spice' | 'reef' | 'jungle' | 'moon';

export interface PlaceDef {
  name: string;
  letter: string;
  boss: BossKind;
  mini: BossKind;
  /** Regulars, commonest first. */
  mobs: MobKind[];
  /** Standing scenery. */
  props: [string, string];
}
export const PLACES: Record<Place, PlaceDef> = {
  globe: { name: 'The Snow Globe', letter: 'g', boss: 'tusk', mini: 'slump', mobs: ['waddle', 'soldier', 'lint'], props: ['fir', 'icicles'] },
  spice: { name: 'The Spice Desert', letter: 's', boss: 'cayenne', mini: 'humps', mobs: ['scarab', 'popper', 'sock'], props: ['jar', 'cactus'] },
  reef: { name: 'The Fish Tank', letter: 'r', boss: 'octavo', mini: 'pinch', mobs: ['puffer', 'peg', 'sock'], props: ['coral', 'castle'] },
  jungle: { name: 'The Glasshouse', letter: 'j', boss: 'flora', mini: 'stag', mobs: ['sprout', 'moth', 'peg'], props: ['pot', 'mushroom'] },
  moon: { name: 'The Paper Moon', letter: 'm', boss: 'lune', mini: 'comet', mobs: ['twinkle', 'moth', 'cog'], props: ['cloud', 'papertree'] },
};
export const PLACE_IDS = Object.keys(PLACES) as Place[];
export const STOPS = 3;

/** How each stop compares with the first: regulars' [health, damage], then bosses'. */
export const STOP_DEPTH = [
  { mobs: [1.3, 1.1], boss: [0.85, 1] },
  { mobs: [1.7, 1.25], boss: [1.1, 1.12] },
  { mobs: [2.2, 1.4], boss: [1.4, 1.25] },
] as const;

/** Flags that belong to one stop and are forgotten at the next. Never saved. */
export const isPassing = (flag: string) => /^(run:|(lamp|chest):run)/.test(flag);

const placeOf = (letter: string) => PLACE_IDS.find((p) => PLACES[p].letter === letter);
export const isVoyage = (zone: string) => zone.includes('~');
/** The place a voyage's stop is, or the zone itself: what its music, air and footsteps go by. */
export const placeAt = (zone: string): string => (isVoyage(zone) ? (placeOf(zone[stopOf(zone)] ?? '') ?? zone) : zone);
/** 0 for the first stop. */
export const stopOf = (zone: string) => zone.indexOf('~') - 1;

function dice(text: string): () => number {
  let s = 2166136261;
  for (const ch of text) s = Math.imul(s ^ ch.charCodeAt(0), 16777619);
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffle<T>(list: readonly T[], r: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/** The id of a new voyage's first stop. `roll` is 0..1 from the world's own dice. */
export function setSail(roll: number, first?: Place): string {
  const seed = Math.floor(roll * 36 ** 5).toString(36);
  const place = first ?? PLACE_IDS[Math.floor(dice(seed)() * PLACE_IDS.length)]!;
  return `${PLACES[place].letter}~${seed}`;
}

interface Room {
  cx: number;
  cy: number;
  x: number;
  y: number;
  /** Half sizes. */
  w: number;
  h: number;
  round: boolean;
}
const PITCH_X = 1200;
const PITCH_Y = 1100;
const HALL = 78;
const MINI_R = 400;
const BOSS_R = 730;

const LOOT: Loot[] = [{ wax: 1, buttons: 60 }, { item: 'pepper', n: 3 }, { item: 'patchkit', n: 1 }, { item: 'sugar', n: 2 }, { item: 'starch', n: 2 }, { buttons: 160 }];

/** Lay out one stop. Returns null for an id that is not a voyage's. */
export function chart(id: string): Zone | null {
  const [path = '', seed = ''] = id.split('~');
  const place = placeOf(path.at(-1) ?? '');
  if (!isVoyage(id) || !place || path.length > STOPS || !/^[a-z0-9]{1,8}$/.test(seed)) return null;
  const def = PLACES[place];
  const stop = path.length - 1;
  const r = dice(id);
  const between = (a: number, b: number) => Math.round(a + r() * (b - a));

  // ---- a way north: front door, a fight, the mini-boss, another fight, the boss
  const taken = new Set<string>();
  const rooms: Room[] = [];
  const add = (cx: number, cy: number, w: number, h: number, round: boolean): Room => {
    const room = { cx, cy, x: cx * PITCH_X, y: cy * PITCH_Y, w, h, round };
    taken.add(`${cx},${cy}`);
    rooms.push(room);
    return room;
  };
  const free = (cx: number, cy: number) => Math.abs(cx) <= 1 && !taken.has(`${cx},${cy}`);
  let [cx, cy] = [between(-1, 1), 0];
  const route: Room[] = [];
  for (let i = 0; i < 4; i++) {
    if (i) {
      const ways = ([[1, 0], [-1, 0], [0, -1]] as const).filter(([dx, dy]) => free(cx + dx, cy + dy) && (dy === 0 || cy > -2));
      const [dx, dy] = ways[Math.floor(r() * ways.length)]!;
      cx += dx;
      cy += dy;
    }
    const disc = i === 2 || (i > 0 && r() < 0.35);
    const q = i === 2 ? MINI_R : between(350, 400);
    route.push(disc ? add(cx, cy, q, q, true) : add(cx, cy, between(310, 420), between(290, 380), false));
  }
  const [door, first, ring, second] = route as [Room, Room, Room, Room];

  const floor: Floor[] = [];
  /** A passage between neighbours, reaching well inside both. */
  const hall = (a: Room, b: Room, needs?: string) => {
    const gate = needs ? { needs } : {};
    if (a.cy === b.cy) {
      const [l, q] = a.x < b.x ? [a, b] : [b, a];
      floor.push({ kind: 'rect', x0: l.x + l.w - 110, x1: q.x - q.w + 110, y0: a.y - HALL, y1: a.y + HALL, ...gate });
    } else {
      const [t, q] = a.y < b.y ? [a, b] : [b, a];
      floor.push({ kind: 'rect', x0: a.x - HALL, x1: a.x + HALL, y0: t.y + t.h - 110, y1: q.y - q.h + 110, ...gate });
    }
  };
  for (let i = 1; i < 4; i++) hall(route[i - 1]!, route[i]!);
  const boss = { x: second.x, y: second.y - second.h - 400 - BOSS_R };
  floor.push({ kind: 'rect', x0: second.x - HALL, x1: second.x + HALL, y0: boss.y + BOSS_R - 110, y1: second.y - second.h + 110 });
  floor.push({ kind: 'circle', ...boss, r: BOSS_R });

  // ---- side rooms: chests, a guarded chest, Penny passing through, something behind a cracked wall
  const zone: Zone = {
    id, name: def.name, theme: place as Theme, floor, props: [], mobs: [], switches: [], chests: [], exits: [], npcs: [], captives: [],
    arenas: [{ id: def.boss, ...boss, r: BOSS_R }, { id: def.mini, x: ring.x, y: ring.y, r: MINI_R }],
    lamps: [{ id: 'run0', x: door.x, y: door.y }, { id: 'run1', x: second.x, y: second.y }],
  };
  zone.captives = captivesIn(zone.arenas);
  const pool = def.mobs;
  const pick = () => pool[r() < 0.6 ? 0 : 1 + Math.floor(r() * (pool.length - 1))]!;
  const crowd = (room: Room, n: number, clear: number) => {
    for (let tries = 0; n > 0 && tries < 60; tries++) {
      const a = r() * Math.PI * 2;
      const k = 0.35 + r() * 0.4;
      const [x, y] = [Math.round(room.x + Math.cos(a) * room.w * k), Math.round(room.y + Math.sin(a) * room.h * k)];
      if (dist(x, y, room.x, room.y) < clear || zone.props.some((p) => dist(p.x, p.y, x, y) < p.r + 46) || zone.mobs.some((m) => dist(m.x, m.y, x, y) < 90)) continue;
      zone.mobs.push({ kind: pick(), x, y });
      n--;
    }
  };
  const dress = (room: Room, n: number) => {
    // Corners only, so nothing ever stands in a doorway.
    const k = room.round ? 0.52 : 0.64;
    for (const [sx, sy] of shuffle([[1, 1], [1, -1], [-1, 1], [-1, -1]] as const, r).slice(0, n)) {
      zone.props.push({ kind: def.props[r() < 0.5 ? 0 : 1], x: Math.round(room.x + sx * room.w * k), y: Math.round(room.y + sy * room.h * k), r: 54 });
    }
  };
  dress(door, 2);
  dress(first, between(1, 3));
  dress(second, 2);

  const top = second.cy;
  const spots = shuffle([door, first, second].flatMap((from) => ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).map(([dx, dy]) => ({ from, cx: from.cx + dx, cy: from.cy + dy }))), r);
  const wants = shuffle(['chest', 'guard', 'penny', 'crack'] as const, r).slice(0, 3);
  for (const { from, cx, cy } of spots) {
    if (!wants.length) break;
    // Three rows at most, so the painting of the floor stays a size a graphics card will take.
    if (!free(cx, cy) || cy < top || cy > top + 2) continue;
    const kind = wants.shift()!;
    const room = add(cx, cy, between(240, 300), between(240, 300), r() < 0.4);
    if (room.round) room.w = room.h = 270;
    const n = zone.chests.length;
    if (kind === 'crack') {
      hall(from, room, 'run:crack');
      const [dx, dy] = [Math.sign(room.x - from.x), Math.sign(room.y - from.y)];
      zone.switches.push({ kind: 'crack', x: from.x + dx * (from.w - 30), y: from.y + dy * (from.h - 30), sets: 'run:crack' });
    } else hall(from, room);
    if (kind === 'penny') zone.npcs.push({ id: 'penny', x: room.x, y: room.y - 40 });
    else {
      const loot = kind === 'chest' ? LOOT[Math.floor(r() * LOOT.length)]! : { wax: 2 + stop, buttons: 90 + stop * 60 };
      zone.chests.push({ id: `run${n}`, x: room.x, y: room.y, ...(kind === 'guard' ? { guard: true } : {}), loot });
      if (kind === 'guard') crowd(room, 3 + stop, 95);
    }
  }
  for (const room of rooms) floor.push(room.round ? { kind: 'circle', x: room.x, y: room.y, r: room.w } : { kind: 'rect', x0: room.x - room.w, y0: room.y - room.h, x1: room.x + room.w, y1: room.y + room.h });
  crowd(first, 4 + stop, 0);
  crowd(second, 3 + stop, 150);

  // ---- ways on
  zone.exits.push({ x: door.x, y: door.y + door.h - 60, to: 'box', lamp: 'box', label: 'Climb out of the trunk, and end the voyage' });
  const on = { needs: [`run:${def.boss}`], locked: 'Tied shut until the keeper of this place is beaten.' };
  if (path.length === STOPS) zone.exits.push({ x: boss.x, y: boss.y - BOSS_R * 0.7, to: 'box', lamp: 'box', label: 'Home, with a trunk full of stories', ...on });
  else {
    const next = shuffle(PLACE_IDS.filter((p) => !path.includes(PLACES[p].letter)), r).slice(0, 2);
    next.forEach((p, i) => zone.exits.push({ x: boss.x + (i ? 210 : -210), y: boss.y - BOSS_R * 0.66, to: `${path}${PLACES[p].letter}~${seed}`, label: PLACES[p].name, ...on }));
  }
  return zone;
}
