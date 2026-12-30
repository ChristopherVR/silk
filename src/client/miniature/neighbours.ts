import { Shape, type Group, type Object3D } from 'three';
import { type Point, type Tools, joint, fuse, sides, gold, brass, ivory, ink, PI, sin, cos } from './form.ts';
import { Eye, Mouth, Hand, Feet } from './features.ts';
import { Bindings } from './bindings.ts';
import { trim, scroll, mahogany } from './tailoring.ts';

const raspberry = 0xac2349,
  berry = 0xf04461;

/** Little scallops edged with a fine loop of crochet. */
function bonnet(k: Tools, g: Group) {
  const hat = joint(g, -4, 31, -12);
  hat.rotation.z = 0.123;
  k.ball(hat, 0xffe9c3, 0, 0, 0, 51, 35, 46, 'cotton');
  const ribbon = k.ring(hat, raspberry, 0, 11, 0, 47.3, 5.92, 'silk');
  ribbon.rotation.x = PI / 2;
  ribbon.scale.y = 0.87;
  k.ring(hat, berry, 0, 15, 0, 45.8, 2, 'silk').rotation.x = PI / 2;
  const petals = joint(hat, 0, -1, 6);
  for (let i = 0; i < 24; i++) {
    const lobe = joint(petals);
    lobe.rotation.y = (i * PI) / 12;
    k.ball(lobe, i % 2 ? 0xffdeb1 : ivory, 0, 2, 44, 10, 11, 7, 'cotton', 14);
    for (let j = -1; j <= 1; j++) {
      const edge = k.ring(lobe, 0xffedcc, 3.6 * j, -6 + 0.99 * Math.abs(j), 49.88, 2.46, 0.67, 'cotton');
      edge.scale.y = 1.31;
    }
    k.ball(lobe, 0x995341, 0, -1, 51, 0.96, 1.1, 0.45, 'leather', 8);
  }
  const rose = joint(hat, -19, 14, 45);
  rose.rotation.y = -0.38;
  for (const d of sides) {
    const loop = k.ring(rose, berry, d * 10, 0, 1, 8.6, 3.7, 'silk');
    loop.scale.x = 1.47;
    loop.rotation.z = d * 0.42;
    k.ball(rose, 0x497142, d * 5, 10, -2, 4.6, 12, 2.7, 'velvet').rotation.z = -d * 0.47;
    k.cord(
      rose,
      raspberry,
      [
        [d * 4, -1, 0],
        [d * 8 - 7, -6, 0],
        [d * 10 - 12, -13, 0],
        [d * 13 - 14, -13, 0],
      ],
      [4, 4.4, 3.9, 0.1],
      'silk',
    );
  }
  trim(k, rose, 0, 0, 5, 10, 'rose');
  trim(k, rose, 10, 9, 3, 7, 'rose');
}

function auntie(k: Tools, g: Group) {
  const solid = joint(g);
  k.ball(solid, 0xf9b979, 0, 2, 0, 46, 45, 40, 'skin', 44);
  bonnet(k, solid);
  for (const d of sides) {
    const side = joint(solid, 19.5 * d, 6.5, 39.8);
    side.rotation.y = 0.18 * d;
    k.ring(side, 0x7c4326, 0, 0, 6, 20.2, 3.14);
    k.ring(side, gold, 0, 0, 7.6, 20.25, 2.86);
    k.ring(side, 0xffe4a1, 0, 0, 9.46, 20.36, 0.79);
    k.ring(side, ivory, 0, 0, 10.28, 20.36, 0.87, 'glow', 1.22).rotation.z = 1.83;
    k.ball(side, brass, 21 * d, 0, 4, 4, 4, 5, 'brass');
    k.pin(side, gold, [21 * d, 0, 4], [23 * d, -1, -25], 2.19);
    k.ball(solid, berry, d * 27, -12, 27, 9.4, 4.92, 5.25, 'skin');
    k.ball(solid, 0xffdfb1, d * 41, 2, -10, 8, 12, 11, 'cotton');
    k.ball(solid, gold, d * 44, -11, -8, 5.1, 5.1, 5.1, 'brass');
  }
  k.ball(solid, 0xf59652, 0, -4, 43.4, 5.41, 4.42, 7.54, 'skin');
  k.cord(
    solid,
    brass,
    [
      [-4, 6, 48],
      [0, 8, 49],
      [4, 6, 48],
    ],
    1.85,
    'brass',
  );

  const shawl = joint(solid, 0, -28, 0);
  const cut = new Shape();
  cut.moveTo(-39, -1);
  cut.quadraticCurveTo(0, -23, 39, -1);
  cut.quadraticCurveTo(35, -25, 0, -46);
  cut.quadraticCurveTo(-35, -25, -39, -1);
  k.cutout(shawl, raspberry, cut, 0, 0, -10, 23, 5, 'velvet');
  k.ball(shawl, raspberry, 0, -11, 0, 44, 15, 33, 'velvet');
  for (const d of sides) {
    k.cord(
      shawl,
      raspberry,
      [
        [d * 36, 4, -7],
        [d * 42, 1, 11],
        [d * 31, -3, 25],
        [d * 17, -9, 33],
        [0, -12, 34],
      ],
      [6.2, 8, 6.43, 6.91, 5.5],
      'velvet',
    );
    for (let i = 0; i < 3; i++) {
      const y = i * 9;
      k.cord(
        shawl,
        berry,
        [
          [d * (41 - 4 * i), -2 - y, 19],
          [d * (26 - 3 * i), -7 - y, 34 - i * 4],
          [0, -14 - 1.25 * y, 36 - i * 8],
        ],
        2.16,
        'silk',
      );
    }
    for (let j = 0; j < 6; j++) {
      const x = 6.4 * j,
        y = -46 + 5 * j;
      const p = joint(shawl, d * x, y, 13 + j);
      k.ring(p, berry, 0, 0, 0, 4, 1.29, 'silk');
      k.ball(p, raspberry, 0, -7, 0, 2.81, 5.9, 3, 'silk');
      k.ball(p, berry, 0, -6, 1, 1.94, 3.5, 2, 'velvet');
    }
  }
  trim(k, shawl, 0, -9, 41, 8.4);
  fuse(solid);
}

function iron(k: Tools, g: Group) {
  const solid = joint(g);
  const iron = 0x3b3443;
  const dark = 0x292534;
  const rim = 0x926032;
  k.lathe(
    solid,
    iron,
    0,
    0,
    0,
    [
      [0, -44],
      [66, -44],
      [64, -31],
      [61, 0],
      [55, 19],
      [37, 35],
      [0, 36],
    ],
    'steel',
  ).scale.z = 0.66;
  k.lathe(
    solid,
    dark,
    0,
    0,
    0,
    [
      [0, -45],
      [71, -45],
      [69, -29],
      [0, -29],
    ],
    'leather',
  ).scale.z = 0.66;
  for (const [y, r] of [
    [-44, 73],
    [-28, 68],
    [32, 39],
  ] as const) {
    const seam = k.ring(solid, rim, 0, y, 0, r, 3);
    seam.rotation.x = PI / 2;
    seam.scale.y = 0.66;
  }
  k.disc(solid, 0xbfa07d, 0, -48, 0, 73, 5, 'steel', 73).scale.z = 0.66;
  for (let i = 0; i < 18; i++) {
    const a = (i * PI) / 9;
    k.ball(solid, gold, 69 * sin(a), -36, 45 * cos(a), 4.23, 4.24, 4.71, 'brass');
  }
  k.cord(
    solid,
    brass,
    [
      [-29, 27, 0],
      [-43, 46, 0],
      [-51, 64, 0],
      [-44, 72, 0],
      [44, 72, 0],
      [51, 64, 0],
      [43, 46, 0],
      [29, 27, 0],
    ],
    7.21,
    'brass',
    54,
    12,
  );
  const handle = joint(solid, 0, 72, 0);
  handle.rotation.z = -PI / 2;
  k.lathe(
    handle,
    0xa4531d,
    0,
    0,
    0,
    [
      [0, -54],
      [9, -54],
      [13, -42],
      [8, -22],
      [12, -1],
      [8, 22],
      [13, 42],
      [9, 54],
      [0, 54],
    ],
    'wood',
    32,
  );
  for (const d of sides) {
    scroll(k, solid, d * 32, -16, 37, d * 11, 26, 1.62);
    for (const i of [42, 51]) k.ring(handle, brass, 0, i * d, 0, i === 51 ? 10 : 12, 3.23).rotation.x = PI / 2;
    k.ball(solid, rim, d * 31, 28, 17, 12, 10, 6, 'brass');
    k.ball(solid, gold, d * 31, 28, 23, 6, 6, 4, 'brass');
    const moustache = joint(solid, 0, -5, 50);
    k.cord(
      moustache,
      ivory,
      [
        [d, 2, 0],
        [d * 10, -1, 3],
        [d * 19, -5, 2],
        [d * 30, -2, 1],
        [d * 36, 4, -2],
        [d * 34, 9, -2],
      ],
      [3, 6.86, 7.77, 6, 3, 0],
      'hair',
      31,
      10,
    );
    for (let i = 0; i < 3; i++)
      k.cord(
        moustache,
        0xf3bb81,
        [
          [d * 6, 4 - i * 2, 7],
          [d * 21, -2 - i * 2, 9],
          [d * 30, 2 - i * 2, 6],
        ],
        [0.1, 0.57, 0.24],
        'hair',
        13,
        6,
      );
  }
  k.ball(solid, 0x251e2b, 0, -4, 46, 6, 4, 6, 'leather');
  fuse(solid);
}

interface Voice {
  t: number;
  tied?: number;
  look?: number;
  gaze?: number;
  blink?: number;
  lips?: number;
  smile?: number;
  shock?: number;
  anger?: number;
  yaw?: number;
  tilt?: number;
  nod?: number;
  wave?: number;
  point?: number;
  lift?: number;
  step?: number;
}

export class Neighbour {
  readonly root: Group;
  readonly body: Group;
  readonly specs: boolean;
  private readonly eyes: Eye[] = [];
  private readonly mouth: Mouth;
  private readonly feet: Feet;
  private readonly hands: Hand[] = [];
  private readonly bindings?: Bindings;

  constructor(k: Tools, parent: Object3D, who: 'specs' | 'iron') {
    this.root = joint(parent);
    const g = (this.body = joint(this.root));
    const specs = (this.specs = who === 'specs');
    if (specs) auntie(k, g);
    else {
      iron(k, g);
      this.bindings = new Bindings(k, g, 74, 0.67, -42);
    }
    this.mouth = specs ? new Mouth(k, g, 0, -17, 37.6, 24, 16, 0.008, ink) : new Mouth(k, g, 0, -16, 45.4, 26, 17, 0.005, ink);
    this.mouth.root.rotation.x = specs ? 0.37 : 0.05;
    for (const d of sides) {
      const eye = specs
        ? new Eye(k, g, d * 19.5, 6, 38.2, 13.6, 14.43, d, true, ink)
        : new Eye(k, g, d * 12, 11, 39.32, 11.41, 12.28, d, false, ink);
      eye.root.rotation.y = d * (specs ? 0.22 : 0.16);
      this.eyes.push(eye);
      this.hands.push(new Hand(k, g, d, 0.811, ink, false, 5.62));
    }
    this.feet = new Feet(k, this.root, 0.767, specs ? raspberry : mahogany);
  }

  pose({
    t,
    tied = 0,
    look = 0.45,
    gaze = 0.06,
    blink = 1,
    lips = 0,
    smile = 0.34,
    shock = 0,
    anger = 0,
    yaw = 0.32,
    tilt = 0,
    nod = 0,
    wave = 0,
    point = 0,
    lift = 0,
    step = 0,
  }: Voice) {
    const { body, specs } = this;
    this.bindings?.pose(t, tied);
    const pulse = 1.71 * sin(0.131 * t) + lips + 2.1 * shock;
    body.position.set(0, (specs ? 118 : 88) + pulse + lift, 0);
    body.rotation.set(nod, yaw, tilt, 'YXZ');
    const h = 1 + 0.01 * pulse;
    body.scale.set(1 / Math.sqrt(h), h, 1 / Math.sqrt(h));
    this.mouth.pose(lips * 0.336 + 0.08 * shock, smile - 0.37 * shock - 0.33 * anger, 0.57 * shock, 0.39, 0);
    for (const [i, d] of sides.entries()) {
      const up = d > 0 || wave > 0.75 ? wave : 0;
      const out = d > 0 ? point : 0;
      const arm = specs ? 34 : 55,
        low = specs ? -34 : -11;
      const offset = sin(0.132 * t + i) * 2.2;
      const wrist: Point = [d * (arm + 33 + out * 18), low - 14 + 54 * up + 21 * out + offset, 26 + 9 * out];
      const angle = d * (-2.51 + 2.93 * up + 1.23 * out + 0.18 * up * sin(t * 0.241));
      this.hands[i]!.pose(
        [arm * d, low, 9],
        [d * (arm + 28), low - 22 + 19 * up, 7],
        wrist,
        angle,
        d * 0.06,
        -0.13,
        out > 0.48 ? 'point' : up > 0.39 ? 'open' : 'fist',
      );
      this.eyes[i]!.pose(
        look,
        gaze,
        blink * ((specs ? 0.89 : 1) + 0.12 * shock - 0.19 * anger),
        d * (0.16 + 0.5 * anger - 0.31 * shock),
        0.27 + 0.36 * shock,
      );
      const y = lift + Math.max(0, d * step) * 19;
      this.feet.place(i, [d * 19, body.position.y - 39, 0], [d * 27, y, d * step * 14], 8, 0.29 * d + yaw * 0.68, -0.16 * step * d);
    }
  }
}
