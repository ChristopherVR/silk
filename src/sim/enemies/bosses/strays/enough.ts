import type { Loot } from '../../../zone.ts';
import { Egg } from '../boss.ts';
import { charge, fan, spokes, sweep, thrust, whirl } from '../moves.ts';

/** Has been watching how you do it. */
export class PracticeDummyBoss extends Egg {
  id = 'enough' as const;
  name = 'The Practice Dummy';
  title = 'Has Had Enough';
  hp = 1750; poise = 110; radius = 58; speed = 175; power = 1.22; keep = 120; buttons = 340; override wake = 100;
  override phases = [0.5];
  override enter = ['special'];
  prize: Loot = { charm: 'rosette', wax: 2 };
  moves = {
    one: sweep(200, 0.9, 15, { windup: 28, recover: 34, chain: { to: 'two', phase: 1, odds: 0.7 } }),
    two: sweep(205, 0.9, 16, { windup: 20, weight: 0, recover: 38, chain: { to: 'three', phase: 1, odds: 0.6 } }),
    three: thrust(280, 24, { pink: true, weight: 0, windup: 34, min: 0 }),
    heavy: sweep(230, 1.2, 28, { windup: 60, weight: 3 }),
    roll: charge(720, 19, { windup: 26, bonk: false, cooldown: 240, chain: { to: 'heavy', phase: 2, odds: 0.5 } }),
    sling: fan('button', 3, 0.2, 480, { volleys: 2, gap: 18, damage: 13 }),
    spin: whirl(300, 18, 120, { phase: 1 }),
    special: spokes(8, 28, 20, { phase: 2, waves: 3 }),
  };
}
