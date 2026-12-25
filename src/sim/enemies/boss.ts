import { addHazard, damagePoise, emit, fire, isTargetable, pinPlayer, random, setEnemy, strikeArc, strikeCircle, type Shot } from '../combat.ts';
import { DIFFICULTY, PLAYER, SCALE } from '../data.ts';
import { TAU, angleDiff, clamp, dist, normalize } from '../math.ts';
import { isStanding } from '../player.ts';
import { DT, type BossKind, type Enemy, type MobKind, type Player, type Rite, type ShotKind, type World } from '../types.ts';
import type { Arena, Loot } from '../zone.ts';

/** Which set of drawings an attack uses: see client/art/boss.ts. */
export type PoseId = 'sweep' | 'backhand' | 'thrust' | 'spit' | 'leap' | 'roll' | 'clench' | 'cast' | 'spin' | 'grab';

/**
 * Every attack is windup -> active -> recover:
 *  - windup is the telegraph (the client draws the pose and `tell`),
 *  - active is where it hurts,
 *  - recover is the players' turn.
 */
export interface Move {
  pose: PoseId;
  windup: number;
  active: number;
  recover: number;
  /** Distance to the target at which the move is considered. */
  min: number;
  max: number;
  weight: number;
  /** First phase it appears in. */
  phase: number;
  cooldown: number;
  /** Turning speed during windup, radians per tick. It always locks in for the last few ticks. */
  turn: number;
  /** Shape the client inks on the floor during windup. */
  tell?: { range: number; half: number; pink?: boolean };
  start?: (w: World, e: Enemy, target: Player | undefined) => void;
  /** Runs every active tick, t starting at 0. */
  tick: (w: World, e: Enemy, t: number, target: Player | undefined, arena: Arena) => void;
  /** Follow-up that sometimes replaces recovery, from this phase on. */
  chain?: { to: string; phase: number; odds: number };
}

export interface BossDef {
  name: string;
  title: string;
  hp: number;
  poise: number;
  radius: number;
  speed: number;
  /** Damage multiplier for where this boss sits in the story. */
  power: number;
  /** Distance it likes to stalk to. */
  keep: number;
  buttons: number;
  wake: number;
  /** Health fractions at which the next phase begins. */
  phases: number[];
  /** Move that opens phase 2, 3... */
  enter: string[];
  /** One short fight: no scene, no last words, and the mini-boss song. */
  mini?: true;
  /** Behind a puzzle. The scrapbook only hints at it. */
  secret?: true;
  /** Not so much as hinted at until somebody has beaten it. */
  egg?: true;
  /** What everyone gets the first time, on top of buttons. */
  prize?: Loot;
  /** Packs: borrow another boss's body, turned this far round the colour wheel, and a song. */
  looks?: BossKind;
  hue?: number;
  song?: string;
  /** Packs: a picture for a body. `whole`: it comes with its own arms and legs. */
  art?: string;
  whole?: true;
  moves: Record<string, Move>;
}

type Tune = Partial<Omit<Move, 'tick'>>;
const facing = (e: Enemy) => Math.atan2(e.dy, e.dx);
const every = (t: number, n: number) => t % n === 0;
const push = (w: World, e: Enemy, delay: number, damage: number, speed = 430) =>
  w.rings.push({ id: w.nextId++, x: e.x, y: e.y, r: 90, speed, max: 790, damage: damage * e.power, delay, struck: [] });
const alive = (w: World) => w.players.filter((p) => isStanding(p) && p.inArena);

// ---------------------------------------------------------------- attack kit: every boss is assembled from these

export function sweep(range: number, half: number, damage: number, o: Tune & { pink?: boolean } = {}): Move {
  const { pink, ...rest } = o;
  return {
    pose: pink ? 'backhand' : 'sweep', windup: pink ? 52 : 36, active: 7, recover: pink ? 60 : 44, min: 0, max: range + 15, weight: 5, phase: 1, cooldown: 50, turn: pink ? 0.07 : 0.05,
    tell: { range, half, ...(pink ? { pink } : {}) },
    tick: (w, e) => void strikeArc(w, e, range, half, { damage, knock: 430, parryable: !!pink }),
    ...rest,
  };
}

export function thrust(range: number, damage: number, o: Tune & { pink?: boolean; pin?: boolean; dash?: number; width?: number } = {}): Move {
  const { pink, pin, dash = 9, width = 0.17, ...rest } = o;
  return {
    pose: pin ? 'grab' : 'thrust', windup: 44, active: 9, recover: 56, min: 120, max: range + 40, weight: 4, phase: 1, cooldown: 140, turn: 0.075,
    tell: { range: range + 50, half: width, ...(pink ? { pink } : {}) },
    tick: (w, e, t) => {
      if (t < 6) {
        e.x += e.dx * dash;
        e.y += e.dy * dash;
      }
      strikeArc(w, e, range, width + 0.02, { damage, knock: pin ? 0 : 520, parryable: !!pink, ...(pin ? { pin } : {}) });
    },
    ...rest,
  };
}

/** Volleys of shots toward the target. */
export function fan(kind: ShotKind, count: number, spread: number, speed: number, o: Tune & Shot & { volleys?: number; gap?: number; odd?: number } = {}): Move {
  const { volleys = 1, gap = 16, odd = 0, damage, r, life, bounce, home, pink: _p, from: _f, ...rest } = o;
  return {
    pose: 'spit', windup: 34, active: volleys * gap + 2, recover: 46, min: 180, max: 1200, weight: 4, phase: 1, cooldown: 170, turn: 0.09,
    tick: (w, e, t, target) => {
      if (!every(t, gap) || t / gap >= volleys) return;
      const v = t / gap;
      if (v > 0 && target) turnTo(e, target.x, target.y, 0.3);
      const n = count + (v % 2 ? odd : 0);
      const pink = Math.floor(random(w) * n);
      for (let i = 0; i < n; i++) fire(w, e, kind, facing(e) + (i - (n - 1) / 2) * spread, speed, { damage, r, life, bounce, home, pink: i === pink } as Shot);
      emit(w, { e: 'pins', x: e.x, y: e.y });
    },
    ...rest,
  };
}

/** Rings of shots in every direction. Gaps rotate between waves. */
export function burst(kind: ShotKind, count: number, waves: number, speed: number, o: Tune & Shot & { gap?: number } = {}): Move {
  const { gap = 25, damage, r, life, bounce, home, pink: _p, from: _f, ...rest } = o;
  return {
    pose: 'clench', windup: 58, active: waves * gap, recover: 80, min: 0, max: 1200, weight: 3, phase: 2, cooldown: 540, turn: 0,
    tick: (w, e, t) => {
      if (!every(t, gap)) return;
      const v = t / gap;
      for (let i = 0; i < count; i++) fire(w, e, kind, v * (TAU / count / 2) + (i / count) * TAU, speed, { damage, r, life, bounce, home, pink: i % 5 === v % 5 } as Shot);
      emit(w, { e: 'pins', x: e.x, y: e.y });
    },
    ...rest,
  };
}

/** A turning sprinkler. */
export function spiral(kind: ShotKind, arms: number, ticks: number, speed: number, o: Tune & Shot & { gap?: number; twist?: number } = {}): Move {
  const { gap = 7, twist = 0.21, damage, r, life, pink: _p, from: _f, bounce: _b, home: _h, ...rest } = o;
  return {
    pose: 'spin', windup: 50, active: ticks, recover: 76, min: 0, max: 1200, weight: 3, phase: 2, cooldown: 600, turn: 0,
    tick: (w, e, t) => {
      if (!every(t, gap)) return;
      const v = t / gap;
      for (let i = 0; i < arms; i++) fire(w, e, kind, v * twist + (i / arms) * TAU, speed, { damage, r, life, pink: (v + i) % 9 === 0 } as Shot);
      if (every(v, 4)) emit(w, { e: 'pins', x: e.x, y: e.y });
    },
    ...rest,
  };
}

/** Leaps onto a target, then shockwaves roll out. Roll through them. `under`: travels beneath the floor instead. */
export function leap(r: number, damage: number, o: Tune & { rings?: number; under?: boolean; ring?: number } = {}): Move {
  const { rings = 1, under = false, ring = 18, ...rest } = o;
  const fly = under ? 58 : 48;
  return {
    pose: 'leap', windup: 26, active: fly + 4, recover: 62, min: under ? 0 : 160, max: 1200, weight: 3, phase: 1, cooldown: 300, turn: 0.1,
    start: (_w, e, target) => {
      e.tx = target?.x ?? e.x;
      e.ty = target?.y ?? e.y;
    },
    tick: (w, e, t, target) => {
      if (t < fly * (under ? 0.68 : 0.54) && target) {
        const v = under ? 9 : 6;
        e.tx += clamp(target.x - e.tx, -v, v);
        e.ty += clamp(target.y - e.ty, -v, v);
      }
      if (t < fly) {
        const left = fly - t;
        e.x += (e.tx - e.x) / left;
        e.y += (e.ty - e.y) / left;
        const k = (t + 1) / fly;
        e.z = under ? -1 : 4 * 260 * k * (1 - k);
      } else if (t === fly) {
        e.z = 0;
        emit(w, { e: 'slam', x: e.x, y: e.y });
        strikeCircle(w, e, r, { damage, knock: 620 });
        for (let i = 0; i < rings + (rings && e.phase > 1 ? 1 : 0); i++) push(w, e, i * 34, ring);
      }
    },
    ...rest,
  };
}

/** Barrels across the arena. Hitting the rim stuns it: a free opening. */
export function charge(speed: number, damage: number, o: Tune & { trail?: 'fire' | 'puddle'; bonk?: boolean } = {}): Move {
  const { trail, bonk = true, ...rest } = o;
  return {
    pose: 'roll', windup: 46, active: 100, recover: 40, min: 200, max: 1300, weight: 3, phase: 1, cooldown: 420, turn: 0.08,
    tell: { range: 900, half: 0.1 },
    tick: (w, e, t, _target, arena) => {
      if (t === 0) emit(w, { e: 'whoosh', x: e.x, y: e.y });
      const v = speed * (e.phase > 1 ? 1.14 : 1) * DT;
      e.x += e.dx * v;
      e.y += e.dy * v;
      if (trail && every(t, 7)) addHazard(w, { kind: trail, x: e.x, y: e.y, r: 52, delay: 18, warn: 18, life: 230, damage: 11 * e.power });
      strikeCircle(w, e, e.radius + 6, { damage, knock: 680 });
      if (dist(e.x, e.y, arena.x, arena.y) < arena.r - e.radius - 2) return;
      if (bonk) {
        emit(w, { e: 'bonk', x: e.x, y: e.y });
        e.stun = 110;
        setEnemy(e, 'stagger');
      } else {
        e.t = 9999;
      }
    },
    ...rest,
  };
}

/** Expanding rings from where it stands. */
export const rings = (count: number, damage: number, gap: number, o: Tune = {}): Move => ({
  pose: 'clench', windup: 46, active: 20, recover: 60, min: 0, max: 700, weight: 3, phase: 1, cooldown: 360, turn: 0,
  tick: (w, e, t) => {
    if (t) return;
    emit(w, { e: 'slam', x: e.x, y: e.y });
    for (let i = 0; i < count; i++) push(w, e, i * gap, damage);
  },
  ...o,
});

/** Circles bloom on the floor: some under players, the rest scattered. */
export function blasts(count: number, r: number, damage: number, o: Tune & { delay?: number; waves?: number; kind?: 'blast' | 'fire' | 'puddle'; life?: number } = {}): Move {
  const { delay = 58, waves = 1, kind = 'blast', life = 10, ...rest } = o;
  return {
    pose: 'cast', windup: 40, active: waves * 34 + 4, recover: 50, min: 0, max: 1300, weight: 3, phase: 1, cooldown: 330, turn: 0.05,
    tick: (w, e, t, _target, arena) => {
      if (!every(t, 34) || t / 34 >= waves) return;
      const marks = alive(w).map((p) => ({ x: p.x, y: p.y }));
      for (let i = marks.length; i < count; i++) {
        const a = random(w) * TAU;
        const d = Math.sqrt(random(w)) * (arena.r - r * 0.6);
        marks.push({ x: arena.x + Math.cos(a) * d, y: arena.y + Math.sin(a) * d });
      }
      for (const m of marks) addHazard(w, { kind, ...m, r, delay, warn: delay, life, damage: damage * e.power });
    },
    ...rest,
  };
}

/** Lines ruled right across the arena, each through a player or near one. */
export function seams(count: number, width: number, damage: number, o: Tune & { parallel?: boolean; gap?: number } = {}): Move {
  const { parallel = false, gap = 12, ...rest } = o;
  return {
    pose: 'cast', windup: 38, active: count * gap + 6, recover: 50, min: 0, max: 1300, weight: 3, phase: 1, cooldown: 330, turn: 0.05,
    start: (w, e) => void (e.tx = random(w) * Math.PI),
    tick: (w, e, t, target, arena) => {
      if (!every(t, gap) || t / gap >= count) return;
      const i = t / gap;
      const a = parallel ? e.tx : e.tx + i * 1.1;
      const nx = -Math.sin(a);
      const ny = Math.cos(a);
      const who = alive(w)[i % Math.max(1, alive(w).length)] ?? target;
      const off = parallel ? (i - (count - 1) / 2) * ((arena.r * 1.7) / count) : who ? (who.x - arena.x) * nx + (who.y - arena.y) * ny : 0;
      const [cx, cy, l] = [arena.x + nx * off, arena.y + ny * off, arena.r * 1.02];
      addHazard(w, { kind: 'seam', x: cx - Math.cos(a) * l, y: cy - Math.sin(a) * l, x2: cx + Math.cos(a) * l, y2: cy + Math.sin(a) * l, r: width, delay: 56, warn: 56, life: 9, damage: damage * e.power });
    },
    ...rest,
  };
}

/** A line of stitches marching at the target. */
export const stitches = (count: number, r: number, damage: number, o: Tune & { lanes?: number } = {}): Move => {
  const { lanes = 1, ...rest } = o;
  return {
    pose: 'cast', windup: 34, active: 12, recover: 52, min: 150, max: 1300, weight: 4, phase: 1, cooldown: 200, turn: 0.09,
    tick: (w, e, t) => {
      if (t) return;
      for (let k = 0; k < lanes; k++) {
        const a = facing(e) + (k - (lanes - 1) / 2) * 0.42;
        for (let i = 0; i < count; i++) {
          const d = e.radius + r + i * r * 1.75;
          addHazard(w, { kind: 'blast', x: e.x + Math.cos(a) * d, y: e.y + Math.sin(a) * d, r, delay: 26 + i * 6, warn: 26 + i * 6, life: 8, damage: damage * e.power });
        }
      }
    },
    ...rest,
  };
};

/** A cone that keeps hosing while the boss slowly turns. Run round behind it. */
export const hose = (range: number, half: number, damage: number, ticks: number, o: Tune = {}): Move => ({
  pose: 'spit', windup: 48, active: ticks, recover: 66, min: 0, max: range + 60, weight: 3, phase: 1, cooldown: 420, turn: 0.06,
  tell: { range, half },
  tick: (w, e, t, target) => {
    if (target) turnTo(e, target.x, target.y, 0.014);
    if (every(t, 20)) e.mem.struck = [];
    strikeArc(w, e, range, half, { damage, knock: 120 });
  },
  ...o,
});

/** Whirls after its target. */
export const whirl = (speed: number, damage: number, ticks: number, o: Tune = {}): Move => ({
  pose: 'spin', windup: 44, active: ticks, recover: 90, min: 0, max: 900, weight: 3, phase: 2, cooldown: 560, turn: 0.06,
  tick: (w, e, t, target) => {
    if (target) turnTo(e, target.x, target.y, 0.035);
    e.x += e.dx * speed * DT;
    e.y += e.dy * speed * DT;
    if (every(t, 42)) e.mem.struck = [];
    strikeCircle(w, e, e.radius + 42, { damage, knock: 560 });
  },
  ...o,
});

/** Blows (or sucks) everyone about while junk flies past. */
export const gale = (force: number, damage: number, ticks: number, o: Tune & { pull?: boolean; kind?: ShotKind } = {}): Move => {
  const { pull = false, kind = 'card', ...rest } = o;
  return {
    pose: 'cast', windup: 50, active: ticks, recover: 60, min: 0, max: 1300, weight: 2, phase: 1, cooldown: 620, turn: 0.04,
    start: (w, e) => void (e.tx = random(w) * TAU),
    tick: (w, e, t, target, arena) => {
      const k = Math.min(1, t / 30);
      if (t === 0) emit(w, { e: 'whoosh', x: e.x, y: e.y });
      const a = pull && target ? Math.atan2(e.y - target.y, e.x - target.x) : e.tx;
      w.wind = { x: Math.cos(a) * force * k, y: Math.sin(a) * force * k };
      if (!every(t, 13)) return;
      const side = (random(w) - 0.5) * arena.r * 1.8;
      const from = { x: arena.x - Math.cos(e.tx) * arena.r + -Math.sin(e.tx) * side, y: arena.y - Math.sin(e.tx) * arena.r + Math.cos(e.tx) * side };
      fire(w, e, kind, e.tx, 440, { from, damage, pink: every(t, 65), life: 230 });
    },
    ...rest,
  };
};

/** Rushes a player and holds on. Friends' hits loosen its grip; alone, wriggle. */
export const grab = (speed: number, damage: number, o: Tune = {}): Move => ({
  pose: 'grab', windup: 46, active: 300, recover: 70, min: 120, max: 700, weight: 3, phase: 1, cooldown: 620, turn: 0.08,
  tell: { range: 560, half: 0.13 },
  start: (_w, e) => void (e.mem.held = 0),
  tick: (w, e, t) => {
    const held = w.players.find((p) => p.id === e.mem.held && p.state === 'pinned');
    if (held) {
      held.x = e.x + e.dx * (e.radius + 14);
      held.y = e.y + e.dy * (e.radius + 14);
      return;
    }
    if (e.mem.held || t > 44) return void (e.t = 9999);
    e.x += e.dx * speed * DT;
    e.y += e.dy * speed * DT;
    for (const p of strikeCircle(w, e, e.radius + 10, { damage, knock: 0 })) {
      if (!isStanding(p) || e.mem.held || p.pending) continue;
      pinPlayer(w, p, e.id);
    }
  },
  ...o,
});

/** Calls for help, up to a limit. */
export const summon = (kind: MobKind, count: number, o: Tune = {}): Move => ({
  pose: 'cast', windup: 44, active: 12, recover: 50, min: 0, max: 1300, weight: 2, phase: 1, cooldown: 900, turn: 0,
  tick: (w, _e, t, _target, arena) => {
    if (t) return;
    const room = count + Math.floor(w.players.length / 2) - w.enemies.filter((m) => m.mem.minion && m.hp > 0).length;
    for (let i = 0; i < room; i++) {
      const a = random(w) * TAU;
      spawnMinion(w, kind, arena.x + Math.cos(a) * arena.r * 0.7, arena.y + Math.sin(a) * arena.r * 0.7);
    }
  },
  ...o,
});
/** Filled in by world.ts, which knows how to build enemies. Avoids a circular import. */
let spawnMinion: (w: World, kind: MobKind, x: number, y: number) => void = () => {};
export const onSummon = (fn: typeof spawnMinion) => void (spawnMinion = fn);

/** A mechanic the party has to answer together. */
export const rite = (kind: Rite['kind'], damage: number, life: number, o: Tune = {}): Move => ({
  pose: 'cast', windup: 40, active: 30, recover: 70, min: 0, max: 1300, weight: 3, phase: 1, cooldown: 900, turn: 0.05,
  tick: (w, e, t, target, arena) => {
    if (t || w.rites.length) return;
    const team = alive(w);
    const mark = target ?? team[0];
    if (!mark) return;
    const base = { id: w.nextId++, kind, t: 0, life, damage: damage * e.power };
    if (kind === 'soak') {
      w.rites.push({ ...base, pts: [{ x: mark.x, y: mark.y }], r: 135, who: [mark.id] });
    } else if (kind === 'pads') {
      const turn = random(w) * TAU;
      const n = Math.min(3, team.length);
      const pts = Array.from({ length: n }, (_, i) => {
        const a = turn + (i / Math.max(2, n)) * TAU;
        return { x: arena.x + Math.cos(a) * arena.r * 0.62, y: arena.y + Math.sin(a) * arena.r * 0.62 };
      });
      w.rites.push({ ...base, pts, r: 72, who: [] });
    } else {
      const mate = team.filter((p) => p !== mark).sort((a, b) => dist(a.x, a.y, mark.x, mark.y) - dist(b.x, b.y, mark.x, mark.y))[0];
      // A small room has to leave space to get far enough away, even from the middle of it.
      w.rites.push({ ...base, pts: mate ? [] : [{ x: mark.x, y: mark.y }], r: Math.min(430, arena.r * 0.8), who: mate ? [mark.id, mate.id] : [mark.id] });
    }
  },
  ...o,
});

// ---------------------------------------------------------------- souvenirs: moves first seen on a voyage

/** Walls of shots sweep the arena from one side, each with one hole in it. Find the hole, or roll. */
export function curtain(kind: ShotKind, damage: number, o: Tune & Pick<Shot, 'r'> & { waves?: number; gap?: number; speed?: number; hole?: number } = {}): Move {
  const { waves = 2, gap = 74, speed = 300, hole = 165, r = 15, ...rest } = o;
  return {
    pose: 'cast', windup: 50, active: waves * gap, recover: 60, min: 0, max: 1300, weight: 3, phase: 1, cooldown: 560, turn: 0.04,
    start: (w, e) => void (e.tx = random(w) * TAU),
    tick: (w, e, t, target, arena) => {
      if (!every(t, gap)) return;
      // Each wall comes from a new side.
      const a = e.tx + (t / gap) * 1.9;
      const [ux, uy] = [Math.cos(a), Math.sin(a)];
      const mark = target ? (target.y - arena.y) * ux - (target.x - arena.x) * uy : 0;
      // The hole is never far from somebody, and never dead ahead of them.
      const open = clamp(mark + (random(w) < 0.5 ? -1 : 1) * (150 + random(w) * 130), -arena.r * 0.7, arena.r * 0.7);
      const step = 74;
      for (let s = -arena.r; s <= arena.r; s += step) {
        const depth = Math.sqrt(Math.max(0, arena.r ** 2 - s * s)) - 20;
        if (Math.abs(s - open) < hole / 2 || depth < 60) continue;
        const from = { x: arena.x - ux * depth - uy * s, y: arena.y - uy * depth + ux * s };
        // The two either side of the hole are pink, which also points it out.
        fire(w, e, kind, a, speed, { from, damage, r, life: Math.ceil(((depth * 2) / speed) * 60), pink: Math.abs(s - open) < hole / 2 + step });
      }
      emit(w, { e: 'whoosh', x: e.x, y: e.y });
    },
    ...rest,
  };
}

/** Lines burst out from the boss like the spokes of a wheel, then again in the gaps. Stand between. */
export function spokes(count: number, width: number, damage: number, o: Tune & { waves?: number; gap?: number; delay?: number } = {}): Move {
  const { waves = 2, gap = 50, delay = 60, ...rest } = o;
  return {
    pose: 'clench', windup: 40, active: waves * gap, recover: 62, min: 0, max: 1300, weight: 3, phase: 1, cooldown: 480, turn: 0,
    start: (w, e) => void (e.tx = random(w) * TAU),
    tick: (w, e, t, _target, arena) => {
      if (!every(t, gap)) return;
      const l = arena.r * 2;
      for (let i = 0; i < count; i++) {
        const a = e.tx + ((i + (t / gap) * 0.5) / count) * TAU;
        const from = e.radius * 0.6;
        addHazard(w, { kind: 'seam', x: e.x + Math.cos(a) * from, y: e.y + Math.sin(a) * from, x2: e.x + Math.cos(a) * l, y2: e.y + Math.sin(a) * l, r: width, delay, warn: delay, life: 9, damage: damage * e.power });
      }
    },
    ...rest,
  };
}

/** Circles close in around a player, ring by ring, with one way out. */
export function noose(r: number, damage: number, o: Tune & { rings?: number } = {}): Move {
  const { rings: n = 3, ...rest } = o;
  return {
    pose: 'cast', windup: 42, active: 12, recover: 60, min: 0, max: 1300, weight: 3, phase: 1, cooldown: 460, turn: 0.05,
    tick: (w, e, t, target) => {
      if (t) return;
      for (const p of alive(w).length > 1 ? alive(w) : target ? [target] : []) {
        const out = random(w) * TAU;
        for (let k = 0; k < n; k++) {
          const far = (n - k) * r * 1.65;
          const count = Math.max(3, Math.floor((TAU * far) / (r * 1.8)));
          const delay = 52 + k * 20;
          for (let i = 0; i < count; i++) {
            const a = out + (i / count) * TAU;
            if (Math.abs(angleDiff(a, out)) * far < r * 1.3) continue;
            addHazard(w, { kind: 'blast', x: p.x + Math.cos(a) * far, y: p.y + Math.sin(a) * far, r, delay, warn: delay, life: 9, damage: damage * e.power });
          }
        }
        // And last of all, the middle.
        const delay = 52 + n * 20;
        addHazard(w, { kind: 'blast', x: p.x, y: p.y, r: r * 1.15, delay, warn: delay, life: 9, damage: damage * e.power });
      }
    },
    ...rest,
  };
}

/** Things fall out of the sky, and each one sends out a ripple of its own. */
export function meteors(count: number, r: number, damage: number, o: Tune & { ripple?: number; delay?: number } = {}): Move {
  const { ripple = 11, delay = 70, ...rest } = o;
  return {
    pose: 'cast', windup: 40, active: count * 16 + 4, recover: 56, min: 0, max: 1300, weight: 3, phase: 1, cooldown: 440, turn: 0.05,
    tick: (w, e, t, target, arena) => {
      if (!every(t, 16) || t / 16 >= count) return;
      const team = alive(w);
      // Every other one is meant for somebody.
      const who = (t / 16) % 2 ? null : (team[(t / 32) % Math.max(1, team.length)] ?? target);
      const a = random(w) * TAU;
      const d = Math.sqrt(random(w)) * (arena.r - r);
      const [x, y] = who ? [who.x, who.y] : [arena.x + Math.cos(a) * d, arena.y + Math.sin(a) * d];
      addHazard(w, { kind: 'blast', x, y, r, delay, warn: delay, life: 9, damage: damage * e.power });
      w.rings.push({ id: w.nextId++, x, y, r: r * 0.6, speed: 290, max: 300, damage: ripple * e.power, delay, struck: [] });
    },
    ...rest,
  };
}

// ---------------------------------------------------------------- strays: moves first seen out on the Patchwork

/** Clock hands: long marks tick round the boss one after another. Roll through a hand, or walk round ahead of it. */
export function hands(count: number, width: number, damage: number, o: Tune & { ticks?: number; gap?: number; step?: number } = {}): Move {
  const { ticks = 18, gap = 9, step = 0.24, ...rest } = o;
  return {
    pose: 'cast', windup: 44, active: ticks * gap, recover: 70, min: 0, max: 1300, weight: 3, phase: 1, cooldown: 520, turn: 0,
    start: (w, e) => {
      e.tx = random(w) * TAU;
      e.ty = random(w) < 0.5 ? -1 : 1;
    },
    tick: (w, e, t, _target, arena) => {
      if (!every(t, gap)) return;
      for (let i = 0; i < count; i++) {
        const a = e.tx + e.ty * (t / gap) * step + (i / count) * TAU;
        // The second hand along is the short one, as on any clock.
        const l = i % 2 ? arena.r * 0.62 : arena.r * 2;
        const from = e.radius * 0.6;
        addHazard(w, { kind: 'seam', x: e.x + Math.cos(a) * from, y: e.y + Math.sin(a) * from, x2: e.x + Math.cos(a) * l, y2: e.y + Math.sin(a) * l, r: width, delay: 50, warn: 50, life: 7, damage: damage * e.power });
      }
    },
    ...rest,
  };
}

/** Rolls, and comes back off the cushions. Dizzy once it runs out of them. */
export function carom(speed: number, damage: number, bounces: number, o: Tune = {}): Move {
  return {
    pose: 'roll', windup: 46, active: 90 + bounces * 80, recover: 40, min: 0, max: 1300, weight: 3, phase: 1, cooldown: 420, turn: 0.08,
    tell: { range: 800, half: 0.1 },
    start: (_w, e) => void (e.ty = bounces),
    tick: (w, e, t, target, arena) => {
      if (t === 0) emit(w, { e: 'whoosh', x: e.x, y: e.y });
      e.x += e.dx * speed * DT;
      e.y += e.dy * speed * DT;
      strikeCircle(w, e, e.radius + 6, { damage, knock: 620 });
      const d = dist(e.x, e.y, arena.x, arena.y);
      if (d < arena.r - e.radius - 2) return;
      emit(w, { e: 'bonk', x: e.x, y: e.y });
      if (e.ty-- <= 0) {
        e.stun = 110;
        return setEnemy(e, 'stagger');
      }
      const [nx, ny] = [(e.x - arena.x) / d, (e.y - arena.y) / d];
      const dot = e.dx * nx + e.dy * ny;
      if (dot > 0) [e.dx, e.dy] = [e.dx - 2 * dot * nx, e.dy - 2 * dot * ny];
      // A little side: every bounce leans toward whoever it is after.
      if (target) turnTo(e, target.x, target.y, 0.5);
      e.x = arena.x + nx * (arena.r - e.radius - 4);
      e.y = arena.y + ny * (arena.r - e.radius - 4);
      e.mem.struck = [];
    },
    ...o,
  };
}

// ---------------------------------------------------------------- the brain every boss shares

function turnTo(e: Enemy, tx: number, ty: number, max: number): void {
  const a = facing(e);
  const next = a + clamp(angleDiff(a, Math.atan2(ty - e.y, tx - e.x)), -max, max);
  e.dx = Math.cos(next);
  e.dy = Math.sin(next);
}

/** Mostly whoever is hurting it, sometimes anyone: nobody gets to relax. */
function pickTarget(w: World, e: Enemy): Player | undefined {
  const inside = alive(w);
  if (!inside.length) return undefined;
  if (random(w) < 0.35) return inside[Math.floor(random(w) * inside.length)];
  return inside.reduce((a, b) => ((e.mem.threat[b.id] ?? 0) > (e.mem.threat[a.id] ?? 0) ? b : a));
}

function pickMove(w: World, e: Enemy, def: BossDef, d: number): string {
  const options = Object.entries(def.moves)
    .filter(([id, m]) => m.weight > 0 && m.phase <= e.phase && d >= m.min && d <= m.max && !((e.mem.cooldowns[id] ?? 0) > w.tick))
    // The same thing twice running is dull.
    .map(([id, m]) => [id, id === e.mem.last ? m.weight * 0.35 : m.weight] as const);
  let roll = random(w) * options.reduce((s, [, k]) => s + k, 0);
  for (const [id, k] of options) if ((roll -= k) <= 0) return id;
  return '';
}

function begin(w: World, e: Enemy, def: BossDef, id: string, target: Player | undefined): void {
  e.mem.struck = [];
  e.mem.last = id;
  setEnemy(e, 'windup', id);
  def.moves[id]!.start?.(w, e, target);
}

export function stepBoss(w: World, e: Enemy, def: BossDef, arena: Arena): void {
  e.t++;
  if (e.state === 'sleep' || e.state === 'dead') return;
  if (e.poiseDelay > 0) e.poiseDelay--;
  else e.poise = Math.min(e.maxPoise, e.poise + 0.25);
  const target = w.players.find((p) => p.id === e.target && isStanding(p) && p.inArena);
  const quick = e.phase > 1 ? 0.86 : 1;
  const rest = quick / (1 + SCALE.tempo * (w.players.length - 1)) / DIFFICULTY[w.difficulty].tempo;

  if (e.hp > 0 && e.z === 0 && e.state !== 'stagger' && e.state !== 'wake' && e.phase <= def.phases.length && e.hp <= e.maxHp * def.phases[e.phase - 1]!) {
    e.phase++;
    e.poise = e.maxPoise;
    release(w, e);
    setEnemy(e, 'roar');
    emit(w, { e: 'roar', x: e.x, y: e.y });
    emit(w, { e: 'line', id: `${e.kind}_phase${e.phase}` });
  }

  switch (e.state) {
    case 'wake':
      if (e.t >= def.wake) setEnemy(e, 'stalk', '');
      break;
    case 'roar':
      if (e.t === 30) {
        for (const p of w.players) {
          if (dist(p.x, p.y, e.x, e.y) > 260 || p.state === 'pinned') continue;
          const [nx, ny] = normalize(p.x - e.x, p.y - e.y);
          p.kx = nx * 900;
          p.ky = ny * 900;
        }
      }
      if (e.t >= 100) begin(w, e, def, def.enter[e.phase - 2]!, target);
      break;
    case 'stagger':
      release(w, e);
      if (e.t >= e.stun) setEnemy(e, 'stalk', '');
      break;
    case 'stalk': {
      if (!target || e.t === 1) e.target = pickTarget(w, e)?.id ?? 0;
      const goal = w.players.find((p) => p.id === e.target);
      if (!goal) break;
      const d = dist(e.x, e.y, goal.x, goal.y);
      turnTo(e, goal.x, goal.y, 0.09);
      if (d > def.keep) {
        const v = def.speed * (e.phase > 1 ? 1.3 : 1) * (e.bound > 0 ? 0.3 : 1) * DT;
        e.x += e.dx * v;
        e.y += e.dy * v;
      }
      if (e.t >= e.pause) {
        const id = pickMove(w, e, def, d);
        if (id) begin(w, e, def, id, goal);
      }
      break;
    }
    case 'windup': {
      const m = def.moves[e.move]!;
      const ticks = Math.round(m.windup * quick);
      if (target && e.t < ticks - 10) turnTo(e, target.x, target.y, m.turn);
      if (e.t >= ticks) setEnemy(e, 'active');
      break;
    }
    case 'active': {
      const m = def.moves[e.move]!;
      m.tick(w, e, e.t - 1, target, arena);
      if (e.state !== 'active' || e.t < m.active) break;
      release(w, e);
      e.z = 0;
      e.mem.cooldowns[e.move] = w.tick + m.cooldown * rest;
      if (m.chain && e.phase >= m.chain.phase && random(w) < m.chain.odds) begin(w, e, def, m.chain.to, target);
      else setEnemy(e, 'recover');
      break;
    }
    case 'recover':
      if (e.t >= def.moves[e.move]!.recover * rest) {
        setEnemy(e, 'stalk', '');
        e.pause = Math.round((14 + random(w) * 34) * rest);
      }
      break;
  }

  // Keep it inside the arena.
  const d = dist(e.x, e.y, arena.x, arena.y);
  const max = arena.r - e.radius;
  if (d > max) {
    e.x = arena.x + ((e.x - arena.x) / d) * max;
    e.y = arena.y + ((e.y - arena.y) / d) * max;
  }
}

function release(w: World, e: Enemy): void {
  if (!e.mem.held) return;
  const p = w.players.find((o) => o.id === e.mem.held && o.state === 'pinned');
  // Only grabs carry their victim. Someone pinned to the floor stays pinned.
  if (p && dist(p.x, p.y, e.x, e.y) < e.radius + 40) {
    p.state = 'free';
    p.t = 0;
    p.iframes = 40;
  }
  e.mem.held = 0;
}

/** Called for each tick a taut thread crosses it. */
export function snareBoss(w: World, e: Enemy, def: BossDef, poise: number): void {
  if (!isTargetable(e) || e.state === 'stagger') return;
  if (e.bound === 0) emit(w, { e: 'snare', x: e.x, y: e.y });
  e.bound = 8;
  damagePoise(w, e, poise);
  // A charge into the thread is the big payoff: clothesline.
  if (e.state === 'active' && ['roll', 'spin'].includes(def.moves[e.move]?.pose ?? '')) damagePoise(w, e, 999);
}

/** Count down a co-op mechanic. Returns false when it is over. */
export function stepRite(w: World, r: Rite): boolean {
  r.t++;
  const team = alive(w);
  if (!team.length) return false;
  const hurt = (p: Player, n: number) => {
    // Rites are promises, not swings: rolling does not get you out of one.
    p.hp = Math.max(1, p.hp - Math.round(n * (1 - p.mods.armor) * (p.starch > 0 ? 0.67 : 1)));
    emit(w, { e: 'ouch', x: p.x, y: p.y, n: Math.round(n), who: p.id });
  };
  const done = r.t >= r.life;

  if (r.kind === 'soak') {
    const mark = team.find((p) => p.id === r.who[0]);
    const c = r.pts[0]!;
    if (mark && r.t < r.life * 0.6) {
      c.x = mark.x;
      c.y = mark.y;
    }
    if (!done) return true;
    emit(w, { e: 'boom', x: c.x, y: c.y });
    const inside = team.filter((p) => dist(p.x, p.y, c.x, c.y) < r.r);
    if (!inside.length) team.forEach((p) => hurt(p, r.damage * 0.45));
    else inside.forEach((p) => hurt(p, team.length === 1 ? r.damage * 0.32 : r.damage / (inside.length * 1.25)));
    return false;
  }
  if (r.kind === 'pads') {
    r.who = r.pts.flatMap((c, i) => (team.some((p) => dist(p.x, p.y, c.x, c.y) < r.r) ? [i] : []));
    if (r.who.length === Math.min(r.pts.length, team.length)) {
      const boss = w.enemies.find((e) => e.target && e.maxPoise >= 80 && e.state !== 'dead');
      if (boss) damagePoise(w, boss, boss.maxPoise * 0.5);
      emit(w, { e: 'reveal', x: r.pts[0]!.x, y: r.pts[0]!.y });
      return false;
    }
    if (done) team.forEach((p) => hurt(p, r.damage));
    return !done;
  }
  const [a, b] = r.who.map((id) => team.find((p) => p.id === id));
  const end = b ?? r.pts[0];
  if (!a || !end) return false;
  if (dist(a.x, a.y, end.x, end.y) > r.r) {
    emit(w, { e: 'snap', x: (a.x + end.x) / 2, y: (a.y + end.y) / 2 });
    return false;
  }
  if (done) [a, b].forEach((p) => p && hurt(p, r.damage));
  return !done;
}

export const pinDamage = (w: World) => PLAYER.struggle.bleed * DIFFICULTY[w.difficulty].damage;
export type BossTable = Record<BossKind, BossDef>;
