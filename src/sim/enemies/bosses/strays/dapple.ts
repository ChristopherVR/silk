import type { Loot } from '../../../zone.ts';
import { Stray } from '../boss.ts';
import { charge, leap, stitches, sweep, thrust } from '../moves.ts';

/** Behind the wall of the loft. Never stops running for long. */
export class Dapple extends Stray {
  id = 'dapple' as const;
  name = 'Dapple';
  title = 'Ten Thousand Miles, One Room';
  hp = 1950; poise = 105; radius = 66; speed = 190; power = 1.28; keep = 160; buttons = 320; override wake = 90;
  override phases = [0.5];
  override enter = ['gallop'];
  prize: Loot = { charm: 'horseshoe', wax: 3 };
  moves = {
    rock: sweep(225, 1.2, 20, { windup: 36, chain: { to: 'rear', phase: 1, odds: 0.45 } }),
    rear: leap(150, 24, { min: 0, ring: 13, cooldown: 180 }),
    canter: charge(780, 23, { cooldown: 260 }),
    lance: thrust(340, 26, { pink: true, min: 0 }),
    buck: sweep(210, Math.PI, 21, { windup: 40, cooldown: 160, recover: 60 }),
    gallop: charge(900, 22, { phase: 2, windup: 32, bonk: false, cooldown: 220, chain: { to: 'gallop', phase: 2, odds: 0.6 } }),
    parade: stitches(8, 52, 20, { lanes: 3 }),
  };
}
