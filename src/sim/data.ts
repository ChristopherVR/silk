import { MOVESETS, WEAPONS, type Swing } from './items.ts';
import type { Difficulty, Player } from './types.ts';

export * from './items.ts';

/** All durations are ticks (60 per second), all distances are world units. */
export const PLAYER = {
  radius: 22,
  dodge: { ticks: 27, speed: 640 },
  run: { speed: 1.5, drain: 16 },
  parry: { ticks: 24, from: 1, stamina: 10, meter: 25, poise: 38 },
  heal: { ticks: 52, at: 32 },
  special: { ticks: 36, at: 15, damage: 62, poise: 24 },
  item: { ticks: 30, at: 14 },
  hurt: { ticks: 20, iframes: 46 },
  thread: { drain: 9, range: 640, slow: 0.6, poise: 0.42, damage: 6 },
  revive: { range: 85, ticks: 70, hp: 0.4 },
  /** Ticks in the air off a spring. */
  fly: 48,
  /** Units a second along a ribbon. */
  zip: 1150,
  fall: { ticks: 36, damage: 9 },
  /** Presses to tear free of a pin: alone, or when a friend could have come. */
  struggle: { solo: 7, party: 20, help: 0.4, bleed: 5 },
  bleed: 22 * 60,
  staminaDelay: 26,
  exhaustDelay: 58,
  queue: 11,
} as const;

export const movesetOf = (p: { weapon: Player['weapon'] }) => MOVESETS[WEAPONS[p.weapon].type];
export const swingOf = (p: Player): Swing => {
  const set = movesetOf(p);
  return p.state === 'heavy' ? set.heavy : set.light[p.combo % set.light.length]!;
};

export interface Tier {
  name: string;
  says: string;
  hp: number;
  damage: number;
  /** Boss speed: shorter rests and cooldowns. */
  tempo: number;
  flasks: number;
  buttons: number;
}
export const DIFFICULTY: Record<Difficulty, Tier> = {
  loose: { name: 'Loose', says: 'For the story and the company.', hp: 0.7, damage: 0.55, tempo: 0.8, flasks: 2, buttons: 1 },
  snug: { name: 'Snug', says: 'The intended fit. Bosses take a few tries.', hp: 1, damage: 1, tempo: 1, flasks: 0, buttons: 1 },
  tight: { name: 'Tight', says: 'Less room for mistakes.', hp: 1.2, damage: 1.35, tempo: 1.12, flasks: 0, buttons: 1.25 },
  knotted: { name: 'Knotted', says: 'You asked for it.', hp: 1.4, damage: 1.75, tempo: 1.25, flasks: -1, buttons: 1.5 },
};
export const TIERS = Object.keys(DIFFICULTY) as Difficulty[];

/** What each extra player, and each finished story, adds. */
export const SCALE = {
  bossHp: 1.05,
  mobHp: 0.45,
  /** What regulars pay. There are a great many of them. */
  bounty: 0.55,
  /** Extra poise per extra player, so a crowd cannot stun-lock a boss. */
  poise: 0.75,
  /** Shorter rests per extra player, since each one is a smaller target. */
  tempo: 0.2,
  loopHp: 0.35,
  loopDamage: 0.25,
} as const;
