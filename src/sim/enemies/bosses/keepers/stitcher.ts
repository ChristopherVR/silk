import type { Loot } from '../../../zone.ts';
import { Keeper } from '../boss.ts';
import { burst, charge, leap, rite, seams, spiral, stitches, sweep, thrust } from '../moves.ts';

/** Keeper of the Machine. */
export class GreatStitcher extends Keeper {
  id = 'stitcher' as const;
  name = 'The Great Stitcher';
  title = 'She Who Cannot Stop';
  hp = 2900; poise = 150; radius = 104; speed = 105; power = 1.5; keep = 200; buttons = 1200; wake = 130;
  override phases = [0.68, 0.34];
  override enter = ['feed', 'overlock'];
  prize: Loot = { wax: 5 };
  /** With the Moth King's thread in hand, the ending has another page. */
  spoils = (flags: readonly string[]) => ({ flag: 'ended', scene: flags.includes('thread:silver') ? 'truth' : 'ending' });
  moves = {
    arm: sweep(280, 1.05, 21, { chain: { to: 'return', phase: 1, odds: 0.5 } }),
    return: sweep(295, 1.25, 28, { pink: true, weight: 0 }),
    stitchline: stitches(10, 58, 24, {}),
    presser: leap(200, 32),
    shears: thrust(420, 28, { pink: true, chain: { to: 'shears2', phase: 2, odds: 0.7 } }),
    shears2: thrust(430, 26, { pink: true, weight: 0, windup: 30 }),
    seam: seams(4, 40, 24),
    tether: rite('tether', 58, 260, { weight: 4 }),
    bobbins: spiral('pin', 2, 150, 300, { phase: 1 }),
    feed: charge(700, 26, { phase: 2 }),
    zigzag: stitches(9, 54, 22, { lanes: 3, phase: 2 }),
    treadles: rite('pads', 60, 420, { phase: 3, weight: 4 }),
    overlock: burst('pin', 18, 4, 280, { phase: 3, gap: 30 }),
  };
}
