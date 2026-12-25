import type { Loot } from '../../../zone.ts';
import { MiniBoss } from '../boss.ts';
import { fan, rings, summon, sweep, thrust } from '../moves.ts';

/** In the barracks at the back of the Attic. */
export class SergeantCrackjaw extends MiniBoss {
  id = 'crackjaw' as const;
  name = 'Sergeant Crackjaw';
  title = 'Late of the Toy Box Guard';
  hp = 1350; poise = 100; radius = 62; speed = 150; power = 1.12; keep = 140; buttons = 260;
  prize: Loot = { charm: 'padding', wax: 2 };
  moves = {
    sabre: sweep(220, 1.1, 20, { windup: 36, chain: { to: 'riposte', phase: 1, odds: 0.6 } }),
    riposte: sweep(230, 1.2, 25, { pink: true, weight: 0, windup: 42 }),
    crunch: thrust(330, 27, { pink: true }),
    volley: fan('shot', 6, 0.14, 520, { volleys: 2, gap: 24 }),
    stamp: rings(2, 16, 34),
    reveille: summon('soldier', 2),
  };
}
