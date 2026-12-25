import { strikeCircle } from '../../combat.ts';
import type { MobKind } from '../../types.ts';
import { Mob, lunge, type Turn } from './mob.ts';

/** Pounces. */
export class LintBunny extends Mob {
  id: MobKind = 'lint';
  name = 'Lint Bunny';
  hp = 42; poise = 20; radius = 26; speed = 175;
  sight = 430; range = 170; damage = 14; buttons = 12;
  windup = 30; active = 20; recover = 42;
  acts: MobKind = 'lint';

  protected attack(o: Turn): void {
    lunge(o, 520);
    strikeCircle(o.w, o.e, o.e.radius, this.blow);
  }
}
