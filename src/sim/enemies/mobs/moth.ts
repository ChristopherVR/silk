import { fire } from '../../combat.ts';
import type { MobKind } from '../../types.ts';
import { Mob, type Turn } from './mob.ts';

/** Keeps its distance, flits in loops, and dive-dusts. */
export class ClothesMoth extends Mob {
  id: MobKind = 'moth';
  name = 'Clothes Moth';
  hp = 34; poise = 14; radius = 24; speed = 190;
  sight = 520; range = 300; damage = 12; buttons = 14;
  windup = 26; active = 10; recover = 50;
  acts: MobKind = 'moth';
  override flies = true;

  /** In loops rather than straight at you. */
  protected override approach(o: Turn, nx: number, ny: number): void {
    const s = Math.sin(o.e.t * 0.07 + o.e.id);
    this.go(o, nx - ny * s * 1.4, ny + nx * s * 1.4);
  }
  protected override brace(o: Turn): void {
    this.go(o, -o.e.dx, -o.e.dy, 0.6);
  }
  protected attack({ w, e }: Turn): void {
    if (e.t === 1) for (const k of [-0.22, 0, 0.22]) fire(w, e, this.throws ?? 'dust', Math.atan2(e.dy, e.dx) + k, 260, { damage: this.damage, r: 14, life: 110, pink: k === 0 });
  }
  protected override rest(o: Turn): void {
    this.go(o, -o.e.dx, -o.e.dy, 0.7);
  }
}
