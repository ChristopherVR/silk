import type { Loot } from '../../../zone.ts';
import { Stray } from '../boss.ts';
import { blasts, curtain, gale, hose, meteors, sweep, thrust, whirl } from '../moves.ts';

/** Thirty years beside the front door. */
export class MajorDownpour extends Stray {
  id = 'brolly' as const;
  name = 'Major Downpour';
  title = 'Nobody Goes Out in This';
  hp = 1450; poise = 110; radius = 66; speed = 140; power = 1.05; keep = 150; buttons = 320; override wake = 100;
  override phases = [0.5];
  override enter = ['cloudburst'];
  prize: Loot = { weapon: 'brolly', wax: 2 };
  moves = {
    furled: thrust(390, 26, { pink: true, windup: 40, chain: { to: 'about', phase: 1, odds: 0.4 } }),
    about: sweep(240, 1.2, 20, { windup: 30, weight: 4 }),
    unfurl: hose(270, 0.7, 11, 70, { cooldown: 460 }),
    gust: gale(145, 12, 150, { kind: 'drop' }),
    puddles: blasts(7, 76, 9, { kind: 'puddle', life: 420, cooldown: 640 }),
    twirl: whirl(310, 20, 140, { phase: 1 }),
    cloudburst: meteors(8, 66, 18, { ripple: 9, phase: 2 }),
    sheets: curtain('drop', 14, { phase: 2, r: 13, speed: 330 }),
  };
}
