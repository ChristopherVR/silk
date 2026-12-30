import { Group, Matrix4, type Mesh } from 'three';
import { TAU } from '../../sim/math.ts';
import { Eye, Feet, Hand, Mouth } from './features.ts';
import { type Point, type Tools, joint, v, carve, fuse, brass, gold, ivory, sides, cos, sin, PI, weld } from './form.ts';
import { trim } from './tailoring.ts';

const skin = 0xffba82,
  silver = 0xaba2a1,
  grey = 0x766875,
  bonnet = 0x811630,
  frock = 0x164551;
const headY = 396;

function cheekAt(x: number, y: number, z: number) {
  const cheek = Math.exp(-((Math.abs(x) - 48) ** 2 + (y + 25) ** 2) / 416) * Math.max(0, z / 59);
  const chin = Math.exp(-((x ** 2 + (y + 64) ** 2) / 617)) * Math.max(0, z / 52);
  return (cheek + chin) * 6.5;
}

const breadth = (y: number) => 1 + 0.058 * Math.exp(-((y + 32) ** 2) / 722);
function skinAt(x: number, y: number) {
  const xx = x / breadth(y);
  const z = 78 * Math.sqrt(Math.max(0.001, 1 - (xx / 87) ** 2 - (y / 90) ** 2));
  return z + cheekAt(xx, y, z);
}

function face(k: Tools, main: Group) {
  const g = joint(main, 0, 0, 0);
  const head = k.ball(g, skin, 0, 0, 0, 87, 90, 78, 'skin', 84);
  const dye = head.geometry.getAttribute('dye');
  let i = 0;
  carve(head, (p) => {
    const flush = Math.exp(-((Math.abs(p.x) - 48) ** 2 + (p.y + 28) ** 2) / 531);
    const lip = Math.exp(-((p.x ** 2 + (p.y + 43) ** 2) / 394));
    p.z += cheekAt(p.x, p.y, p.z);
    p.x *= breadth(p.y);
    dye.setXYZ(i++, 1, 0.735 - 0.254 * flush - 0.084 * lip, 0.54 - 0.118 * flush);
  });
  weld(head.geometry, 52, 84);
  for (const d of sides) {
    k.ball(g, skin, d * 83, -15, 1, 13, 20, 11, 'skin');
    k.ball(g, 0xe27f65, d * 87, -14, 10, 7, 12, 4, 'skin');
    k.ball(g, gold, d * 87, -30, 5, 4, 5, 4, 'brass');
    k.ball(g, ivory, d * 87, -36, 6, 5.8, 7.2, 5.8, 'porcelain');
    for (const [x, y] of [
      [42, -25],
      [50, -30],
      [49, -21],
      [56, -25],
    ] as const)
      k.ball(g, 0xce6847, d * x, y, skinAt(x, y), 1.09, 0.91, 0.86, 'skin', 9);
  }
  k.ball(g, 0xffb47d, 0, -12, 75.2, 11, 16, 11.1, 'skin');
  k.ball(g, 0xff9b73, 0, -19, 81.6, 14.4, 10.6, 12, 'skin', 36);
  k.ball(g, 0xffcd93, -2, -15, 92.6, 4.1, 1.65, 0.88, 'skin');
  for (const d of sides) k.ball(g, 0xb65b43, d * 7.2, -25.7, 86, 3, 1.82, 3, 'skin');
  fuse(g);
}

function hair(k: Tools, main: Group) {
  const g = joint(main);
  k.ball(g, grey, 0, 22, -29, 101, 85, 81, 'hair', 44);
  for (const d of sides) {
    const bun = joint(g, d * 69, -1, -70);
    k.ball(bun, silver, 0, 0, 0, 41, 45, 38, 'hair', 28);
    for (let i = 0; i < 6; i++) {
      const t = (i * PI) / 6;
      const coil = k.ring(bun, i % 2 ? silver : 0xbeb5b0, 0, 0, 0, 35.7, 5.16, 'hair');
      coil.rotation.y = t;
      coil.scale.y = 1.068;
    }
    for (let j = 0; j < 4; j++) {
      const lane = joint(g);
      const u = j * 6.18;
      const side: Point[] = [
        [21 * d, 56 - u, 37],
        [55 * d, 44 - u * 2, 49 - u * 0.6],
        [76 * d, 18 - u * 2.28, 30 - u * 0.77],
        [87 * d, 18 - u * 2.85, 9],
        [88 * d, 26 - u * 2.8, -34],
        [69 * d, 27 - u * 3, -56],
      ];
      const hue = [0xbdb3ac, 0xa39ca2, 0xaca6ac, 0xa39da5][j]!;
      k.cord(lane, hue, side, [8, 15, 18, 19, 15, 8], 'hair', 36, 16);
    }
    const fall = [
      [d * -4, 59, 45],
      [d * 23, 52, 55],
      [d * 51, 40, 55],
      [d * 72, 31, 41],
      [d * 87, 39, 24],
      [d * 77, 49, -10],
    ] as Point[];
    k.cord(g, 0xd1c7bf, fall, [8, 15, 16, 15, 9, 2], 'hair', 41, 15);
    k.cord(
      g,
      0xe0d1c1,
      [
        [d * 12, 59, 63],
        [d * 38, 50, 69],
        [d * 58, 36, 68],
        [d * 75, 34, 55],
        [d * 84, 42, 31],
      ],
      [0.23, 1.72, 2.23, 1.89, 0.14],
      'hair',
      26,
      8,
    );
  }
  fuse(g);
}

function hat(k: Tools, parent: Group) {
  const g = joint(parent, 0, 58, -6);
  const cap = joint(g);
  k.lathe(
    cap,
    bonnet,
    0,
    0,
    0,
    [
      [0, -2],
      [88, -2],
      [103, -4],
      [108, -1],
      [107, 3],
      [94, 14],
      [90, 25],
      [89, 37],
      [86, 50],
      [80, 62],
      [71, 73],
      [61, 80],
      [51, 85],
      [41, 88],
      [27, 91],
      [10, 92.7],
      [0, 93],
    ],
    'velvet',
    64,
  );
  for (const [y, r, c] of [
    [0, 107, 0xaf3a3f],
    [15, 95, 0x481225],
    [35, 90, 0x541324],
  ] as const)
    k.ring(cap, c, 0, y, 0, r, 2.16, 'silk').rotation.x = PI / 2;
  k.disc(cap, 0x581328, 0, 25, 0, 96, 19, 'velvet', 92);
  k.cord(
    cap,
    0xad3447,
    [
      [22, 28, 95],
      [54, 47, 89],
      [77, 48, 71],
      [83, 40, 55],
      [71, 26, 64],
      [39, 26, 92],
      [25, 28, 97],
    ],
    [2.1, 6.8, 6.3, 5.3, 5.2, 4, 2],
    'velvet',
    34,
    12,
  );
  k.ball(cap, 0x7b1429, 22, 26, 93, 18, 11, 9, 'velvet');
  k.star(cap, brass, 19, 27, 100, 18);
  k.star(cap, 0xffc353, 19, 27, 102, 15);
  k.ball(cap, 0xffeea3, 19, 28, 104.3, 3, 3, 1.8, 'porcelain');
  k.pin(cap, brass, [-72, -49, 10], [-129, 12, 33], 2.21);
  k.ball(cap, gold, -130, 14, 33, 7.2, 7.2, 7.2, 'brass');
  cap.scale.z = 0.96;
  fuse(cap);
  return g;
}

function dress(k: Tools, parent: Group) {
  const g = joint(parent);
  const gown = k.lathe(
    g,
    frock,
    0,
    0,
    0,
    [
      [0, 68],
      [100, 70],
      [120, 74],
      [118, 85],
      [98, 133],
      [77, 178],
      [65, 205],
      [76, 242],
      [78, 269],
      [66, 297],
      [24, 312],
      [0, 310],
    ],
    'velvet',
    96,
  );
  carve(gown, (p) => {
    const fold = Math.sin(16 * Math.atan2(p.x, p.z) + p.y * 0.006);
    const scale = 1 + 0.068 * fold * (1 - Math.min(1, (p.y - 69) / 154));
    p.x *= scale;
    p.z *= scale * 0.835;
  });
  weld(gown.geometry, 11, 96);
  for (let i = 0; i < 34; i++) {
    const angle = (TAU * i) / 34;
    const loop = k.ring(g, ivory, 116 * sin(angle), 73, 97 * cos(angle), 10, 2.1, 'cotton');
    loop.rotation.y = angle;
  }
  for (const h of [87, 94, 201, 214]) {
    const loop = k.ring(g, h < 100 ? 0xd9a552 : gold, 0, h, 0, h < 100 ? 119 : 70, 2.72, 'silk');
    loop.scale.y = 0.85;
    loop.rotation.x = PI / 2;
  }
  const belt = k.disc(g, 0x552023, 0, 207, 0, 69.2, 13, 'leather');
  belt.scale.z = 0.86;
  k.box(g, gold, 0, 207, 61, 25, 20, 6, 2, 'brass');
  k.box(g, 0x59221f, 0, 207, 64, 16, 12, 4, 2, 'leather');
  for (let i = 0; i < 5; i++) {
    const h = [132, 169, 230, 250, 270][i]!;
    const depth = [84, 69, 63, 66, 66][i]!;
    k.ball(g, brass, 0, h, depth, 7, 7, 3, 'brass');
    k.ring(g, gold, 0, h, depth + 2, 5.2, 1.15);
  }
  k.lathe(
    g,
    skin,
    0,
    0,
    -8,
    [
      [0, 286],
      [29, 289],
      [28, 321],
      [39, 344],
      [0, 344],
    ],
    'skin',
  );
  for (const d of sides) {
    const collar = joint(g);
    const lace = k.ball(collar, ivory, d * 30, 294, 48, 27, 19, 41, 'cotton', 24);
    lace.rotation.set(-0.67, 0, d * 0.71);
    for (let j = 0; j < 10; j++) {
      const u = j / 9,
        x = d * (5 + 52 * u),
        y = 272 + 20 * u + 9 * u * u;
      const z = 70 - u * 19;
      k.ring(collar, 0xf6d7a1, x, y, z, 5, 1.51, 'silk');
      k.ball(collar, 0xffedcf, x, y + 6, z, 4.2, 5.3, 3.4, 'cotton', 9);
    }
    k.ball(g, frock, d * 67, 279, 0, 37, 43, 40, 'velvet', 26).rotation.z = 0.3 * d;
  }
  trim(k, g, 0, 291, 76, 12, 'bud');
  fuse(g);
}

export interface TailorPose {
  t: number;
  nod?: number;
  tilt?: number;
  yaw?: number;
  look?: number;
  gaze?: number;
  blink?: number;
  surprised?: number;
  lips?: number;
  smile?: number;
  step?: number;
  slip?: number;
  wave?: number;
  /** Reach for the missing lens, pause, then check the empty frame. */
  check?: { reach: number; tap: number; doubleTake: number };
  /** Vertical distance to lower the suitcase before letting go. */
  carry?: number;
  left?: Point;
  right?: Point;
}

export class Seamstress {
  readonly root: Group;
  readonly head: Group;
  readonly body: Group;
  readonly frames: Group;
  readonly glass: Mesh[] = [];
  readonly rims: Group[] = [];
  readonly hat: Group;
  readonly hands: Hand[] = [];
  private readonly eyes: Eye[] = [];
  private readonly smile: Mouth;
  private readonly feet: Feet;

  constructor(k: Tools, parent: Group) {
    this.root = joint(parent);
    const body = (this.body = joint(this.root));
    const head = (this.head = joint(body, 0, headY, 0));
    face(k, head);
    hair(k, head);
    this.hat = hat(k, head);
    dress(k, body);
    const glasses = (this.frames = joint(head, 0, -16, 88));
    const mount = joint(glasses);
    k.cord(
      mount,
      gold,
      [
        [-12, 1, 0],
        [-8, 6, 1.2],
        [0, 9, 2.3],
        [8, 6, 1.25],
        [12, 1, 0],
      ],
      1.91,
      'brass',
    );
    for (const d of sides) {
      const eye = new Eye(k, head, 31 * d, 5, 69.6, 16.71, 17.33, d, true, 0xe49973, 0x562524);
      eye.root.rotation.y = d * 0.317;
      this.eyes.push(eye);
      const rim = joint(glasses, 32 * d, 0, 0);
      this.rims.push(rim);
      rim.rotation.y = d * 0.16;
      const ring = k.ring(rim, 0xce8429, 0, 0, 0, 22.5, 2.26);
      ring.scale.y = 0.723;
      k.ring(rim, 0xffdf70, 0, 0, 1.48, 22.7, 0.83).scale.y = 0.72;
      k.ball(mount, gold, d * 55, 0, -3.5, 3.72, 3.75, 3, 'brass');
      k.cord(
        mount,
        brass,
        [
          [d * 56, 0, -3],
          [d * 75, -1, -22],
          [d * 85, 1, -55],
          [d * 86, 1, -84],
        ],
        1.8,
        'brass',
      );
      const glint = k.ring(rim, 0xffedbc, 0, 0, 2.75, 18, 1, 'glow', 0.82);
      glint.scale.y = 0.706;
      this.glass.push(glint);
      this.hands.push(new Hand(k, this.root, d, 1.25, frock, true, 25.6));
    }
    fuse(mount);
    this.smile = new Mouth(k, head, 0, -42, 70, 53, 30, 0, 0x98232c);
    this.smile.surface = (x, y) => skinAt(x, y - 42) - 69.4;
    this.feet = new Feet(k, this.root, 1.28, 0x812535, 0xc98461);
    this.pose({ t: 0 });
  }

  pose(p: TailorPose) {
    const {
      t,
      nod = 0.11,
      yaw = 0.28,
      tilt = 0.04,
      gaze = 0,
      look = 0.37,
      blink = 1,
      surprised = 0,
      lips = 0,
      smile = 0.32,
      slip = 0,
      wave = 0,
      step = 0,
    } = p;
    const above = 0.9 * sin(t * 0.072) + Math.abs(step) * 8;
    this.body.position.y = above;
    this.head.rotation.set(nod, yaw, tilt, 'YXZ');
    this.head.position.set(0, headY - 5 * nod, 9 + nod * 28);
    this.frames.position.set(0, -16 - slip * 12, 88 + slip * 4);
    this.frames.rotation.set(0.12 + slip * 0.16, 0.008, 0.021 + slip * 0.16);
    this.hat.rotation.set(-0.147 + 0.05 * slip, 0.09, -0.093 + 0.031 * sin(t * 0.062));
    this.smile.pose(lips * 0.266 + 0.29 * surprised, smile - 0.37 * surprised, 0.65 * surprised, 0.42);
    for (const [i, d] of sides.entries()) {
      this.eyes[i]!.pose(
        look - d * 0.36 * (p.check?.reach ?? 0),
        gaze,
        blink * (0.92 + surprised * 0.16),
        d * (-0.36 - surprised * 0.15),
        0.65 + 0.15 * surprised + 0.048 * d + 0.019 * sin(0.11 * t),
      );
      this.glass[i]!.rotation.z = 1.62 - 0.63 * yaw;
      const shoulder: Point = [d * 69, 275 + above, 4];
      const pos = d === -1 ? p.left : p.right;
      const carrying = d === 1 && p.carry !== undefined;
      const wrist: Point = carrying
        ? [139, 171 + above - p.carry!, 23 + 21 * step]
        : (pos ?? [d * 126, 171 + above, 22 + d * 21 * step]);
      const elbow: Point = [
        d * (pos ? 110 : 108),
        pos && !wave ? 266 : Math.min(wrist[1] + 12, 211) + above,
        (wrist[2] + 4) * 0.47 - 11,
      ];
      const hand = this.hands[i]!;
      const isWave = d === -1 && wave;
      hand.pose(
        shoulder,
        elbow,
        wrist,
        isWave ? 0.32 + 0.26 * sin(t * 0.27) : carrying ? PI : d * 2.83,
        0,
        carrying ? 0 : -0.16,
        carrying ? 'grip' : isWave ? 'open' : pos ? 'sew' : 'relax',
      );
      if (pos && !isWave) {
        // Lay both palms on the cloth, around the moving needle.
        const forward = v(d < 0 ? 0.94 : -0.31, -0.257, d < 0 ? 0.268 : 0.92).normalize();
        const down = v(0, -1, 0);
        const u = forward.clone().cross(down).normalize();
        const normal = u.clone().cross(forward);
        hand.root.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(u, forward, normal));
      }
      if (i === 0 && p.check) {
        const { reach, tap, doubleTake } = p.check;
        // Locate the glass through the tilted spectacles. The fingertip
        // follows it through her double take, including the hat bob.
        const target = this.root.worldToLocal(this.frames.localToWorld(v(-39, 4, 8 - 14 * tap + 24 * doubleTake)));
        const forward = v(0.68 + 0.14 * doubleTake, 0.74, -0.21 - 0.13 * tap).normalize();
        const lateral = forward
          .clone()
          .cross(v(0.89, 0.13, -0.48))
          .normalize();
        const normal = lateral.clone().cross(forward);
        hand.pose(shoulder, elbow, [0, 0, 0], 0, 0, 0, 'relax');
        for (let finger = 0; finger < 4; finger++) {
          hand.fingers[finger]!.rotation.x = [0.08, 0.21, 0.45, 0.54][finger]!;
          hand.tips[finger]!.rotation.x = [0.14, 0.28, 0.41, 0.54][finger]!;
        }
        hand.root.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(lateral, forward, normal));
        const tip = this.root.worldToLocal(hand.tips[0]!.localToWorld(v(0, 12.3, 0)));
        const grip = v(-66, 232, 151).lerp(target.sub(tip), reach);
        grip.x -= 26 * sin(PI * reach);
        hand.root.position.copy(grip);
        hand.arm.set(shoulder, [-162, 248 + 18 * reach, 72], [grip.x, grip.y, grip.z]);
      }
      this.feet.place(i, [d * 38, 124, 0], [d * 37, 21 * Math.max(0, d * step), step * d * 42], 16, 0.24 * d, -step * d * 0.12);
    }
  }
}
