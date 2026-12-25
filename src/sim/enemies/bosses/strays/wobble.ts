import type { Loot } from '../../../zone.ts';
import { Stray } from '../boss.ts';
import { blasts, charge, fan, leap, noose, rings, sweep, thrust } from '../moves.ts';

/** The floor is the fight: she leaves herself all over it. */
export class LadyBlancmange extends Stray {
  id = 'wobble' as const;
  name = 'Lady Blancmange';
  title = 'Has Not Set';
  hp = 1300; poise = 120; radius = 72; speed = 105; power = 1.08; keep = 140; buttons = 240; override wake = 90;
  override phases = [0.5];
  override enter = ['trifle'];
  prize: Loot = { charm: 'cherry', wax: 2 };
  moves = {
    jiggle: sweep(220, Math.PI, 18, { windup: 44, recover: 60 }),
    spoon: thrust(330, 26, { pink: true }),
    flop: leap(175, 27, { cooldown: 220 }),
    quiver: rings(3, 13, 34, { cooldown: 380 }),
    cherries: fan('ball', 4, 0.4, 300, { bounce: 2, r: 18, life: 280, damage: 13, cooldown: 300 }),
    dollop: blasts(6, 78, 10, { kind: 'puddle', life: 420, cooldown: 640 }),
    trifle: noose(66, 18, { phase: 2 }),
    slide: charge(620, 22, { trail: 'puddle', phase: 2, bonk: false }),
  };
}
