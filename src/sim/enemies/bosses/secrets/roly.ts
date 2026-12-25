import type { Loot } from '../../../zone.ts';
import { SecretBoss } from '../boss.ts';
import { charge, fan, rings, sweep } from '../moves.ts';

/** Behind the lettered blocks in the Attic. */
export class RolyPoly extends SecretBoss {
  id = 'roly' as const;
  name = 'Roly-Poly';
  title = 'Never Once Fell Down';
  hp = 1300; poise = 175; radius = 64; speed = 150; power = 1.12; keep = 140; buttons = 340;
  prize: Loot = { charm: 'wobble', wax: 2 };
  moves = {
    bump: sweep(205, Math.PI, 19, { windup: 42 }),
    tilt: sweep(230, 1.2, 25, { pink: true, weight: 3 }),
    // Knocking it over is the wall's job: its poise is far too good for yours.
    bowl: charge(800, 23, { weight: 5, cooldown: 260 }),
    wobble: rings(3, 15, 32),
    marbles: fan('ball', 3, 0.45, 330, { bounce: 3, r: 20, life: 340, cooldown: 320 }),
  };
}
