import type { Loot } from '../../../zone.ts';
import { SecretBoss } from '../boss.ts';
import { charge, rite, spiral, stitches, sweep, thrust } from '../moves.ts';

/** Under the arm of the Machine, past three treadles. */
export class Unpicker extends SecretBoss {
  id = 'unpicker' as const;
  name = 'The Unpicker';
  title = 'What Comes After the Last Stitch';
  hp = 1900; poise = 115; radius = 62; speed = 185; power = 1.35; keep = 170; buttons = 640; override wake = 90;
  prize: Loot = { weapon: 'ripper', wax: 3 };
  moves = {
    rip: thrust(390, 24, { pink: true, windup: 38, chain: { to: 'tear', phase: 1, odds: 0.55 } }),
    tear: sweep(240, 1.2, 21, { windup: 40 }),
    row: stitches(9, 54, 21, { lanes: 2 }),
    unravel: spiral('pin', 2, 120, 285, { phase: 1, weight: 2 }),
    dart: charge(840, 23, { bonk: false, windup: 40, cooldown: 260 }),
    frayed: rite('tether', 50, 260, { weight: 2 }),
  };
}
