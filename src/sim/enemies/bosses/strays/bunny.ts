import type { Loot } from '../../../zone.ts';
import { Egg } from '../boss.ts';
import { burst, charge, leap, summon, sweep, thrust } from '../moves.ts';

/** Very small. Would you like to pat it? */
export class OrdinaryBunny extends Egg {
  id = 'bunny' as const;
  name = 'A Perfectly Ordinary Bunny';
  title = 'Nothing to See Here';
  hp = 2050; poise = 80; radius = 44; speed = 230; power = 1.6; keep = 110; buttons = 500; override wake = 130;
  override phases = [0.85];
  override enter = ['zoomies'];
  prize: Loot = { charm: 'tuft', wax: 4 };
  moves = {
    hop: leap(110, 18, { ring: 9, rings: 1, min: 0, windup: 22, recover: 46, cooldown: 90, weight: 4 }),
    nibble: thrust(230, 19, { min: 0, windup: 26, recover: 38, cooldown: 80, phase: 2, chain: { to: 'nibble', phase: 2, odds: 0.5 } }),
    zoomies: charge(980, 22, { phase: 2, windup: 28, bonk: false, cooldown: 200, chain: { to: 'zoomies', phase: 2, odds: 0.6 } }),
    ears: sweep(200, 1.4, 25, { pink: true, phase: 2, windup: 40 }),
    relatives: summon('lint', 3, { phase: 2, cooldown: 900 }),
    down: leap(130, 22, { phase: 2, under: true, rings: 0, windup: 22, cooldown: 260 }),
    fluff: burst('dust', 12, 3, 250, { gap: 28, damage: 12, r: 14 }),
  };
}
