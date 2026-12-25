import { strikeArc } from '../../combat.ts';
import { angleDiff, clamp } from '../../math.ts';
import type { Enemy, MobKind } from '../../types.ts';
import { Mob, lunge, type Turn } from './mob.ts';

/** Blocks the front, and snaps. */
export class PegCrab extends Mob {
  id: MobKind = 'peg';
  name = 'Peg Crab';
  hp = 74; poise = 44; radius = 32; speed = 105;
  sight = 420; range = 120; damage = 20; buttons = 20;
  windup = 34; active = 8; recover = 54;
  acts: MobKind = 'peg';

  /** Turns slowly: that is the way round it. */
  protected override face({ e }: Turn, nx: number, ny: number): void {
    const a = Math.atan2(e.dy, e.dx);
    const b = a + clamp(angleDiff(a, Math.atan2(ny, nx)), -0.03, 0.03);
    e.dx = Math.cos(b);
    e.dy = Math.sin(b);
  }
  /** A clothes-peg's jaws stop anything from the front unless it is off balance. */
  override blocks(e: Enemy, nx: number, ny: number): boolean {
    return e.state !== 'stagger' && e.state !== 'recover' && e.state !== 'active' && nx * e.dx + ny * e.dy > 0.35;
  }
  protected attack(o: Turn): void {
    lunge(o, 420);
    strikeArc(o.w, o.e, 92, 0.9, this.blow);
  }
}
