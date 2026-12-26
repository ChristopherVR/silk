import { emit, explode, menace } from '../../combat.ts';
import type { MobKind } from '../../types.ts';
import { Mob, type Turn } from './mob.ts';

/** Blows up, on its friends too. */
export class HotKernel extends Mob {
  id: MobKind = 'popper';
  name = 'Hot Kernel';
  hp = 26; poise = 12; radius = 24; speed = 235;
  sight = 520; range = 80; damage = 30; buttons = 12;
  windup = 44; active = 4; recover = 1;
  acts: MobKind = 'popper';

  protected override brace(o: Turn): void {
    if (o.near) this.go(o, o.e.dx, o.e.dy, 0.4);
  }
  protected attack({ w, e }: Turn): void {
    emit(w, { e: 'boom', x: e.x, y: e.y });
    menace(w, { k: 'line', x: e.x, y: e.y, x2: e.x, y2: e.y, r: 125 }, { damage: this.damage * e.power, knock: 520, x: e.x, y: e.y, parryable: false, enemy: 0 }, null);
    e.z = 50;
    explode(w, e.x, e.y, 105, 40, null);
    e.hp = 0;
  }
}
