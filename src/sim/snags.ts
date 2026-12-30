import { addHazard, emit, enemyPower } from './combat.ts';
import { DIFFICULTY } from './data.ts';
import { dist } from './math.ts';
import { isStanding } from './player.ts';
import type { Enemy, MobKind, SnagState, World } from './types.ts';
import type { Zone } from './zone.ts';

interface Point { x: number; y: number }
export type Guard = Point & { kind: MobKind };

/** One of the Machine's snags. Never a compulsory gate. Each has its own way of coming undone. */
export interface Snag {
  id: string;
  name: string;
  kind: 'fight' | 'cut' | 'run';
  points: Point[];
  waves: Guard[][];
  buttons: number;
  /** A time to beat, in ticks. Missing it still pays the ordinary prize. */
  par: number;
  /** A belt or turntable may carry runners in just one direction. */
  reversePar?: number;
}

export const SNAG_WARN = 46;
export const SNAG_HEAL = 0.2;
export const BUTTON_REACH = 82;
export const snagFlag = (s: Snag) => `snag:${s.id}`;
export const snagPrize = (s: Snag, difficulty: World['difficulty'], loop: number, swift = false) =>
  Math.round(s.buttons * (swift ? 1.5 : 1) * DIFFICULTY[difficulty].buttons * (1 + 0.5 * loop));
export const freshSnags = (z: Zone): SnagState[] => (z.snags ?? []).map(() => ({ mask: 0, wave: 0, left: 0, foes: [] }));
export const remaining = (s: Snag, a: SnagState) => s.points.filter((_, i) => !(a.mask & (1 << i)));
const far = (p: Point, q: Point) => dist(p.x, p.y, q.x, q.y);

/** Blades, thrown buttons and a taut line all cut thread. Never let two swings earn the same stitch. */
export function snip(w: World, z: Zone, touches: (p: Point) => boolean): void {
  if (w.fight === 'active') return;
  z.snags?.forEach((s, i) => {
    if (s.kind !== 'cut' || w.flags.includes(snagFlag(s))) return;
    const a = w.snags[i]!;
    s.points.forEach((q, j) => {
      if ((a.mask & (1 << j)) || !touches(q)) return;
      a.mask |= 1 << j;
      emit(w, { e: 'snap', ...q });
      // A severed strand cannot finish striking.
      w.hazards = w.hazards.filter((h) => h.kind !== 'seam' || !((h.x === q.x && h.y === q.y) || (h.x2 === q.x && h.y2 === q.y)));
    });
  });
}

/** The live seam lights up between two uncut ends before it strikes. Stay to one side, roll or cut it. */
function seam(w: World, z: Zone, s: Snag, a: SnagState): void {
  const pins = remaining(s, a);
  if (pins.length < 2 || !w.players.some((p) => isStanding(p) && pins.some((q) => far(p, q) < 630))) return;
  if (a.left && --a.left) return;
  a.left = 164;
  // Only an actual strand may strike. The last and first pins have no thread between them.
  const n = Math.floor(w.tick / 164) % (pins.length - 1);
  const v = pins[n]!;
  const u = pins[n + 1]!;
  addHazard(w, { kind: 'seam', ...v, x2: u.x, y2: u.y, r: 34, delay: 86, life: 8, damage: 12 * (z.depth?.[1] ?? 1) * enemyPower(w) });
}

function buttons(w: World, s: Snag, a: SnagState): void {
  if (a.left) a.left--;
  s.points.forEach((q, j) => {
    if (a.mask & (1 << j) || !w.players.some((p) => isStanding(p) && p.state !== 'fall' && far(p, q) < BUTTON_REACH)) return;
    if (!a.mask) {
      const back = s.reversePar ?? s.par;
      a.left = j === 0 ? s.par : j === s.points.length - 1 ? back : Math.max(s.par, back);
    }
    emit(w, { e: 'chime', ...q, n: s.points.length - remaining(s, a).length });
    a.mask |= 1 << j;
  });
}

function ambush(w: World, s: Snag, a: SnagState, spawn: (o: Guard) => Enemy): void {
  if (a.foes.length) {
    a.foes = a.foes.filter((id) => w.enemies.some((e) => e.id === id && e.hp > 0));
    if (a.foes.length) return;
    if (a.wave === s.waves.length) {
      a.mask = 1;
      return;
    }
  }
  // A puff of lint first, then the regulars. No invisible arena and no one spawning off screen.
  const at = s.points[0]!;
  // A player can turn to fight something behind them for the duration of the
  // warning. A roll or a sprint away still shakes off the ambush.
  const radius = (a.wave ? 680 : 490) + (a.left ? 240 : 0);
  if (!w.players.some((p) => isStanding(p) && far(p, at) < radius)) {
    a.left = 0;
    return;
  }
  if (!a.left) {
    a.left = SNAG_WARN;
    emit(w, { e: 'pins', ...at });
    return;
  }
  if (--a.left) return;
  a.foes = s.waves[a.wave++]!.map((o) => {
    const e = spawn(o);
    emit(w, { e: 'poof', x: e.x, y: e.y });
    return e.id;
  });
}

/** Runs on the host. A finished snag stays undone through wipes and rests, until the next telling. */
export function stepSnags(w: World, z: Zone, spawn: (o: Guard) => Enemy, finish: (s: Snag, i: number, swift: boolean) => void): void {
  if (!z.snags) return;
  for (const b of w.projectiles) if (b.owner) snip(w, z, (p) => far(p, b) < 38 + b.r);
  z.snags?.forEach((s, i) => {
    if (w.flags.includes(snagFlag(s))) return;
    const a = w.snags[i]!;
    if (s.kind === 'run') buttons(w, s, a);
    if (s.kind === 'fight') ambush(w, s, a, spawn);
    if (s.kind === 'cut') seam(w, z, s, a);
    if (a.mask === (1 << s.points.length) - 1) finish(s, i, s.kind === 'run' && a.left > 0);
  });
}
