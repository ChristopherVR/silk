import type { Loot } from '../../../zone.ts';
import { MiniBoss } from '../boss.ts';
import { blasts, grab, leap, sweep } from '../moves.ts';

/** Behind the spice wall, in the Pantry. */
export class MousetrapMarshal extends MiniBoss {
  id = 'marshal' as const;
  name = 'The Mousetrap Marshal';
  title = 'Baited, and Waiting';
  hp = 1100; poise = 100; radius = 62; speed = 140; power = 1.3; keep = 130; buttons = 180;
  prize: Loot = { charm: 'medal', wax: 1 };
  moves = {
    snap: sweep(215, 1.5, 30, { windup: 54 }),
    latch: sweep(225, 0.9, 24, { pink: true, windup: 40, weight: 3 }),
    bait: blasts(6, 80, 22, { delay: 66 }),
    hop: leap(140, 26, { ring: 14 }),
    clamp: grab(600, 12, { weight: 2 }),
  };
}
