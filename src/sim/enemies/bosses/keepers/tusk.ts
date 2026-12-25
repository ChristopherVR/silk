import type { Loot } from '../../../zone.ts';
import { Keeper } from '../boss.ts';
import { charge, curtain, fan, gale, leap, rite, spokes, sweep, thrust } from '../moves.ts';

/** Keeper of the Snow Globe. */
export class CommodoreTusk extends Keeper {
  id = 'tusk' as const;
  name = 'Commodore Tusk';
  title = 'Last Ship Out of the Ice';
  hp = 1500; poise = 125; radius = 88; speed = 115; power = 1.05; keep = 165; buttons = 420; wake = 120;
  override phases = [0.55];
  override enter = ['icebreaker'];
  prize: Loot = { charm: 'bosun', wax: 3 };
  moves = {
    cutlass: sweep(245, 1.1, 21, { chain: { to: 'salute', phase: 1, odds: 0.45 } }),
    salute: sweep(260, 1.25, 28, { pink: true, weight: 0 }),
    tusks: thrust(380, 27, { pink: true }),
    bellyflop: leap(195, 32),
    slide: charge(780, 25, { trail: 'puddle', cooldown: 460 }),
    snowballs: fan('ice', 3, 0.34, 360, { r: 22, volleys: 3, gap: 20, odd: 1, damage: 16 }),
    broadside: curtain('ice', 17),
    whiteout: gale(140, 13, 170, { kind: 'ice' }),
    allhands: rite('soak', 96, 230, { weight: 3 }),
    icebreaker: spokes(7, 30, 23, { phase: 2, waves: 3 }),
  };
}
