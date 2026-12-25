import type { Loot } from '../../../zone.ts';
import { MiniBoss } from '../boss.ts';
import { charge, fan, hose, rings, sweep, thrust } from '../moves.ts';

/** Doorkeeper of the Spice Desert. */
export class OldHumps extends MiniBoss {
  id = 'humps' as const;
  name = 'Old Humps';
  title = 'Will Not Be Hurried';
  hp = 1060; poise = 105; radius = 68; speed = 120; power = 1.05; keep = 140; buttons = 170;
  prize: Loot = { wax: 1 };
  moves = {
    kick: sweep(215, 1.3, 22, { windup: 44 }),
    pour: hose(330, 0.26, 10, 80),
    spit: fan('seed', 4, 0.22, 400, { volleys: 2, gap: 26, odd: 1, damage: 13 }),
    bolt: charge(700, 23, { cooldown: 340 }),
    stamp: rings(2, 14, 36, { cooldown: 420 }),
    butt: thrust(280, 26, { pink: true, min: 0 }),
  };
}
