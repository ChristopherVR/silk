import { dist, normalize } from '../../math.ts';
import type { Enemy, MobKind, Player } from '../../types.ts';
import { Mob, type Turn } from './mob.ts';

/** Just takes it. See `tryPatience` in world.ts for how long. */
export class PracticeDummy extends Mob {
  id: MobKind = 'dummy';
  name = 'Practice Dummy';
  hp = 400; poise = 30; radius = 30; speed = 90;
  sight = 0; range = 0; damage = 0; buttons = 0;
  windup = 1; active = 1; recover = 1;
  acts: MobKind = 'dummy';
  override undying = true;
  override dozes = false;
  override wakes = 'sleep' as const;

  override onHit(e: Enemy, by: Player | null): void {
    if (by) e.mem.fed++;
    if (e.state === 'sleep') e.t = 0;
  }
  /** Shuffles back to its spot and plumps itself up once you leave it be. */
  protected override idle(o: Turn): void {
    const { e } = o;
    if (e.t > 90) e.hp = e.maxHp;
    if (e.t > 90 && dist(e.x, e.y, e.homeX, e.homeY) > 6) this.go(o, ...normalize(e.homeX - e.x, e.homeY - e.y));
  }
  protected attack(): void {}
}
