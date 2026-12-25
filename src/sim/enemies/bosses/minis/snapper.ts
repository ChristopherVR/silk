import type { Loot } from '../../../zone.ts';
import { MiniBoss } from '../boss.ts';
import { charge, fan, sweep, thrust } from '../moves.ts';

/** At the bottom of the wash tub. */
export class Snapper extends MiniBoss {
  id = 'snapper' as const;
  name = 'Snapper';
  title = 'Terror of the Peg Basket';
  hp = 1050; poise = 90; radius = 60; speed = 175; power = 1.3; keep = 130; buttons = 180;
  prize: Loot = { charm: 'tooth', wax: 1 };
  moves = {
    bite: thrust(290, 24, { pink: true, windup: 36, chain: { to: 'tail', phase: 1, odds: 0.5 } }),
    tail: sweep(210, Math.PI, 18, { windup: 40, recover: 58 }),
    rush: charge(740, 22),
    spit: fan('shot', 5, 0.2, 420, {}),
  };
}
