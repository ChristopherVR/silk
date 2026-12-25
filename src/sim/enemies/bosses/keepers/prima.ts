import type { Loot } from '../../../zone.ts';
import { Keeper } from '../boss.ts';
import { fan, leap, rings, rite, seams, spiral, sweep, thrust, whirl } from '../moves.ts';

/** Keeper of the Music Box. */
export class DamePirouette extends Keeper {
  id = 'prima' as const;
  name = 'Dame Pirouette';
  title = 'She Who Turns';
  hp = 2250; poise = 115; radius = 70; speed = 180; power = 1.3; keep = 180; buttons = 800; wake = 120;
  override phases = [0.55];
  override enter = ['finale'];
  prize: Loot = { charm: 'slipper', wax: 3 };
  moves = {
    ribbon: sweep(255, 1.15, 20, { windup: 38, chain: { to: 'curtsey', phase: 1, odds: 0.5 } }),
    curtsey: sweep(265, 1.3, 27, { pink: true, weight: 0, windup: 54 }),
    arabesque: thrust(400, 26, { pink: true, windup: 42, dash: 7 }),
    pirouette: whirl(270, 22, 130, { phase: 1, cooldown: 480 }),
    jete: leap(150, 28, { cooldown: 260 }),
    notes: fan('note', 6, 0.26, 300, { volleys: 2, gap: 26, odd: 1, damage: 15 }),
    encircle: rings(3, 17, 32),
    partner: rite('tether', 56, 270, { weight: 3 }),
    finale: spiral('note', 3, 180, 255, { damage: 14 }),
    stave: seams(5, 34, 22, { parallel: true, gap: 16, phase: 2 }),
  };
}
