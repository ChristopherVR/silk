import type { Loot } from '../../../zone.ts';
import { SecretBoss } from '../boss.ts';
import { fan, rings, seams, sweep } from '../moves.ts';

/** Play the comb of the Music Box its own tune. */
export class MaestroMetronome extends SecretBoss {
  id = 'metronome' as const;
  name = 'Maestro Metronome';
  title = 'Never Once Late';
  hp = 1450; poise = 110; radius = 64; speed = 130; power = 1.25; keep = 160; buttons = 420;
  prize: Loot = { weapon: 'baton', charm: 'tempo', wax: 2 };
  moves = {
    // All on the beat: 34 ticks apart, every time. Count, and it cannot touch you.
    tick: sweep(225, 1.25, 20, { windup: 34, chain: { to: 'tock', phase: 1, odds: 0.75 } }),
    tock: sweep(235, 1.25, 24, { pink: true, weight: 0, windup: 34 }),
    beat: rings(4, 15, 34),
    bars: seams(4, 36, 20, { parallel: true, gap: 34, cooldown: 420 }),
    semiquavers: fan('note', 4, 0.3, 340, { volleys: 3, gap: 34, damage: 14 }),
  };
}
