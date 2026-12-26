import type { SetId } from '../../../sim/places/acts/act.ts';
import { CastleSet } from './castle.ts';
import { FoyerSet } from './foyer.ts';
import { SeaSet } from './sea.ts';
import { SkySet } from './sky.ts';
import type { SetPiece } from './set.ts';
export { SHEET_FOOT, SHEET_TOP } from './set.ts';

/** Every set there is. To add one, write its class and name it here and in `SetId`. */
export const SETS: Record<SetId, SetPiece> = { foyer: new FoyerSet(), castle: new CastleSet(), sea: new SeaSet(), sky: new SkySet() };
export const setOf = (id: string): SetPiece => SETS[id as SetId] ?? SETS.foyer;
