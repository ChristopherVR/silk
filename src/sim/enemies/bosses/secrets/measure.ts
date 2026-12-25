import type { Loot } from '../../../zone.ts';
import { SecretBoss } from '../boss.ts';
import { charge, seams, sweep, thrust, whirl } from '../moves.ts';

/** Ring the four bells of the drawer in order, and she comes. */
export class MissMeasure extends SecretBoss {
  id = 'measure' as const;
  name = 'Miss Measure';
  title = 'Never an Inch Given';
  hp = 820; poise = 80; radius = 60; speed = 150; power = 1; keep = 190; buttons = 200;
  prize: Loot = { charm: 'tape', wax: 1 };
  moves = {
    lash: thrust(430, 19, { windup: 38, dash: 0, width: 0.12, cooldown: 100, chain: { to: 'snap', phase: 1, odds: 0.4 } }),
    snap: sweep(235, 1.2, 24, { pink: true, weight: 2 }),
    rule: seams(4, 34, 18, { parallel: true, gap: 18 }),
    recoil: whirl(250, 16, 100, { phase: 1 }),
    zip: charge(640, 20),
  };
}
