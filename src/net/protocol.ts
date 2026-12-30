import {
  CHARM_IDS, CHARM_SLOTS, HERO_IDS, ITEM_IDS, MAX_ITEM, MAX_STAT, MAX_WEAPON, SHOP, STATS, TIERS, TRIM_IDS, WEAPON_IDS, newBag, type Bag,
} from '../sim/data.ts';
import { clamp } from '../sim/math.ts';
import {
  ALL_BUTTONS, type Act, type Campaign, type Enemy, type GameEvent, type Player, type PlayerInput, type Profile, type Stats, type Threat, type World,
} from '../sim/types.ts';
import { PACKS } from '../sim/packs.ts';
import { isPassing } from '../sim/voyage.ts';
import { LAMPS, START } from '../sim/zone.ts';

/** Bump whenever message shapes or sim behaviour change: mismatched clients are turned away. */
export const PROTOCOL = 17;

/** No vowels: codes stay pronounceable-ish and never spell anything. Five of them is three million rooms to guess at. */
export const CODE_LETTERS = 'BCDFGHJKLMNPQRSTVWXZ';
export const CODE_LENGTH = 5;
export const cleanCode = (v: unknown): string => (typeof v === 'string' ? v.toUpperCase().replace(/[^A-Z]/g, '').slice(0, CODE_LENGTH) : '');

export type EnemyView = Omit<Enemy, 'mem'>;

export type Snapshot = Pick<World, 'tick' | 'zone' | 'projectiles' | 'rings' | 'hazards' | 'rites' | 'graves' | 'wind' | 'fight' | 'arena' | 'puzzles' | 'snags' | 'open' | 'scene' | 'wipe'> & {
  players: Player[];
  enemies: EnemyView[];
  /** Events since the previous snapshot. */
  events: GameEvent[];
  /** What has just been dangerous, for those who are far away: see sim/threats.ts. */
  threats: Threat[];
};

export type ClientMsg =
  /** `mods` names the exact set of packs the page loaded from this server: see sim/packs.ts. */
  | { t: 'hello'; v: number; mods: string; room: string; players: Profile[]; campaign: Campaign }
  | { t: 'add'; profile: Profile }
  | { t: 'drop'; pid: number }
  /** `was` is the few before it again, in case they were lost on the way. */
  | { t: 'in'; pid: number; i: PlayerInput; was?: PlayerInput[] }
  | { t: 'act'; pid: number; act: Act }
  | { t: 'ping'; c: number };

export type ServerMsg =
  | { t: 'welcome'; room: string; pids: number[] }
  | { t: 'added'; pid: number }
  | { t: 'snap'; s: Snapshot }
  /** What happened at a tick, if it has to be heard of. Snapshots can be lost. */
  | { t: 'news'; tick: number; events: GameEvent[] }
  /** Sent only when they change. */
  | { t: 'bag'; pid: number; bag: Bag }
  | { t: 'story'; campaign: Campaign }
  | { t: 'pong'; c: number }
  /** Something could not be done. Before a welcome, that is the end of it. */
  | { t: 'error'; msg: string }
  /** The room is shut, or you are being shown out. */
  | { t: 'bye'; msg: string };

// Everything below treats its argument as hostile: it came over a socket.

const num = (v: unknown, lo: number, hi: number) =>
  typeof v === 'number' && Number.isFinite(v) ? clamp(v, lo, hi) : 0;
const int = (v: unknown, lo: number, hi: number) => Math.floor(num(v, lo, hi));
const obj = (v: unknown): Record<string, unknown> =>
  v && typeof v === 'object' ? (v as Record<string, unknown>) : {};
const pick = <T extends string>(ids: readonly T[], v: unknown): T | undefined => ids.find((id) => id === v);
const picks = <T extends string>(ids: readonly T[], v: unknown): T[] => (Array.isArray(v) ? ids.filter((id) => v.includes(id)) : []);

export function cleanBag(raw: unknown, hero: Profile['hero']): Bag {
  const b = obj(raw);
  const fresh = newBag(hero);
  if (!b.weapons) return fresh;
  const [w, i] = [obj(b.weapons), obj(b.items)];
  const weapons: Bag['weapons'] = { ...fresh.weapons };
  for (const id of WEAPON_IDS) if (Object.hasOwn(w, id)) weapons[id] = int(w[id], 0, MAX_WEAPON);
  const items: Bag['items'] = {};
  for (const id of ITEM_IDS) if (Object.hasOwn(i, id)) items[id] = int(i[id], 0, MAX_ITEM);
  const charms = picks(CHARM_IDS, b.charms);
  const weapon = pick(WEAPON_IDS, b.weapon);
  return {
    weapons, items, charms, wax: int(b.wax, 0, 999),
    weapon: weapon && weapons[weapon] !== undefined ? weapon : fresh.weapon,
    worn: picks(charms, b.worn).slice(0, CHARM_SLOTS),
    item: pick(ITEM_IDS, b.item) ?? '',
  };
}

export function cleanProfile(raw: unknown): Profile {
  const p = obj(raw);
  const s = obj(p.stats);
  const stats = Object.fromEntries(STATS.map((k) => [k, int(s[k], 0, MAX_STAT)])) as Stats;
  const name = typeof p.name === 'string' ? p.name.replace(/[^\p{L}\p{N} _'.-]/gu, '').trim().slice(0, 14) : '';
  const hero = pick(HERO_IDS, p.hero) ?? 'bobbin';
  return { name: name || 'Loose End', hero, stats, buttons: int(p.buttons, 0, 9_999_999), bag: cleanBag(p.bag, hero) };
}

export function cleanCampaign(raw: unknown): Campaign {
  const c = obj(raw);
  const flags = Array.isArray(c.flags) ? c.flags.filter((f): f is string => typeof f === 'string' && /^[a-z]{2,8}(:[a-z0-9]{1,14})?$/.test(f) && !isPassing(f)) : [];
  return {
    // A pack this machine does not have cannot be switched on.
    flags: [...new Set(flags)].filter((f) => !f.startsWith('pack:') || PACKS.some((p) => f === `pack:${p.id}`)).slice(0, 400),
    loop: int(c.loop, 0, 99),
    difficulty: pick(TIERS, c.difficulty) ?? 'snug',
    lamp: LAMPS.find((l) => l.id === c.lamp)?.id ?? START,
  };
}

export function cleanInput(raw: unknown): PlayerInput {
  const i = obj(raw);
  return {
    seq: int(i.seq, 0, Number.MAX_SAFE_INTEGER),
    mx: num(i.mx, -1, 1),
    my: num(i.my, -1, 1),
    ax: num(i.ax, -1, 1),
    ay: num(i.ay, -1, 1),
    buttons: num(i.buttons, 0, ALL_BUTTONS) & ALL_BUTTONS,
    ...(i.seen ? { seen: int(i.seen, 0, Number.MAX_SAFE_INTEGER) } : {}),
  };
}

// Looked up each time, because packs add to these lists.
const ACT_IDS: Record<Act['a'], () => readonly string[]> = {
  level: () => STATS, wield: () => WEAPON_IDS, wear: () => CHARM_IDS, item: () => ITEM_IDS, sharpen: () => WEAPON_IDS,
  buy: () => SHOP.map((s) => s.id), travel: () => LAMPS.map((l) => l.id), tier: () => TIERS, trim: () => TRIM_IDS,
};
export function cleanAct(raw: unknown): Act | null {
  const a = obj(raw);
  const kind = pick(Object.keys(ACT_IDS) as Act['a'][], a.a);
  const id = kind && pick(ACT_IDS[kind](), a.id);
  return id ? ({ a: kind, id } as Act) : null;
}

export function parseClientMsg(raw: string): ClientMsg | null {
  let m: Record<string, unknown>;
  try {
    m = obj(JSON.parse(raw));
  } catch {
    return null;
  }
  switch (m.t) {
    case 'hello':
      return {
        t: 'hello',
        v: num(m.v, 0, 1e6),
        mods: typeof m.mods === 'string' ? m.mods.slice(0, 40) : '',
        room: cleanCode(m.room),
        players: Array.isArray(m.players) ? m.players.slice(0, 4).map(cleanProfile) : [],
        campaign: cleanCampaign(m.campaign),
      };
    case 'add':
      return { t: 'add', profile: cleanProfile(m.profile) };
    case 'drop':
      return { t: 'drop', pid: num(m.pid, 0, 1e9) };
    case 'in':
      return { t: 'in', pid: num(m.pid, 0, 1e9), i: cleanInput(m.i), ...(Array.isArray(m.was) ? { was: m.was.slice(0, 3).map(cleanInput) } : {}) };
    case 'act': {
      const act = cleanAct(m.act);
      return act && { t: 'act', pid: num(m.pid, 0, 1e9), act };
    }
    case 'ping':
      return { t: 'ping', c: num(m.c, 0, Number.MAX_SAFE_INTEGER) };
    default:
      return null;
  }
}
