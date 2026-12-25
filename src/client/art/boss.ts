import type { PoseId } from '../../sim/enemies/bosses/moves.ts';
import { BOSSES } from '../../sim/enemies/bosses/index.ts';
import type { BossKind } from '../../sim/types.ts';
import { rigOf } from './bodies.ts';
import { INK, PINK, blob, glove, hose, line, pen, round, shoe, star, type Ctx, type EyeMood, type Pt } from './ink.ts';

export type BossAnim = `${PoseId}_${'w' | 'a'}` | 'sleep' | 'wake' | 'stalk' | 'recover' | 'stagger' | 'roar' | 'dead';

/** Drawings per action. Every boss shares this table, so a new one needs a body and nothing else. */
export const BOSS_FRAMES: Record<BossAnim, number> = {
  sleep: 8, wake: 8, stalk: 8, sweep_w: 5, sweep_a: 3, backhand_w: 6, backhand_a: 3, thrust_w: 5, thrust_a: 3,
  spit_w: 4, spit_a: 3, leap_w: 4, leap_a: 4, roll_w: 5, roll_a: 8, clench_w: 6, clench_a: 4,
  cast_w: 5, cast_a: 4, spin_w: 4, spin_a: 6, grab_w: 5, grab_a: 3, recover: 6, stagger: 8, roar: 6, dead: 1,
};
/** Actions whose drawings cycle for as long as the attack lasts. */
export const LOOPS: BossAnim[] = ['roll_a', 'clench_a', 'spin_a', 'cast_a', 'spit_a'];

export interface Look {
  eye: EyeMood;
  look: Pt;
  mouth: 'smirk' | 'teeth' | 'roar' | 'puff' | 'daze';
  phase: number;
  /** 0..1 through the drawing cycle, for bodies with moving parts (wings, wheels, lids). */
  t: number;
  /** Winding up or attacking. */
  busy: boolean;
}
interface Pose {
  x: number;
  y: number;
  stretch: number;
  lean: number;
  left: Pt;
  right: Pt;
  footL: Pt;
  footR: Pt;
  held: number | null;
  eye: EyeMood;
  look: Pt;
  mouth: Look['mouth'];
  spin: number;
  /** Horizontal squash for a pirouette: -1..1. */
  turn: number;
}
const REST: Pose = {
  x: 0, y: 0, stretch: 1, lean: 0, left: [-138, -92], right: [140, -96], footL: [-48, 0], footR: [48, 0],
  held: -1.1, eye: 'angry', look: [0.4, 0.3], mouth: 'smirk', spin: 0, turn: 1,
};
const sin = (t: number) => Math.sin(t * Math.PI * 2);

function poseFor(anim: BossAnim, i: number): Pose {
  const n = BOSS_FRAMES[anim];
  const t = i / n;
  /** 0 -> 1 across the drawing set, for windups. */
  const k = n > 1 ? i / (n - 1) : 0;
  const shiver = (i % 2) * 8 - 4;
  let p: Partial<Pose> = {};
  switch (anim) {
    case 'sleep':
      p = { stretch: 0.92 + sin(t) * 0.05, left: [-112, -26], right: [116, -26], held: 0.15, eye: 'shut', mouth: 'puff' };
      break;
    case 'wake':
      p = i < 3 ? { stretch: 0.88, eye: 'shut', left: [-112, -26], right: [116, -26], held: 0.15 }
        : { y: i === 3 ? -40 : 0, stretch: i === 3 ? 1.25 : 1 + sin(t * 2) * 0.05, eye: i < 5 ? 'wide' : 'angry', left: [-134, -160], right: [136, -168], held: -1.6, mouth: i < 5 ? 'daze' : 'teeth' };
      break;
    case 'stalk': {
      const s = sin(t);
      p = { y: -Math.abs(s) * 9, stretch: 1 + Math.abs(s) * 0.05, lean: s * 0.07, footL: [-48 + s * 14, -Math.max(0, s) * 24], footR: [48 + s * 14, -Math.max(0, -s) * 24], left: [-138, -92 + s * 12], right: [140, -96 - s * 12] };
      break;
    }
    case 'sweep_w':
      p = { lean: -0.12 - k * 0.12, stretch: 1.04, right: [-60 - k * 30, -206 - k * 16], left: [96, -88], held: -2.7 - k * 0.2, footR: [56, k > 0.4 ? -14 : 0], mouth: 'teeth' };
      break;
    case 'sweep_a':
      p = { lean: 0.26, stretch: 0.9, right: [156, -46], left: [-146, -128], held: [-0.5, 0.35, 0.7][i]!, footR: [76, 0], footL: [-62, 0], mouth: 'roar' };
      break;
    case 'backhand_w':
      p = { lean: 0.18 + k * 0.06, stretch: 0.9 - k * 0.04, right: [118, -22], left: [-120, -148], held: 0.9 + k * 0.3, mouth: 'smirk', look: [0.9, 0] };
      break;
    case 'backhand_a':
      p = { lean: -0.22, stretch: 1.1, right: [100, -218], left: [-150, -60], held: [0.2, -0.9, -1.5][i]!, footL: [-72, 0], mouth: 'roar' };
      break;
    case 'thrust_w':
      p = { lean: -0.18 - k * 0.1, x: -k * 20, stretch: 0.96, right: [-34 - k * 34, -92], left: [128, -108], held: 0, footL: [-72, 0], mouth: 'teeth' };
      break;
    case 'thrust_a':
      p = { lean: 0.3, x: 26, stretch: 0.92, right: [186, -88], left: [-152, -140], held: 0, footR: [92, 0], footL: [-80, -6], mouth: 'roar' };
      break;
    case 'spit_w':
      p = { stretch: 1.02 + k * 0.12, lean: -0.1, left: [-112, -40], right: [116, -40], mouth: 'puff', eye: 'wide', held: 1.2 };
      break;
    case 'spit_a':
      p = { stretch: 0.82 + i * 0.05, lean: 0.2, left: [-150, -130], right: [146, -130], mouth: 'roar', held: -0.6 };
      break;
    case 'leap_w':
      p = { stretch: 0.94 - k * 0.24, left: [-138, -40], right: [140, -40], held: 0.7, footL: [-62, 0], footR: [62, 0], look: [0.3, -0.9] };
      break;
    case 'leap_a':
      p = { stretch: i < 3 ? 1.18 : 0.7, left: [-120, -224], right: [122, -228], held: -1.6, footL: [-40, -14], footR: [40, -6], mouth: 'roar', look: [0, 0.9] };
      break;
    case 'roll_w':
      p = { x: shiver, stretch: 0.84, lean: -0.16, left: [-88, -70], right: [92, -68], held: null, mouth: 'teeth', footL: [-44, 0], footR: [40, i % 2 ? -16 : 0] };
      break;
    case 'roll_a':
      p = { spin: t * Math.PI * 2 + 0.01, held: null, mouth: 'teeth' };
      break;
    case 'clench_w':
      p = { x: shiver, stretch: 0.8 + k * 0.05, left: [-92, -56], right: [94, -56], held: null, eye: 'shut', mouth: 'teeth' };
      break;
    case 'clench_a':
      p = { stretch: i % 2 ? 1.14 : 0.98, left: [-148, -186], right: [150, -186], held: null, eye: 'wide', mouth: 'roar', y: i % 2 ? -14 : 0 };
      break;
    case 'cast_w':
      p = { lean: -0.06, stretch: 1.02 + k * 0.06, left: [-128, -110 - k * 90], right: [130, -114 - k * 96], held: -1.57, eye: 'angry', look: [0, -0.9], mouth: 'smirk' };
      break;
    case 'cast_a':
      p = { stretch: 0.94 + (i % 2) * 0.05, left: [-156, -212 + (i % 2) * 14], right: [158, -218 - (i % 2) * 14], held: -1.57 + (i % 2) * 0.25, mouth: 'roar', eye: 'wide' };
      break;
    case 'spin_w':
      p = { lean: 0.22 + k * 0.08, stretch: 0.86, left: [-150, -40], right: [120, -30], held: 2.4, footL: [-62, 0], mouth: 'teeth', look: [-0.8, 0] };
      break;
    case 'spin_a':
      p = { turn: Math.cos(t * Math.PI * 2) || 0.1, stretch: 1.04, left: [-168, -112], right: [170, -108], held: 0, mouth: 'roar', footL: [-16, 0], footR: [18, -18] };
      break;
    case 'grab_w':
      p = { lean: -0.16, stretch: 0.92, x: shiver * k, left: [-150, -170], right: [150, -176], held: null, mouth: 'smirk', eye: 'wide', look: [0.9, 0.2] };
      break;
    case 'grab_a':
      p = { lean: 0.26, x: 20, stretch: 0.92, left: [120, -56 - i * 6], right: [158, -92 - i * 4], held: null, footL: [-76, -8], footR: [80, 0], mouth: 'teeth' };
      break;
    case 'recover':
      p = { stretch: 0.88 + sin(t) * 0.05, lean: 0.12, left: [-118, -26], right: [126, -24], held: 0.4, eye: 'shut', mouth: 'daze' };
      break;
    case 'stagger':
      p = { stretch: 0.84, lean: sin(t) * 0.14, left: [-132, -20 + sin(t) * 6], right: [136, -20 - sin(t) * 6], held: null, eye: 'cross', mouth: 'daze' };
      break;
    case 'roar':
      p = { x: shiver * 0.75, stretch: i < 1 ? 0.78 : 1.16 + (i % 2) * 0.05, left: [-152, -204], right: [154, -206], held: -1.4, mouth: 'roar' };
      break;
    case 'dead':
      p = { stretch: 0.42, left: [-150, -8], right: [152, -8], held: null, eye: 'cross', mouth: 'daze', footL: [-84, 0], footR: [86, 0] };
      break;
  }
  return { ...REST, ...p };
}

/** A pack's boss wears a borrowed body in other colours. Turns the whole finished drawing at once. */
export function turnHue(c: Ctx, kind: BossKind): void {
  const { hue } = BOSSES[kind];
  if (!hue) return;
  c.save();
  c.resetTransform();
  c.globalCompositeOperation = 'copy';
  c.filter = `hue-rotate(${hue}deg)`;
  c.drawImage(c.canvas, 0, 0);
  c.restore();
}

/** Origin is the ground under the boss; faces right. About 300 units tall for the full-size ones. */
export function drawBoss(c: Ctx, kind: BossKind, anim: BossAnim, i: number, phase: number, pink: boolean): void {
  const rig = rigOf(kind);
  const p = poseFor(anim, i);
  const r = pen(i * 17 + anim.length * 5 + 11);
  const look: Look = { eye: p.eye, look: p.look, mouth: p.mouth, phase, t: i / BOSS_FRAMES[anim], busy: /_[wa]$/.test(anim) || anim === 'roar' };
  const reach = rig.reach ?? 1;
  const at = (q: Pt): Pt => [q[0] * reach, q[1] * reach - (rig.hover ?? 0)];
  c.save();
  c.scale(rig.size, rig.size);

  if (p.spin && !rig.upright) {
    c.translate(0, -98);
    c.rotate(p.spin);
    rig.body(c, look, r);
    c.restore();
    c.save();
    c.scale(rig.size, rig.size);
    for (const k of [0, 1, 2]) line(c, [[-150 - k * 14, -40 - k * 46], [-196 - k * 10, -44 - k * 46]], 6);
    c.restore();
    return;
  }
  if (p.spin) {
    // Things that cannot roll barrel along on their feet instead.
    Object.assign(p, { spin: 0, lean: 0.3, stretch: 0.94 + (i % 2) * 0.08, left: [-140, -130], right: [150, -120], footL: [-60 + (i % 4) * 34, (i % 2) * -20], footR: [60 - (i % 4) * 34, ((i + 1) % 2) * -20] });
    for (const k of [0, 1, 2]) line(c, [[-160 - k * 14, -40 - k * 46], [-212 - k * 10, -44 - k * 46]], 6);
  }
  c.translate(p.x, p.y);
  c.scale(p.turn, 1);
  const w = 1 / Math.sqrt(p.stretch);
  const hover = rig.hover ?? 0;
  const cy = -34 - 88 * p.stretch - hover;
  const limb = rig.limb ?? INK;
  rig.behind?.(c, look, cy, r);
  if (rig.shoes) {
    for (const [f, s] of [[p.footL, -1], [p.footR, 1]] as const) {
      hose(c, [s * 40, cy + 74 * p.stretch], [f[0], f[1] - hover * 0.5], 8 * s, 15, limb);
      shoe(c, f[0], f[1] - 5 - hover * 0.5, 23, 0, rig.shoes, r);
      if (!hover) blob(c, round(f[0], f[1] - 24, 15, 9, r), '#fffaf0', { line: 4, shade: 0 });
    }
  }
  const [left, right] = [at(p.left), at(p.right)];
  const wide = rig.shoulder ?? 104;
  const shoulder = (s: number): Pt => [s * wide * w + p.lean * 20, cy + 8];
  if (!rig.armless) {
    hose(c, shoulder(-1), left, -22, 14, limb);
    glove(c, left[0], left[1], 25, left[1] < -120 ? -2.1 : 2.6, anim.startsWith('grab') ? i > 0 : false, r);
  }
  c.save();
  c.translate(p.lean * 34, cy);
  c.rotate(p.lean);
  c.scale(w, p.stretch);
  rig.body(c, look, r);
  c.restore();

  if (!rig.armless) {
    hose(c, shoulder(1), right, 22, 14, limb);
    if (p.held !== null && rig.held) {
      c.save();
      c.translate(right[0], right[1]);
      c.rotate(p.held);
      rig.held(c, pink ? PINK : null, r, phase);
      if (pink) {
        for (let k = 0; k < 4; k++) {
          const a = (k / 4) * Math.PI * 2 + i * 0.4;
          line(c, [[142 + Math.cos(a) * 14, Math.sin(a) * 14], [142 + Math.cos(a) * 34, Math.sin(a) * 34]], 5, '#fff');
        }
      }
      c.restore();
    }
    glove(c, right[0], right[1], 25, p.held ?? 0.4, p.held !== null && !!rig.held, r);
  }
  // Pink attacks from bosses with empty hands glow at the business end instead.
  if (pink && (rig.armless || !rig.held)) for (let k = 0; k < 6; k++) star(c, 110 + Math.cos(k * 1.05 + i) * 46, cy + 20 + Math.sin(k * 1.05 + i) * 40, 13, PINK, 4, i * 0.4);

  if (anim === 'stagger') {
    for (let k = 0; k < 4; k++) {
      const a = ((k + i / 8) / 4) * Math.PI * 2;
      star(c, Math.cos(a) * 104, cy - 130 + Math.sin(a) * 26, 15, '#f2c230');
    }
  }
  c.restore();
}
