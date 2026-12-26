import type { Ledge } from '../../stage.ts';
import type { Zone } from '../../zone.ts';
import type { Part } from '../place.ts';
import { rect } from '../kit.ts';

export type SetId = 'foyer' | 'castle' | 'sea' | 'sky';
/** Boards run along y = 0. How high the building goes, and how far down is too far. */
export const [ROOF, CELLAR] = [-860, 420];

/**
 * A stretch of the theatre, one class each: how wide it is, what there is to stand on, who is on and
 * what is behind them. Everything is measured from its own left-hand edge; theatre.ts puts them end to end.
 */
export abstract class Act {
  /** What is painted behind it: see art/sets. */
  abstract set: SetId;
  abstract wide: number;
  abstract ledges: Ledge[];
  /** Who has to be beaten before anybody gets this far. */
  needs?: string;
  /** Who is on, and how far their part of the boards runs to either side of x. */
  star?: { id: Zone['arenas'][number]['id']; x: number; r: number };
  lamps: Part<'lamps'> = [];
  chests: Part<'chests'> = [];
  exits: Part<'exits'> = [];
  curios: Part<'curios'> = [];

  /** This act as it stands in the building, from x on. */
  at(x: number) {
    const move = <T extends { x: number }>(o: T): T => ({ ...o, x: o.x + x });
    const gate = this.needs ? { needs: this.needs } : {};
    return {
      // Each reaches a little way into the next, so that there is no seam to stop at.
      floor: { ...rect(x - 80, ROOF, x + this.wide, CELLAR), ...gate },
      ledges: this.ledges.map((l) => ({ ...l, x0: l.x0 + x, x1: l.x1 + x })),
      arenas: this.star ? [{ id: this.star.id, x: x + this.star.x, y: 0, r: this.star.r, ...gate }] : [],
      lamps: this.lamps.map(move), chests: this.chests.map(move), exits: this.exits.map(move), curios: this.curios.map(move),
      // The first of them has the end wall of the house behind it.
      set: { id: this.set, x0: x || -120, x1: x + this.wide },
    };
  }
}
export const boards = (x0: number, x1: number): Ledge => ({ x0, x1, y: 0, solid: true });
export const shelf = (x: number, up: number, wide: number, more: Partial<Ledge> = {}): Ledge => ({ x0: x - wide / 2, x1: x + wide / 2, y: -up, ...more });
