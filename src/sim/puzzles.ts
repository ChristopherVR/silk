import { emit, random } from './combat.ts';
import { dist, inArc } from './math.ts';
import { isStanding } from './player.ts';
import type { MobKind, World } from './types.ts';

/**
 * Things that open when you work them out. Each kind is a rule about its parts; a zone says where
 * the parts stand and what they look like. Every one of them can be done alone.
 */
export interface Puzzle {
  id: string;
  /**
   * order: hit the parts in the order listed. The drawing shows each one's number.
   * flip:  hitting a part flips it and its neighbours. All of them on opens it.
   * turn:  hitting a part shows its next face. The first face of each is the right one.
   * step:  stand on every part within `need` ticks of each other.
   * echo:  hit any part and the box plays a tune, three notes long to start with. Hit it back.
   *        Each time you get it right it plays one more, up to the whole of `start`.
   * path:  tread on the parts in the order listed, and on no other in between.
   * whack: something looks out of the parts, one at a time. Hit it `need` times. Misses cost one.
   * lure:  `need` regulars of kind `mob` have to go off, or be beaten, inside the circle.
   */
  kind: 'order' | 'flip' | 'turn' | 'step' | 'lure' | 'echo' | 'path' | 'whack';
  parts: { x: number; y: number }[];
  /** Drawing used for the parts. */
  look: string;
  /** flip, turn: how it is found. echo: the tune, as part numbers. */
  start?: number[];
  /** turn: the letters each part goes round. */
  faces?: string[];
  /** step, lure, path: how close counts. */
  r?: number;
  need?: number;
  mob?: MobKind;
  /** Where the way in will open. */
  gate: { x: number; y: number };
}
export const puzzleFlag = (p: { id: string }) => `puzzle:${p.id}`;

/** One row of numbers per puzzle in the zone; what they mean depends on the kind. */
export const freshPuzzles = (z: { puzzles?: Puzzle[] }): number[][] =>
  (z.puzzles ?? []).map((p) => {
    if (p.kind === 'lure') return [0];
    if (p.kind === 'echo') return [0, Math.min(3, p.start!.length), 0, 0, 0];
    if (p.kind === 'whack') return [0, 0, 0];
    return p.parts.map((_, i) => p.start?.[i] ?? 0);
  });

/** What the numbers of an echo puzzle are. */
export const Echo = { mode: 0, length: 1, at: 2, wait: 3, lit: 4 } as const;
/** ...and of a whack puzzle. `up` is one more than the part showing, or 0. */
export const Whack = { up: 0, left: 1, score: 2 } as const;
const BEAT = 32;
const PEEK = 66;

const isSolved = (p: Puzzle, at: number[]): boolean => {
  switch (p.kind) {
    case 'order': case 'flip': case 'step': case 'path': return at.every((v) => v > 0);
    case 'turn': return at.every((v) => v === 0);
    case 'lure': return at[0]! >= (p.need ?? 1);
    case 'echo': return at[Echo.length]! > p.start!.length;
    case 'whack': return at[Whack.score]! >= (p.need ?? 5);
  }
};
const chime = (w: World, at: { x: number; y: number }, n: number) => emit(w, { e: 'chime', x: at.x, y: at.y, n });

type Zoned = { puzzles?: Puzzle[] };
const open = (w: World, z: Zoned) =>
  (z.puzzles ?? []).flatMap((p, i) => (w.flags.includes(puzzleFlag(p)) || !w.puzzles[i] ? [] : [{ p, at: w.puzzles[i] }]));

/** A swing lands. It rings the nearest thing in reach only. Returns the puzzles this finished. */
export function hitPuzzles(w: World, z: Zoned, from: { x: number; y: number; a: number; range: number }): Puzzle[] {
  const done: Puzzle[] = [];
  for (const { p, at } of open(w, z)) {
    if (p.kind === 'step' || p.kind === 'lure' || p.kind === 'path') continue;
    let i = -1;
    let near = Infinity;
    p.parts.forEach((o, k) => {
      const d = dist(o.x, o.y, from.x, from.y);
      if (d >= near || !inArc(from.x, from.y, from.a, from.range, 0.9, o.x, o.y, 36)) return;
      near = d;
      i = k;
    });
    const o = p.parts[i];
    if (!o) continue;
    if (p.kind === 'order') {
      const next = at.findIndex((v) => !v);
      if (i === next) {
        at[i] = 1;
        chime(w, o, i);
      } else if (!at[i]) {
        // The wrong one: they all fall quiet. If it was the first, it still counts as a start.
        at.fill(0);
        if (i === 0) at[0] = 1;
        emit(w, { e: 'clank', x: o.x, y: o.y });
      }
    } else if (p.kind === 'echo') {
      // While it is playing, listen.
      if (at[Echo.mode] === 1) continue;
      if (at[Echo.mode] === 0) Object.assign(at, { [Echo.mode]: 1, [Echo.at]: 0, [Echo.wait]: 20 });
      else if (p.start![at[Echo.at]!] !== i) {
        Object.assign(at, { [Echo.mode]: 1, [Echo.at]: 0, [Echo.wait]: 70, [Echo.lit]: 0 });
        emit(w, { e: 'clank', x: o.x, y: o.y });
      } else {
        chime(w, o, i);
        Object.assign(at, { [Echo.lit]: i + 1, [Echo.wait]: 600 });
        if (++at[Echo.at]! >= at[Echo.length]!) {
          at[Echo.length]!++;
          Object.assign(at, { [Echo.mode]: 1, [Echo.at]: 0, [Echo.wait]: 60 });
        }
      }
    } else if (p.kind === 'whack') {
      if (at[Whack.up] === i + 1) {
        at[Whack.score]!++;
        // A moment to get your breath, and for it to get somewhere else.
        Object.assign(at, { [Whack.up]: 0, [Whack.left]: 26 });
        chime(w, o, at[Whack.score]!);
      } else {
        at[Whack.score] = Math.max(0, at[Whack.score]! - 1);
        emit(w, { e: 'clank', x: o.x, y: o.y });
      }
    } else if (p.kind === 'flip') {
      for (const k of [i - 1, i, i + 1]) if (at[k] !== undefined) at[k] = at[k] ? 0 : 1;
      chime(w, o, at.filter(Boolean).length);
    } else {
      at[i] = (at[i]! + 1) % p.faces![i]!.length;
      chime(w, o, i);
    }
    if (isSolved(p, at)) done.push(p);
  }
  return done;
}

/** One tick of an echo: play the next note, or tire of waiting for you. */
function stepEcho(w: World, p: Puzzle, at: number[]): void {
  if (at[Echo.mode] === 0 || --at[Echo.wait]! > 0) return;
  if (at[Echo.mode] === 2) return void Object.assign(at, { [Echo.mode]: 0, [Echo.lit]: 0 });
  if (at[Echo.at]! >= at[Echo.length]!) return void Object.assign(at, { [Echo.mode]: 2, [Echo.at]: 0, [Echo.wait]: 600, [Echo.lit]: 0 });
  const i = p.start![at[Echo.at]!++]!;
  Object.assign(at, { [Echo.lit]: i + 1, [Echo.wait]: BEAT });
  chime(w, p.parts[i]!, i);
}

/** Something puts its head out while anybody is near enough to do something about it. */
function stepWhack(w: World, p: Puzzle, at: number[]): void {
  if (--at[Whack.left]! > 0) return;
  if (at[Whack.up] || !w.players.some((q) => isStanding(q) && p.parts.some((o) => dist(o.x, o.y, q.x, q.y) < 420))) {
    return void Object.assign(at, { [Whack.up]: 0, [Whack.left]: 22 });
  }
  at[Whack.up] = 1 + Math.floor(random(w) * p.parts.length);
  // It gets quicker as it gets crosser.
  at[Whack.left] = PEEK - at[Whack.score]! * 4;
}

/** Feet finding their way across. */
function stepPath(w: World, p: Puzzle, at: number[]): void {
  const next = at.findIndex((v) => !v);
  p.parts.forEach((o, i) => {
    if (at[i] || !w.players.some((q) => isStanding(q) && q.state !== 'fly' && q.state !== 'zip' && dist(q.x, q.y, o.x, o.y) < (p.r ?? 34))) return;
    if (i === next) {
      at[i] = 1;
      chime(w, o, i);
    } else if (next > 0 && !at[i]) {
      at.fill(0);
      emit(w, { e: 'clank', x: o.x, y: o.y });
    }
  });
}

/** Everything about a puzzle that happens by itself, or underfoot. A treadle stays down for a while, so one quick pair of legs can do them all. */
export function stepPuzzles(w: World, z: Zoned): Puzzle[] {
  const done: Puzzle[] = [];
  for (const { p, at } of open(w, z)) {
    if (p.kind === 'echo') stepEcho(w, p, at);
    if (p.kind === 'whack') stepWhack(w, p, at);
    if (p.kind === 'path') stepPath(w, p, at);
    if (p.kind === 'step') p.parts.forEach((o, i) => {
      const on = w.players.some((q) => isStanding(q) && dist(q.x, q.y, o.x, o.y) < (p.r ?? 60));
      if (on && !at[i]) chime(w, o, i);
      at[i] = on ? (p.need ?? 240) : Math.max(0, at[i]! - 1);
    });
    if (isSolved(p, at)) done.push(p);
  }
  return done;
}

/** A regular has come to its end at x, y. */
export function feedPuzzles(w: World, z: Zoned, mob: string, x: number, y: number): Puzzle[] {
  const done: Puzzle[] = [];
  for (const { p, at } of open(w, z)) {
    const pot = p.parts[0]!;
    if (p.kind !== 'lure' || p.mob !== mob || dist(x, y, pot.x, pot.y) > (p.r ?? 130)) continue;
    at[0]!++;
    chime(w, pot, at[0]!);
    if (isSolved(p, at)) done.push(p);
  }
  return done;
}
