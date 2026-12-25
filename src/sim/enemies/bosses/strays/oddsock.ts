import type { Loot } from '../../../zone.ts';
import { Stray } from '../boss.ts';
import { fan, grab, leap, summon, sweep, thrust, whirl } from '../moves.ts';

/** He is only looking for somebody. */
export class OddSock extends Stray {
  id = 'oddsock' as const;
  name = 'The Odd Sock';
  title = 'Last Seen in the Wash';
  hp = 1200; poise = 95; radius = 62; speed = 170; power = 1.05; keep = 140; buttons = 240; override wake = 90;
  override phases = [0.5];
  override enter = ['tumble'];
  prize: Loot = { wax: 3 };
  moves = {
    slap: sweep(220, 1.2, 18, { windup: 34, chain: { to: 'heel', phase: 1, odds: 0.5 } }),
    heel: sweep(235, 1.2, 25, { pink: true, weight: 0 }),
    stretch: thrust(430, 23, { windup: 40, dash: 2, width: 0.13 }),
    under: leap(140, 23, { under: true, rings: 0, windup: 30, cooldown: 320, chain: { to: 'under', phase: 2, odds: 0.45 } }),
    swallow: grab(600, 11),
    lint: fan('dust', 6, 0.3, 240, { r: 16, damage: 12 }),
    tumble: whirl(330, 20, 150, { cooldown: 520 }),
    others: summon('sock', 1, { phase: 2, cooldown: 1000 }),
  };
}
