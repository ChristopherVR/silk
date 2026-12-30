import { Shape, type Group, type Object3D } from 'three';
import { type Tools, fuse, joint, brass, gold, ivory, PI, cos, sin, sides } from './form.ts';
import { Keeper, Expression, type Action } from './keeper.ts';
import { scarlet } from './tailoring.ts';

const sable = 0x442146,
  lilac = 0xb79abd,
  plum = 0x6d3078,
  wine = 0x8b2a64;
const ermine = 0xffdbac;

function mantle(k: Tools, parent: Group) {
  const g = joint(parent);
  k.lathe(
    g,
    plum,
    0,
    0,
    0,
    [
      [0, -100],
      [24, -98],
      [44, -79],
      [52, -53],
      [49, -10],
      [3, 14],
    ],
    'velvet',
    40,
  );
  for (let j = 0; j < 3; j++) {
    const y = -38 - j * 18;
    k.cord(
      g,
      gold,
      [
        [-39, y, 30],
        [0, y - 11, 56 - j * 3],
        [39, y, 30],
      ],
      2.22,
      'brass',
    );
    for (const d of sides) k.ball(g, brass, d * 37, y, 34, 4.6, 4.6, 4.6, 'brass');
  }
  for (let j = 0; j < 24; j++) {
    const a = (j * PI) / 12;
    const tuft = joint(g, 48 * sin(a), -19 + 3 * cos(a * 3), 46 * cos(a));
    tuft.rotation.y = a;
    k.ball(tuft, j % 2 ? ivory : ermine, 0, 0, 0, 13, 19, 21, 'cotton', 14).rotation.x = 0.34;
    if (j % 3 === 1) k.ball(tuft, sable, 0, 0, 18, 4, 7, 2, 'velvet');
  }
  k.ball(g, brass, 0, -28, 66, 15, 17, 5, 'brass');
  k.ball(g, scarlet, 0, -28, 70, 11, 13, 7, 'porcelain');
  k.ball(g, ivory, -4, -23, 76, 3, 4, 2, 'glow');
  k.ball(g, lilac, 0, 42, 0, 68, 61, 64, 'velvet', 50);
  for (const d of sides) {
    k.cord(
      g,
      0x452539,
      [
        [22 * d, 82, 0],
        [43 * d, 118, 3],
        [84 * d, 141, 4],
      ],
      [4, 3.21, 0.67],
      'hair',
    );
    for (let j = 0; j < 6; j++) {
      const x = (46 + j * 6) * d,
        y = 116 + 4 * j;
      k.cord(
        g,
        0x734268,
        [
          [x, y, 4],
          [x + 13 * d, y + 1, 3],
          [x + 19 * d, y + 10, 1],
        ],
        [2.5, 4.41, 0.15],
        'hair',
        10,
      );
      k.cord(
        g,
        lilac,
        [
          [x, y, 4],
          [x - 5 * d, y + 9, 1],
          [x + 1 * d, y + 16, 0],
        ],
        [2.5, 4.41, 0.11],
        'hair',
        10,
      );
    }
  }
  fuse(g);
}

function coronet(k: Tools, parent: Group) {
  const g = joint(parent, 0, 95, 0);
  k.lathe(
    g,
    gold,
    0,
    0,
    0,
    [
      [28, -6],
      [36, -6],
      [38, 11],
      [32, 15],
      [27, 14],
      [28, -6],
    ],
    'brass',
    36,
  );
  k.ball(g, scarlet, 0, 13, 0, 32, 25, 32, 'velvet');
  for (const y of [-4, 11]) k.ring(g, brass, 0, y, 0, 37, 3).rotation.x = PI / 2;
  for (let i = 0; i < 8; i++) {
    const p = joint(g);
    p.rotation.y = (i * PI) / 4;
    k.ball(p, scarlet, 0, 4, 37, 4, 5, 3, 'porcelain');
    const h = i % 2 ? 37 : 46;
    k.pin(p, gold, [0, 14, 33], [0, h, 44], 12, 'brass', 1);
    k.ball(p, bellGold, 0, h, 44, 5, 6, 5, 'brass');
  }
  return fuse(g);
}

const bellGold = 0xffc655;
function wing(k: Tools, body: Group, d: number) {
  const g = joint(body, d * 28, 7, -29);
  g.scale.x = d;
  for (const [i, angle] of [-0.798, -2.14].entries()) {
    const upper = i === 0;
    const n = joint(g, 0, upper ? 0 : -19, 0);
    n.rotation.z = angle;
    if (!upper) n.scale.set(0.85, 0.73, 0.8);
    const shape = new Shape();
    shape.moveTo(0, 0);
    shape.bezierCurveTo(-51, 61, -87, 146, -61, 202);
    shape.bezierCurveTo(-38, 254, 23, 248, 49, 201);
    shape.bezierCurveTo(90, 127, 33, 41, 0, 0);
    for (const [j, tone] of [sable, ermine, plum, 0xb63758, 0xffb648].entries()) {
      const piece = k.cutout(n, tone, shape, 0, [0, 6, 10, 23, 35][j]!, j * 3, 2, 1.4, 'velvet');
      piece.scale.set([1, 0.94, 0.73, 0.62, 0.5][j]!, [1, 0.95, 0.84, 0.731, 0.63][j]!, 1);
    }
    // Spots and crescents are stitched onto the surface of each lobe.
    for (const [j, c] of [wine, 0xffc359, sable, lilac].entries()) {
      const r = [34, 27, 20, 9][j]!;
      k.ball(n, c, j === 3 ? 4 : -6, 129 + j * 5, 16 + j * 3, r, r * 1.48, 2.73, 'velvet', 20);
    }
    for (let j = 0; j < 7; j++) {
      const a = ((j - 3) * PI) / 6;
      k.ball(n, sable, -6 + 48 * sin(a), 171 + 48 * cos(a), 7, 4, 6.5, 2, 'silk', 10);
    }
    for (const sign of sides)
      for (let j = 0; j < 3; j++) {
        const dot = k.ball(n, sable, sign * (28 + j * 9) - 5, 76 + 30 * j, 7, 3.1, 6, 2, 'velvet', 9);
        dot.rotation.z = -sign * 0.24;
      }
    k.cord(
      n,
      gold,
      [
        [0, 20, 12],
        [21, 52, 14],
        [26, 91, 14],
        [39, 138, 10],
      ],
      1.7,
      'brass',
    );
  }
  return fuse(g);
}

function depth(x: number, y: number) {
  return 64 * Math.sqrt(Math.max(0.005, 1 - (x / 68) ** 2 - ((y - 42) / 61) ** 2));
}

export class MothKing extends Keeper {
  private readonly face: Expression;
  private readonly crown: Group;
  private readonly wings: Group[];
  private readonly flames: Group[] = [];

  constructor(k: Tools, parent: Object3D) {
    super(k, parent, 'mothking');
    const g = this.body;
    mantle(k, g);
    this.crown = coronet(k, g);
    this.face = new Expression(k, g, {
      y: 48,
      separation: 22,
      radius: 19,
      tall: 23,
      width: 56,
      height: 25,
      lip: 18,
      surface: depth,
      slope: 0.32,
      tint: sable,
      browLimit: 77,
    });
    this.wings = sides.map((d) => {
      const side = wing(k, g, d);
      const fire = joint(side);
      for (const [x, y] of [
        [142, 135],
        [158, 87],
        [117, -98],
      ] as const) {
        k.star(fire, 0xe2572b, x, y, 14, 21, 'silk');
        k.star(fire, 0xffdd75, x, y, 18, 15, 'glow');
      }
      this.flames.push(fuse(fire));
      return side;
    });
  }

  protected animate(a: Action) {
    this.face.speak(a);
    this.crown.rotation.z = 0.086 * sin(a.t * 0.13) + 0.15 * a.sad;
    this.crown.rotation.x = -0.16;
    for (const [i, d] of sides.entries()) {
      const theta = a.cycle * PI * 2;
      const flap = 0.07 + 0.71 * a.wind * (0.5 + 0.5 * sin(theta));
      const wing = this.wings[i]!;
      wing.rotation.y = d * (flap + (a.asleep ? 0.36 : 0));
      wing.rotation.z = d * (0.062 * sin(theta) - 0.11 * a.sad);
      const fire = this.flames[i]!;
      fire.visible = a.hot;
      fire.position.y = 8 * cos(theta * 2);
    }
  }
}
