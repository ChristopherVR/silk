import type { Loot } from '../../../zone.ts';
import { SecretBoss } from '../boss.ts';
import { burst, leap, stitches, summon, sweep, thrust } from '../moves.ts';

/** Hit the right pot on the Windowsill, five times over. */
export class CousinPrickle extends SecretBoss {
  id = 'cactus' as const;
  name = 'Cousin Prickle';
  title = 'Nobody Ever Waters It';
  hp = 1200; poise = 95; radius = 62; speed = 145; power = 1.2; keep = 150; buttons = 320;
  prize: Loot = { charm: 'thorns', wax: 2 };
  moves = {
    hug: sweep(195, 1.3, 17, { windup: 52 }),
    jab: thrust(320, 23, { pink: true, windup: 38 }),
    spines: burst('needle', 12, 2, 265, { phase: 1, weight: 3, cooldown: 360, windup: 54, damage: 12 }),
    pothop: leap(145, 24, { ring: 14, cooldown: 240 }),
    roots: stitches(8, 50, 20, { lanes: 2 }),
    gnats: summon('bee', 1, { weight: 1 }),
  };
}
