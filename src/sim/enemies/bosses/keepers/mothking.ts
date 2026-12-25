import type { Loot } from '../../../zone.ts';
import { Keeper } from '../boss.ts';
import { charge, fan, gale, rings, rite, spiral, summon, sweep, thrust } from '../moves.ts';

/** Keeper of the dark under the floorboards. */
export class MothKing extends Keeper {
  id = 'mothking' as const;
  name = 'The Moth King';
  title = 'He Who Ate the Ending';
  hp = 2200; poise = 105; radius = 76; speed = 195; power = 1.15; keep = 210; buttons = 1500; wake = 120;
  override phases = [0.6, 0.28];
  override enter = ['eclipse', 'eclipse'];
  prize: Loot = { weapon: 'silver', charm: 'gauze', wax: 5 };
  spoils = () => ({ flag: 'thread:silver', scene: 'silver' });
  moves = {
    wing: sweep(250, 1.2, 20, { windup: 37, chain: { to: 'wingback', phase: 1, odds: 0.55 } }),
    wingback: sweep(265, 1.3, 27, { pink: true, weight: 0, windup: 46 }),
    dive: charge(820, 26, { windup: 38, bonk: false, cooldown: 200, chain: { to: 'dive', phase: 2, odds: 0.5 } }),
    dust: fan('dust', 9, 0.17, 240, { r: 17, volleys: 2, gap: 24, damage: 15 }),
    flutter: rings(2, 17, 38),
    cocoon: thrust(330, 9, { pin: true, weight: 3, cooldown: 560 }),
    moonbeam: rite('soak', 92, 220, { weight: 3 }),
    lanterns: rite('pads', 46, 400, { phase: 2, weight: 3 }),
    swarm: summon('moth', 2),
    gale: gale(120, 14, 150, { pull: true, kind: 'dust', phase: 2 }),
    eclipse: spiral('dust', 3, 170, 225, { r: 14, gap: 9, damage: 13 }),
  };
}
