import type { PoseId } from '../../sim/enemies/bosses/moves.ts';
import { BOSSES } from '../../sim/enemies/bosses/index.ts';
import type { BossKind } from '../../sim/types.ts';
import { rigOf } from './bodies.ts';
import { bossArm, bossGrip } from './hands.ts';
import { INK, PINK, blob, glove, hose, line, pen, round, shoe, star, type Ctx, type EyeMood, type Pt } from './ink.ts';
import { detail } from './paint.ts';
import type { Acting } from '../stage/plan.ts';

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
  speech?: Acting;
  syllable?: number;
  eye: EyeMood;
  look: Pt;
  mouth: 'smirk' | 'teeth' | 'roar' | 'puff' | 'daze';
  phase: number;
  /** 0..1 through the drawing cycle, for bodies with moving parts (wings, wheels, lids). */
  t: number;
  /** Winding up or attacking. */
  busy: boolean;
  rolling?: boolean;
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
      p = { lean: -0.12 - k * 0.12, stretch: 1.04, right: [162 - 46 * k, -190 - 72 * k], left: [-133, -76], held: -1.52 - k * 1.13, footR: [56, k > 0.4 ? -14 : 0], mouth: 'teeth' };
      break;
    case 'sweep_a':
      p = { lean: 0.26, stretch: 0.9, right: [156, -86], left: [-146, -128], held: [-0.65, -0.06, 0.36][i]!, footR: [76, 0], footL: [-62, 0], mouth: 'roar' };
      break;
    case 'backhand_w':
      p = { lean: 0.18 + k * 0.06, stretch: 0.9 - k * 0.04, right: [118, -86], left: [-120, -148], held: 0.21 + k * 0.18, mouth: 'smirk', look: [0.9, 0] };
      break;
    case 'backhand_a':
      p = { lean: -0.22, stretch: 1.1, right: [100, -218], left: [-150, -60], held: [0.2, -0.9, -1.5][i]!, footL: [-72, 0], mouth: 'roar' };
      break;
    case 'thrust_w':
      p = { lean: -0.18 - k * 0.1, x: -k * 20, stretch: 0.96, right: [85 - k * 99, -58], left: [-150, -124], held: 0, footL: [-72, 0], mouth: 'teeth' };
      break;
    case 'thrust_a':
      p = { lean: 0.3, x: 26, stretch: 0.92, right: [186, -88], left: [-152, -140], held: 0, footR: [92, 0], footL: [-80, -6], mouth: 'roar' };
      break;
    case 'spit_w':
      p = { stretch: 1.02 + k * 0.12, lean: -0.1, left: [-112, -40], right: [116, -40], mouth: 'puff', eye: 'wide', held: .08 };
      break;
    case 'spit_a':
      p = { stretch: 0.82 + i * 0.05, lean: 0.2, left: [-150, -130], right: [146, -130], mouth: 'roar', held: -0.6 };
      break;
    case 'leap_w':
      p = { stretch: 0.94 - k * 0.24, left: [-138, -40], right: [140, -40], held: 0.09, footL: [-62, 0], footR: [62, 0], look: [0.3, -0.9] };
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
      p = { lean: 0.22 + k * 0.08, stretch: 0.86, left: [-150, -40], right: [120, -57], held: 3.02, footL: [-62, 0], mouth: 'teeth', look: [-0.8, 0] };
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
      p = { stretch: 0.88 + sin(t) * 0.05, lean: 0.12, left: [-118, -33], right: [126, -34], held: 0.07, eye: 'shut', mouth: 'daze' };
      break;
    case 'stagger':
      p = { stretch: 0.84, lean: sin(t) * 0.14, left: [-132, -20 + sin(t) * 6], right: [136, -20 - sin(t) * 6], held: null, eye: 'cross', mouth: 'daze' };
      break;
    case 'roar':
      p = { x: shiver * 0.75, stretch: i < 1 ? 0.78 : 1.16 + (i % 2) * 0.05, left: [-152, -204], right: [154, -206], held: -1.4, mouth: 'roar' };
      break;
    case 'dead':
      p = { stretch: 0.84, lean: .11, left: [-119, -30], right: [124, -30], held: null, eye: 'cross', mouth: 'daze', footL: [-84, 0], footR: [86, 0] };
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

const seated: Partial<Record<BossKind, Pt>> = {
  baron: [258, 248], mangle: [236, 225], kettle: [259, 263], jack: [216, 250], mothking: [364, 245], stitcher: [306, 206],
};

/** Extra room follows the action. The stage proscenium, waves and suspension
 * ropes stay attached even as their owners jump or turn. */
export function bossBox(kind: BossKind, anim: BossAnim, i = 0) {
  const rig = rigOf(kind);
  const k = rig.size;
  const wings = kind === 'panto' || kind === 'undertow';
  const spin = anim === 'spin_a';
  const l = wings || spin ? 394 : kind === 'mothking' ? 292 : 256;
  const r = anim === 'thrust_a' ? 440 : spin || anim === 'sweep_a' ? 398
    : anim === 'stalk' || anim === 'dead' || anim === 'stagger' ? 300 : 363;
  const low = anim === 'sleep' || anim === 'recover' || anim === 'dead' || anim === 'stagger' || anim === 'roll_a';
  const t = kind === 'rumble' ? 624 : anim === 'wake' ? 522 : anim === 'roar' ? 472
    : low && kind !== 'lune' && kind !== 'brolly' ? 382 : 456;
  const b = anim === 'roll_a' ? 120 : kind === 'undertow' || kind === 'rumble' ? 85 : 68;
  let soles: Pt[] = [];
  const rest = anim === 'dead' && seated[kind];
  if (rest) {
    const spread = rest[0] * (kind === 'mothking' ? .18 : .35) * k;
    soles = [[-spread, 0], [spread, 0]];
  } else if (rig.shoes && anim !== 'roll_a') {
    const p = poseFor(anim, i);
    soles = [p.footL, p.footR].map(([x, y]): Pt => [(x * p.turn + p.x) * k, (y + p.y - (rig.hover ?? 0) / 2) * k]);
  }
  return { l: -l * k, r: r * k, t: -t * k, b: b * k, soles };
}

/** Rehearse on the combat skeleton. Hands use the same shoulder sockets
 * and grip as a real swing. Both feet stay planted between beats. */
function deliver(a: Acting, kind: BossKind): Partial<Pose> {
  const wave = sin(a.frame / 24), up = Math.cos(a.frame / 12 * Math.PI);
  const stress = a.mouth * 2.7;
  const pose: Partial<Pose> = {
    left: [-141, -76 + wave * 8], right: [141, -73 - 6 * wave],
    lean: .017 * wave + .006 * stress, stretch: 1 + wave * .021 + stress * .004,
    held: null,
  };
  switch (a.gesture) {
    case 'point':
      pose.right = [183, -135 - up * 8 - stress];
      pose.left = [-131, -60];
      pose.held = -.04 - .08 * wave;
      break;
    case 'chest':
      pose.right = [145, -75 - up * 10 - stress];
      pose.left = [-167, -142 - wave * 15];
      pose.lean = -.08 + .02 * wave;
      break;
    case 'hold':
      pose.right = [134, -111 + up * 6];
      pose.left = [-144, -144 - wave * 13];
      break;
    case 'wave':
      pose.right = [163, -172 - up * 13];
      pose.left = [-149, -196 + wave * 18];
      pose.lean = -.041 + wave * .05;
      break;
    case 'rest':
      pose.right = [139, -52 + up * 5];
      pose.left = [-134, -55 - wave * 6];
      break;
    case 'offer':
      pose.left = [-138, -56];
      pose.right = [148, -101 - up * 9];
      pose.lean = .075 + .022 * wave;
      break;
    case 'protest':
      pose.left = [-155, -203 + up * 11 - stress];
      pose.right = [151, -166 - up * 11 - stress];
      pose.held = kind === 'baron' ? -.72 + wave * .12 : -1.13 + wave * .19;
      pose.lean = -.07 - .04 * wave;
      break;
    case 'welcome':
      pose.left = [-147, -178 + wave * 11];
      pose.right = [149, -107 - stress];
      pose.held = -1.04 + wave * .13;
      break;
    case 'sigh':
      pose.left = [-127, -44 + wave * 6];
      pose.right = [126, -53 - stress];
      pose.lean = .095 + .028 * wave;
      break;
    case 'listen':
      pose.right = [142, -82 - wave * 6];
      pose.held = null;
      break;
  }
  return pose;
}

/** Origin is the ground under the boss; faces right. About 300 units tall for the full-size ones. */
export function bossPose(kind: BossKind, anim: BossAnim, i: number, speech?: Acting) {
  return speech ? { ...REST, ...deliver(speech, kind) } : poseFor(anim, i);
}

export function drawBoss(c: Ctx, kind: BossKind, anim: BossAnim, i: number, phase: number, pink: boolean, speech?: Acting, syllable?: number): void {
  const rig = rigOf(kind);
  const p = bossPose(kind, anim, i, speech);
  const r = pen(i * 17 + anim.length * 5 + 11);
  const look: Look = { eye: p.eye, look: p.look, mouth: p.mouth, phase, t: i / BOSS_FRAMES[anim], busy: /_[wa]$/.test(anim) || anim === 'roar' };
  if (syllable !== undefined) look.syllable = syllable;
  if (speech) {
    look.speech = speech;
    look.t = speech.frame / (kind === 'stitcher' ? 8 : 24);
    look.busy = speech.gesture === 'point' || speech.gesture === 'sew';
    if (kind === 'stitcher' && (speech.gesture === 'read' || speech.gesture === 'sew')) {
      c.save();
      c.translate(0, -85);
      rig.body(c, look, r);
      c.restore();
      return;
    }
  }
  const reach = rig.reach ?? 1;
  const spring = speech?.spring ?? 0;
  const at = (q: Pt): Pt => [q[0] * reach, q[1] * reach - (rig.hover ?? 0) - spring * .72];
  c.save();
  c.scale(rig.size, rig.size);

  const rest = anim === 'dead' && seated[kind];
  if (rest && kind === 'stitcher') c.scale(-1, 1);
  if (rest && detail(c, 'rest_' + kind, -rest[0] / 2, -rest[1] + 2, ...rest)) {
    c.restore();
    return;
  }

  if (p.spin && !rig.upright) {
    c.translate(0, -119);
    c.rotate(p.spin);
    look.rolling = true;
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
  const cy = -34 - 88 * p.stretch - hover - (rig.rise ?? 0) * p.stretch - spring;
  const limb = rig.limb ?? INK;
  rig.behind?.(c, look, cy, r);
  if (rig.shoes) {
    for (const [f, s] of [[p.footL, -1], [p.footR, 1]] as const) {
      const ankleY = f[1] - 34 - hover * .5;
      hose(c, [s * 40, cy + 47 * p.stretch], [f[0], ankleY], 7 * s, 17, limb);
      c.save();
      c.translate(f[0], f[1] - hover * 0.5);
      if (s < 0 && anim !== 'stalk') c.scale(-1, 1);
      c.rotate(Math.max(-.35, f[1] * .013) * s);
      if (detail(c, 'boot', -23, -39, 62, 43)) {
        line(c, [[-8, -34], [4, -34]], 6, limb);
      } else {
        shoe(c, 0, -7, 23, 0, rig.shoes, r);
        if (!hover) blob(c, round(0, -24, 15, 9, r), '#fffaf0', { line: 4, shade: 0 });
      }
      c.restore();
    }
  }
  const [left, right] = [at(p.left), at(p.right)];
  const wide = rig.shoulder ?? 104;
  const socket = (rig.socket ?? 10) * p.stretch;
  const shoulder = (s: number): Pt => [
    p.lean * 34 + s * wide * w * Math.cos(p.lean) - socket * Math.sin(p.lean),
    cy + s * wide * w * Math.sin(p.lean) + socket * Math.cos(p.lean),
  ];
  const sleeve = rig.limb ?? '#372533';
  if (!rig.armless) {
    const angle = bossArm(c, shoulder(-1), left, -1, sleeve);
    glove(c, ...left, 24, angle, speech?.gesture === 'point' || speech?.gesture === 'sigh' || anim.startsWith('grab') && i > 0, r);
  }
  c.save();
  c.translate(p.lean * 34, cy);
  c.rotate(p.lean);
  c.scale(w, p.stretch);
  rig.body(c, look, r);
  c.restore();

  if (!rig.armless) {
    const angle = bossArm(c, shoulder(1), right, 1, sleeve);
    const draw = rig.held;
    if (p.held !== null && draw) {
      bossGrip(c, right, angle, p.held, kind === 'stitcher', () => {
        draw(c, pink ? PINK : null, r, phase);
        if (pink) for (let k = 0; k < 4; k++) {
          const a = (k / 4) * Math.PI * 2 + i * 0.4;
          line(c, [[142 + Math.cos(a) * 14, Math.sin(a) * 14], [142 + Math.cos(a) * 34, Math.sin(a) * 34]], 5, '#fff');
        }
      });
    } else glove(c, ...right, 24, angle, anim === 'grab_a' || speech?.gesture === 'chest' || speech?.gesture === 'sigh', r);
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
