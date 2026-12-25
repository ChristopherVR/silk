import type { Loot } from '../../../zone.ts';
import { MiniBoss } from '../boss.ts';
import { charge, fan, leap, sweep, thrust } from '../moves.ts';

/** Doorkeeper of the Snow Globe. */
export class MisterSlump extends MiniBoss {
  id = 'slump' as const;
  name = 'Mister Slump';
  title = 'He Did Not Melt';
  hp = 980; poise = 95; radius = 64; speed = 130; power = 1.05; keep = 130; buttons = 170;
  prize: Loot = { wax: 1 };
  moves = {
    broom: sweep(210, 1.2, 19, { windup: 40, chain: { to: 'carrot', phase: 1, odds: 0.4 } }),
    carrot: thrust(290, 25, { pink: true, min: 0 }),
    snowball: fan('ice', 3, 0.3, 380, { r: 20, damage: 15 }),
    rollup: charge(640, 22),
    splat: leap(150, 25, { ring: 13 }),
  };
}
