import type { Loot } from '../../../zone.ts';
import { Keeper } from '../boss.ts';
import { blasts, burst, fan, noose, rings, rite, seams, summon, sweep, thrust } from '../moves.ts';

/** Keeper of the Glasshouse. */
export class DameFloribunda extends Keeper {
  id = 'flora' as const;
  name = 'Dame Floribunda';
  title = 'Twelve Encores and a Light Supper';
  hp = 1450; poise = 110; radius = 84; speed = 90; power = 1.05; keep = 200; buttons = 420; wake = 130;
  override phases = [0.55];
  override enter = ['finale'];
  prize: Loot = { charm: 'evergreen', wax: 3 };
  moves = {
    whip: sweep(285, 1.0, 19, { chain: { to: 'bow', phase: 1, odds: 0.45 } }),
    bow: sweep(290, 1.25, 27, { pink: true, weight: 0 }),
    bite: thrust(470, 27, { pink: true, windup: 42, dash: 2 }),
    highnote: rings(3, 12, 40, { weight: 2, cooldown: 480 }),
    scales: fan('seed', 5, 0.26, 330, { volleys: 3, gap: 18, odd: 1, damage: 12 }),
    brambles: seams(5, 40, 21, { gap: 14 }),
    chorus: summon('sprout', 2),
    pollen: blasts(8, 80, 9, { kind: 'puddle', life: 460, cooldown: 700 }),
    aria: noose(64, 19),
    duet: rite('tether', 56, 270, { weight: 3 }),
    finale: burst('seed', 12, 2, 265, { gap: 36, damage: 12 }),
  };
}
