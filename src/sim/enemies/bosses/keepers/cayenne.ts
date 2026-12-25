import type { Loot } from '../../../zone.ts';
import { Keeper } from '../boss.ts';
import { blasts, charge, fan, gale, leap, rite, sweep, thrust } from '../moves.ts';

/** Keeper of the Spice Desert. */
export class DuchessCayenne extends Keeper {
  id = 'cayenne' as const;
  name = 'Duchess Cayenne';
  title = 'The Hottest Thing in the Jar';
  hp = 1350; poise = 100; radius = 76; speed = 185; power = 1.02; keep = 175; buttons = 420; wake = 110;
  override phases = [0.55];
  override enter = ['flambe'];
  prize: Loot = { charm: 'chilli', wax: 3 };
  moves = {
    pincer: sweep(215, 1.15, 18, { windup: 32, chain: { to: 'nip', phase: 1, odds: 0.55 } }),
    nip: sweep(235, 1.3, 25, { pink: true, weight: 0, windup: 46 }),
    sting: thrust(450, 27, { windup: 40, dash: 3, chain: { to: 'sting', phase: 2, odds: 0.4 } }),
    stitchup: thrust(310, 9, { pin: true, weight: 2, cooldown: 620, windup: 50 }),
    burrow: leap(150, 25, { under: true, rings: 0, windup: 30, cooldown: 300, chain: { to: 'burrow', phase: 2, odds: 0.4 } }),
    peppercorns: fan('seed', 9, 0.16, 380, { volleys: 2, gap: 22, damage: 13 }),
    sizzle: blasts(7, 82, 11, { kind: 'fire', life: 360, cooldown: 620 }),
    sinkhole: gale(125, 12, 150, { pull: true, kind: 'seed' }),
    dishes: rite('pads', 56, 410, { weight: 3 }),
    flambe: charge(700, 24, { trail: 'fire', phase: 2, bonk: false, cooldown: 380 }),
  };
}
