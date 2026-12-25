import type { Loot } from '../../../zone.ts';
import { Keeper } from '../boss.ts';
import { blasts, fan, gale, grab, seams, sweep, thrust, whirl } from '../moves.ts';

/** Keeper of the Washing Line. */
export class MadameMangle extends Keeper {
  id = 'mangle' as const;
  name = 'Madame Mangle';
  title = 'Wringer of the Blue Thread';
  hp = 1500; poise = 110; radius = 84; speed = 125; power = 1.12; keep = 160; buttons = 420; wake = 110;
  override phases = [0.55];
  override enter = ['flood'];
  prize: Loot = { weapon: 'pinking', wax: 2 };
  spoils = () => ({ flag: 'thread:blue', scene: 'blue' });
  moves = {
    paddle: sweep(240, 1.05, 21, { chain: { to: 'slap', phase: 1, odds: 0.4 } }),
    slap: sweep(255, 1.25, 27, { pink: true, weight: 0 }),
    crack: thrust(430, 24, { windup: 36, dash: 0, width: 0.12, cooldown: 110 }),
    suds: fan('bubble', 7, 0.42, 165, { home: 0.011, r: 21, life: 340, damage: 13, cooldown: 300 }),
    sheets: seams(5, 46, 24, { parallel: true, gap: 15 }),
    gust: gale(135, 14, 170, { kind: 'card' }),
    wring: grab(640, 14),
    flood: blasts(9, 74, 10, { kind: 'puddle', life: 560, phase: 2, cooldown: 800 }),
    cycle: whirl(320, 24, 160),
  };
}
