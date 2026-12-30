import { Group, type Object3D } from 'three';
import { Eye, Feet, Hand, Mouth } from './features.ts';
import { type Point, type Tools, gold, brass, ink, joint, fuse, sides, sin, cos, PI } from './form.ts';
import { Bindings } from './bindings.ts';
import { trim } from './tailoring.ts';

const velvet = 0x146445;
const red = 0xc0193a;
const centre = 103;

function purse(k: Tools, body: Group) {
  const bag = joint(body);
  const shell = k.lathe(
    bag,
    velvet,
    0,
    0,
    0,
    [
      [0, -53],
      [26, -53],
      [45, -47],
      [54, -38],
      [61, -24],
      [63, -10],
      [61, 4],
      [56, 16],
      [50, 27],
      [46, 38],
      [42, 45],
      [36, 49],
      [24, 52],
      [0, 53],
    ],
    'velvet',
    64,
  );
  shell.geometry.scale(1, 1, 0.718);
  for (const side of sides) {
    const seam = joint(bag);
    seam.rotation.y = side < 0 ? PI : 0;
    for (const d of sides) {
      k.cord(
        seam,
        0x0d4834,
        [
          [d * 1, -49, 9],
          [d * 49, -40, 10],
          [d * 61, -11, 9],
          [d * 50, 19, 12],
          [d * 44, 33, 13],
        ],
        2.23,
        'velvet',
      );
      k.cord(
        seam,
        0x409451,
        [
          [d * 1, -50, 9],
          [d * 46, -41, 10],
          [d * 59, -11, 11],
          [d * 51, 17, 13],
          [d * 43, 35, 14],
        ],
        1.05,
        'silk',
      );
    }
    const top: Point[] = [
      [-49, 19, 9],
      [-41, 44, 14],
      [-24, 54, 16],
      [0, 57, 16],
      [24, 54, 16],
      [41, 44, 14],
      [49, 19, 9],
    ];
    k.cord(seam, brass, top, 5.7, 'brass', 48, 10);
    k.cord(
      seam,
      gold,
      top.map(([x, y, z]) => [x, y + 2, z + 2]),
      3.74,
      'brass',
      48,
      9,
    );
    for (let i = 0; i < 17; i++) {
      const x = 36 * cos(i * 0.192);
      k.ball(seam, 0xffc05b, x, 52 - 0.0097 * x * x, 21.7, 1.9, 1.95, 1.49, 'brass', 9);
    }
    const x = 8 * side;
    k.pin(seam, brass, [x, 54, 9], [x, 68, 1], 3);
    k.ball(seam, gold, x, 70, 0, 9, 9, 9, 'brass', 22);
    k.ball(seam, 0xffcc4e, x - 3.5, 75, 6, 2.84, 2.88, 1.93, 'glow');
    k.pin(bag, brass, [49 * side, 18, -11], [49 * side, 18, 11], 4.61);
    k.ball(bag, gold, 49 * side, 18, 10, 6, 6, 6, 'brass');
  }
  for (let i = -1; i <= 1; i++) {
    const a = i * 0.51;
    const motif = joint(bag, 58 * sin(a), -26, 42 * cos(a));
    motif.rotation.y = a * 0.86;
    motif.rotation.x = 0.27;
    for (const d of sides) {
      for (let j = 0; j < 3; j++) {
        const u = (j - 1) * 0.66;
        k.ball(motif, 0xd59637, d * (11 + 2 * cos(u)), 8 * sin(u), 0.95, 5.42, 1.67, 1.21, 'silk', 9).rotation.z = d * u;
      }
    }
    trim(k, motif, 0, 1, 2, i ? 9.36 : 11.34, 'rose');
  }
  for (const d of sides) k.ball(bag, 0xff787a, d * 31, 1, 39, 8, 4.3, 2.51, 'silk').rotation.y = 0.48 * d;
  fuse(bag);
}

export class Penny {
  readonly root: Group;
  readonly body: Group;
  private readonly feet: Feet;
  private readonly hands: Hand[] = [];
  private readonly eyes: Eye[] = [];
  private readonly smile: Mouth;
  private readonly bindings: Bindings;

  constructor(k: Tools, parent: Object3D) {
    const base = (this.root = joint(parent));
    const body = (this.body = joint(base, 0, centre, 0));
    purse(k, body);
    for (const d of sides) {
      const eye = new Eye(k, body, 14 * d, 17, 38.1, 12.86, 16.16, d, true, 0x0d3d2e, ink);
      eye.root.rotation.set(-0.26, d * 0.167, 0);
      this.eyes.push(eye);
      this.hands.push(new Hand(k, body, d, 0.88, ink, false, 5.73));
    }
    this.feet = new Feet(k, base, 0.78, red, ink);
    this.smile = new Mouth(k, body, 0, -4, 45.7, 29, 19, 0.007, 0x33131e);
    this.bindings = new Bindings(k, body);
    this.pose({ t: 0 });
  }

  pose({
    t = 0,
    yaw = 0.31,
    nod = -0.07,
    tilt = 0,
    lift = 0,
    look = 0.44,
    gaze = 0.16,
    lips = 0,
    blink = 1,
    step = 0,
    tied = 0,
    point = 0,
    sass = 0,
    shock = 0,
    smile = 0.31,
  }) {
    const body = this.body;
    const stretch = 1 + 0.017 * sin(t * 0.12) + 0.014 * lips + 0.09 * shock;
    body.position.y = centre + lift + (stretch - 1) * 46;
    body.rotation.set(nod, yaw, tilt, 'YXZ');
    body.scale.set(1 / Math.sqrt(stretch), stretch, 1 / Math.sqrt(stretch));
    this.smile.pose(0.316 * lips + 0.11 * shock, smile - 0.42 * shock, 0.76 * shock, 0.39, sass * 0.86);
    this.bindings.pose(t, tied);
    for (const [i, d] of sides.entries()) {
      const hand = this.hands[i]!;
      const up = d > 0 ? point : 0;
      this.eyes[i]!.pose(
        look,
        gaze,
        blink * (1 - 0.21 * sass + 0.22 * shock),
        d * (0.15 - 0.28 * shock) + sass * 0.49,
        0.44 + d * sass * 0.19 + 0.21 * shock,
      );
      const x = 66 + up * 26 + shock * 4 + sin(t * 0.127) * 2.61;
      hand.pose(
        [d * 52, -7, -4],
        [d * (84 + 8 * up), -21 + 18 * up + 21 * shock, 1],
        [d * x, -31 + 41 * up + 47 * shock, 24 + up * 5],
        d * (2.33 - 3.31 * up - 2.77 * shock),
        -0.16 * d,
        0,
        up > 0.39 ? 'point' : shock > 0.48 ? 'open' : 'fist',
      );
      this.feet.place(
        i,
        [d * 24, 71 + lift, 1],
        [d * 24, lift + Math.max(0, d * step) * 13, d * step * 24],
        8,
        0.24 * d + yaw,
        -0.16 * step * d,
      );
    }
  }
}
