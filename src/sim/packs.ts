import {
  CHARMS, CHARM_IDS, ITEM_IDS, MOVESETS, PERKS, SCALES, SHOP, WEAPONS, WEAPON_IDS,
  type CharmDef, type CharmId, type Mods, type WeaponDef, type WeaponId,
} from './items.ts';
import type { BossDef } from './enemies/bosses/boss.ts';
import { blasts, burst, charge, fan, gale, grab, hose, leap, rings, rite, seams, spiral, stitches, summon, sweep, thrust, whirl, type Move } from './enemies/bosses/moves.ts';
import { BOSSES } from './enemies/bosses/index.ts';
import { MOBS } from './enemies/mobs/index.ts';
import type { Mob } from './enemies/mobs/mob.ts';
import { dist } from './math.ts';
import type { Puzzle } from './puzzles.ts';
import { CURIOS, LINES, NAMES, RIDDLES, type Line } from './story.ts';
import type { BossKind, MobKind, ShotKind } from './types.ts';
import type { Shape } from './shape.ts';
import { SPILLS, TRAP_WARN, zipAt, type SpillKind, type Trap } from './terrain.ts';
import { ZONES, addZone, confine, openMask, type Floor, type Loot, type Theme, type Zone, type ZonePlan } from './zone.ts';

/**
 * Expansions and mods. A pack is one JSON file of places, bosses, regulars, charms, weapons and curios,
 * built from parts the game already has, with its own pictures and sounds if it likes. It cannot run
 * code. mods/README.md documents the file.
 *
 * Installing a pack adds it to the same tables the game itself uses. Whether a party can get to any
 * of it depends on the flag `pack:<id>`, which travels with the campaign like every other flag.
 */
export interface PackInfo {
  id: string;
  name: string;
  version: string;
  by: string;
  says: string;
  kind: 'expansion' | 'mod';
  /** house: from the server's mods folder, so it works online. yours: added in this browser. */
  from: 'house' | 'yours';
  /** The ids of the gear it brought. */
  gear: string[];
  adds: { places: number; bosses: number; mobs: number; charms: number; weapons: number; curios: number; sounds: number };
}
export const PACKS: PackInfo[] = [];

interface Door { in: string; exit: Zone['exits'][number] }
export interface Pack {
  info: Omit<PackInfo, 'from' | 'gear'>;
  charms: Record<string, CharmDef>;
  weapons: Record<string, WeaponDef>;
  bosses: Record<string, BossDef>;
  mobs: Record<string, Mob>;
  /** Data URIs by name. The game looks a picture up as `<pack>/<name>`: see client/art/pictures.ts. */
  pictures: Record<string, string>;
  sounds: Record<string, string>;
  /** Which sound is the recording of which line. */
  voices: Record<string, string>;
  zones: ZonePlan[];
  doors: Door[];
  shop: typeof SHOP;
  words: { lines: Record<string, Line>; curios: Record<string, { name: string; text: string }>; riddles: Record<string, string> };
}

const THEMES: Theme[] = ['box', 'drawer', 'laundry', 'pantry', 'attic', 'machine', 'jar', 'floor', 'musicbox', 'sill', 'quilt', 'globe', 'spice', 'reef', 'jungle', 'moon'];
const SONGS = [...THEMES, 'mini', 'secret', 'baron', 'mangle', 'kettle', 'jack', 'stitcher', 'mothking', 'prima', 'vane'];
const SHOTS: ShotKind[] = ['pin', 'needle', 'button', 'bubble', 'lid', 'ball', 'card', 'shot', 'dust', 'spark', 'bomb', 'note', 'feather', 'snow', 'ice', 'seed', 'ink', 'star', 'egg', 'drop'];
export const SCENERY = ['spool', 'button', 'cushion', 'soap', 'basket', 'tin', 'bottle', 'cup', 'blocks', 'drum', 'gear', 'spring', 'candle', 'hat',
  'stack', 'reel', 'pin', 'bead', 'linen', 'bigpeg', 'jamjar', 'cheese', 'saucepan', 'house', 'tower', 'tree', 'book', 'trunkcase', 'piston', 'bobbin', 'oildrum', 'matchbox', 'nail', 'mushroom', 'cocoon', 'wool',
  'crumb', 'post', 'chime', 'key', 'jewelbox', 'fir', 'snowball', 'chimney', 'frostpot'];
/** What a floor can be made of. The drawings are SKINS in client/art/looks/materials.ts. */
export const STUFFS = ['felt', 'buttons', 'tape', 'ribbon', 'cork', 'beads', 'thread', 'velvet', 'stripes', 'gingham', 'floral', 'towel', 'knit', 'dots', 'duckboard', 'paper', 'lace', 'bread', 'comb', 'hob', 'grill', 'ruler', 'town',
  'board', 'patchwork', 'books', 'parlour', 'hill', 'steel', 'hazard', 'grate', 'oily', 'rubber', 'damp', 'web', 'wool', 'nest', 'dust', 'string', 'beam', 'satin', 'enamel', 'brass', 'snow', 'slate', 'ice'];
/** What each kind of puzzle part looks like. */
const PARTS: Record<Puzzle['kind'], string> = { order: 'bell', flip: 'tap', turn: 'letter', step: 'treadle', lure: 'pan', echo: 'tine', path: 'arrow', whack: 'pot' };
const validId = (id: string) => /^[a-z][a-z0-9]{1,13}$/.test(id) && !Object.hasOwn(Object.prototype, id);
const ID_RULE = 'ids are 2 to 14 small letters and digits, starting with a letter, and cannot be reserved names';
/** What a picture or a sound may be, and how many characters of it. No SVG: that can carry scripts. */
export const MEDIA = {
  pictures: { is: /^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/, most: 400_000, many: 24, says: 'a PNG, WebP or JPEG picture as a base64 data: address' },
  sounds: { is: /^data:audio\/(ogg|mpeg|wav|mp4|webm);base64,[A-Za-z0-9+/]+={0,2}$/, most: 1_400_000, many: 24, says: 'an MP3, Ogg, WAV or M4A sound as a base64 data: address' },
} as const;
/** How far from the middle anything may be. The game's own places come to about 7500. */
const FAR = 12_000;
/** Floors that open are counted on the bits of one number. */
const DOORS = 30;

type Raw = Record<string, unknown>;
type Range = readonly [lo: number, hi: number];
const isObj = (v: unknown): v is Raw => !!v && typeof v === 'object' && !Array.isArray(v);

/** Reads fields out of untrusted JSON and notes down everything wrong with them. */
class Reader {
  readonly problems: string[] = [];
  bad(at: string, what: string): void {
    if (this.problems.length < 40) this.problems.push(`${at}: ${what}`);
  }
  obj(v: unknown, at: string): Raw {
    if (isObj(v)) return v;
    this.bad(at, 'should be an object');
    return {};
  }
  list(v: unknown, at: string, most = 80): unknown[] {
    if (v === undefined) return [];
    if (Array.isArray(v) && v.length <= most) return v;
    this.bad(at, `should be a list of at most ${most}`);
    return [];
  }
  entries(v: unknown, at: string): [string, Raw][] {
    if (v === undefined) return [];
    const out: [string, Raw][] = [];
    for (const [id, o] of Object.entries(this.obj(v, at)).slice(0, 60)) {
      if (!validId(id)) this.bad(`${at}.${id}`, ID_RULE);
      else out.push([id, this.obj(o, `${at}.${id}`)]);
    }
    return out;
  }
  id(o: Raw, at: string): string {
    const id = this.text(o, 'id', at, 14);
    if (validId(id)) return id;
    this.bad(`${at}.id`, ID_RULE);
    return '';
  }
  num(o: Raw, key: string, at: string, [lo, hi]: Range, otherwise?: number): number {
    const v = o[key];
    if (v === undefined && otherwise !== undefined) return otherwise;
    if (typeof v === 'number' && v >= lo && v <= hi) return v;
    this.bad(`${at}.${key}`, `should be a number from ${lo} to ${hi}`);
    return lo;
  }
  text(o: Raw, key: string, at: string, most: number, otherwise?: string): string {
    const v = o[key];
    if (v === undefined && otherwise !== undefined) return otherwise;
    if (typeof v === 'string' && v.trim() && v.length <= most) return v.trim();
    this.bad(`${at}.${key}`, `should be 1 to ${most} characters of text`);
    return '';
  }
  pick<T extends string>(o: Raw, key: string, at: string, ids: readonly T[], otherwise?: T): T {
    const v = o[key];
    if (v === undefined && otherwise !== undefined) return otherwise;
    const hit = ids.find((id) => id === v);
    if (hit !== undefined) return hit;
    this.bad(`${at}.${key}`, `should be one of ${ids.slice(0, 24).join(', ')}`);
    return ids[0]!;
  }
  flags(o: Raw, key: string, at: string): string[] {
    return this.list(o[key], `${at}.${key}`, 12).filter((f): f is string => {
      const ok = typeof f === 'string' && /^[a-z]{2,8}(:[a-z0-9]{1,14})?$/.test(f);
      if (!ok) this.bad(`${at}.${key}`, 'should list flags such as "boss:baron"');
      return ok;
    });
  }
  spot(v: unknown, at: string): { x: number; y: number } {
    if (Array.isArray(v) && v.length === 2 && v.every((n) => Number.isFinite(n) && Math.abs(n) < FAR)) return { x: v[0], y: v[1] };
    this.bad(at, 'should be [x, y]');
    return { x: 0, y: 0 };
  }
}

// ---------------------------------------------------------------- boss moves: the kit in boss.ts, by name

const SHOT_TUNE: Record<string, Range> = { damage: [1, 90], radius: [6, 60], life: [20, 600], bounce: [0, 8], home: [0, 0.05] };
const TUNE: Record<string, Range> = { windup: [14, 200], recover: [10, 300], min: [0, 2000], max: [60, 2000], weight: [0, 20], phase: [1, 3], cooldown: [0, 3000], turn: [0, 0.3] };
const DAMAGE: Range = [1, 90];
interface Kit {
  need: Record<string, Range>;
  may?: Record<string, Range>;
  flags?: string[];
  words?: Record<string, readonly string[] | (() => string[])>;
  build: (a: any, tune: any) => Move;
}
/** Every move a pack can use, what it must be given, and what it may be given. */
export const KITS: Record<string, Kit> = {
  sweep: { need: { range: [60, 600], half: [0.1, Math.PI], damage: DAMAGE }, flags: ['pink'], build: (a, t) => sweep(a.range, a.half, a.damage, t) },
  thrust: { need: { range: [60, 800], damage: DAMAGE }, may: { dash: [0, 20], width: [0.05, 0.6] }, flags: ['pink', 'pin'], build: (a, t) => thrust(a.range, a.damage, t) },
  fan: { need: { count: [1, 16], spread: [0, 1], speed: [60, 900] }, may: { volleys: [1, 6], gap: [6, 60], odd: [0, 3], ...SHOT_TUNE }, words: { shot: SHOTS }, build: (a, t) => fan(a.shot, a.count, a.spread, a.speed, t) },
  burst: { need: { count: [3, 30], waves: [1, 6], speed: [60, 900] }, may: { gap: [6, 60], ...SHOT_TUNE }, words: { shot: SHOTS }, build: (a, t) => burst(a.shot, a.count, a.waves, a.speed, t) },
  spiral: { need: { arms: [1, 6], ticks: [20, 300], speed: [60, 900] }, may: { gap: [4, 60], twist: [-1, 1], damage: DAMAGE, radius: [6, 60], life: [20, 600] }, words: { shot: SHOTS }, build: (a, t) => spiral(a.shot, a.arms, a.ticks, a.speed, t) },
  leap: { need: { radius: [60, 300], damage: DAMAGE }, may: { rings: [0, 4], ring: DAMAGE }, flags: ['under'], build: (a, t) => leap(a.radius, a.damage, t) },
  charge: { need: { speed: [200, 1200], damage: DAMAGE }, flags: ['bonk'], words: { trail: ['', 'fire', 'puddle'] }, build: (a, t) => charge(a.speed, a.damage, { ...t, ...(a.trail ? { trail: a.trail } : {}) }) },
  rings: { need: { count: [1, 5], damage: DAMAGE, gap: [10, 90] }, build: (a, t) => rings(a.count, a.damage, a.gap, t) },
  blasts: { need: { count: [1, 16], radius: [40, 260], damage: DAMAGE }, may: { delay: [30, 200], waves: [1, 5], life: [6, 900] }, words: { floor: ['blast', 'fire', 'puddle'] }, build: (a, t) => blasts(a.count, a.radius, a.damage, { ...t, kind: a.floor }) },
  seams: { need: { count: [1, 10], width: [10, 120], damage: DAMAGE }, may: { gap: [6, 60] }, flags: ['parallel'], build: (a, t) => seams(a.count, a.width, a.damage, t) },
  stitches: { need: { count: [2, 16], radius: [30, 140], damage: DAMAGE }, may: { lanes: [1, 5] }, build: (a, t) => stitches(a.count, a.radius, a.damage, t) },
  hose: { need: { range: [100, 600], half: [0.1, 0.8], damage: DAMAGE, ticks: [20, 240] }, build: (a, t) => hose(a.range, a.half, a.damage, a.ticks, t) },
  whirl: { need: { speed: [60, 500], damage: DAMAGE, ticks: [20, 300] }, build: (a, t) => whirl(a.speed, a.damage, a.ticks, t) },
  gale: { need: { force: [20, 260], damage: DAMAGE, ticks: [30, 300] }, flags: ['pull'], words: { shot: SHOTS }, build: (a, t) => gale(a.force, a.damage, a.ticks, { ...t, kind: a.shot }) },
  grab: { need: { speed: [200, 1000], damage: DAMAGE }, build: (a, t) => grab(a.speed, a.damage, t) },
  summon: { need: { count: [1, 4] }, words: { mob: () => Object.keys(MOBS) }, build: (a, t) => summon(a.mob, a.count, t) },
  rite: { need: { damage: [1, 120], life: [120, 600] }, words: { rite: ['soak', 'pads', 'tether'] }, build: (a, t) => rite(a.rite, a.damage, a.life, t) },
};

function readMove(r: Reader, o: Raw, at: string, mobs: string[]): Move {
  const name = r.pick(o, 'kit', at, Object.keys(KITS));
  const kit = KITS[name]!;
  const [args, tune]: [Raw, Raw] = [{}, {}];
  for (const [k, range] of Object.entries(kit.need)) args[k] = r.num(o, k, at, range);
  for (const [k, list] of Object.entries(kit.words ?? {})) {
    const words = k === 'mob' ? mobs : typeof list === 'function' ? list() : list;
    args[k] = r.pick(o, k, at, words, words[0] === '' || k === 'floor' ? words[0] : undefined);
  }
  for (const [k, range] of Object.entries({ ...TUNE, ...kit.may })) if (o[k] !== undefined) tune[k === 'radius' ? 'r' : k] = r.num(o, k, at, range);
  for (const k of kit.flags ?? []) if (typeof o[k] === 'boolean') tune[k] = o[k];
  if (o.chain !== undefined) {
    const c = r.obj(o.chain, `${at}.chain`);
    tune.chain = { to: r.text(c, 'to', `${at}.chain`, 14), phase: r.num(c, 'phase', `${at}.chain`, [1, 3], 1), odds: r.num(c, 'odds', `${at}.chain`, [0, 0.9]) };
  }
  const known = ['kit', 'chain', ...Object.keys(kit.need), ...Object.keys(kit.words ?? {}), ...Object.keys(TUNE), ...Object.keys(kit.may ?? {}), ...(kit.flags ?? [])];
  for (const k of Object.keys(o)) if (!known.includes(k)) r.bad(`${at}.${k}`, `"${name}" has no such setting. It takes ${known.slice(2).join(', ')}`);
  return kit.build(args, tune);
}

// ---------------------------------------------------------------- the rest of the file

const MOD_KEYS: (keyof Mods)[] = [
  'hp', 'stamina', 'speed', 'regen', 'dodgeCost', 'iframes', 'parryTo', 'heal', 'flasks', 'specialCost', 'power', 'armor', 'poise', 'thread', 'revive', 'greed', 'luck',
  'desperate', 'proud', 'leech', 'riposte', 'trail', 'thorns', 'echo', 'feast', 'slip', 'reply', 'juggle', 'wind', 'verve',
];
/** Charms that would break the sums rather than bend them are turned down. */
const MOD_RANGE: Partial<Record<keyof Mods, Range>> = {
  hp: [-60, 120], stamina: [-50, 100], iframes: [-6, 10], parryTo: [-5, 12], heal: [-30, 60], flasks: [-2, 3], specialCost: [-30, 50], armor: [-0.5, 0.4], desperate: [0, 1.5], proud: [0, 1], leech: [0, 6], riposte: [0, 120],
  trail: [0, 30], thorns: [0, 40], echo: [0, 0.6], feast: [0, 0.15], slip: [0, 40],
};

function readLoot(r: Reader, v: unknown, at: string, has: { charms: string[]; weapons: string[] }): Loot {
  const o = r.obj(v, at);
  const out: Loot = {};
  if (o.weapon !== undefined) out.weapon = r.pick(o, 'weapon', at, has.weapons) as WeaponId;
  if (o.charm !== undefined) out.charm = r.pick(o, 'charm', at, has.charms) as CharmId;
  if (o.item !== undefined) Object.assign(out, { item: r.pick(o, 'item', at, ITEM_IDS), n: r.num(o, 'n', at, [1, 9], 1) });
  if (o.wax !== undefined) out.wax = r.num(o, 'wax', at, [0, 20]);
  if (o.buttons !== undefined) out.buttons = r.num(o, 'buttons', at, [0, 5000]);
  return out;
}

function readExit(r: Reader, o: Raw, at: string): Zone['exits'][number] {
  const needs = r.flags(o, 'needs', at);
  return {
    ...r.spot(o.at, `${at}.at`), to: r.text(o, 'to', at, 14), label: r.text(o, 'label', at, 60),
    ...(o.lamp === undefined ? {} : { lamp: r.text(o, 'lamp', at, 14) }),
    ...(needs.length ? { needs, locked: r.text(o, 'locked', at, 90, 'Shut.') } : {}),
  };
}

/** Check a file against everything already installed. A pack with any problem at all is not usable. */
export function readPack(raw: unknown): { pack: Pack; problems: string[] } {
  const r = new Reader();
  const f = r.obj(raw, 'file');
  if (f.silk !== 1) r.bad('silk', 'should be 1, the version of this file format');
  const id = r.id(f, 'file');
  if (PACKS.some((p) => p.id === id)) r.bad('id', `a pack called "${id}" is already here`);
  const taken = (table: object, key: string, at: string) => void (Object.hasOwn(table, key) && r.bad(at, `"${key}" is already taken`));
  const words: Pack['words'] = { lines: {}, curios: {}, riddles: {} };

  const media = (key: keyof typeof MEDIA) => {
    const rule = MEDIA[key];
    const all = f[key] === undefined ? [] : Object.entries(r.obj(f[key], key));
    if (all.length > rule.many) r.bad(key, `should have at most ${rule.many} entries`);
    return Object.fromEntries(all.slice(0, rule.many).flatMap(([k, v]) => {
      if (!validId(k)) r.bad(`${key}.${k}`, ID_RULE);
      else if (typeof v === 'string' && v.length > rule.most) r.bad(`${key}.${k}`, `is too big. Keep it under ${Math.floor((rule.most * 3) / 4 / 1000)} KB`);
      else if (typeof v !== 'string' || !rule.is.test(v)) r.bad(`${key}.${k}`, `should be ${rule.says}`);
      else return [[k, v] as const];
      return [];
    }));
  };
  const [pictures, sounds] = [media('pictures'), media('sounds')];
  const voices: Pack['voices'] = {};
  /** The game's name for one of this pack's own pictures. */
  const picture = (o: Raw, at: string) => (o.picture === undefined ? undefined : `${id}/${r.pick(o, 'picture', at, Object.keys(pictures).length ? Object.keys(pictures) : [''])}`);
  const looksOr = (o: Raw, at: string, otherwise: () => string) => {
    const own = picture(o, at);
    return own === undefined ? otherwise() : `pic:${own}`;
  };
  /** One of the game's songs, or one of the pack's own sounds. */
  const song = (o: Raw, at: string, otherwise?: string) => {
    if (o.song === undefined) return otherwise;
    const s = r.pick(o, 'song', at, [...SONGS, ...Object.keys(sounds)]);
    return Object.hasOwn(sounds, s) ? `${id}/${s}` : s;
  };

  const charms: Pack['charms'] = {};
  for (const [k, o] of r.entries(f.charms, 'charms')) {
    const at = `charms.${k}`;
    taken(CHARMS, k, at);
    const mod: Partial<Mods> = {};
    const m = r.obj(o.mod, `${at}.mod`);
    for (const key of Object.keys(m)) {
      if (!MOD_KEYS.includes(key as keyof Mods)) r.bad(`${at}.mod.${key}`, `should be one of ${MOD_KEYS.join(', ')}`);
      else mod[key as keyof Mods] = r.num(m, key, `${at}.mod`, SCALES.includes(key as keyof Mods) ? [0.5, 2] : MOD_RANGE[key as keyof Mods]!);
    }
    charms[k] = { name: r.text(o, 'name', at, 28), says: r.text(o, 'says', at, 90), mod, looks: looksOr(o, at, () => r.pick(o, 'looks', at, CHARM_IDS, 'spare')) };
  }
  const weapons: Pack['weapons'] = {};
  for (const [k, o] of r.entries(f.weapons, 'weapons')) {
    const at = `weapons.${k}`;
    taken(WEAPONS, k, at);
    const type = r.pick(o, 'type', at, Object.keys(MOVESETS) as WeaponDef['type'][]);
    const looks = looksOr(o, at, () => r.pick(o, 'looks', at, WEAPON_IDS.filter((w) => WEAPONS[w].type === type)));
    weapons[k] = { name: r.text(o, 'name', at, 28), type, power: r.num(o, 'power', at, [0.5, 1.6]), perk: r.pick(o, 'perk', at, Object.keys(PERKS) as WeaponDef['perk'][], 'none'), looks };
  }
  const has = { charms: [...CHARM_IDS, ...Object.keys(charms)], weapons: [...WEAPON_IDS, ...Object.keys(weapons)] };

  const mobs: Pack['mobs'] = {};
  for (const [k, o] of r.entries(f.mobs, 'mobs')) {
    const at = `mobs.${k}`;
    taken(MOBS, k, at);
    taken(BOSSES, k, at);
    const acts = r.pick(o, 'acts', at, (Object.keys(MOBS) as MobKind[]).filter((m) => MOBS[m].acts === m && m !== 'dummy'));
    const like = MOBS[acts];
    const art = picture(o, at);
    mobs[k] = like.like({
      id: k as MobKind, name: r.text(o, 'name', at, 28), acts,
      hp: r.num(o, 'hp', at, [5, 600], like.hp), poise: r.num(o, 'poise', at, [5, 200], like.poise), speed: r.num(o, 'speed', at, [40, 420], like.speed), damage: r.num(o, 'damage', at, [1, 60], like.damage),
      sight: r.num(o, 'sight', at, [100, 900], like.sight), windup: r.num(o, 'windup', at, [14, 120], like.windup), recover: r.num(o, 'recover', at, [1, 200], like.recover), buttons: r.num(o, 'buttons', at, [0, 80], like.buttons),
      looks: r.pick(o, 'looks', at, Object.keys(MOBS) as MobKind[], acts), hue: r.num(o, 'hue', at, [0, 360], 0), ...(art ? { art } : {}),
      ...(o.throws === undefined ? {} : { throws: r.pick(o, 'throws', at, SHOTS) }),
    });
  }
  const allMobs = [...Object.keys(MOBS), ...Object.keys(mobs)] as MobKind[];

  const bosses: Pack['bosses'] = {};
  for (const [k, o] of r.entries(f.bosses, 'bosses')) {
    const at = `bosses.${k}`;
    taken(BOSSES, k, at);
    taken(MOBS, k, at);
    taken(mobs, k, at);
    const art = picture(o, at);
    if (o.expressions !== undefined && typeof o.expressions !== 'boolean') r.bad(at + '.expressions', 'should be true or false');
    if (o.expressions === true && !art) r.bad(at + '.expressions', 'needs a picture');
    const moves = Object.fromEntries(r.entries(o.moves, `${at}.moves`).map(([m, v]) => [m, readMove(r, v, `${at}.moves.${m}`, allMobs)]));
    const phases = r.list(o.phases, `${at}.phases`, 2).filter((p): p is number => typeof p === 'number' && p > 0 && p < 1);
    const enter = r.list(o.enter, `${at}.enter`, 2).map(m => typeof m === 'string' ? m : '');
    if (enter.length !== phases.length) r.bad(`${at}.enter`, 'needs one move for each entry in phases');
    for (const m of enter) if (!Object.hasOwn(moves, m)) r.bad(`${at}.enter`, `there is no move called "${m}"`);
    for (const [m, v] of Object.entries(moves)) if (v.chain && !Object.hasOwn(moves, v.chain.to)) r.bad(`${at}.moves.${m}.chain.to`, `there is no move called "${v.chain.to}"`);
    // It needs something to do up close and something to do from across the room, or it will just stand there.
    const first = Object.values(moves).filter((m) => m.weight > 0 && m.phase === 1);
    if (!first.some((m) => m.min <= 120) || !first.some((m) => m.max >= 600)) r.bad(`${at}.moves`, 'phase 1 needs one move that works up close and one that reaches 600 or further');
    bosses[k] = {
      name: r.text(o, 'name', at, 32), title: r.text(o, 'title', at, 48),
      hp: r.num(o, 'hp', at, [100, 8000]), poise: r.num(o, 'poise', at, [30, 400], 100), radius: r.num(o, 'radius', at, [40, 120], 62), speed: r.num(o, 'speed', at, [40, 320], 150),
      power: r.num(o, 'power', at, [0.3, 3], 1), keep: r.num(o, 'keep', at, [80, 500], 150), buttons: r.num(o, 'buttons', at, [0, 3000], 200), wake: 90,
      phases, enter, moves, ...(o.mini === true ? { mini: true as const } : {}),
      looks: r.pick(o, 'looks', at, (Object.keys(BOSSES) as BossKind[]).filter((b) => !BOSSES[b].looks)), hue: r.num(o, 'hue', at, [0, 360], 0), song: song(o, at, 'mini')!,
      ...(art ? { art } : {}), ...(o.whole === true ? { whole: true as const } : {}),
      ...(o.expressions === true ? { expressions: true as const } : {}),
      ...(o.prize === undefined ? {} : { prize: readLoot(r, o.prize, `${at}.prize`, has) }),
    };
    const says = o.says === undefined ? {} : r.obj(o.says, `${at}.says`);
    for (const when of ['intro', 'phase2', 'phase3', 'win', 'end']) {
      if (says[when] === undefined) continue;
      // Either the words, or the words and a recording of them.
      const spoken = isObj(says[when]) ? says[when] : { text: says[when] };
      words.lines[`${k}_${when}`] = { who: k, text: r.text(spoken, 'text', `${at}.says.${when}`, 160) };
      if (spoken.voice !== undefined) voices[`${k}_${when}`] = r.pick(spoken, 'voice', `${at}.says.${when}`, Object.keys(sounds).length ? Object.keys(sounds) : ['']);
    }
  }

  const zones: ZonePlan[] = [];
  const used = new Set<string>();
  const allSpots = (key: 'chests' | 'lamps') => Object.values(ZONES).flatMap((z) => z[key].map((o) => o.id));
  const ids = { chest: new Set(allSpots('chests')), lamp: new Set(allSpots('lamps')), sets: new Set(Object.values(ZONES).flatMap((z) => z.switches.map((s) => s.sets))) };
  const once = (set: Set<string>, key: string, at: string) => {
    if (set.has(key)) r.bad(at, `"${key}" is already taken`);
    set.add(key);
  };
  for (const [k, o] of r.entries(f.zones, 'zones')) {
    const at = `zones.${k}`;
    taken(ZONES, k, at);
    const each = <T>(key: string, fn: (v: Raw, at: string) => T, most?: number): T[] => r.list(o[key], `${at}.${key}`, most).map((v, i) => fn(r.obj(v, `${at}.${key}[${i}]`), `${at}.${key}[${i}]`));
    const need = (v: Raw) => (typeof v.needs === 'string' ? { needs: v.needs } : {});
    const floor = each<Floor>('floor', (v, a) => {
      return { ...readShape(r, v, a), ...need(v), ...(v.skin === undefined ? {} : { skin: r.pick(v, 'skin', a, STUFFS) }) };
    }, 90);
    if (floor.filter((q) => q.needs).length > DOORS) r.bad(`${at}.floor`, `should have at most ${DOORS} that need something`);
    const arenas = each('arenas', (v, a) => {
      const boss = r.text(v, 'boss', a, 14);
      if (!Object.hasOwn(bosses, boss)) r.bad(`${a}.boss`, `there is no boss called "${boss}" in this pack`);
      once(used, boss, `${a}.boss`);
      return { id: boss as BossKind, ...r.spot(v.at, `${a}.at`), r: r.num(v, 'radius', a, [280, 800]), ...need(v) };
    }, 8);
    const z: ZonePlan = {
      id: k, pack: id, name: r.text(o, 'name', at, 40), theme: r.pick(o, 'theme', at, THEMES),
      depth: [r.num(o, 'health', at, [0.5, 6], 1), r.num(o, 'damage', at, [0.5, 4], 1)],
      floor, arenas,
      props: each('props', (v, a) => ({ kind: looksOr(v, a, () => r.pick(v, 'kind', a, SCENERY)), ...r.spot(v.at, `${a}.at`), r: r.num(v, 'radius', a, [30, 220], 58) }), 300),
      lamps: each('lamps', (v, a) => {
        const lamp = r.id(v, a);
        once(ids.lamp, lamp, `${a}.id`);
        return { id: lamp, ...r.spot(v.at, `${a}.at`), ...(v.name === undefined ? {} : { name: r.text(v, 'name', a, 40) }) };
      }, 8),
      mobs: each('mobs', (v, a) => ({ kind: r.pick(v, 'kind', a, allMobs), ...r.spot(v.at, `${a}.at`), ...(v.walk === undefined ? {} : { walk: r.spot(v.walk, `${a}.walk`) }) }), 90),
      trails: r.list(o.trails, `${at}.trails`, 8).map((t, i) => r.list(t, `${at}.trails[${i}]`, 30).map((q, j) => { const s = r.spot(q, `${at}.trails[${i}][${j}]`); return [s.x, s.y] as [number, number]; })),
      switches: each('switches', (v, a) => {
        const kind = r.pick(v, 'kind', a, ['lever', 'crack', 'wick'] as const);
        const sets = `${kind}:${r.id(v, a)}`;
        once(ids.sets, sets, `${a}.id`);
        return { kind, ...r.spot(v.at, `${a}.at`), sets, ...(kind === 'crack' && v.faint === true ? { faint: true as const } : {}) };
      }, 12),
      chests: each('chests', (v, a) => {
        const chest = r.id(v, a);
        once(ids.chest, chest, `${a}.id`);
        const needs = r.flags(v, 'needs', a);
        return { id: chest, ...r.spot(v.at, `${a}.at`), ...(v.guard === true ? { guard: true } : {}), ...(needs.length ? { needs, locked: r.text(v, 'locked', a, 90, 'Shut.') } : {}), loot: readLoot(r, v.loot, `${a}.loot`, has) };
      }, 40),
      exits: each('exits', (v, a) => readExit(r, v, a), 8),
      npcs: [],
      curios: each('curios', (v, a) => {
        const c = r.id(v, a);
        taken(CURIOS, c, `${a}.id`);
        taken(words.curios, c, `${a}.id`);
        words.curios[c] = { name: r.text(v, 'name', a, 40), text: r.text(v, 'text', a, 320) };
        return { id: c, look: looksOr(v, a, () => r.pick(v, 'looks', a, [...SCENERY, ...Object.keys(CURIOS)])), ...r.spot(v.at, `${a}.at`), ...(v.loot === undefined ? {} : { loot: readLoot(r, v.loot, `${a}.loot`, has) }) };
      }, 20),
      puzzles: each('puzzles', (v, a): Puzzle => {
        const p = r.id(v, a);
        taken(RIDDLES, p, `${a}.id`);
        taken(words.riddles, p, `${a}.id`);
        words.riddles[p] = r.text(v, 'riddle', a, 200);
        const kind = r.pick(v, 'kind', a, Object.keys(PARTS) as Puzzle['kind'][]);
        const parts = r.list(v.parts, `${a}.parts`, 12).map((q, i) => r.spot(q, `${a}.parts[${i}]`));
        if (parts.length < (kind === 'lure' ? 1 : 2)) r.bad(`${a}.parts`, 'needs more parts');
        const start = r.list(v.start, `${a}.start`, 8).map(n => typeof n === 'number' ? n : NaN);
        const faces = r.list(v.faces, `${a}.faces`, 8).map(s => typeof s === 'string' ? s : '');
        if (kind === 'turn' && (faces.length !== parts.length || faces.some((q) => !/^[A-Z]{2,6}$/.test(q)))) r.bad(`${a}.faces`, 'needs 2 to 6 capital letters for each part, the right one first');
        if (kind === 'turn' && start.some((n, i) => !Number.isInteger(n) || n < 0 || n >= (faces[i]?.length ?? 0))) r.bad(`${a}.start`, 'should pick a face that each part has');
        if (kind === 'echo' && (start.length < 3 || start.some((n) => !Number.isInteger(n) || n < 0 || n >= parts.length))) r.bad(`${a}.start`, 'should be the tune: 3 to 8 part numbers, counting from 0');
        if (kind === 'flip' && start.some((n) => n !== 0 && n !== 1)) r.bad(`${a}.start`, 'should be a list of 0s and 1s');
        if ((kind === 'turn' || kind === 'flip') && start.length !== parts.length) r.bad(`${a}.start`, 'needs one number for each part');
        else if (kind === 'turn' && start.every((n) => n === 0)) r.bad(`${a}.start`, 'is already the answer');
        else if (kind === 'flip' && (start.every(Boolean) || !flips(start))) r.bad(`${a}.start`, start.every(Boolean) ? 'is already the answer' : 'cannot be solved from there');
        return {
          id: p, kind, look: PARTS[kind], parts, gate: r.spot(v.gate, `${a}.gate`), ...(kind === 'turn' || kind === 'flip' || kind === 'echo' ? { start } : {}), ...(kind === 'turn' ? { faces } : {}),
          ...(kind === 'path' ? { r: 34 } : {}), ...(kind === 'whack' ? { need: r.num(v, 'need', a, [1, 12], 5) } : {}),
          ...(kind === 'step' ? { need: r.num(v, 'need', a, [90, 900], 240), r: 58 } : {}),
          ...(kind === 'lure' ? { need: r.num(v, 'need', a, [1, 8], 3), r: 135, mob: r.pick(v, 'mob', a, allMobs) } : {}),
        };
      }, 4),
      discs: each('discs', (v, a) => ({ ...r.spot(v.at, `${a}.at`), r: r.num(v, 'radius', a, [60, v.inner === undefined ? 800 : 5000]), spin: r.num(v, 'spin', a, [-0.8, 0.8]), ...(v.inner === undefined ? {} : { r0: r.num(v, 'inner', a, [0, 4900]) }) }), 8),
      belts: each('belts', (v, a) => {
        const [x0, y0, x1, y1] = Array.isArray(v.rect) && v.rect.length === 4 && v.rect.every((n) => Number.isFinite(n) && Math.abs(n) < FAR) ? v.rect as number[] : (r.bad(`${a}.rect`, 'should be [left, top, right, bottom]'), [0, 0, 0, 0]);
        const [vx, vy] = Array.isArray(v.push) && v.push.length === 2 && v.push.every((n) => Number.isFinite(n) && Math.abs(n) <= 180) ? v.push as number[] : (r.bad(`${a}.push`, 'should be [right, down], each from -180 to 180'), [0, 0]);
        return { x0: x0!, y0: y0!, x1: x1!, y1: y1!, vx: vx!, vy: vy! };
      }, 8),
      springs: each('springs', (v, a) => {
        const to = r.spot(v.to, `${a}.to`);
        return { ...r.spot(v.at, `${a}.at`), tx: to.x, ty: to.y };
      }, 12),
      ...(o.says === undefined ? {} : { says: r.text(o, 'says', at, 60) }),
      ...(o.dark === undefined ? {} : { dark: r.num(o, 'dark', at, [0, 0.95]) }),
      rides: each('rides', (v, a) => readRide(r, v, a), 16),
      spills: each('spills', (v, a) => ({ kind: r.pick(v, 'kind', a, Object.keys(SPILLS) as SpillKind[]), at: readShape(r, v, a) }), 24),
      blinks: each('blinks', (v, a) => {
        const { x, y } = r.spot(v.at, `${a}.at`);
        const every = r.num(v, 'every', a, [120, 1800]);
        return { at: { kind: 'circle' as const, x, y, r: r.num(v, 'radius', a, [70, 400]) }, every, on: r.num(v, 'on', a, [60, every]), from: r.num(v, 'from', a, [0, 1800], 0) };
      }, 40),
      traps: each('traps', (v, a) => ({
        kind: r.pick(v, 'kind', a, ['press', 'burner', 'steam', 'icicle'] as Trap['kind'][]), ...r.spot(v.at, `${a}.at`),
        r: r.num(v, 'radius', a, [40, 260]), every: whole(r, v, 'every', a, [TRAP_WARN + 122, 3000]), from: whole(r, v, 'from', a, [0, 3000], 0),
      }), 40),
      zips: each('zips', (v, a) => {
        const [from, to] = [r.spot(v.at, `${a}.at`), r.spot(v.to, `${a}.to`)];
        if (dist(from.x, from.y, to.x, to.y) < 300) r.bad(a, 'should go at least 300');
        return { ...from, tx: to.x, ty: to.y };
      }, 12),
      ...(o.gusts === undefined ? {} : { gusts: readGusts(r, r.obj(o.gusts, `${at}.gusts`), `${at}.gusts`) }),
    };
    const tune = song(o, at);
    if (tune) z.song = tune;
    for (const c of [...floor, ...arenas]) if (c.needs && ![...z.switches.map((s) => s.sets), ...z.puzzles!.map((p) => `puzzle:${p.id}`)].includes(c.needs)) r.bad(`${at}.floor`, `nothing here sets "${c.needs}"`);
    if (!z.lamps.length) r.bad(`${at}.lamps`, 'a place needs at least one lamp, where you arrive');
    if (!z.exits.length) r.bad(`${at}.exits`, 'a place needs a way out');
    if (!floor.length) r.bad(`${at}.floor`, 'a place needs a floor');
    else standsOnFloor(r, z, at);
    zones.push(z);
  }

  const doors = r.list(f.doors, 'doors', 8).map((v, i): Door => {
    const o = r.obj(v, `doors[${i}]`);
    return { in: r.pick(o, 'in', `doors[${i}]`, Object.keys(ZONES)), exit: { ...readExit(r, o, `doors[${i}]`), secret: `pack:${id}` } };
  });
  const placeOf = (z: string) => zones.find((q) => q.id === z) ?? (Object.hasOwn(ZONES, z) ? ZONES[z] : undefined);
  for (const e of [...doors.map((d) => d.exit), ...zones.flatMap((z) => z.exits)]) {
    const to = placeOf(e.to);
    if (!to) r.bad('exits', `there is no place called "${e.to}"`);
    else if (e.lamp && !to.lamps.some((l) => l.id === e.lamp)) r.bad('exits', `"${e.to}" has no lamp called "${e.lamp}"`);
  }
  if (zones.length && !doors.length) r.bad('doors', 'nothing leads to the new places. Add a door from one the game already has');

  const shop = r.list(f.shop, 'shop', 20).map((v, i) => {
    const o = r.obj(v, `shop[${i}]`);
    const kind = r.pick(o, 'kind', `shop[${i}]`, ['charm', 'weapon'] as const);
    return { kind, id: r.pick(o, 'id', `shop[${i}]`, Object.keys(kind === 'charm' ? charms : weapons)), price: r.num(o, 'price', `shop[${i}]`, [1, 9999]), after: r.num(o, 'after', `shop[${i}]`, [0, 6], 0), pack: id };
  });

  const adds = { places: zones.length, bosses: Object.keys(bosses).length, mobs: Object.keys(mobs).length, charms: Object.keys(charms).length, weapons: Object.keys(weapons).length, curios: Object.keys(words.curios).length, sounds: Object.keys(sounds).length };
  if (!Object.values(adds).some(Boolean)) r.bad('file', 'adds nothing');
  const info = {
    id, name: r.text(f, 'name', 'file', 40), version: r.text(f, 'version', 'file', 12, '1'), by: r.text(f, 'by', 'file', 40, 'Someone'), says: r.text(f, 'says', 'file', 200),
    kind: r.pick(f, 'kind', 'file', ['mod', 'expansion'] as const, 'mod'), adds,
  };
  return { pack: { info, charms, weapons, bosses, mobs, pictures, sounds, voices, zones, doors, shop, words }, problems: r.problems };
}

/** Whole ticks only: these are compared with the clock, not measured against it. */
function whole(r: Reader, o: Raw, key: string, at: string, range: Range, otherwise?: number): number {
  const n = r.num(o, key, at, range, otherwise);
  if (!Number.isInteger(n)) r.bad(`${at}.${key}`, 'should be a whole number');
  return n;
}

function readShape(r: Reader, v: Raw, a: string): Shape {
  const nums = ([v.rect, v.disc, v.lane, v.ring].find(Array.isArray) ?? []) as number[];
  if (nums.length !== (v.rect || v.ring ? 4 : v.lane ? 5 : 3) || !nums.every((n) => Number.isFinite(n) && Math.abs(n) < FAR)) {
    r.bad(a, `should be {"rect": [left, top, right, bottom]}, {"disc": [x, y, radius]}, {"lane": [x, y, to x, to y, half its width]} or {"ring": [x, y, outer radius, inner radius]}, all within ${FAR} of the middle`);
    return { kind: 'circle', x: 0, y: 0, r: 60 };
  }
  const [p = 0, q = 0, s = 0, t = 0, half = 0] = nums;
  if (v.rect) {
    if (s - p < 100 || t - q < 100) r.bad(a, 'should be at least 100 wide and 100 tall');
    return { kind: 'rect', x0: p, y0: q, x1: s, y1: t };
  }
  if (v.lane) {
    if (half < 60) r.bad(a, 'should be at least 60 either side of the middle');
    return { kind: 'lane', x: p, y: q, x2: s, y2: t, r: half };
  }
  if (v.ring) {
    if (t < 0 || s - t < 120) r.bad(a, 'should be at least 120 from its inner edge to its outer one');
    return { kind: 'ring', x: p, y: q, r: s, r0: t };
  }
  if (s < 60) r.bad(a, 'should be at least 60 in radius');
  return { kind: 'circle', x: p, y: q, r: s };
}

function readRide(r: Reader, v: Raw, a: string): NonNullable<Zone['rides']>[number] {
  const stops = r.list(v.stops, `${a}.stops`, 24).map((q, i) => { const s = r.spot(q, `${a}.stops[${i}]`); return [s.x, s.y] as [number, number]; });
  if (stops.length < 2) r.bad(`${a}.stops`, 'needs at least two');
  if (stops.some(([x, y], i) => { const [p, q] = stops[(i + 1) % stops.length]!; return dist(x, y, p, q) < 100; })) r.bad(`${a}.stops`, 'should be at least 100 apart');
  const loop = v.loop === true;
  const hits = v.hits === undefined ? undefined : r.num(v, 'hits', a, [1, 60]);
  return {
    look: r.pick(v, 'looks', a, hits === undefined ? ['soap', 'basin', 'truck'] : ['engine']), r: r.num(v, 'radius', a, [70, 260]), stops,
    speed: r.num(v, 'speed', a, [40, 480]), wait: whole(r, v, 'wait', a, [loop ? 0 : 60, 900], loop ? 0 : 120),
    ...(loop ? { loop: true as const } : {}), ...(v.from === undefined ? {} : { from: whole(r, v, 'from', a, [0, 36_000]) }), ...(hits === undefined ? {} : { hits }),
  };
}

function readGusts(r: Reader, o: Raw, at: string): NonNullable<Zone['gusts']> {
  const [x, y] = [r.num(o, 'right', at, [-160, 160], 0), r.num(o, 'down', at, [-160, 160], 0)];
  const every = r.num(o, 'every', at, [200, 6000]);
  return { every, lasts: r.num(o, 'lasts', at, [60, every]), x, y };
}

/** Can this row of switches be all turned on, when each press also flips its neighbours? Few enough to try them all. */
function flips(start: number[]): boolean {
  for (let press = 0; press < 1 << start.length; press++) {
    if (start.every((v, i) => (v + ((press >> i) & 1) + ((press >> (i + 1)) & 1) + (i ? (press >> (i - 1)) & 1 : 0)) % 2)) return true;
  }
  return false;
}

/** Everything in a place has to be somewhere feet can get to. */
function standsOnFloor(r: Reader, plan: ZonePlan, at: string): void {
  const z: Zone = { ...plan, captives: [] };
  const every = openMask(z, z.floor.flatMap((f) => f.needs ?? []));
  const things = { arenas: z.arenas, lamps: z.lamps, mobs: z.mobs.flatMap((m) => (m.walk ? [m, m.walk] : [m])), chests: z.chests, exits: z.exits, switches: z.switches, curios: z.curios!, puzzles: z.puzzles!.flatMap((p) => p.parts), springs: z.springs!.flatMap((s) => [s, { x: s.tx, y: s.ty }]),
    zips: z.zips!.flatMap((l) => [l, { x: l.tx, y: l.ty }].flatMap((o) => [o, zipAt(z, o.x, o.y) ?? o])) };
  for (const [what, all] of Object.entries(things)) {
    for (const o of all) {
      const [x, y] = confine({ ...z, props: [] }, o.x, o.y, 4, every, null);
      if (dist(x, y, o.x, o.y) > 4) r.bad(`${at}.${what}`, `[${o.x}, ${o.y}] is not on any floor`);
    }
  }
}

/** Add a checked pack to the game's tables. It stays until the page or the server restarts. */
export function installPack(pack: Pack, from: PackInfo['from']): void {
  Object.assign(CHARMS, pack.charms);
  CHARM_IDS.push(...(Object.keys(pack.charms) as CharmId[]));
  Object.assign(WEAPONS, pack.weapons);
  WEAPON_IDS.push(...(Object.keys(pack.weapons) as WeaponId[]));
  Object.assign(MOBS, pack.mobs);
  Object.assign(BOSSES, pack.bosses);
  for (const [id, b] of Object.entries(pack.bosses)) NAMES[id] = b.name;
  pack.zones.forEach(addZone);
  for (const d of pack.doors) ZONES[d.in]!.exits.push(d.exit);
  SHOP.push(...pack.shop);
  Object.assign(LINES, pack.words.lines);
  Object.assign(CURIOS, pack.words.curios);
  Object.assign(RIDDLES, pack.words.riddles);
  PACKS.push({ ...pack.info, from, gear: [...Object.keys(pack.charms), ...Object.keys(pack.weapons)] });
}
