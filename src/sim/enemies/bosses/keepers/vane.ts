import type { Loot } from '../../../zone.ts';
import { Keeper } from '../boss.ts';
import { blasts, charge, fan, gale, leap, rite, spiral, sweep, thrust } from '../moves.ts';

/** Keeper of the Windowsill. */
export class AdmiralVane extends Keeper {
  id = 'vane' as const;
  name = 'Admiral Vane';
  title = 'Always Right About the Weather';
  hp = 1720; poise = 105; radius = 72; speed = 170; power = 1.14; keep = 190; buttons = 520; wake = 110;
  override phases = [0.55];
  override enter = ['squall'];
  prize: Loot = { weapon: 'arrow', charm: 'compass', wax: 2 };
  moves = {
    peck: sweep(230, 1.1, 20, { windup: 38, chain: { to: 'spur', phase: 1, odds: 0.45 } }),
    spur: sweep(250, 1.25, 26, { pink: true, weight: 0 }),
    arrow: thrust(420, 25, { pink: true, windup: 44, dash: 6 }),
    bearing: charge(760, 24, { cooldown: 330 }),
    plume: fan('feather', 7, 0.24, 330, { volleys: 2, gap: 24, odd: -1, damage: 14 }),
    squall: gale(150, 14, 190, { kind: 'feather', phase: 1, cooldown: 700 }),
    swoop: leap(150, 27),
    hail: blasts(8, 78, 22, { waves: 2 }),
    points: rite('pads', 50, 400, { phase: 2, weight: 3 }),
    spinner: spiral('feather', 4, 140, 270, { damage: 13 }),
  };
}
