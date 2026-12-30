import type { Group, Object3D } from 'three';
import { type Tools, fuse, joint, brass, gold, ivory, PI, cos, sin, sides } from './form.ts';
import { Keeper, Expression, type Action } from './keeper.ts';
import { mahogany, oak, scarlet } from './tailoring.ts';

const zinc = 0x8cabbc,
  blue = 0x265376;
export function bubble(k: Tools, parent: Group, x: number, y: number, z: number, r: number) {
  const g = joint(parent, x, y, z);
  g.scale.setScalar(r);
  k.ball(g, 0xaacdec, 0, 0, 0, 1, 1, 1, 'porcelain', 16);
  k.ring(g, 0xffd7eb, 0, 0, 0.35, 0.87, 0.094, 'silk', PI * 1.32).rotation.z = 0.44;
  k.ring(g, 0xfff5cb, 0, 0, 0.68, 0.7, 0.082, 'glow', 1.04).rotation.z = 1.3;
  k.ball(g, 0xfffae9, -0.32, 0.42, 0.82, 0.23, 0.18, 0.12, 'glow', 9);
  k.ball(g, ivory, 0.46, -0.31, 0.81, 0.11, 0.09, 0.1, 'glow', 8);
  return fuse(g);
}

function tub(k: Tools, body: Group) {
  const g = joint(body);
  k.lathe(
    g,
    zinc,
    0,
    0,
    0,
    [
      [0, -85],
      [91, -85],
      [97, -78],
      [117, 58],
      [118, 61],
      [111, 64],
      [108, 55],
      [91, -72],
      [0, -75],
    ],
    'steel',
    64,
  );
  k.disc(g, 0x8dc7dd, 0, 53, 0, 110, 4, 'porcelain');
  for (const [y, r] of [
    [-80, 95],
    [59, 117],
  ] as const) {
    k.disc(g, blue, 0, y, 0, r + 4, 21, 'silk');
    for (const a of sides) {
      k.ring(g, gold, 0, y + 10 * a, 0, r + 3, 3.74).rotation.x = PI / 2;
      k.ring(g, brass, 0, y + 5.9 * a, 0, r + 4, 0.97).rotation.x = PI / 2;
    }
    for (let j = 0; j < 18; j++) {
      const angle = (j * PI) / 9;
      const trim = joint(g, (r + 4) * sin(angle), y, (r + 4) * cos(angle));
      trim.rotation.y = angle;
      if (j % 2) k.star(trim, gold, 0, 0, 0, 6.6);
      else {
        for (const d of sides) k.ball(trim, brass, d * 6, 0, 0, 6, 2, 2.5, 'brass', 10).rotation.z = 0.54 * d;
        k.ball(trim, gold, 0, 1, 2, 3, 4, 2, 'brass', 10);
      }
    }
  }
  for (const d of sides) {
    for (let i = 0; i < 2; i++) {
      const s = sin(d * (0.84 + 0.28 * i)),
        c = cos(0.84 + 0.28 * i);
      k.pin(g, 0xc7d6db, [s * 97, -68, c * 97], [s * 117, 47, c * 117], 1.81, 'steel');
    }
    k.disc(g, brass, d * 107, -12, 0, 21, 17).rotation.z = PI / 2;
    k.disc(g, blue, d * 118, -12, 0, 15, 11).rotation.z = PI / 2;
    k.ring(g, brass, d * 118, -37, 0, 30, 5.4).rotation.y = PI / 2;
    const cheek = k.ball(g, 0xda7b83, d * 58, -15, 87, 13, 7, 4, 'velvet');
    cheek.rotation.y = d * 0.51;
  }
  for (let i = 0; i < 38; i++) {
    const a = i * 2.39,
      u = 88 * Math.sqrt((i + 2) / 40);
    const r = 15 + 5 * cos(i * 1.22);
    const x = u * sin(a),
      y = 65 + (88 - u) * 0.29 + 5 * cos(i * 17),
      z = u * cos(a);
    if (i % 5 === 0) bubble(k, g, x, y, z, r);
    else k.ball(g, i % 2 ? 0xffecd7 : 0xfff7ec, x, y, z, r + 4, r, r + 4, 'cotton', 14);
  }
  fuse(g);
}

/** The wringer rotates about an actual axle. Opposing rollers stop
 * together and the last four bubbles escape over the rim. */
export class Mangle extends Keeper {
  private readonly face: Expression;
  private readonly rollers: Group[] = [];
  private readonly crank: Group;
  private readonly suds: Group[] = [];

  constructor(k: Tools, parent: Object3D) {
    super(k, parent, 'mangle');
    const g = this.body;
    tub(k, g);
    this.face = new Expression(k, g, {
      y: 8,
      radius: 25,
      tall: 25,
      separation: 29,
      lip: -32,
      width: 74,
      height: 39,
      browLimit: 33,
      slope: 0.246,
      lashes: true,
      tint: 0x344053,
      surface: (x, y) => Math.sqrt(Math.max(100, (108.6 + y * 0.147) ** 2 - x * x)),
    });
    const rack = joint(g, 0, 0, -44);
    const posts = joint(rack);
    for (const d of sides) {
      const h = joint(posts, 99 * d, 102, 0);
      k.box(h, mahogany, 0, 0, 0, 23, 128, 28, 7);
      k.box(h, oak, 0, 7, 14, 17, 94, 5, 2.4);
      k.disc(h, brass, 0, 59, 0, 18, 8);
      k.ball(h, gold, 0, 65, 0, 13, 9, 13, 'brass');
      for (const y of [2, 39]) k.ball(h, gold, 0, y, 17, 6, 6, 3, 'brass');
    }
    fuse(posts);
    for (const d of sides) {
      const rod = joint(rack, 0, 122 + d * 19, 0);
      k.disc(rod, ivory, 0, 0, 0, 18.2, 174, 'cotton', 24).rotation.z = PI / 2;
      for (let j = -3; j <= 3; j++) k.ring(rod, 0xd6ac87, j * 23, 0, 0, 18.2, 0.89, 'silk').rotation.z = PI / 2 - 0.13;
      for (const a of sides) k.disc(rod, brass, a * 85, 0, 0, 18.1, 6).rotation.z = PI / 2;
      this.rollers.push(fuse(rod));
    }
    const crank = (this.crank = joint(rack, 99, 141, 0));
    k.cord(
      crank,
      gold,
      [
        [0, 0, 0],
        [25, 0, 0],
        [30, 5, 0],
        [30, 28, 0],
        [49, 28, 0],
      ],
      5.8,
      'brass',
    );
    k.ball(crank, scarlet, 52, 28, 0, 12, 10, 10, 'porcelain');
    fuse(crank);
    for (let i = 0; i < 4; i++) this.suds.push(bubble(k, g, 0, 0, 0, 1));
  }

  protected animate(a: Action) {
    this.face.speak(a);
    const turn = a.cycle * PI * 2 * (a.active ? 2 : 1) * a.wind;
    this.rollers.forEach((o, i) => (o.rotation.x = i ? turn : -turn));
    this.crank.rotation.x = turn;
    this.suds.forEach((o, i) => {
      const u = (a.cycle + 0.25 * i) % 1;
      o.visible = a.hot || a.active;
      o.scale.setScalar(2 + 13 * sin(u * PI));
      o.position.set((i % 2 ? -1 : 1) * (95 + 35 * u) + 8 * cos(10 * u), 64 + 117 * u, 61 + 16 * sin(u * 13));
    });
  }
}
