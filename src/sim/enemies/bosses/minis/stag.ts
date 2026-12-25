import type { Loot } from '../../../zone.ts';
import { MiniBoss } from '../boss.ts';
import { charge, rings, stitches, summon, sweep, thrust } from '../moves.ts';

/** Doorkeeper of the Glasshouse. */
export class SirStag extends MiniBoss {
  id = 'stag' as const;
  name = 'Sir Stag';
  title = 'Champion of the Compost';
  hp = 900; poise = 100; radius = 64; speed = 155; power = 1.05; keep = 140; buttons = 170;
  prize: Loot = { wax: 1 };
  moves = {
    horns: sweep(225, 1.0, 20, { windup: 38 }),
    toss: thrust(320, 26, { pink: true, windup: 42 }),
    joust: charge(860, 24, { windup: 50, cooldown: 260 }),
    challenge: rings(2, 14, 34),
    squires: summon('sprout', 1, { cooldown: 1100 }),
    lances: stitches(8, 52, 20, { lanes: 2 }),
  };
}
