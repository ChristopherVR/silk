import { emit, random, strikeCircle } from '../../combat.ts';
import { normalize } from '../../math.ts';
import { DT, type MobKind } from '../../types.ts';
import { confine } from '../../zone.ts';
import { Mob, lunge, type Turn } from './mob.ts';

/** Ricochets until it runs down. */
export class LooseCog extends Mob {
  id: MobKind = 'cog';
  name = 'Loose Cog';
  hp = 80; poise = 60; radius = 32; speed = 330;
  sight = 560; range = 560; damage = 18; buttons = 20;
  windup = 30; active = 170; recover = 70;
  acts: MobKind = 'cog';

  protected attack(o: Turn): void {
    const { w, e, zone } = o;
    lunge(o, this.speed * 1.35);
    if (e.t % 40 === 1) e.mem.struck = [];
    strikeCircle(w, e, e.radius + 4, { ...this.blow, parryable: false });
    const [tx, ty] = [e.x + o.vx * DT * 2, e.y + o.vy * DT * 2];
    const [x, y] = confine(zone, tx, ty, e.radius, w.open, null);
    const [px, py] = [tx - x, ty - y];
    if (Math.hypot(px, py) <= 0.5) return;
    // Bounce off whichever way the wall pushed back, with a little wobble so it never gets stuck in a groove.
    const [nx, ny] = normalize(-px, -py);
    const dot = e.dx * nx + e.dy * ny;
    const a = Math.atan2(e.dy - 2 * dot * ny, e.dx - 2 * dot * nx) + (random(w) - 0.5) * 0.5;
    e.dx = Math.cos(a);
    e.dy = Math.sin(a);
    emit(w, { e: 'clank', x: e.x, y: e.y });
  }
}
