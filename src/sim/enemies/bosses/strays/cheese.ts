import type { Loot } from '../../../zone.ts';
import { Stray } from '../boss.ts';
import { blasts, carom, noose, rings, summon, sweep } from '../moves.ts';

/** At the back of the cellar. Heavy, and rolls. */
export class BigCheese extends Stray {
  id = 'cheese' as const;
  name = 'The Big Cheese';
  title = 'Runs This Shelf';
  hp = 1200; poise = 125; radius = 72; speed = 105; power = 1.12; keep = 140; buttons = 240; override wake = 90;
  prize: Loot = { charm: 'rind', wax: 2 };
  moves = {
    cleaver: sweep(225, 1.0, 23, { windup: 46, chain: { to: 'offer', phase: 1, odds: 0.45 } }),
    offer: sweep(235, 1.2, 27, { pink: true, weight: 0 }),
    wheel: carom(620, 23, 1),
    mould: blasts(6, 76, 10, { kind: 'puddle', life: 400, cooldown: 620 }),
    holes: noose(60, 18, { rings: 2 }),
    boys: summon('popper', 2, { cooldown: 1000 }),
    stamp: rings(2, 15, 36),
  };
}
