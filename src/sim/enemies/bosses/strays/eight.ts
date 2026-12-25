import type { Loot } from '../../../zone.ts';
import { Stray } from '../boss.ts';
import { burst, carom, fan, leap, sweep, thrust } from '../moves.ts';

/** One rule: everything on this table bounces. */
export class BlackBall extends Stray {
  id = 'eight' as const;
  name = 'The Black Ball';
  title = 'Not Until Last';
  hp = 1200; poise = 105; radius = 64; speed = 150; power = 1.18; keep = 150; buttons = 220;
  override phases = [0.5];
  override enter = ['breakoff'];
  prize: Loot = { charm: 'chalk', wax: 2 };
  moves = {
    carom: carom(700, 21, 2),
    cue: thrust(360, 25, { pink: true, windup: 42 }),
    barge: sweep(200, 1.2, 18, { windup: 38 }),
    rack: fan('ball', 3, 0.36, 380, { bounce: 3, r: 19, life: 300, damage: 14, cooldown: 300 }),
    hop: leap(150, 24, { ring: 13 }),
    breakoff: burst('ball', 10, 2, 270, { bounce: 1, r: 17, life: 240, damage: 13, gap: 44 }),
    trickshot: carom(820, 21, 4, { phase: 2, cooldown: 520 }),
  };
}
