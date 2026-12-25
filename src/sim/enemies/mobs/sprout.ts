import { emit, fire } from '../../combat.ts';
import type { MobKind } from '../../types.ts';
import { Mob, aim, type Turn } from './mob.ts';

/** Rooted, and spits in threes. */
export class SpittingSprout extends Mob {
  id: MobKind = 'sprout';
  name = 'Spitting Sprout';
  hp = 44; poise = 30; radius = 26; speed = 0;
  sight = 640; range = 600; damage = 13; buttons = 16;
  windup = 34; active = 40; recover = 62;
  acts: MobKind = 'sprout';

  protected override brace(o: Turn): void {
    if (o.e.t < this.windup - 12) aim(o);
  }
  protected attack(o: Turn): void {
    const { w, e } = o;
    if (e.t % 13 !== 1) return;
    aim(o);
    fire(w, e, 'seed', Math.atan2(e.dy, e.dx), 400, { damage: this.damage, r: 11, life: 110, pink: e.t > 26 });
    emit(w, { e: 'pop', x: e.x, y: e.y });
  }
}
