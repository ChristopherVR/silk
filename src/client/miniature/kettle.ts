import type { Group, Object3D } from 'three';
import { type Tools, fuse, joint, brass, gold, PI, cos, sin, sides, ivory, ink } from './form.ts';
import { Keeper, Expression, type Action } from './keeper.ts';
import { mahogany } from './tailoring.ts';
import { gleam } from './air.ts';

const copper = 0xc35621;
function depth(x: number, y: number) {
  return 102 * Math.sqrt(Math.max(0.01, 1 - (x / 119) ** 2 - ((y + 1) / 99) ** 2));
}

function pot(k: Tools, parent: Group) {
  const g = joint(parent);
  k.ball(g, copper, 0, -1, 0, 119, 99, 102, 'brass', 64);
  k.lathe(
    g,
    0x843324,
    0,
    0,
    0,
    [
      [0, -93],
      [69, -93],
      [83, -86],
      [89, -72],
      [81, -68],
      [71, -74],
      [0, -82],
    ],
    'brass',
    48,
  );
  for (const [y, r] of [
    [-87, 80],
    [-72, 87],
    [70, 85],
    [82, 72],
  ] as const)
    k.ring(g, gold, 0, y, 0, r, 4).rotation.x = PI / 2;
  for (const d of sides) {
    const pivot = joint(g, 106 * d, 32, -6);
    k.disc(pivot, brass, 0, 0, 0, 21, 24).rotation.z = PI / 2;
    k.ball(pivot, 0x783425, d * 10, 0, 0, 17, 17, 17, 'leather');
    k.ball(pivot, gold, d * 21, 0, 0, 9, 8, 9, 'brass');
  }
  for (let i = 0; i < 24; i++) {
    const edge = joint(g);
    edge.rotation.y = (i * PI) / 12;
    k.ball(edge, gold, 0, -80, 84, 3, 4, 3, 'brass', 10);
  }
  const hinge = joint(g, 0, 32, -7);
  hinge.rotation.x = -0.61;
  const bail = joint(hinge, 0, -32, 7);
  k.cord(
    bail,
    brass,
    [
      [-115, 32, -7],
      [-119, 91, -6],
      [-89, 148, -1],
      [0, 182, 0],
      [89, 148, -1],
      [119, 91, -6],
      [115, 32, -7],
    ],
    9,
    'brass',
    48,
  );
  k.cord(
    bail,
    mahogany,
    [
      [-71, 160, 0],
      [-41, 174, 0],
      [0, 182, 0],
      [41, 174, 0],
      [71, 160, 0],
    ],
    15,
    'leather',
  );
  for (const d of sides) k.ring(bail, gold, d * 68, 161, 0, 15, 3).rotation.z = PI / 2 - d * 0.45;
  k.cord(
    g,
    copper,
    [
      [77, -36, -19],
      [127, -9, -19],
      [141, 34, -12],
      [164, 65, -2],
    ],
    [44, 35, 17, 16, 21],
    'brass',
    32,
    24,
  );
  k.cord(
    g,
    0xffb441,
    [
      [101, -17, 19],
      [132, 4, 7],
      [144, 31, 6],
      [163, 55, 17],
    ],
    [2.41, 3.4, 2.1, 1],
    'brass',
    20,
  );
  const tip = joint(g, 164, 65, -2);
  tip.rotation.set(0.273, 0, -0.776);
  k.disc(tip, ink, 0, 0, 0, 20, 3, 'ink');
  k.ring(tip, gold, 0, 2, 0, 21, 3.5).rotation.x = PI / 2;
  k.ball(g, 0xad3623, 0, -7, 101, 16, 11, 12, 'brass');
  k.ball(g, 0xffac5f, -6, -2, 110, 5.1, 2.9, 1.9, 'silk');
  fuse(g);
}

function hat(k: Tools, parent: Group) {
  const g = joint(parent);
  k.lathe(
    g,
    brass,
    0,
    0,
    0,
    [
      [0, 0],
      [88, 0],
      [89, 4],
      [82, 11],
      [58, 15],
      [0, 16],
    ],
    'brass',
  );
  k.ring(g, gold, 0, 4, 0, 87, 4).rotation.x = PI / 2;
  k.lathe(
    g,
    ivory,
    0,
    0,
    0,
    [
      [0, 8],
      [45, 10],
      [43, 15],
      [42, 41],
      [55, 59],
      [54, 75],
      [0, 75],
    ],
    'cotton',
  );
  k.disc(g, 0xffdbac, 0, 19, 0, 46, 9, 'cotton');
  k.ball(g, ivory, 0, 77, 0, 41, 31, 45, 'cotton');
  for (let i = 0; i < 10; i++) {
    const a = (i * PI) / 5;
    const puff = joint(g);
    puff.rotation.y = a;
    k.ball(puff, i % 2 === 0 ? ivory : 0xf8e1bc, 0, 73, 41, 24, 34 + 5 * sin(3 * a), 27, 'cotton').rotation.x = 0.43;
    k.cord(
      puff,
      0xe7cca4,
      [
        [0, 25, 43],
        [0, 39, 42],
        [0, 55, 49],
      ],
      1.12,
      'cotton',
    );
  }
  return fuse(g);
}

export class Steam {
  private readonly puffs: Group[] = [];
  constructor(k: Tools, parent: Group, x: number, y: number, z: number) {
    const g = joint(parent, x, y, z);
    for (let i = 0; i < 6; i++) {
      const puff = joint(g);
      for (let j = 0; j < 4; j++)
        k.ball(puff, j % 2 ? ivory : 0xefdec9, 6 * sin(1.78 * j), 7 * cos(1.78 * j), 2, 7, 8, 7, 'cotton', 10);
      this.puffs.push(fuse(puff));
    }
  }
  flow(t: number, wind: number, size = 1, slant = 1) {
    this.puffs.forEach((o, i) => {
      const f = (t + i / 6) % 1;
      o.visible = wind > 0.02;
      o.scale.setScalar(size * (0.41 + f) * sin(f * PI) * wind + 0.002);
      o.position.set(size * (10 + f * 21 + 14 * sin(f * 9)) * slant, size * f * 103, 3 + 7 * cos(f * 9));
    });
  }
}

export class Kettle extends Keeper {
  private readonly face: Expression;
  private readonly lid: Group;
  private readonly hair: Group;
  private readonly steam: Steam;
  private readonly heat: ReturnType<typeof gleam>;

  constructor(k: Tools, parent: Object3D) {
    super(k, parent, 'kettle');
    const g = this.body;
    pot(k, g);
    this.lid = hat(k, g);
    this.face = new Expression(k, g, {
      y: 21,
      radius: 24,
      tall: 26,
      separation: 28,
      lip: -42,
      width: 78,
      height: 32,
      slope: 0.26,
      surface: depth,
    });
    const hair = (this.hair = joint(g, 0, -16, 100));
    for (const d of sides) {
      k.cord(
        hair,
        0x29151b,
        [
          [0, 0, 3],
          [23 * d, 0, 6],
          [49 * d, -6, -3],
          [68 * d, -6, -21],
          [79 * d, 5, -33],
          [73 * d, 14, -35],
        ],
        [6, 12, 11, 8, 5, 0.23],
        'hair',
        29,
        12,
      );
      k.cord(
        hair,
        0x68352b,
        [
          [3 * d, 3, 12],
          [24 * d, 5, 16],
          [51 * d, -2, 7],
          [67 * d, -2, -13],
          [77 * d, 6, -27],
        ],
        [0.31, 1.53, 1.36, 0.31],
        'hair',
        21,
      );
    }
    fuse(hair);
    this.steam = new Steam(k, g, 165, 73, -3);
    this.heat = gleam(g, 17, -56, 108, 148, 0xff510a);
  }

  protected animate(a: Action) {
    const lift = a.active ? 1 : a.hot ? 0.64 : a.wind * 0.36;
    const bounce = Math.abs(sin(4 * PI * a.cycle));
    this.lid.position.y = 70 + 14 * lift * bounce;
    this.lid.rotation.z = 0.085 * lift * sin(2 * PI * a.cycle);
    this.face.speak(a);
    this.hair.rotation.z = 0.079 * sin(a.t * 0.131);
    this.hair.position.y = -18 + 1.5 * a.lips;
    this.steam.flow(a.cycle, a.active || a.hot ? 1 : a.wind);
    this.heat.material.opacity = a.hot ? 0.49 + 0.14 * bounce : 0.04;
  }
}
