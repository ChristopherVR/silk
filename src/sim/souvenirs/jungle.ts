import { addHazard } from '../combat.ts';
import type { BossKind, MobKind, World } from '../types.ts';
import { rain } from './rain.ts';
import { Souvenir, type Place } from './souvenir.ts';

/** Spores settle and linger. */
export class Glasshouse extends Souvenir {
  id: Place = 'jungle';
  name = 'The Glasshouse';
  letter = 'j';
  boss: BossKind = 'flora';
  mini: BossKind = 'stag';
  mobs: MobKind[] = ['sprout', 'moth', 'peg'];
  props: [string, string] = ['pot', 'mushroom'];

  override weather(w: World): void {
    rain(w, 260, 2, (x, y, k) => addHazard(w, { kind: 'puddle', x, y, r: 74, delay: 70, warn: 70, life: 300, damage: 8 * k }));
  }
}
