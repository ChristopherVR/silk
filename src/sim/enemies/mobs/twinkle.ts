import { emit, strikeCircle } from '../../combat.ts';
import { DT, type MobKind } from '../../types.ts';
import { Mob, type Turn } from './mob.ts';

/** Leaps on you, and ripples. */
export class FallenStar extends Mob {
  id: MobKind = 'twinkle';
  name = 'Fallen Star';
  hp = 50; poise = 20; radius = 26; speed = 150;
  sight = 540; range = 330; damage = 16; buttons = 18;
  windup = 26; active = 42; recover = 52;
  acts: MobKind = 'twinkle';

  protected attack(o: Turn): void {
    const { w, e } = o;
    const k = e.t / this.active;
    o.vx = (e.tx - e.x) / (Math.max(1, this.active - e.t) * DT);
    o.vy = (e.ty - e.y) / (Math.max(1, this.active - e.t) * DT);
    e.z = 4 * 90 * k * (1 - k);
    if (e.t < this.active) return;
    e.z = 0;
    o.vx = o.vy = 0;
    strikeCircle(w, e, 58, this.blow);
    w.rings.push({ id: w.nextId++, x: e.x, y: e.y, r: 40, speed: 270, max: 190, damage: 9 * e.power, delay: 0, struck: [] });
    emit(w, { e: 'slam', x: e.x, y: e.y });
  }
}
