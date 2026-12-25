import { ARTS, rankOf } from './arts.ts';
import { MOVESETS, WEAPONS, type Swing } from './items.ts';
import type { Difficulty, Player } from './types.ts';

export * from './items.ts';
export * from './arts.ts';

/** All durations are ticks (60 per second), all distances are world units. */
export const PLAYER = {
  radius: 22,
  dodge: { ticks: 27, speed: 640, cancel: 21 },
  /** Keep holding Roll as you come out of one. Free on the road; it costs breath in a fight. */
  sprint: { speed: 1.5, drain: 15 },
  parry: { ticks: 24, from: 1, stamina: 10, meter: 25, poise: 38 },
  heal: { ticks: 52, at: 32 },
  special: { ticks: 36, at: 15, damage: 62, poise: 24 },
  /** With Thread held and the meter full. `beat` is the gap between its parts. */
  grand: { ticks: 62, meter: 100, beat: 13 },
  /** Hold Heavy to wind it up. Multipliers are for a full charge. */
  charge: { ticks: 40, damage: 1, poise: 0.8 },
  /** Thread and Attack: throw the line. Regulars come to you; you go to anything bigger, or to a friend. */
  cast: { at: 8, ticks: 30, stamina: 14, range: 540, half: 0.4, speed: 1350 },
  /** A roll this fresh when the blow arrives is a slipstitch. */
  slip: { ticks: 8, stamina: 14, meter: 6 },
  /** How long the door stays open: after a parry or slipstitch, after a roll, and between hits of a string. */
  window: { counter: 48, rush: 10, linger: 16 },
  /** Verve per move landed: brand new, seen lately, the same again. */
  verve: { fresh: 13, stale: 6, same: 2, answer: 12, keep: 0.45, rest: 170, fade: 9, damage: 0.04, meter: 0.15 },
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
  if (p.art && p.art !== 'grand') return ARTS[WEAPONS[p.weapon].type][p.art];
  return p.state === 'heavy' ? set.heavy : set.light[p.combo % set.light.length]!;
};
/** What winding up a heavy has earned so far. */
export const wound = (p: Player, by: number) => (p.state === 'heavy' && !p.art ? 1 + (p.charge / PLAYER.charge.ticks) * by : 1);
export const specialTicks = (p: Player) => (p.art === 'grand' ? PLAYER.grand.ticks : PLAYER.special.ticks);
/** Verve's reward, as a multiplier. */
export const verveBonus = (p: Player, by: number) => 1 + rankOf(p.verve) * by;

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
  /** Every boss's health, to keep fights as long as they were before players had finishers. */
  heft: 1.08,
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
