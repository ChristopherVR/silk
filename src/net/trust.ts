import { ALLIES } from '../sim/allies.ts';
import {
  ART_IDS, CHARMS, HEROES, ITEMS, MAX_ITEM, MAX_STAT, MAX_WEAPON, TIERS, TRIMS, WEAPONS, derive, newBag, type Bag,
} from '../sim/data.ts';
import { BOSSES } from '../sim/enemies/bosses/index.ts';
import { MOBS } from '../sim/enemies/mobs/index.ts';
import { isFlag } from '../sim/flags.ts';
import type { Mods } from '../sim/items.ts';
import { CURIOS, LINES, NAMES, SCENES } from '../sim/story.ts';
import {
  ALL_BUTTONS, MAX_PLAYERS, type BossKind, type Campaign, type EnemyKind, type EnemyState, type GameEvent, type Grave, type Hazard, type Hit, type Player, type PlayerState,
  type Projectile, type Ring, type Rite, type Shape, type ShotKind, type Stats, type Threat,
} from '../sim/types.ts';
import { isPassing } from '../sim/voyage.ts';
import { LAMPS, zoneById } from '../sim/zone.ts';
import { cleanCode, type EnemyView, type ServerMsg, type Snapshot } from './protocol.ts';

/**
 * When a friend hosts from their own browser, their word is as good as a stranger's: their page may
 * not be running our code at all. So everything a host says is checked here, field by field, before
 * the game draws it or saves it. Nothing is put right: a message with anything wrong is not used.
 *
 * The shapes are tied to the types, so a field added to a Player will not compile until it is here.
 */
type Check<T> = (v: unknown) => T;
class Nonsense extends Error {}
const no = (): never => {
  throw new Nonsense();
};

const num = (lo: number, hi: number): Check<number> => (v) => (typeof v === 'number' && v >= lo && v <= hi ? v : no());
const int = (lo: number, hi: number): Check<number> => (v) => (Number.isInteger(v) && (v as number) >= lo && (v as number) <= hi ? (v as number) : no());
const yes: Check<boolean> = (v) => (typeof v === 'boolean' ? v : no());
const text = (most: number): Check<string> => (v) => (typeof v === 'string' && v.length <= most ? v : no());
/** One of a table's ids. Packs add to the tables, so they are looked at each time. */
const key = <T extends string>(table: object): Check<T> => (v) => (typeof v === 'string' && Object.hasOwn(table, v) ? (v as T) : no());
const one = <T extends string>(...all: readonly T[]): Check<T> => (v) => (all.includes(v as T) ? (v as T) : no());
const either = <A, B>(a: Check<A>, b: Check<B>): Check<A | B> => (v) => {
  try {
    return a(v);
  } catch {
    return b(v);
  }
};
const maybe = <T>(check: Check<T>): Check<T | undefined> => (v) => (v === undefined ? undefined : check(v));
const orNull = <T>(check: Check<T>): Check<T | null> => (v) => (v === null ? null : check(v));
const list = <T>(check: Check<T>, most: number): Check<T[]> => (v) => (Array.isArray(v) && v.length <= most ? v.map(check) : no());
const shape = <T extends object>(checks: { [K in keyof T]-?: Check<T[K]> }): Check<T> => {
  const fields = Object.entries(checks) as [string, Check<unknown>][];
  return (v) => {
    if (!v || typeof v !== 'object' || Array.isArray(v)) return no();
    const out: Record<string, unknown> = {};
    for (const [k, check] of fields) {
      const got = check((v as Record<string, unknown>)[k]);
      if (got !== undefined) out[k] = got;
    }
    return out as T;
  };
};
/** A table from ids to numbers. */
const tally = <K extends string>(id: Check<K>, count: Check<number>): Check<Partial<Record<K, number>>> => (v) => {
  if (!v || typeof v !== 'object') return no();
  const all = Object.entries(v);
  return all.length > 400 ? no() : (Object.fromEntries(all.map(([k, n]) => [id(k), count(n)])) as Partial<Record<K, number>>);
};

/** Anywhere on a floor, any speed, any amount. The biggest place is a tenth of this across. */
const where = num(-1e5, 1e5);
const much = num(-1e7, 1e7);
const ticks = num(-1e7, 1e7);
const id = int(0, Number.MAX_SAFE_INTEGER);
const reach = num(0, 6000);
const spot = shape<{ x: number; y: number }>({ x: where, y: where });
const plain = text(24);

const hero = key<Player['hero']>(HEROES);
const weapon = key<Player['weapon']>(WEAPONS);
const charm = key<Player['charms'][number]>(CHARMS);
const trim = key<Player['trims'][number]>(TRIMS);
const item = either(key<Exclude<Player['item'], ''>>(ITEMS), one(''));
const boss = key<BossKind>(BOSSES);
const stats = shape<Stats>({ vigor: int(0, MAX_STAT), grit: int(0, MAX_STAT), edge: int(0, MAX_STAT) });
/** Whatever gear adds up to is a number. Asking for one is the surest list of what there is. */
const mods = shape<Mods>(Object.fromEntries(Object.keys(derive('bobbin', { vigor: 0, grit: 0, edge: 0 }, newBag('bobbin'))).map((k) => [k, much])) as Record<keyof Mods, Check<number>>);

const hit = shape<Hit>({ damage: much, x: where, y: where, knock: much, parryable: yes, enemy: id, pin: maybe(yes), dull: maybe(yes), seam: maybe(yes), hold: maybe(yes) });
const STATES: PlayerState[] = ['free', 'sprint', 'cast', 'attack', 'heavy', 'dodge', 'parry', 'heal', 'special', 'item', 'thread', 'hurt', 'pinned', 'fly', 'zip', 'fall', 'down', 'dead'];
const player = shape<Player>({
  id, slot: int(0, MAX_PLAYERS - 1), name: text(14), hero, stats, buttons: int(0, 1e9), weapon, item, itemCount: int(0, 99), mods,
  charms: list(charm, 8), trims: list(trim, 80), offer: list(trim, 3),
  x: where, y: where, dx: num(-2, 2), dy: num(-2, 2), kx: much, ky: much, tx: where, ty: where, sx: much, sy: much, air: ticks, leap: ticks, safeX: where, safeY: where,
  state: one(...STATES), t: ticks, combo: int(0, 99), art: one(...ART_IDS, 'grand', ''), charge: ticks, linger: ticks, rush: ticks, counter: ticks,
  hook: orNull(spot), landed: yes, verve: num(0, 100), verveRest: ticks, recent: list(plain, 12), swing: much,
  hp: much, stamina: much, staminaDelay: ticks, flasks: num(0, 99), meter: num(0, 1000), iframes: ticks, starch: ticks, sugar: ticks, struggle: much,
  moving: yes, queued: int(0, ALL_BUTTONS), queuedT: ticks, prevButtons: int(0, ALL_BUTTONS), lastSeq: id, inArena: yes, bleed: ticks, revive: ticks, seen: id, marks: list(id, 16),
});

const FOES: EnemyState[] = ['sleep', 'roam', 'wake', 'stalk', 'windup', 'active', 'recover', 'stagger', 'roar', 'dead'];
const enemy = shape<EnemyView>({
  id, kind: either(key<EnemyKind>(MOBS), boss), x: where, y: where, z: where, dx: much, dy: much, hp: much, maxHp: num(0.001, 1e9), poise: much, maxPoise: much, poiseDelay: ticks,
  state: one(...FOES), t: ticks, stun: ticks, move: plain, phase: int(1, 9), target: id, bound: ticks, radius: reach, homeX: where, homeY: where, tx: where, ty: where, pause: ticks, power: much,
});
const SHOTS: ShotKind[] = ['pin', 'needle', 'button', 'bubble', 'lid', 'ball', 'card', 'shot', 'dust', 'spark', 'bomb', 'note', 'feather', 'snow', 'ice', 'seed', 'ink', 'star', 'egg', 'drop'];
const shot = shape<Projectile>({
  id, kind: one(...SHOTS), x: where, y: where, vx: much, vy: much, r: reach, damage: much, pink: yes, owner: id, life: ticks, bounce: much, home: much, hit: list(id, 0), move: maybe(plain), seq: maybe(id), late: maybe(ticks),
});
const ring = shape<Ring>({ id, x: where, y: where, r: num(-6000, 1e5), speed: much, max: num(0.001, 1e5), damage: much, delay: ticks, struck: list(id, 0) });
const patch = shape<Hazard>({
  id, kind: one('blast', 'fire', 'puddle', 'seam', 'steam', 'mend', 'ember'), x: where, y: where, x2: where, y2: where, r: reach, delay: ticks, warn: ticks, life: ticks, damage: much, struck: list(id, 0),
  trap: maybe(one('press', 'burner', 'steam', 'icicle')),
});
/** Seams are drawn dash by dash, so one must not be a mile long. */
const hazard: Check<Hazard> = (v) => {
  const h = patch(v);
  return Math.hypot(h.x2 - h.x, h.y2 - h.y) < 8000 ? h : no();
};
const rite: Check<Rite> = (v) => {
  const r = shape<Rite>({ id, kind: one('soak', 'pads', 'tether'), pts: list(spot, 8), r: num(0.001, 6000), who: list(int(-1, Number.MAX_SAFE_INTEGER), 8), t: ticks, life: num(0.001, 1e6), damage: much })(v);
  return r.kind === 'soak' && !r.pts.length ? no() : r;
};
const patches: { [K in Shape['k']]: Check<Extract<Shape, { k: K }>> } = {
  arc: shape({ k: one('arc'), x: where, y: where, a: much, range: reach, half: num(0, 7) }),
  ring: shape({ k: one('ring'), x: where, y: where, r: much }),
  line: shape({ k: one('line'), x: where, y: where, x2: where, y2: where, r: reach }),
};
const threat = shape<Threat>({ id, from: id, to: id, group: id, shot: id, vx: much, vy: much, vr: much, shape: (v): Shape => patches[one<Shape['k']>('arc', 'ring', 'line')((v as { k?: unknown } | null)?.k)](v), hit });
const grave = shape<Grave>({ id, player: id, zone: plain, x: where, y: where, amount: much });

// ---- things that happen

const at = { x: where, y: where };
const who = { ...at, who: id };
const gear = either(weapon, either(charm, either(key<string>(ITEMS), one('wax'))));
const LOOT = { weapon: WEAPONS, charm: CHARMS, item: ITEMS, wax: { wax: 1 } };
type Fields = Record<string, Check<unknown>>;
const says = (fields: Fields, ...names: GameEvent['e'][]): [string, Fields][] => names.map((e) => [e, fields]);
const EVENTS: Record<string, Fields> = Object.fromEntries([
  ...says({ ...who, a: much, range: reach, half: num(0, 7), big: yes }, 'swing'),
  ...says({ ...who, id: plain }, 'art'),
  ...says({ ...who, x2: where, y2: where, caught: yes }, 'cast'),
  ...says({ ...at, n: much, big: yes, id }, 'hit'),
  ...says({ ...who, n: much }, 'ouch'),
  ...says(who, 'parry', 'evade', 'slip', 'wound', 'grand', 'dodge', 'heal', 'special', 'down', 'revived', 'levelup', 'shoot', 'use', 'freed', 'pinned', 'hop', 'land'),
  ...says({ ...at, id: maybe(id) }, 'poof'),
  ...says(at, 'launch', 'splat', 'slam', 'bonk', 'roar', 'pins', 'snare', 'break', 'whoosh', 'clank', 'boom', 'snap', 'pop', 'lever', 'chest', 'reveal', 'boing', 'lit', 'honk', 'solved'),
  ...says({ ...who, n: int(1, 1e9) }, 'pickup'),
  ...says({ who: id, what: one('weapon', 'charm', 'item', 'wax'), id: gear, n: much }, 'loot'),
  ...says({ who: id, npc: key(NAMES) }, 'talk'),
  ...says({ ...who, id: key(CURIOS), first: yes }, 'curio'),
  ...says({ ...at, n: num(0, 1000) }, 'chime'),
  ...says({ ...at, index: int(0, 15), buttons: int(0, 100000), swift: yes }, 'snag'),
  ...says({ ...at, ally: key(ALLIES) }, 'rescue'),
  ...says({ who: id }, 'rest'),
  ...says({ id: text(40) }, 'line'),
  ...says({ boss }, 'fight', 'victory'),
  ...says({ how: one('out', 'home', 'lost') }, 'voyage'),
  ...says({}, 'zone', 'wipe'),
]);
const event: Check<GameEvent> = (v) => {
  const e = key<GameEvent['e']>(EVENTS)((v as { e?: unknown } | null)?.e);
  const got = { e, ...shape({ ...EVENTS[e]!, own: maybe(id), seq: maybe(int(-Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER)) })(v) } as GameEvent;
  if (got.e === 'loot' && !Object.hasOwn(LOOT[got.what], got.id)) return no();
  // The words may be from a pack that is only half here. Silence is fine.
  if (got.e === 'line' && !Object.hasOwn(LINES, got.id)) return { e: 'line', id: '' };
  return got;
};

const zone: Check<string> = (v) => (typeof v === 'string' && v.length < 24 && zoneById(v) ? v : no());
const picture = shape<Snapshot>({
  snags: list(shape<Snapshot['snags'][number]>({ mask: int(0, 65535), wave: int(0, 8), foes: list(id, 12), left: int(0, 3600) }), 16),
  tick: id, zone, players: list(player, MAX_PLAYERS), enemies: list(enemy, 300), projectiles: list(shot, 500), rings: list(ring, 60), hazards: list(hazard, 300), rites: list(rite, 12), graves: list(grave, 8),
  wind: shape<{ x: number; y: number }>({ x: much, y: much }), fight: one('none', 'active'), arena: either(boss, one('')), puzzles: list(list(num(-1e4, 1e6), 40), 20), open: int(-(2 ** 31), 2 ** 31),
  scene: orNull(shape<NonNullable<Snapshot['scene']>>({ id: key(SCENES), t: num(0, 1e6), votes: list(id, 8) })), wipe: ticks, events: list(event, 600), threats: list(threat, 1500),
});
const snap: Check<Snapshot> = (v) => {
  const s = picture(v);
  const z = zoneById(s.zone)!;
  if (s.snags.length !== (z.snags?.length ?? 0) || s.snags.some((a, i) =>
    a.wave > z.snags![i]!.waves.length || a.mask >= 1 << z.snags![i]!.points.length)) return no();
  // The puzzles have to be this place's puzzles, and the fight has to have a ring to be in.
  if (s.puzzles.length !== (z.puzzles?.length ?? 0) || (s.fight === 'active' && !z.arenas.some((a) => a.id === s.arena))) return no();
  return s;
};

const bag = shape<Bag>({
  weapons: tally(weapon, int(0, MAX_WEAPON)), weapon, charms: list(charm, 400), worn: list(charm, 8), items: tally(key<Exclude<Player['item'], ''>>(ITEMS), int(0, MAX_ITEM)), item, wax: int(0, 1e6),
});
const story = shape<Campaign>({
  flags: (v) => list(text(40), 600)(v).filter((f) => isPassing(f) || isFlag(f)), loop: int(0, 1e4), difficulty: one(...TIERS), lamp: (v) => (LAMPS.some((l) => l.id === v) ? (v as string) : no()),
});
const MESSAGES: { [T in ServerMsg['t']]: Check<Omit<Extract<ServerMsg, { t: T }>, 't'>> } = {
  welcome: shape({ room: (v) => cleanCode(v), pids: list(id, MAX_PLAYERS) }),
  added: shape({ pid: id }),
  snap: shape({ s: snap }),
  news: shape({ tick: id, events: list(event, 600) }),
  bag: shape({ pid: id, bag }),
  story: shape({ campaign: story }),
  pong: shape({ c: num(0, Number.MAX_SAFE_INTEGER) }),
  error: shape({ msg: (v) => text(4000)(v).slice(0, 160) }),
  bye: shape({ msg: (v) => text(4000)(v).slice(0, 160) }),
};

/** What a host said, or null if any of it could not have come from the game. */
export function parseServerMsg(raw: string): ServerMsg | null {
  try {
    const m = JSON.parse(raw) as { t?: unknown };
    const t = key<ServerMsg['t']>(MESSAGES)(m?.t);
    return { t, ...MESSAGES[t](m) } as ServerMsg;
  } catch (e) {
    if (e instanceof Nonsense || e instanceof SyntaxError || e instanceof TypeError) return null;
    throw e;
  }
}
