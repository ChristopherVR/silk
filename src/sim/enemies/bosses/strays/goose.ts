import type { Loot } from '../../../zone.ts';
import { Stray } from '../boss.ts';
import { charge, fan, gale, leap, rings, sweep, thrust } from '../moves.ts';

/** It is a goose. */
export class Goose extends Stray {
  id = 'goose' as const;
  name = 'Goose';
  title = 'It Is a Goose';
  hp = 1950; poise = 90; radius = 58; speed = 215; power = 1.45; keep = 120; buttons = 420; override wake = 70;
  override phases = [0.5];
  override enter = ['honk'];
  prize: Loot = { weapon: 'quill', wax: 3 };
  moves = {
    peck: thrust(250, 20, { min: 0, windup: 28, recover: 40, cooldown: 70, chain: { to: 'peck', phase: 1, odds: 0.45 } }),
    wing: sweep(215, 1.3, 25, { pink: true, weight: 3, windup: 42 }),
    flap: gale(150, 13, 110, { kind: 'egg', cooldown: 560 }),
    charge: charge(860, 23, { windup: 34, bonk: false, cooldown: 200, chain: { to: 'charge', phase: 2, odds: 0.55 } }),
    egg: fan('egg', 3, 0.3, 360, { bounce: 2, r: 19, life: 260, damage: 15, cooldown: 240 }),
    honk: rings(4, 13, 30, { min: 0, cooldown: 420 }),
    flyby: leap(150, 25, { rings: 2, ring: 12, cooldown: 300 }),
  };
}
