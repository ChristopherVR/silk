import { addHazard } from '../combat.ts';
import type { BossKind, MobKind, World } from '../types.ts';
import { rain } from './rain.ts';
import { Souvenir, type Place } from './souvenir.ts';

/** Falling stars, each with a ripple to roll through. */
export class PaperMoon extends Souvenir {
  id: Place = 'moon';
  name = 'The Paper Moon';
  letter = 'm';
  boss: BossKind = 'lune';
  mini: BossKind = 'comet';
  mobs: MobKind[] = ['twinkle', 'moth', 'cog'];
  props: [string, string] = ['cloud', 'papertree'];

  override weather(w: World): void {
    rain(w, 270, 2, (x, y, k) => {
      addHazard(w, { kind: 'blast', x, y, r: 54, delay: 72, warn: 72, life: 8, damage: 14 * k });
      w.rings.push({ id: w.nextId++, x, y, r: 40, speed: 260, max: 210, damage: 8 * k, delay: 72, struck: [] });
    });
  }
}
