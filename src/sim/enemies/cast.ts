import type { MobKind } from '../types.ts';
import type { BossTable } from './bosses/boss.ts';
import type { Mob } from './mobs/mob.ts';

/**
 * Everybody who can be fought, by id. `bosses/index.ts` and `mobs/index.ts` fill these in and packs
 * add theirs, so read them when you need them. Kept apart from both so that the rules of fighting
 * can look somebody up without loading everybody first.
 */
export const BOSSES = {} as BossTable;
export const MOBS = {} as Record<MobKind, Mob>;

export const isBoss = (e: { kind: string }): boolean => Object.hasOwn(BOSSES, e.kind);
