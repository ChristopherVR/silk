import type { Loot } from '../../../zone.ts';
import { Keeper } from '../boss.ts';
import { blasts, charge, fan, hose, leap, rings, rite, sweep } from '../moves.ts';

/** Keeper of the Pantry. */
export class ChefKettleblack extends Keeper {
  id = 'kettle' as const;
  name = 'Chef Kettleblack';
  title = 'Stoker of the Gold Thread';
  hp = 1480; poise = 110; radius = 86; speed = 115; power = 1.04; keep = 165; buttons = 420; wake = 110;
  override phases = [0.55];
  override enter = ['spill'];
  prize: Loot = { charm: 'whistle', wax: 2 };
  spoils = () => ({ flag: 'thread:gold', scene: 'gold' });
  moves = {
    ladle: sweep(235, 1.1, 22, { chain: { to: 'pan', phase: 1, odds: 0.45 } }),
    pan: sweep(250, 1.2, 29, { pink: true, weight: 0 }),
    spout: hose(400, 0.25, 12, 90),
    burners: blasts(8, 92, 24, { waves: 2 }),
    lid: fan('lid', 1, 0, 460, { bounce: 4, r: 32, life: 330, damage: 24, cooldown: 240 }),
    whistle: rings(2, 17, 36),
    boil: rite('soak', 100, 230, { weight: 4 }),
    hop: leap(180, 32),
    spill: charge(600, 25, { trail: 'fire', phase: 2, bonk: false }),
    roast: blasts(7, 86, 12, { kind: 'fire', life: 420, phase: 2, cooldown: 700 }),
  };
}
