import type { BossKind, MobKind, World } from '../types.ts';
import { Souvenir, type Place } from './souvenir.ts';

/** The tide goes out, and comes in again. */
export class FishTank extends Souvenir {
  id: Place = 'reef';
  name = 'The Fish Tank';
  letter = 'r';
  boss: BossKind = 'octavo';
  mini: BossKind = 'pinch';
  mobs: MobKind[] = ['puffer', 'peg', 'sock'];
  props: [string, string] = ['coral', 'castle'];

  override weather(w: World): void {
    w.wind = { x: Math.sin(w.tick / 150) * 62, y: Math.cos(w.tick / 230) * 26 };
  }
}
