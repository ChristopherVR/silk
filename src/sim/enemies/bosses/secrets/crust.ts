import type { Loot } from '../../../zone.ts';
import { SecretBoss } from '../boss.ts';
import { blasts, burst, hose, sweep, thrust } from '../moves.ts';

/** In the pie, once the pan is full. */
export class UpperCrust extends SecretBoss {
  id = 'crust' as const;
  name = 'The Upper Crust';
  title = 'He Rose Above';
  hp = 1120; poise = 95; radius = 64; speed = 135; power = 1.2; keep = 150; buttons = 260;
  prize: Loot = { charm: 'crust', wax: 1 };
  moves = {
    serve: sweep(215, 1.1, 20, { chain: { to: 'manners', phase: 1, odds: 0.5 } }),
    manners: sweep(230, 1.2, 25, { pink: true, weight: 0 }),
    fork: thrust(330, 25, { pink: true }),
    crumbs: blasts(6, 84, 21, { delay: 62 }),
    vent: hose(330, 0.26, 11, 80),
    peas: burst('shot', 12, 2, 250, { phase: 1, weight: 2 }),
  };
}
