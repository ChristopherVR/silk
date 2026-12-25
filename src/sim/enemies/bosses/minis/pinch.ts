import type { Loot } from '../../../zone.ts';
import { MiniBoss } from '../boss.ts';
import { charge, fan, sweep, thrust, whirl } from '../moves.ts';

/** Doorkeeper of the Fish Tank. */
export class Pinch extends MiniBoss {
  id = 'pinch' as const;
  name = 'Pinch';
  title = 'Tenant of the Third Teacup';
  hp = 960; poise = 90; radius = 62; speed = 165; power = 1.05; keep = 130; buttons = 170;
  prize: Loot = { wax: 1 };
  moves = {
    claw: sweep(205, 1.1, 18, { windup: 34, chain: { to: 'snip', phase: 1, odds: 0.55 } }),
    snip: thrust(280, 25, { pink: true, weight: 2, min: 0, windup: 40 }),
    scuttle: charge(760, 21, { cooldown: 320 }),
    teacup: whirl(260, 18, 120, { phase: 1, cooldown: 620 }),
    froth: fan('bubble', 5, 0.4, 175, { home: 0.01, r: 20, life: 280, damage: 12, cooldown: 300 }),
  };
}
