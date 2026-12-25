import { random } from '../combat.ts';
import { TAU } from '../math.ts';
import { isStanding } from '../player.ts';
import type { Player, World } from '../types.ts';
import { stopOf } from '../voyage.ts';
import { zoneById } from '../zone.ts';

const LIT = 230;
/** Lamps are shelter: nothing lands on anyone standing by one. */
const outside = (w: World, p: Player) =>
  isStanding(p) && !zoneById(w.zone)!.lamps.some((l) => Math.hypot(l.x - p.x, l.y - p.y) < LIT);

/** Every so often, `n` marks near each player who is out in the open: some right on them, some to the side. */
export function rain(w: World, every: number, n: number, mark: (x: number, y: number, power: number) => void): void {
  if (w.tick % every) return;
  const power = 1 + 0.2 * stopOf(w.zone);
  for (const p of w.players) {
    if (!outside(w, p)) continue;
    for (let i = 0; i < n; i++) {
      const a = random(w) * TAU;
      const d = i ? 120 + random(w) * 210 : random(w) * 50;
      mark(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, power);
    }
  }
}
