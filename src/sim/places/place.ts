import { chart, dress, type Dressing } from '../chart.ts';
import type { Theme, ZonePlan } from '../zone.ts';

/** What one part of a place is made of, for example `Part<'chests'>`. */
export type Part<K extends keyof ZonePlan> = NonNullable<ZonePlan[K]>;
type Map = ReturnType<typeof chart>;

/** Anything a zone may have, a place may: see `Zone`. Leave out what it has none of. */
export interface Place extends Partial<ZonePlan> {
  id: string;
  name: string;
}

/**
 * Every place is a class in a file of its own, built on this. The file says what shape it is (`map`,
 * drawn up with chart.ts), what is in it, and what is scattered about (`scatter`). Fields are worked
 * out from the top down, so `map` comes before anything that is placed by it.
 *
 * No two are the same kind of place: each has a shape, a floor, a cast and a trick (boats, ribbons,
 * burners, trains, presses, the dark, turning rings, ice) that none of the others has.
 *
 * A trail runs from the first lamp to the boss. Road encounters pay for the next lamp,
 * while the best finds are off the trail. Nobody meets a mini-boss by accident.
 * test/zones.test.ts holds them all to that. `pnpm sheet map:drawer` draws one from above.
 */
export abstract class Place {
  abstract theme: Theme;
  abstract floor: Part<'floor'>;
  props: Part<'props'> = [];
  arenas: Part<'arenas'> = [];
  lamps: Part<'lamps'> = [];
  mobs: Part<'mobs'> = [];
  switches: Part<'switches'> = [];
  chests: Part<'chests'> = [];
  exits: Part<'exits'> = [];
  npcs: Part<'npcs'> = [];

  /** Where the spots are. Everything else can be placed by them. */
  protected map?: Map;
  /** Scenery for the open ground, clear of anything that matters. */
  protected scatter?: Dressing;

  /** So far from the middle of a spot. */
  protected at(...a: Parameters<Map['at']>) {
    return this.map!.at(...a);
  }
  /** The edge of one spot, on the side facing another. */
  protected rim(...a: Parameters<Map['rim']>) {
    return this.map!.rim(...a);
  }
  protected arena(...a: Parameters<Map['arena']>) {
    return this.map!.arena(...a);
  }
  protected camps(...a: Parameters<Map['camps']>) {
    return this.map!.camps(...a);
  }
  protected trail(...a: Parameters<Map['trail']>) {
    return this.map!.trail(...a);
  }

  /** The finished thing, as the game wants it. */
  plan(): ZonePlan {
    const { map: _map, scatter, ...parts } = this;
    const plan: ZonePlan = { ...parts, props: [...this.props] };
    // The keeper lets go of the way back. Across the ring from the captives, away from its entrance.
    const ring = plan.arenas.find((a) => a.id === plan.keeper);
    const home = plan.exits[0];
    if (ring && home && plan.snags) plan.exits = [...plan.exits, {
      x: ring.x + Math.round(ring.r * 0.55), y: ring.y - Math.round(ring.r * 0.24),
      to: home.to, lamp: home.lamp, label: home.label, art: 'return', after: ring.id,
    }];
    return scatter ? dress(plan, scatter) : plan;
  }
}
