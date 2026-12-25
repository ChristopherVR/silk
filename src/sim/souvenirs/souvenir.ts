import type { BossKind, MobKind, World } from '../types.ts';

/** The places a voyage can call at. */
export type Place = 'globe' | 'spice' | 'reef' | 'jungle' | 'moon';

/**
 * A place in the steamer trunk. Each is a class in a file of its own: who lives there, what stands
 * about, and what the weather does. Its maps are dealt afresh each time by `chart` in voyage.ts.
 */
export abstract class Souvenir {
  abstract id: Place;
  abstract name: string;
  /** What it goes by in a voyage's zone id. */
  abstract letter: string;
  abstract boss: BossKind;
  abstract mini: BossKind;
  /** Regulars, commonest first. */
  abstract mobs: MobKind[];
  /** Standing scenery. */
  abstract props: [string, string];

  /** What it does to you between fights. Built only from wind and floor marks, which every client already understands. */
  weather(_w: World): void {}
}
