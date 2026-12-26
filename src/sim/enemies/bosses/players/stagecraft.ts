import { addHazard, emit, fire, random, strikeCircle, type Shot } from '../../../combat.ts';
import { TAU, clamp } from '../../../math.ts';
import { DT, type Enemy, type Player, type ShotKind, type World } from '../../../types.ts';
import type { Arena } from '../../../zone.ts';
import { Keeper } from '../boss.ts';
import { alive, turnTo, type Move } from '../moves.ts';

/**
 * The kit for bosses fought from the front row. On a stage a ring's `y` is the boards and its `r` is
 * how far they go to either side; up is minus. The ordinary kit still works where it makes sense
 * (sweeps, fans, spirals); these are the moves that need a floor to jump off.
 */
type Tune = Partial<Omit<Move, 'tick'>>;
/** How high the flies are above the boards. */
export const FLIES = 640;
const every = (t: number, n: number) => t % n === 0;
/** Ticks for something to cross so much of the stage. */
const crossing = (far: number, speed: number) => Math.ceil((far / speed) * 60);
const base = { min: 0, max: 3000, phase: 1, weight: 3 } as const;

export abstract class StageBoss extends Keeper {
  /** How high it hangs, from the boards to the bottom of it. */
  hover = 0;
  wake = 110;

  protected rest(arena: Arena): number {
    return arena.y - this.radius - this.hover;
  }
  /** Keeps its distance on foot, or bobs about in the air. */
  roam(w: World, e: Enemy, goal: Player, arena: Arena): void {
    const off = goal.x - e.x;
    e.dx = Math.sign(off) || 1;
    e.dy = 0;
    const v = this.speed * (e.phase > 1 ? 1.25 : 1) * DT;
    if (Math.abs(off) > this.keep) e.x += e.dx * v;
    else if (Math.abs(off) < this.keep * 0.5) e.x -= e.dx * v * 0.6;
    const y = this.rest(arena) + (this.hover ? Math.sin(w.tick / 34) * 16 : 0);
    e.y += clamp(y - e.y, -7, 7);
  }
  /** Whatever was holding it up lets go, and there it is where anybody can reach it. */
  sag(e: Enemy, arena: Arena): void {
    e.y = Math.min(arena.y - this.radius, e.y + 13);
  }
  keepIn(e: Enemy, arena: Arena): void {
    const room = arena.r - this.radius * 0.8;
    e.x = clamp(e.x, arena.x - room, arena.x + room);
    e.y = clamp(e.y, arena.y - FLIES + this.radius, arena.y - this.radius);
  }
}

/** Something sent along the boards. Jump it. `both`: both ways at once. */
export function skim(kind: ShotKind, damage: number, o: Tune & Pick<Shot, 'r'> & { count?: number; gap?: number; speed?: number; both?: boolean } = {}): Move {
  const { count = 2, gap = 46, speed = 440, r = 24, both = false, ...rest } = o;
  return {
    ...base, pose: 'thrust', windup: 38, active: count * gap, recover: 44, cooldown: 200, turn: 0.2,
    tick: (w, e, t, _target, arena) => {
      if (!every(t, gap)) return;
      for (const s of both ? [-1, 1] : [e.dx < 0 ? -1 : 1]) {
        const from = { x: e.x + s * e.radius * 0.7, y: arena.y - r - 4 };
        fire(w, e, kind, s < 0 ? Math.PI : 0, speed, { from, damage, r, life: crossing(arena.r * 2, speed), pink: t / gap === count - 1 });
      }
      emit(w, { e: 'whoosh', x: e.x, y: e.y });
    },
    ...rest,
  };
}

/** Down out of the flies, everywhere but one gap. */
export function rain(kind: ShotKind, damage: number, o: Tune & Pick<Shot, 'r'> & { waves?: number; gap?: number; speed?: number; step?: number; hole?: number } = {}): Move {
  const { waves = 4, gap = 40, speed = 330, step = 118, hole = 190, r = 15, ...rest } = o;
  return {
    ...base, pose: 'cast', windup: 46, active: waves * gap, recover: 54, cooldown: 420, turn: 0.1,
    tick: (w, e, t, target, arena) => {
      if (!every(t, gap)) return;
      // The gap wanders off from wherever somebody is. Follow it.
      const mark = (target?.x ?? arena.x) + (random(w) < 0.5 ? -1 : 1) * random(w) * 210;
      const open = clamp(mark, arena.x - arena.r + 120, arena.x + arena.r - 120);
      const from = arena.x - arena.r + random(w) * step;
      for (let x = from; x < arena.x + arena.r; x += step) {
        if (Math.abs(x - open) < hole / 2) continue;
        fire(w, e, kind, TAU / 4, speed, { from: { x, y: arena.y - FLIES - 60 }, damage, r, life: crossing(FLIES + 60, speed), pink: Math.abs(x - open) < hole / 2 + step });
      }
    },
    ...rest,
  };
}

/** A wall of them from one side, with a hole in it at a height somebody can get to. */
export function flats(kind: ShotKind, damage: number, o: Tune & Pick<Shot, 'r'> & { waves?: number; gap?: number; speed?: number; hole?: number } = {}): Move {
  const { waves = 2, gap = 84, speed = 330, hole = 178, r = 16, ...rest } = o;
  return {
    ...base, pose: 'cast', windup: 50, active: waves * gap, recover: 60, cooldown: 560, turn: 0.1,
    tick: (w, e, t, _target, arena) => {
      if (!every(t, gap)) return;
      const s = (t / gap + (e.x > arena.x ? 1 : 0)) % 2 ? 1 : -1;
      const open = 60 + random(w) * 190;
      for (let up = 26; up < FLIES - 120; up += 64) {
        const off = Math.abs(up - open);
        if (off < hole / 2) continue;
        fire(w, e, kind, s < 0 ? 0 : Math.PI, speed, { from: { x: arena.x + s * (arena.r + 40), y: arena.y - up }, damage, r, life: crossing(arena.r * 2 + 80, speed), pink: off < hole / 2 + 64 });
      }
      emit(w, { e: 'whoosh', x: arena.x + s * arena.r, y: arena.y - 200 });
    },
    ...rest,
  };
}

/** Things let go of up in the flies: a line down to the boards, a moment to get out of it, and then the thing. */
export function drops(count: number, width: number, damage: number, o: Tune & { waves?: number; gap?: number; delay?: number } = {}): Move {
  const { waves = 1, gap = 46, delay = 52, ...rest } = o;
  return {
    ...base, pose: 'cast', windup: 34, active: waves * gap + 4, recover: 50, cooldown: 320, turn: 0.1,
    tick: (w, e, t, _target, arena) => {
      if (!every(t, gap) || t / gap >= waves) return;
      const marks = alive(w).map((p) => p.x);
      while (marks.length < count) marks.push(arena.x + (random(w) * 2 - 1) * (arena.r - width));
      for (const x of marks) addHazard(w, { kind: 'seam', x, y: arena.y - FLIES - 80, x2: x, y2: arena.y - width * 0.6, r: width, delay, warn: delay, life: 9, damage: damage * e.power });
    },
    ...rest,
  };
}

/** Half the boards go. Be on the other half, or on something above them. */
export function trapdoor(damage: number, o: Tune & { delay?: number; whole?: boolean } = {}): Move {
  const { delay = 78, whole = false, ...rest } = o;
  return {
    ...base, pose: 'clench', windup: 34, active: 12, recover: 64, cooldown: 480, turn: 0,
    tick: (w, e, t, target, arena) => {
      if (t) return;
      const s = (target?.x ?? arena.x) < arena.x ? -1 : 1;
      const [x, x2] = whole ? [arena.x - arena.r + 30, arena.x + arena.r - 30] : [arena.x + s * 40, arena.x + s * (arena.r - 30)];
      addHazard(w, { kind: 'seam', x, y: arena.y - 14, x2, y2: arena.y - 14, r: 40, delay, warn: delay, life: 14, damage: damage * e.power });
    },
    ...rest,
  };
}

/** Right across from one side to the other: along the boards, or `high` over everybody's head. */
export function pass(speed: number, damage: number, o: Tune & { high?: boolean; trail?: boolean } = {}): Move {
  const { high = false, trail = false, ...rest } = o;
  return {
    ...base, pose: 'roll', windup: 48, active: 240, recover: 52, cooldown: 460, turn: 0,
    start: (_w, e, target) => {
      e.dx = (target?.x ?? 0) < e.x ? -1 : 1;
      e.dy = 0;
    },
    tick: (w, e, t, _target, arena) => {
      if (t === 0) emit(w, { e: 'whoosh', x: e.x, y: e.y });
      e.x += e.dx * speed * (e.phase > 1 ? 1.12 : 1) * DT;
      e.y += clamp(arena.y - e.radius - (high ? 250 : 0) - e.y, -13, 13);
      if (trail && every(t, 9)) addHazard(w, { kind: 'fire', x: e.x, y: arena.y - 20, r: 40, delay: 14, warn: 14, life: 150, damage: 10 * e.power });
      strikeCircle(w, e, e.radius * 0.86, { damage, knock: 640 });
      if ((e.x - arena.x) * e.dx > arena.r - e.radius) e.t = 9999;
    },
    ...rest,
  };
}

/** Up, over and down on somebody, and what that does to the boards runs off both ways. */
export function pounce(r: number, damage: number, o: Tune & { fly?: number; height?: number; kind?: ShotKind } = {}): Move {
  const { fly = 46, height = 300, kind = 'dust', ...rest } = o;
  return {
    ...base, pose: 'leap', windup: 30, active: fly + 6, recover: 58, cooldown: 280, turn: 0.1,
    start: (_w, e, target) => {
      e.tx = target?.x ?? e.x;
      e.homeY = e.y;
    },
    tick: (w, e, t, target, arena) => {
      const floor = arena.y - e.radius;
      if (t < fly * 0.5 && target) e.tx += clamp(target.x - e.tx, -6, 6);
      e.ty = arena.y;
      if (t < fly) {
        e.x += (e.tx - e.x) / (fly - t);
        const k = (t + 1) / fly;
        e.y = e.homeY + (floor - e.homeY) * k - 4 * height * k * (1 - k);
      } else if (t === fly) {
        e.y = floor;
        emit(w, { e: 'slam', x: e.x, y: arena.y });
        strikeCircle(w, e, r, { damage, knock: 620 });
        for (const s of [-1, 1]) fire(w, e, kind, s < 0 ? Math.PI : 0, 470, { from: { x: e.x + s * e.radius, y: arena.y - 24 }, damage: damage * 0.6, r: 20, life: 130 });
      }
    },
    ...rest,
  };
}

/** Down on somebody and up again on the other side, like a gull after a chip. */
export function swoop(damage: number, o: Tune & { fly?: number } = {}): Move {
  const { fly = 74, ...rest } = o;
  return {
    ...base, pose: 'roll', windup: 44, active: fly, recover: 46, cooldown: 300, turn: 0.1,
    tick: (w, e, t, target, arena) => {
      if (t === 0) {
        [e.homeX, e.homeY, e.tx] = [e.x, e.y, target?.x ?? arena.x];
        e.dx = Math.sign(e.tx - e.x) || 1;
        e.dy = 0;
        emit(w, { e: 'whoosh', x: e.x, y: e.y });
      }
      const k = (t + 1) / fly;
      e.x = e.homeX + (e.tx - e.homeX) * 2 * k;
      e.y = e.homeY + (arena.y - e.radius * 0.8 - e.homeY) * 4 * k * (1 - k);
      strikeCircle(w, e, e.radius * 0.86, { damage, knock: 560 });
    },
    ...rest,
  };
}

/** A wind along the boards, with things in it. */
export function draught(force: number, kind: ShotKind, damage: number, ticks: number, o: Tune & { speed?: number } = {}): Move {
  const { speed = 430, ...rest } = o;
  return {
    ...base, pose: 'cast', windup: 48, active: ticks, recover: 56, cooldown: 640, turn: 0.05, weight: 2,
    start: (_w, e, target) => void (e.tx = (target?.x ?? 0) < e.x ? -1 : 1),
    tick: (w, e, t, _target, arena) => {
      if (t === 0) emit(w, { e: 'whoosh', x: e.x, y: e.y });
      w.wind = { x: e.tx * force * Math.min(1, t / 30, (ticks - t) / 20), y: 0 };
      if (!every(t, 26)) return;
      const up = 30 + Math.floor(random(w) * 4) * 78;
      fire(w, e, kind, e.tx < 0 ? Math.PI : 0, speed, { from: { x: arena.x - e.tx * (arena.r + 30), y: arena.y - up }, damage, r: 16, life: crossing(arena.r * 2 + 60, speed), pink: every(t, 78) });
    },
    ...rest,
  };
}

/** Shots that come after you, slowly. */
export const strays = (kind: ShotKind, count: number, damage: number, o: Tune & Shot & { speed?: number; gap?: number } = {}): Move => {
  const { speed = 190, gap = 24, home = 0.022, life = 300, r = 19, damage: _d, pink: _p, bounce: _b, from: _f, ...rest } = o;
  return {
    ...base, pose: 'spit', windup: 38, active: count * gap, recover: 44, cooldown: 420, turn: 0.1,
    tick: (w, e, t, target) => {
      if (!every(t, gap)) return;
      if (target) turnTo(e, target.x, target.y, 0.4);
      const n = t / gap;
      fire(w, e, kind, Math.atan2(e.dy, e.dx) + (n % 2 ? 0.7 : -0.7), speed, { damage, r, home, life, pink: n % 2 === 0 });
      emit(w, { e: 'pins', x: e.x, y: e.y });
    },
    ...rest,
  };
};
