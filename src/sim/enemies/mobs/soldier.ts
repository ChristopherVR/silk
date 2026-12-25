import { emit, fire } from '../../combat.ts';
import type { MobKind } from '../../types.ts';
import { Mob, aim, lunge, type Turn } from './mob.ts';

/** Holds a line and shoots along it. */
export class TinSoldier extends Mob {
  id: MobKind = 'soldier';
  name = 'Tin Soldier';
  hp = 52; poise = 26; radius = 26; speed = 125;
  sight = 640; range = 480; damage = 17; buttons = 18;
  windup = 52; active = 8; recover = 40;
  acts: MobKind = 'soldier';

  protected override brace(o: Turn): void {
    if (o.e.t < this.windup - 14) aim(o);
  }
  protected attack(o: Turn): void {
    const { w, e } = o;
    if (e.t === 1) {
      fire(w, e, this.throws ?? 'shot', Math.atan2(e.dy, e.dx), 560, { damage: this.damage, r: 10, life: 100, pink: true });
      emit(w, { e: 'pop', x: e.x, y: e.y });
    }
    lunge(o, -90);
  }
  protected override rest(o: Turn): void {
    if (o.nearD < 300) this.go(o, -o.e.dx, -o.e.dy);
  }
}
