import type { Loot } from '../../../zone.ts';
import { fan, sweep } from '../moves.ts';
import { StageBoss, pass, pounce, rain, skim, strays, trapdoor } from './stagecraft.ts';

/** Two men in one dragon. Only one of them can see out. */
export class PantomimeDragon extends StageBoss {
  id = 'panto' as const;
  name = 'Front and Back';
  title = 'The Pantomime Dragon';
  hp = 1500; poise = 120; radius = 104; speed = 150; power = 0.95; keep = 300; buttons = 320;
  override phases = [0.55];
  override enter = ['argument'];
  prize: Loot = { charm: 'greasepaint', wax: 2 };
  moves = {
    snap: sweep(235, 0.75, 17, { weight: 5, max: 320 }),
    tail: sweep(260, 0.9, 20, { pink: true, max: 330 }),
    gallop: pass(640, 20),
    embers: skim('spark', 13, { count: 2, weight: 4 }),
    flourish: fan('card', 5, 0.2, 380, { damage: 12, min: 0, max: 3000, weight: 4 }),
    hop: pounce(165, 20),
    confetti: rain('card', 12, { waves: 3 }),
    // After this they are no longer speaking, and the back half steers.
    argument: pass(720, 20, { trail: true, phase: 2, chain: { to: 'hop', phase: 2, odds: 1 } }),
    smoke: strays('dust', 4, 13, { phase: 2 }),
    trap: trapdoor(20, { phase: 2 }),
  };
}
