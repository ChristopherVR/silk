import { clamp } from '../../../math.ts';
import { DT, type Enemy, type Player, type World } from '../../../types.ts';
import type { Arena, Loot } from '../../../zone.ts';
import { fan, spiral, sweep } from '../moves.ts';
import { StageBoss, drops, flats, pass, rain, skim, trapdoor } from './stagecraft.ts';

/** A sea serpent, in cardboard, on sticks. The sea is cardboard as well, and he is very proud of it. */
export class OldUndertow extends StageBoss {
  id = 'undertow' as const;
  name = 'Old Undertow';
  title = 'Painted on Both Sides';
  hp = 1950; poise = 130; radius = 100; speed = 230; power = 1; keep = 0; buttons = 460;
  override hover = 26;
  override phases = [0.62, 0.3];
  override enter = ['springtide', 'maelstrom'];
  prize: Loot = { charm: 'tideline', wax: 3 };
  moves = {
    lunge: sweep(250, 0.6, 19, { weight: 4, max: 330 }),
    slap: sweep(270, 0.8, 22, { pink: true, max: 340 }),
    spit: fan('ink', 3, 0.26, 400, { damage: 14, volleys: 2, gap: 26, min: 0, max: 3000, weight: 4 }),
    ripple: skim('bubble', 14, { both: true, count: 2, gap: 54, r: 26, speed: 380 }),
    anchors: drops(3, 46, 22, { waves: 2 }),
    crossing: pass(560, 21, { high: true }),
    spray: rain('drop', 13, { waves: 4 }),
    springtide: trapdoor(21, { whole: true, delay: 92, phase: 2 }),
    scenery: flats('bubble', 14, { phase: 2, r: 18 }),
    maelstrom: spiral('bubble', 4, 130, 250, { damage: 13, phase: 3, max: 3000, r: 14 }),
  };

  /** He is on a stick, and the stick goes from one end of the sea to the other whoever is in the way. */
  override roam(w: World, e: Enemy, goal: Player, arena: Arena): void {
    e.dx = Math.sign(goal.x - e.x) || 1;
    e.dy = 0;
    const x = arena.x + Math.sin(w.tick / 150) * arena.r * 0.62;
    e.x += clamp(x - e.x, -this.speed * DT, this.speed * DT);
    e.y += clamp(this.rest(arena) + Math.sin(w.tick / 26) * 22 - e.y, -6, 6);
  }
}
