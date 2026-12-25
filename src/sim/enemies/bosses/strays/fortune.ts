import type { Loot } from '../../../zone.ts';
import { Stray } from '../boss.ts';
import { curtain, fan, meteors, rite, seams, sweep } from '../moves.ts';

/** Everything she does, she tells you first. */
export class MadamePerhaps extends Stray {
  id = 'fortune' as const;
  name = 'Madame Perhaps';
  title = 'Saw You Coming';
  hp = 1220; poise = 95; radius = 66; speed = 130; power = 1.05; keep = 190; buttons = 260; override wake = 100;
  override phases = [0.5];
  override enter = ['fate'];
  prize: Loot = { charm: 'tealeaf', wax: 2 };
  moves = {
    shawl: sweep(225, 1.2, 18, { chain: { to: 'reversed', phase: 1, odds: 0.45 } }),
    reversed: sweep(240, 1.2, 25, { pink: true, weight: 0 }),
    cards: fan('card', 5, 0.22, 430, { volleys: 3, gap: 20, odd: 1, damage: 13 }),
    foretold: meteors(5, 70, 19, { ripple: 10 }),
    lifeline: seams(4, 34, 19, { gap: 16 }),
    crossed: rite('tether', 54, 260, { weight: 2 }),
    moths: fan('star', 3, 0.5, 210, { home: 0.013, r: 17, life: 300, damage: 13, cooldown: 340 }),
    fate: curtain('card', 14, { phase: 2, waves: 3, gap: 80 }),
  };
}
