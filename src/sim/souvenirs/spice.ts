import { addHazard } from '../combat.ts';
import type { BossKind, MobKind, World } from '../types.ts';
import { rain } from './rain.ts';
import { Souvenir, type Place } from './souvenir.ts';

/** Hot sand spits up from below. */
export class SpiceDesert extends Souvenir {
  id: Place = 'spice';
  name = 'The Spice Desert';
  letter = 's';
  boss: BossKind = 'cayenne';
  mini: BossKind = 'humps';
  mobs: MobKind[] = ['scarab', 'popper', 'sock'];
  props: [string, string] = ['jar', 'cactus'];

  override weather(w: World): void {
    rain(w, 210, 3, (x, y, k) => addHazard(w, { kind: 'blast', x, y, r: 62, delay: 66, warn: 66, life: 10, damage: 13 * k }));
  }
}
