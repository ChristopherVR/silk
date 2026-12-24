import { addHazard, emit, random } from './combat.ts';
import { TAU } from './math.ts';
import { isStanding } from './player.ts';
import type { Player, World } from './types.ts';
import { stopOf } from './voyage.ts';
import { zoneById, type Theme } from './zone.ts';

/**
 * What a place does to you between fights. Built only from wind and floor marks, which every
 * client already understands. Lamps are shelter: nothing lands on anyone standing by one.
 */
type Weather = (w: World) => void;

const LIT = 230;
const outside = (w: World, p: Player) =>
  isStanding(p) && !zoneById(w.zone)!.lamps.some((l) => Math.hypot(l.x - p.x, l.y - p.y) < LIT);

/** Marks near each player who is out in the open: some right on them, some to the side. */
function rain(every: number, n: number, mark: (w: World, x: number, y: number, power: number) => void): Weather {
  return (w) => {
    if (w.tick % every) return;
    const power = 1 + 0.2 * stopOf(w.zone);
    for (const p of w.players) {
      if (!outside(w, p)) continue;
      for (let i = 0; i < n; i++) {
        const a = random(w) * TAU;
        const d = i ? 120 + random(w) * 210 : random(w) * 50;
        mark(w, p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, power);
      }
    }
  };
}

/** A blizzard blows for four seconds out of every sixteen: somebody has picked the globe up. */
const SHAKE = 16 * 60;
const BLOW = 4 * 60;

export const WEATHER: Partial<Record<Theme, Weather>> = {
  globe: (w) => {
    const t = w.tick % SHAKE;
    if (t >= BLOW) return;
    if (t === 0) emit(w, { e: 'whoosh', x: w.players[0]?.x ?? 0, y: w.players[0]?.y ?? 0 });
    const a = Math.floor(w.tick / SHAKE) * 2.4;
    const k = Math.min(1, t / 40, (BLOW - t) / 40) * 125;
    w.wind = { x: Math.cos(a) * k, y: Math.sin(a) * k };
  },
  // Hot sand spits up from below.
  spice: rain(210, 3, (w, x, y, k) => addHazard(w, { kind: 'blast', x, y, r: 62, delay: 66, warn: 66, life: 10, damage: 13 * k })),
  // The tide goes out, and comes in again.
  reef: (w) => {
    w.wind = { x: Math.sin(w.tick / 150) * 62, y: Math.cos(w.tick / 230) * 26 };
  },
  // Spores settle and linger.
  jungle: rain(260, 2, (w, x, y, k) => addHazard(w, { kind: 'puddle', x, y, r: 74, delay: 70, warn: 70, life: 300, damage: 8 * k })),
  // Falling stars, each with a ripple to roll through.
  moon: rain(270, 2, (w, x, y, k) => {
    addHazard(w, { kind: 'blast', x, y, r: 54, delay: 72, warn: 72, life: 8, damage: 14 * k });
    w.rings.push({ id: w.nextId++, x, y, r: 40, speed: 260, max: 210, damage: 8 * k, delay: 72, struck: [] });
  }),
};
