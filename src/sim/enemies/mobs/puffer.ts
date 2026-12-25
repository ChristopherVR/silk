import { emit, fire } from '../../combat.ts';
import type { MobKind } from '../../types.ts';
import { Mob, type Turn } from './mob.ts';

/** Swells up and goes off in every direction. */
export class PinPuffer extends Mob {
  id: MobKind = 'puffer';
  name = 'Pin Puffer';
  hp = 48; poise = 22; radius = 28; speed = 120;
  sight = 560; range = 210; damage = 13; buttons = 18;
  windup = 50; active = 12; recover = 80;
  acts: MobKind = 'puffer';

  protected attack({ w, e }: Turn): void {
    if (e.t !== 1) return;
    for (let i = 0; i < 8; i++) fire(w, e, 'pin', (i / 8) * Math.PI * 2 + e.id, 270, { damage: this.damage, life: 85, pink: i % 4 === 0 });
    emit(w, { e: 'pins', x: e.x, y: e.y });
  }
}
