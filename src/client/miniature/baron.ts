import { type Object3D, Group, type Mesh } from 'three';
import { TAU } from '../../sim/math.ts';
import { type Tools, type Point, PI, sin, cos, carve, fuse, joint, sides, gold, brass, weld } from './form.ts';
import { Eye, Feet, Hand, Mouth, type HandPose } from './features.ts';

const centre = 146,
  rx = 121,
  ry = 104,
  rz = 101;
const plush = 0xbd182d;
const seam = (u: number, t: number) => 0.985 + 0.026 * Math.cos(u * 8) * Math.pow(Math.max(0.02, Math.cos(t)), 0.2);
function shell(a: number, b: number, offset = 0): Point {
  const f = seam(a, b);
  return [(rx * f + offset) * Math.sin(a) * cos(b), (ry + offset) * sin(b), (rz * f + offset) * Math.cos(a) * cos(b)];
}

function cushion(k: Tools, head: Group) {
  const g = joint(head);
  const shape = k.ball(g, plush, 0, 0, 0, rx, ry, rz, 'velvet', 96);
  carve(shape, (p) => {
    const a = Math.atan2(p.x / rx, p.z / rz),
      lat = Math.asin(p.y / ry);
    const f = seam(a, lat);
    p.x *= f;
    p.z *= f;
  });
  weld(shape.geometry, 60, 96);
  for (let j = 0; j < 8; j++) {
    const angle = ((j + 0.5) * PI) / 4;
    const path = Array.from({ length: 25 }, (_, i) => shell(angle, (i / 24 - 0.5) * 2.94, 0.04));
    k.cord(g, 0x8d1731, path, 1.04, 'silk', 48, 6);
    const edge = (i: number) => shell(angle + 0.013, -1.28 + i * 0.099, 0.14);
    for (let i = 0; i < 26; i++) {
      if ((j === 0 || j === 7) && i > 6 && i < 21) continue;
      k.pin(g, 0xf3674d, edge(i), edge(i + 0.62), 0.46, 'cotton');
    }
  }
  for (const sign of sides) {
    const stem = (t: number, a = 0, b = 0, lift = 0) =>
      shell(sign * (0.28 + 0.88 * t - t * t * 0.13 + a), -0.94 + 1.42 * t * t + b, 2 + lift);
    k.cord(
      g,
      gold,
      Array.from({ length: 18 }, (_, i) => stem(i / 17)),
      [1, 1.9, 1.6, 0.6],
      'silk',
      32,
    );
    for (let i = 0; i < 9; i++) {
      const t = 0.08 + i * 0.104;
      for (const row of sides) {
        const a = -0.106 * row * t;
        const b = 0.076 * row * (1.14 - t);
        k.cord(
          g,
          row > 0 ? 0xffca50 : 0xe49828,
          [
            stem(t),
            stem(t + 0.037, a * 0.76, b * 0.86, 0.64),
            stem(t + 0.087, a, b, 0.48),
            stem(t + 0.117, a * 0.94, b * 0.94, 0.02),
          ],
          [0.25, 2.91, 2.02, 0.18],
          'silk',
          10,
          6,
        );
      }
    }
    for (let i = 0; i < 6; i++) {
      const p = shell(sign * (1.37 + 0.097 * i), 0.32 + 0.11 * sin(i * 0.64), 2);
      k.ball(g, gold, ...p, 2.3, 2.3, 2.3, 'brass', 8);
    }
  }
  // The tuft on top is a stack of curled velvet leaves around a little brass ferrule.
  for (let j = 0; j < 9; j++) {
    const leaf = joint(g, 0, ry - 1, 0);
    leaf.rotation.y = (j * TAU) / 9;
    leaf.rotation.x = j % 2 ? -0.26 : 0.14;
    const petal = k.ball(leaf, j % 2 ? 0x3b7f48 : 0x26583a, 0, 4, 22, 14, 7, 29, 'velvet', 20);
    carve(petal, (p) => {
      p.x *= 1 - p.z * 0.012;
      p.y += cos(p.z * 0.074) * 7 + Math.abs(p.x) * 0.081;
    });
    k.cord(
      leaf,
      0x9baf51,
      [
        [0, 9, 1],
        [0, 17, 18],
        [0, 17, 29],
        [0, 9, 41],
        [0, 2, 49],
      ],
      [1.08, 1.29, 0.71, 0.63, 0.16],
      'silk',
    );
  }
  k.disc(g, brass, 0, 121, 0, 10, 13, 'brass', 7);
  k.ball(g, gold, 0, 126, 0, 9, 4, 9, 'brass');
  fuse(g);
}

function whisker(k: Tools, parent: Group, side: number) {
  const g = joint(parent, 0, -5, 105);
  const knot = joint(g);
  const path: Point[] = [
    [0, 0, 0],
    [14, 4, 1],
    [32, -3, 1],
    [49, -11, -2],
    [63, -9, -6],
    [70, 1, -6],
    [68, 10, -5],
    [61, 12, -4],
    [57, 8, -2],
    [58, 4, -1],
  ];
  for (const pt of path) pt[0] *= side;
  k.cord(knot, 0x271321, path, [8.6, 12, 11.6, 9.8, 7.1, 5.4, 4.2, 3.2, 2.1, 0.4], 'hair', 54, 15);
  for (let i = 0; i < 4; i++) {
    const fine = path
      .slice(0, 8)
      .map(
        ([x, y, z], j) =>
          [x, y + (i - 1.38) * [3, 3.6, 3.5, 3.2, 2.7, 0, -1, -1][j]!, z + [7.8, 11, 10.6, 9.6, 6.4, 5, 4, 2][j]!] as Point,
      );
    k.cord(knot, i === 0 ? 0x4a2630 : 0x59323a, fine, [0.39, 0.85, 0.73, 0.63, 0.27, 0.19], 'hair', 28, 6);
  }
  fuse(knot);
  return g;
}

function pearlPins(k: Tools, g: Group) {
  const pins: Group[] = [];
  const colours = [0x29aaa8, 0xe84935, 0xffc341, 0x5c9dd4, 0xe64958, 0x45b7bc, 0xffb231];
  for (let i = 0; i < 7; i++) {
    const a = (i - 3) * 0.409;
    const side = joint(g, 66 * sin(a), 79 * cos(a), -39 - 9 * cos(a));
    const pin = joint(side);
    const h = 83 + 10 * cos(i * 2.73);
    k.disc(pin, 0xb7c2d6, 0, h / 2, 0, 1.38, h, 'steel', 1.79);
    k.disc(pin, gold, 0, h - 5, 0, 2.42, 9, 'brass', 5);
    k.ball(pin, colours[i]!, 0, h, 0, 8.2, 8.3, 8.3, 'porcelain', 18);
    k.ball(pin, 0xfff4bc, -2.5, h + 2.8, 7, 1.65, 1.65, 0.91, 'glow');
    fuse(pin);
    pins.push(side);
  }
  return pins;
}

export type Port =
  | 'idle'
  | 'stop'
  | 'boast'
  | 'shock'
  | 'reach'
  | 'fret'
  | 'point'
  | 'ready'
  | 'leap'
  | 'hands'
  | 'fold'
  | 'hold'
  | 'swear'
  | 'inspect';
export interface DukePose {
  t: number;
  lips?: number;
  speech?: boolean;
  emotion?: number;
  surprise?: number;
  look?: number;
  gaze?: number;
  tilt?: number;
  yaw?: number;
  nod?: number;
  blink?: number;
  stretch?: number;
  lift?: number;
  pose?: Port;
  previous?: Port;
  progress?: number;
  /** Which way the tuft is pulled by the Baron's hand. */
  twitch?: number;
  step?: number;
}
interface Action {
  hand: Point;
  elbow: Point;
  roll: number;
  yaw: number;
  lift: number;
  pose: HandPose;
}

function gesture(pose: Port, d: number, t: number): Action {
  const h = sin(t * 0.092) * 2.82;
  function arm(
    x: number,
    y: number,
    z: number,
    u: number,
    v: number,
    w: number,
    roll: number,
    yaw: number,
    lift: number,
    pose: HandPose,
  ): Action {
    return { hand: [d * x, y, z], elbow: [d * u, v, w], roll: roll * d, yaw: yaw * d, lift, pose };
  }
  switch (pose) {
    case 'stop':
      if (d < 0) return arm(114, 3 + h, 98, 123, -21, 55, -0.26, -0.23, -0.25, 'open');
      break;
    case 'boast':
      if (d > 0) return arm(76, -46 + h, 115, 154, -60, 73, 1.14, -0.09, 0.14, 'fist');
      break;
    case 'fret':
      return arm(84, -40 + h, 118, 151, -58, 69, 0.48, -0.32, -0.32, 'relax');
    case 'shock':
      return arm(156, 21 + h, 52, 158, -10, 17, -0.54, 0.24, -0.09, 'open');
    case 'reach':
      if (d < 0) return arm(177, -21 + h, 57, 149, -23, 23, -1.38, -0.45, 0.3, 'relax');
      break;
    case 'point':
      if (d < 0) return arm(172, -6 + h, 60, 133, -15, 38, -1.32, -0.35, 0.26, 'point');
      break;
    case 'ready':
      return arm(132, -16 + h, 73, 161, -44, 31, 0.17, -0.19, 0.29, 'fist');
    case 'leap':
      return arm(136, 58, 6, 155, 12, 19, -0.44, -0.31, -0.09, 'fist');
    case 'hands':
      return arm(139, 41 + h, 32, 157, -13, 14, -0.36, 0.1, 0.09, 'open');
    case 'fold':
      return arm(125, -62, 34, 154, -5, 19, 2.4, 0.03, 0.15, 'relax');
    case 'hold':
      if (d < 0) return arm(139, -26, 95, 162, -42, 20, -0.57, -0.47, 0.25, 'grip');
      break;
    case 'swear':
      return d < 0
        ? arm(157, 33 + h, 55, 147, -61, 6, -0.1, -0.23, 0.08, 'grip')
        : arm(80, -43 + h, 120, 156, -46, 69, 1.15, -0.24, -0.18, 'fist');
    case 'inspect':
      return d < 0
        ? arm(146, -27, 83, 169, -57, 12, -0.36, 0.05, 0.1, 'grip')
        : arm(93, -29 + h, 118, 146, -72, 47, 1.06, 0.11, -0.21, 'relax');
  }
  return arm(110, -62 + h, 28, 161, -20, 0, 2.53, 0.33, 0.22, 'fist');
}

export class Baron {
  readonly root: Group;
  readonly body: Group;
  readonly hands: Hand[] = [];
  private readonly leafPins: Group[];
  private readonly moustache: Group[] = [];
  readonly feet: Feet;
  private readonly eyes: Eye[] = [];
  private readonly lips: Mouth;
  private readonly lens: Group;
  private readonly reflection: Mesh;
  private readonly chain: Group;

  constructor(k: Tools, parent: Object3D) {
    const root = (this.root = joint(parent));
    const g = (this.body = joint(root, 0, centre, 0));
    cushion(k, g);
    this.leafPins = pearlPins(k, g);
    this.lips = new Mouth(k, g, 0, -29, 99.1, 63, 42, 0.0044, 0x501122);
    this.lips.root.rotation.x = 0.27;
    for (const d of sides) {
      const eye = new Eye(k, g, 25 * d, 26, 94.6, 23, 26, d, false, 0x851329);
      eye.root.rotation.y = 0.16 * d;
      eye.root.rotation.x = -0.17;
      this.eyes.push(eye);
      this.moustache.push(whisker(k, g, d));
      this.hands.push(new Hand(k, g, d, 1.39, 0x3c2033, false, 8.8));
    }
    k.ball(g, 0xd12b36, 0, 3, 105, 10, 6.5, 8, 'velvet');
    const lens = (this.lens = joint(g, 26, 29, 111.6));
    lens.rotation.y = 0.18;
    lens.rotation.x = -0.13;
    const frame = joint(lens);
    k.ring(frame, 0x5d291d, 0, 0, -0.86, 28.2, 3.4);
    k.ring(frame, gold, 0, 0, 1.2, 28.4, 2.64);
    k.ring(frame, 0xffcf69, 0, 0, 3.41, 28.53, 0.65);
    k.ring(frame, 0xe6a342, 30, 0, 0, 5.1, 2);
    fuse(frame);
    this.reflection = k.ring(lens, 0xffecc4, 0, 0, 3.9, 25.8, 0.97, 'glow', 0.62);
    const chain = (this.chain = joint(g, 58, 29, 107));
    const part = joint(chain);
    for (let i = 0; i <= 21; i++) {
      const t = i / 21;
      const r = k.ring(part, gold, -3 + 7 * t - 60 * t ** 3.4, -97 * t - 12 * sin(t * PI), -2 - t * 10 - 16 * t * t, 3.37, 1.11);
      r.scale.y = 1.28;
      r.rotation.z = 0.18 - t * t * 1.75;
      r.rotation.y = i % 2 ? 0.84 : -0.38;
    }
    k.ball(part, brass, -60, -97, -29, 5, 4.9, 6.3, 'brass');
    fuse(part);
    this.feet = new Feet(k, root, 1.35, 0x7c331e, 0x462135);
    this.pose({ t: 0 });
  }

  sole(i: number) {
    return this.feet.boots[i]!.position;
  }

  pose(p: DukePose, fighting = false) {
    const {
      t,
      lips = 0,
      emotion = 0,
      surprise = 0,
      look = 0,
      gaze = 0,
      tilt = 0,
      nod = 0,
      yaw = 0,
      stretch = 1,
      lift = 0,
      blink = 1,
      twitch = 0,
    } = p;
    const actor = this.body;
    const pulse = 1.8 * sin(t * 0.095) + (p.speech ? lips * 1.8 : 0);
    const s = stretch + pulse / 185;
    actor.position.y = centre + lift + (s - 1) * 98;
    actor.rotation.set(nod, yaw, tilt, 'YXZ');
    actor.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s));
    this.lens.rotation.z = -0.082 * sin(t * 0.093) - 0.23 * twitch;
    this.reflection.rotation.z = 1.07 + 0.22 * sin(t * 0.071) + 0.78 * yaw;
    this.chain.rotation.z = 0.013 * sin(t * 0.09) + tilt * 0.06 + 0.018 * twitch;
    this.leafPins.forEach((pin, i) => {
      pin.rotation.z = (3 - i) * 0.336 + 0.023 * sin(t * 0.081 + i * 2) + (1 - s) * 0.56 * sin(t * 0.24 + i * 0.35);
    });
    this.lips.pose(
      p.speech ? 0.025 + lips * 0.278 : surprise * 0.61,
      0.28 - 0.62 * emotion - 0.31 * surprise,
      surprise * 0.76 + 0.1 * lips,
      0.36 + 0.24 * emotion,
      -0.032,
    );
    for (const [i, d] of sides.entries()) {
      const twitching = d === 1 ? 0.45 * twitch : -0.38 * twitch;
      this.moustache[i]!.rotation.z = (twitching + 0.035 * sin(0.13 * t) - 0.11 * emotion + 0.14 * surprise + 0.037 * lips) * d;
      const eye = this.eyes[i]!;
      eye.pose(
        look,
        gaze,
        blink * (1 - emotion * 0.22 + 0.071 * surprise),
        d * (0.067 + emotion * 0.48 - 0.28 * surprise),
        0.41 - 0.15 * emotion + 0.39 * surprise - 0.08 * d,
      );
      if (fighting) continue;
      const a = gesture(p.previous ?? p.pose ?? 'idle', d, t);
      const b = gesture(p.pose ?? 'idle', d, t);
      const f = p.progress ?? 1;
      const blend = (a: number, b: number) => a + (b - a) * f;
      const point = (a: Point, b: Point): Point => [blend(a[0], b[0]), blend(a[1], b[1]), blend(a[2], b[2])];
      // Sweep around the cushion and monocle chain on the way to his chest.
      // Keep both endpoints fixed so the spindle still lands in his palm.
      const wrist = point(a.hand, b.hand);
      const arc = Math.abs(a.hand[2] - b.hand[2]) * f * (1 - f);
      wrist[0] += d * arc * 0.45;
      wrist[2] += arc * 0.94;
      let turn = b.roll - a.roll;
      if (Math.abs(turn) > PI) turn -= TAU * Math.sign(turn);
      this.hands[i]!.pose(
        [d * 102, -3, 17],
        point(a.elbow, b.elbow),
        wrist,
        a.roll + turn * f,
        blend(a.yaw, b.yaw),
        blend(a.lift, b.lift),
        f > 0.42 ? b.pose : a.pose,
      );
      const step = (p.step ?? 0) * d;
      this.feet.place(
        i,
        [d * 39, actor.position.y - ry * s + 17, 1],
        [d * (54 + 0.07 * lift), lift + Math.max(0, step) * 21, step * 21 + 1 + d * 11],
        10 + lift * 0.12,
        0.29 * d + yaw * 0.52,
        0.021 * step + 0.0029 * lift,
      );
    }
  }

  pins(reduced: boolean, curled: boolean) {
    this.leafPins.forEach((pin, i) => {
      pin.visible = !reduced || i % 2 === 0;
      pin.scale.y = curled ? 0.62 : 1;
    });
  }
}
