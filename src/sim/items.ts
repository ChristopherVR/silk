import { clamp } from './math.ts';
import type { HeroId, Stat, Stats } from './types.ts';

/** All durations are ticks (60 per second), all distances are world units. */
export interface Swing {
  windup: number;
  active: number;
  recover: number;
  damage: number;
  poise: number;
  stamina: number;
  range: number;
  /** Half-angle of the arc in radians. */
  half: number;
  lunge: number;
  /** Fires a button instead of swinging. */
  shot?: number;
}

export type WeaponType = 'needle' | 'mallet' | 'snips' | 'hook' | 'sling';

const sw = (windup: number, active: number, recover: number, damage: number, poise: number, stamina: number, range: number, half: number, lunge: number, shot?: number): Swing =>
  ({ windup, active, recover, damage, poise, stamina, range, half, lunge, ...(shot ? { shot } : {}) });

/** How each family of weapon handles. */
export const MOVESETS: Record<WeaponType, { light: Swing[]; heavy: Swing; says: string }> = {
  needle: {
    light: [sw(6, 4, 13, 15, 8, 12, 100, 0.7, 150), sw(6, 4, 13, 15, 8, 12, 100, 0.7, 150), sw(11, 5, 20, 26, 16, 16, 128, 0.45, 300)],
    heavy: sw(24, 5, 24, 40, 30, 30, 140, 0.4, 340),
    says: 'Quick three-hit string with a lunging finish.',
  },
  mallet: {
    light: [sw(13, 5, 18, 22, 16, 18, 105, 0.95, 110), sw(15, 5, 24, 28, 21, 22, 105, 0.95, 130)],
    heavy: sw(38, 6, 32, 66, 55, 38, 125, 0.8, 160),
    says: 'Slow and wide. Breaks poise in a hurry.',
  },
  snips: {
    light: [sw(4, 3, 8, 10, 5, 8, 84, 0.6, 130), sw(4, 3, 8, 10, 5, 8, 84, 0.6, 130), sw(4, 3, 9, 11, 5, 8, 84, 0.6, 130), sw(7, 4, 15, 21, 10, 12, 96, 0.8, 240)],
    heavy: sw(16, 6, 20, 33, 18, 24, 100, 1.5, 380),
    says: 'Four snips in the time of two. You have to be close.',
  },
  hook: {
    light: [sw(10, 4, 16, 19, 10, 14, 168, 0.28, 60), sw(10, 5, 20, 23, 14, 17, 150, 0.9, 60)],
    heavy: sw(30, 5, 26, 48, 38, 32, 205, 0.22, 220),
    says: 'Longest reach there is. Poke, then sweep.',
  },
  sling: {
    light: [sw(9, 2, 13, 11, 4, 11, 0, 0, -40, 620), sw(9, 2, 13, 11, 4, 11, 0, 0, -40, 620)],
    heavy: sw(32, 3, 22, 38, 24, 30, 0, 0, -120, 860),
    says: 'Flings buttons from a safe distance, for less.',
  },
};

export type Perk = 'none' | 'bleed' | 'leech' | 'ember' | 'spark' | 'charge';
export const PERKS: Record<Perk, string> = {
  none: '',
  bleed: 'Every sixth cut opens a seam for a burst of damage.',
  leech: 'Each hit mends you a little.',
  ember: 'Heavy hits leave the floor burning.',
  spark: 'The last hit of a string throws a spark.',
  charge: 'Builds special meter twice as fast.',
};

export interface WeaponDef {
  name: string;
  type: WeaponType;
  power: number;
  perk: Perk;
  /** Packs: whose drawing to borrow. */
  looks?: string;
}
export const WEAPONS = {
  darning: { name: 'Darning Needle', type: 'needle', power: 1, perk: 'none' },
  thorn: { name: 'Rose Thorn', type: 'needle', power: 1.05, perk: 'bleed' },
  icicle: { name: 'Washday Icicle', type: 'needle', power: 1.15, perk: 'charge' },
  mallet: { name: 'Button Mallet', type: 'mallet', power: 1, perk: 'none' },
  poker: { name: 'Hot Poker', type: 'mallet', power: 1.12, perk: 'ember' },
  snips: { name: 'Thread Snips', type: 'snips', power: 1, perk: 'none' },
  pinking: { name: 'Pinking Shears', type: 'snips', power: 1.1, perk: 'bleed' },
  crochet: { name: 'Crochet Hook', type: 'hook', power: 1, perk: 'none' },
  crank: { name: "Jack's Crank", type: 'hook', power: 1.12, perk: 'spark' },
  sling: { name: 'Button Sling', type: 'sling', power: 1, perk: 'none' },
  popgun: { name: 'Cork Popgun', type: 'sling', power: 1.12, perk: 'charge' },
  silver: { name: 'Silver Bodkin', type: 'needle', power: 1.25, perk: 'leech' },
  ripper: { name: 'Seam Ripper', type: 'hook', power: 1.22, perk: 'bleed' },
  baton: { name: "Maestro's Baton", type: 'needle', power: 1.2, perk: 'spark' },
  arrow: { name: 'Weather Arrow', type: 'hook', power: 1.16, perk: 'charge' },
} as const satisfies Record<string, WeaponDef>;
export type WeaponId = keyof typeof WEAPONS;
export const WEAPON_IDS = Object.keys(WEAPONS) as WeaponId[];
export const MAX_WEAPON = 5;
export const waxCost = (level: number) => level + 1;
export const waxFee = (level: number) => 60 + level * 70;

/** Numbers a player's gear adds up to. */
export interface Mods {
  hp: number;
  stamina: number;
  speed: number;
  regen: number;
  dodgeCost: number;
  iframes: number;
  parryTo: number;
  heal: number;
  flasks: number;
  specialCost: number;
  power: number;
  /** Fraction of damage ignored. */
  armor: number;
  poise: number;
  thread: number;
  revive: number;
  greed: number;
  luck: number;
  /** Bonus damage when nearly dead / when unhurt. */
  desperate: number;
  proud: number;
  leech: number;
  /** Parries burst for this much around you. */
  riposte: number;
}

export interface CharmDef {
  name: string;
  says: string;
  /** Added to the base value, or multiplied when the key is in SCALES. */
  mod: Partial<Mods>;
  /** Packs: whose picture to borrow. */
  looks?: string;
}
export const SCALES: (keyof Mods)[] = ['speed', 'regen', 'dodgeCost', 'power', 'poise', 'thread', 'revive', 'greed', 'luck'];

export const CHARMS = {
  spare: { name: 'Spare Button', says: '+25 health.', mod: { hp: 25 } },
  beeswax: { name: 'Lump of Beeswax', says: '+20 stamina.', mod: { stamina: 20 } },
  hem: { name: 'Quick Hem', says: 'Rolls cost a third less.', mod: { dodgeCost: 0.67 } },
  wing: { name: 'Moth Wing', says: 'Longer safety while rolling.', mod: { iframes: 5 } },
  sequin: { name: 'Mirror Sequin', says: 'Far more forgiving parries.', mod: { parryTo: 5 } },
  tooth: { name: 'Croc Tooth', says: 'Parries bite back at everything near you.', mod: { riposte: 34 } },
  oilcan: { name: 'Brass Oilcan', says: 'Oil mends 20 more, and you carry one more.', mod: { heal: 20, flasks: 1 } },
  knot: { name: 'Frayed Knot', says: '+40% damage when nearly undone.', mod: { desperate: 0.4 } },
  medal: { name: 'Tin Medal', says: '+20% damage while unhurt.', mod: { proud: 0.2 } },
  ribbon: { name: 'Red Ribbon', says: 'Stitch friends up twice as fast.', mod: { revive: 2 } },
  spool: { name: 'Endless Spool', says: 'Longer thread that bites twice as hard.', mod: { thread: 2 } },
  penny: { name: 'Lucky Penny', says: '+35% buttons and better drops.', mod: { greed: 1.35, luck: 1.6 } },
  spring: { name: 'Coiled Spring', says: '+9% speed, faster stamina.', mod: { speed: 1.09, regen: 1.15 } },
  whistle: { name: 'Kettle Whistle', says: 'Specials cost 15 less meter.', mod: { specialCost: -15 } },
  padding: { name: 'Cotton Padding', says: 'Take 12% less damage.', mod: { armor: 0.12 } },
  gauze: { name: 'Royal Gauze', says: '+12% damage, and hits mend you a touch.', mod: { power: 1.12, leech: 1 } },
  tape: { name: 'Tape Measure', says: '+5% speed, and rolls cost a little less.', mod: { speed: 1.05, dodgeCost: 0.85 } },
  pair: { name: 'The Other Sock', says: 'Threads bite harder, and friends mend faster.', mod: { thread: 1.5, revive: 1.6 } },
  crust: { name: 'Pie Crust', says: '+15 health, and 6% less damage.', mod: { hp: 15, armor: 0.06 } },
  wobble: { name: 'Lead Bottom', says: 'Your blows shake things a third harder.', mod: { poise: 1.33 } },
  slipper: { name: 'Satin Slipper', says: 'Longer safety while rolling, and rolls cost less.', mod: { iframes: 3, dodgeCost: 0.85 } },
  winder: { name: 'Winding Key', says: 'Stamina comes back a quarter faster.', mod: { regen: 1.25 } },
  tempo: { name: 'Perfect Time', says: 'Parries are easier, and sting whatever you parried.', mod: { parryTo: 3, riposte: 18 } },
  compass: { name: 'Brass Compass', says: '+6% speed, and better drops.', mod: { speed: 1.06, luck: 1.4 } },
  kitetail: { name: 'Kite Tail', says: '+10 stamina, and 8 more health.', mod: { stamina: 10, hp: 8 } },
  thorns: { name: 'Potted Cutting', says: 'Parries bite back, and you bruise less.', mod: { riposte: 20, armor: 0.05 } },
  moonlight: { name: 'Jar of Moonlight', says: '+10% damage, and +25% more when nearly undone.', mod: { power: 1.1, desperate: 0.25 } },
  patchwork: { name: 'Patchwork Heart', says: 'A little of everything.', mod: { hp: 12, stamina: 10, power: 1.05, heal: 6 } },
} as const satisfies Record<string, CharmDef>;
export type CharmId = keyof typeof CHARMS;
export const CHARM_IDS = Object.keys(CHARMS) as CharmId[];
export const CHARM_SLOTS = 3;

export const ITEMS = {
  pepper: { name: 'Pepper Bomb', says: 'Throw it. Everything sneezes.' },
  starch: { name: 'Tin of Starch', says: 'A third less damage for 25 seconds.' },
  sugar: { name: 'Sugar Lump', says: 'Stamina floods back for 20 seconds.' },
  patchkit: { name: 'Patch Kit', says: 'Lays down a mending patch for everyone.' },
} as const;
export type ItemId = keyof typeof ITEMS;
export const ITEM_IDS = Object.keys(ITEMS) as ItemId[];
export const MAX_ITEM = 9;

/** Everything one player owns. */
export interface Bag {
  /** Owned weapons and how far each is sharpened. */
  weapons: Partial<Record<WeaponId, number>>;
  charms: CharmId[];
  items: Partial<Record<ItemId, number>>;
  wax: number;
  weapon: WeaponId;
  worn: CharmId[];
  item: ItemId | '';
}

export interface HeroDef {
  name: string;
  blurb: string;
  hp: number;
  stamina: number;
  speed: number;
  start: WeaponId;
  special: string;
  mod: Partial<Mods>;
}
export const HEROES: Record<HeroId, HeroDef> = {
  bobbin: { name: 'Bobbin', blurb: 'Never tires. Special: hurls a needle through everything.', hp: 115, stamina: 105, speed: 285, start: 'darning', special: 'Long Stitch', mod: { regen: 1.15 } },
  thimble: { name: 'Thimble', blurb: 'Hard to dent. Special: a clap that floors a crowd.', hp: 130, stamina: 90, speed: 258, start: 'mallet', special: 'Thunderclap', mod: { armor: 0.08 } },
  zip: { name: 'Zip', blurb: 'Hard to catch. Special: tears a line straight across the room.', hp: 100, stamina: 110, speed: 305, start: 'snips', special: 'Unzip', mod: { iframes: 3 } },
  patch: { name: 'Patch', blurb: 'Mends friends. Special: lays a healing quilt square.', hp: 110, stamina: 100, speed: 272, start: 'crochet', special: 'Comfort Square', mod: { revive: 1.5, heal: 8 } },
};
export const HERO_IDS = Object.keys(HEROES) as HeroId[];

export const newBag = (hero: HeroId): Bag => ({
  weapons: { [HEROES[hero].start]: 0 }, charms: [], items: { pepper: 2 }, wax: 0,
  weapon: HEROES[hero].start, worn: [], item: 'pepper',
});

export function derive(hero: HeroId, stats: Stats, bag: Bag): Mods {
  const h = HEROES[hero];
  const m: Mods = {
    hp: h.hp + stats.vigor * 12, stamina: h.stamina + stats.grit * 8, speed: h.speed, regen: 42, dodgeCost: 22, iframes: 15,
    parryTo: 11, heal: 50, flasks: 3, specialCost: 50, armor: 0, poise: 1, thread: 1, revive: 1, greed: 1, luck: 1,
    desperate: 0, proud: 0, leech: 0, riposte: 0,
    power: (1 + stats.edge * 0.08) * WEAPONS[bag.weapon].power * (1 + (bag.weapons[bag.weapon] ?? 0) * 0.1),
  };
  for (const mod of [h.mod, ...bag.worn.map((c): Partial<Mods> => CHARMS[c].mod)]) {
    for (const k of Object.keys(mod) as (keyof Mods)[]) m[k] = SCALES.includes(k) ? m[k] * mod[k]! : m[k] + mod[k]!;
  }
  if (WEAPONS[bag.weapon].perk === 'leech') m.leech += 2;
  m.armor = clamp(m.armor, 0, 0.5);
  return m;
}

export const MAX_STAT = 25;
export const STATS: Stat[] = ['vigor', 'grit', 'edge'];
export const STAT_SAYS: Record<Stat, string> = { vigor: '+12 health', grit: '+8 stamina', edge: '+8% damage' };
export const levelCost = (s: Stats) => 40 + 24 * (s.vigor + s.grit + s.edge);

/** Penny Purse's stall. `after` is how many big bosses must be beaten first. */
export const SHOP: { kind: 'item' | 'charm' | 'weapon' | 'wax'; id: string; price: number; after: number; pack?: string }[] = [
  { kind: 'item', id: 'pepper', price: 30, after: 0 },
  { kind: 'item', id: 'sugar', price: 35, after: 0 },
  { kind: 'item', id: 'starch', price: 45, after: 1 },
  { kind: 'item', id: 'patchkit', price: 60, after: 1 },
  { kind: 'wax', id: 'wax', price: 110, after: 1 },
  { kind: 'charm', id: 'ribbon', price: 150, after: 0 },
  { kind: 'weapon', id: 'sling', price: 180, after: 0 },
  { kind: 'charm', id: 'spring', price: 300, after: 1 },
  { kind: 'weapon', id: 'snips', price: 220, after: 1 },
  { kind: 'weapon', id: 'crochet', price: 220, after: 1 },
  { kind: 'weapon', id: 'mallet', price: 220, after: 1 },
  { kind: 'weapon', id: 'popgun', price: 520, after: 3 },
];
