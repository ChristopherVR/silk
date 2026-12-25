import type { Loot } from '../../../zone.ts';
import { Keeper } from '../boss.ts';
import { curtain, fan, gale, grab, noose, rite, stitches, sweep, thrust, whirl } from '../moves.ts';

/** Keeper of the Fish Tank. */
export class ProfessorOctavo extends Keeper {
  id = 'octavo' as const;
  name = 'Professor Octavo';
  title = 'Doctor of Deep Water';
  hp = 1600; poise = 115; radius = 86; speed = 110; power = 1.05; keep = 185; buttons = 420; wake = 120;
  override phases = [0.55];
  override enter = ['eightfold'];
  prize: Loot = { charm: 'pearl', wax: 3 };
  moves = {
    ruler: sweep(260, 1.1, 21, { chain: { to: 'correction', phase: 1, odds: 0.45 } }),
    correction: sweep(270, 1.3, 27, { pink: true, weight: 0 }),
    pointer: thrust(420, 25, { pink: true, windup: 42, dash: 3 }),
    ink: fan('ink', 6, 0.34, 215, { r: 22, home: 0.009, life: 300, damage: 14, cooldown: 260 }),
    eightfold: stitches(8, 56, 20, { lanes: 8, weight: 3, cooldown: 420, min: 0 }),
    hug: grab(620, 12),
    bubbles: curtain('bubble', 15, { r: 21, speed: 235, gap: 92 }),
    footnotes: noose(62, 19),
    whirlpool: gale(130, 13, 160, { pull: true, kind: 'bubble', phase: 2 }),
    quiz: rite('pads', 58, 420, { weight: 3 }),
    diving: whirl(290, 22, 150),
  };
}
