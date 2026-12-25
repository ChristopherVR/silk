import type { Loot } from '../../../zone.ts';
import { Stray } from '../boss.ts';
import { gale, leap, spiral, spokes, summon, sweep, thrust } from '../moves.ts';

/** Mostly not there. Then, very much there. */
export class ThingUnderTheBed extends Stray {
  id = 'underbed' as const;
  name = 'The Thing Under the Bed';
  title = 'You Looked';
  hp = 1560; poise = 105; radius = 72; speed = 165; power = 1.1; keep = 160; buttons = 340; override wake = 110;
  override phases = [0.6, 0.28];
  override enter = ['lightsout', 'lightsout'];
  prize: Loot = { charm: 'nightlight', wax: 3 };
  moves = {
    swat: sweep(240, 1.2, 20, { windup: 36, chain: { to: 'paw', phase: 1, odds: 0.5 } }),
    paw: sweep(250, 1.3, 26, { pink: true, weight: 0 }),
    ankles: leap(145, 25, { under: true, rings: 0, windup: 26, cooldown: 240, weight: 4, chain: { to: 'ankles', phase: 2, odds: 0.5 } }),
    dragdown: thrust(320, 9, { pin: true, weight: 2, cooldown: 600, windup: 50 }),
    dustbunnies: summon('lint', 2, { cooldown: 1000 }),
    eyes: spokes(6, 28, 19, { cooldown: 520 }),
    drawnin: gale(120, 12, 140, { pull: true, kind: 'dust' }),
    lightsout: spiral('dust', 3, 150, 220, { r: 14, gap: 9, damage: 12 }),
  };
}
