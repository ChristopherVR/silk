import type { Loot } from '../../../zone.ts';
import { MiniBoss } from '../boss.ts';
import { burst, charge, meteors, sweep, thrust } from '../moves.ts';

/** Doorkeeper of the Paper Moon. */
export class LittleComet extends MiniBoss {
  id = 'comet' as const;
  name = 'Little Comet';
  title = 'Runs Rings Round You';
  hp = 880; poise = 80; radius = 54; speed = 215; power = 1; keep = 170; buttons = 170;
  prize: Loot = { wax: 1 };
  moves = {
    dash: charge(880, 20, { windup: 36, bonk: false, cooldown: 170, chain: { to: 'dash', phase: 1, odds: 0.45 } }),
    crash: charge(760, 22, { windup: 48, cooldown: 480 }),
    cartwheel: sweep(190, 1.4, 18, { windup: 38 }),
    tag: thrust(270, 23, { pink: true, min: 0 }),
    sparkle: burst('star', 11, 2, 260, { phase: 1, windup: 48, recover: 70, cooldown: 420, damage: 12 }),
    wish: meteors(4, 64, 18, { ripple: 9 }),
  };
}
