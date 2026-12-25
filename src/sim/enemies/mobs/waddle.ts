import { strikeCircle } from '../../combat.ts';
import type { MobKind } from '../../types.ts';
import { Mob, aim, lunge, type Turn } from './mob.ts';

/** Toboggans a long way and cannot steer. */
export class TinPenguin extends Mob {
  id: MobKind = 'waddle';
  name = 'Tin Penguin';
  hp = 56; poise = 26; radius = 27; speed = 130;
  sight = 560; range = 400; damage = 17; buttons = 18;
  windup = 38; active = 46; recover = 58;
  acts: MobKind = 'waddle';

  protected override brace(o: Turn): void {
    if (o.e.t < this.windup - 12) aim(o);
  }
  protected attack(o: Turn): void {
    // Belly down and away. It slows as it goes.
    lunge(o, 640 * (1 - (o.e.t / this.active) * 0.6));
    strikeCircle(o.w, o.e, o.e.radius + 4, this.blow);
  }
}
