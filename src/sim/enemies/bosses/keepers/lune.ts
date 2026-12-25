import type { Loot } from '../../../zone.ts';
import { Keeper } from '../boss.ts';
import { charge, curtain, gale, leap, meteors, rite, spiral, spokes, sweep, thrust } from '../moves.ts';

/** Keeper of the Paper Moon. */
export class MonsieurLune extends Keeper {
  id = 'lune' as const;
  name = 'Monsieur Lune';
  title = 'The Man in the Paper Moon';
  hp = 1420; poise = 105; radius = 78; speed = 165; power = 1.05; keep = 200; buttons = 420; wake = 130;
  override phases = [0.6, 0.25];
  override enter = ['moonbeams', 'orbit'];
  prize: Loot = { charm: 'moonbeam', wax: 3 };
  moves = {
    waxing: sweep(245, 1.2, 20, { chain: { to: 'waning', phase: 1, odds: 0.5 } }),
    waning: sweep(260, 1.3, 26, { pink: true, weight: 0 }),
    crook: thrust(400, 26, { pink: true }),
    swoon: leap(170, 29),
    starfall: meteors(6, 74, 22),
    moonbeams: spokes(6, 32, 21, { cooldown: 520 }),
    lullaby: rite('soak', 92, 230, { weight: 3 }),
    hightide: gale(130, 13, 150, { pull: true, kind: 'star', phase: 2 }),
    curtaincall: curtain('star', 16, { phase: 2, waves: 3 }),
    eclipse: charge(840, 24, { phase: 2, bonk: false, cooldown: 280 }),
    orbit: spiral('star', 3, 170, 215, { gap: 9, damage: 13, r: 15 }),
  };
}
