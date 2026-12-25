import type { Loot } from '../../../zone.ts';
import { Stray } from '../boss.ts';
import { burst, charge, hose, leap, sweep, thrust } from '../moves.ts';

/** Behind the taps, on the far side of the pump. Holds a great deal, and lets it all go at once. */
export class OldSoak extends Stray {
  id = 'soak' as const;
  name = 'Old Soak';
  title = 'Has Mopped Up Worse';
  hp = 1320; poise = 115; radius = 68; speed = 120; power = 1.18; keep = 140; buttons = 220;
  prize: Loot = { charm: 'sponge', wax: 2 };
  moves = {
    swab: sweep(225, 1.3, 20, { windup: 42 }),
    squeeze: burst('drop', 12, 3, 260, { phase: 1, damage: 12, gap: 32, cooldown: 420, recover: 90 }),
    squirt: hose(360, 0.2, 10, 90),
    splat: leap(165, 25),
    spill: charge(600, 21, { trail: 'puddle' }),
    wring: thrust(290, 25, { pink: true, min: 0 }),
  };
}
