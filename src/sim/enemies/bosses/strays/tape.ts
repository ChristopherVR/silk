import type { Loot } from '../../../zone.ts';
import { Stray } from '../boss.ts';
import { seams, stitches, sweep, thrust, whirl } from '../moves.ts';

/** Reach. Nothing but reach. */
export class LongMeasure extends Stray {
  id = 'tape' as const;
  name = 'Long Measure';
  title = 'Will Take You In';
  hp = 1080; poise = 90; radius = 60; speed = 130; power = 1.12; keep = 210; buttons = 200;
  prize: Loot = { charm: 'inch', wax: 1 };
  moves = {
    snap: thrust(520, 22, { windup: 38, dash: 0, width: 0.1, cooldown: 90, chain: { to: 'recoil', phase: 1, odds: 0.45 } }),
    recoil: sweep(290, 1.1, 24, { pink: true, weight: 0, windup: 44 }),
    yard: sweep(300, 0.9, 18, { windup: 46 }),
    marks: stitches(9, 52, 18, { lanes: 2 }),
    cut: seams(4, 34, 18, { parallel: true, gap: 16 }),
    reel: whirl(280, 17, 110, { phase: 1 }),
  };
}
