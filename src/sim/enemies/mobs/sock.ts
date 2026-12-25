import { emit, strikeCircle } from '../../combat.ts';
import type { Enemy, MobKind } from '../../types.ts';
import { Mob, type Turn } from './mob.ts';

/** Travels under the floor, and comes up under you. */
export class SockEel extends Mob {
  id: MobKind = 'sock';
  name = 'Sock Eel';
  hp = 66; poise = 30; radius = 32; speed = 260;
  sight = 460; range = 34; damage = 22; buttons = 20;
  windup = 40; active = 10; recover = 92;
  acts: MobKind = 'sock';

  protected override lurk(e: Enemy): void {
    e.z = -1;
  }
  protected attack({ w, e }: Turn): void {
    if (e.t === 1) {
      e.x = e.tx;
      e.y = e.ty;
      e.z = 0;
      emit(w, { e: 'pop', x: e.x, y: e.y });
    }
    strikeCircle(w, e, 62, { ...this.blow, parryable: false });
  }
}
