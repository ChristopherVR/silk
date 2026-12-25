import { addHazard, emit } from '../../combat.ts';
import type { MobKind } from '../../types.ts';
import { Mob, type Turn } from './mob.ts';

/** Lobs nutmegs over your head. */
export class NutmegBeetle extends Mob {
  id: MobKind = 'scarab';
  name = 'Nutmeg Beetle';
  hp = 68; poise = 34; radius = 30; speed = 95;
  sight = 660; range = 520; damage = 19; buttons = 20;
  windup = 46; active = 10; recover = 74;
  acts: MobKind = 'scarab';

  protected attack({ w, e, near }: Turn): void {
    if (e.t !== 1 || !near) return;
    // Aims at where you are standing now, and one where you are heading.
    for (const k of [0, 1]) addHazard(w, { kind: 'blast', x: near.x + e.dx * k * 95, y: near.y + e.dy * k * 95, r: 68, delay: 52 + k * 16, warn: 52 + k * 16, life: 9, damage: this.damage * e.power });
    emit(w, { e: 'pop', x: e.x, y: e.y });
  }
}
