import type { Loot } from '../../../zone.ts';
import { Keeper } from '../boss.ts';
import { blasts, fan, leap, rings, rite, spiral, sweep, thrust } from '../moves.ts';

/** Keeper of the Attic. */
export class JollyJack extends Keeper {
  id = 'jack' as const;
  name = 'Jolly Jack';
  title = 'Springer of the Green Thread';
  hp = 2100; poise = 120; radius = 74; speed = 160; power = 1.3; keep = 170; buttons = 640; wake = 120;
  override phases = [0.55];
  override enter = ['confetti'];
  prize: Loot = { weapon: 'crank', wax: 3 };
  spoils = () => ({ flag: 'thread:green', scene: 'green' });
  moves = {
    slapstick: sweep(225, 1.2, 20, { windup: 30, chain: { to: 'encore', phase: 1, odds: 0.5 } }),
    encore: sweep(245, 1.3, 27, { pink: true, weight: 0, windup: 60 }),
    boing: thrust(450, 28, { pink: true, windup: 38, dash: 4 }),
    popup: leap(140, 26, { under: true, rings: 0, windup: 30, cooldown: 300, weight: 3, chain: { to: 'popup', phase: 2, odds: 0.35 } }),
    juggle: fan('ball', 4, 0.5, 330, { bounce: 4, r: 20, life: 420, cooldown: 360 }),
    cards: fan('card', 5, 0.2, 470, { volleys: 3, gap: 20, odd: 1, damage: 14 }),
    cymbals: rings(2, 18, 40),
    boxes: rite('pads', 62, 420, { weight: 4 }),
    confetti: spiral('card', 3, 170, 270),
    presents: blasts(7, 104, 30, { delay: 74, phase: 2 }),
  };
}
