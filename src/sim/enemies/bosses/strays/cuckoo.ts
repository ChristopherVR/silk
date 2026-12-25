import type { Loot } from '../../../zone.ts';
import { Stray } from '../boss.ts';
import { fan, hands, rings, sweep, thrust } from '../moves.ts';

/** The floor is a clock face and she is the works. */
export class GrannyQuarterPast extends Stray {
  id = 'cuckoo' as const;
  name = 'Granny Quarter-Past';
  title = 'Shouting the Hour Since Winter';
  hp = 1200; poise = 95; radius = 66; speed = 120; power = 1.12; keep = 140; buttons = 220; override wake = 90;
  override phases = [0.5];
  override enter = ['overtime'];
  prize: Loot = { charm: 'chime', wax: 2 };
  moves = {
    pendulum: sweep(225, 1.3, 18, { windup: 40, chain: { to: 'swingback', phase: 1, odds: 0.5 } }),
    swingback: sweep(235, 1.3, 24, { pink: true, weight: 0 }),
    cuckoo: thrust(400, 23, { windup: 34, dash: 0, width: 0.13, cooldown: 150 }),
    chimes: rings(3, 13, 42, { cooldown: 420 }),
    tick: hands(2, 26, 17),
    springs: fan('spark', 3, 0.4, 330, { bounce: 2, r: 16, life: 260, damage: 13, cooldown: 280 }),
    overtime: hands(3, 26, 17, { phase: 2, gap: 7, cooldown: 620 }),
  };
}
