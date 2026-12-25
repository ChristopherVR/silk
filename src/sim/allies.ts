import type { Mods } from './items.ts';
import type { BossKind } from './types.ts';
import type { Arena } from './zone.ts';

/**
 * The Seamstress's helpers. The Machine sewed every one of them up, and each is kept by a boss:
 * beat it, cut them loose, and they settle on an island in the Patchwork and do something for everybody.
 * Being free is a story flag, `ally:<id>`. Names and words are in story.ts, homes in zone.ts.
 */
export const ALLIES = {
  iron: { guard: 'baron', from: 'drawer', says: 'Sharpens your weapons.', mod: {} },
  penny: { guard: 'baron', from: 'drawer', says: 'Keeps a stall.', mod: {} },
  lather: { guard: 'snapper', from: 'laundry', says: 'Everyone carries one more oil.', mod: { flasks: 1 } },
  dolly: { guard: 'mangle', from: 'laundry', says: 'Rolls cost a little less.', mod: { dodgeCost: 0.93 } },
  crumb: { guard: 'marshal', from: 'pantry', says: '+10% buttons and better drops.', mod: { greed: 1.1, luck: 1.25 } },
  cosy: { guard: 'kettle', from: 'pantry', says: '+15 health.', mod: { hp: 15 } },
  tuppence: { guard: 'crackjaw', from: 'attic', says: '+10% poise damage.', mod: { poise: 1.1 } },
  colette: { guard: 'jack', from: 'attic', says: 'Verve builds 20% faster.', mod: { verve: 1.2 } },
  wick: { guard: 'mothking', from: 'floor', says: '+15% damage when nearly undone.', mod: { desperate: 0.15 } },
  flurry: { guard: 'tusk', from: 'globe', says: 'Take 4% less damage.', mod: { armor: 0.04 } },
  salt: { guard: 'cayenne', from: 'spice', says: '+10 stamina.', mod: { stamina: 10 } },
  cork: { guard: 'octavo', from: 'reef', says: 'Oil mends 8 more.', mod: { heal: 8 } },
  bulb: { guard: 'flora', from: 'jungle', says: 'Felling things mends you a touch.', mod: { feast: 0.04 } },
  nod: { guard: 'lune', from: 'moon', says: 'A little longer safety while rolling.', mod: { iframes: 1 } },
} as const satisfies Record<string, { guard: BossKind; from: string; says: string; mod: Partial<Mods> }>;
export type AllyId = keyof typeof ALLIES;
export const ALLY_IDS = Object.keys(ALLIES) as AllyId[];

export const freed = (flags: readonly string[]): AllyId[] => ALLY_IDS.filter((id) => flags.includes(`ally:${id}`));
/** What everybody who has been cut loose does for the party. */
export const favours = (flags: readonly string[]): Partial<Mods>[] => freed(flags).map((id) => ALLIES[id].mod);

/** Somebody sewn up beside the boss who keeps them. */
export interface Captive {
  id: AllyId;
  guard: BossKind;
  x: number;
  y: number;
}
/** Captives hang at the left of the ring as the camera sees it, clear of every way in, and side by side if there are two. */
export const captivesIn = (arenas: Arena[]): Captive[] => arenas.flatMap((a) => ALLY_IDS.filter((id) => ALLIES[id].guard === a.id).map((id, i) => {
  const [dx, dy] = a.r > 600 ? [-0.8, 0] : [-0.56, 0.56];
  return { id, guard: a.id, x: Math.round(a.x + dx * a.r), y: Math.round(a.y + dy * a.r + i * 190) };
}));
