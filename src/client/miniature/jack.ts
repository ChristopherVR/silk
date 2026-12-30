import type { Group, Mesh, Object3D } from 'three';
import { type Tools, type Point, v, fuse, joint, brass, gold, ivory, PI, cos, sin, sides, carve } from './form.ts';
import { Keeper, Expression, type Action } from './keeper.ts';
import { mahogany, scarlet, teal } from './tailoring.ts';

const plum = 0x533475;
const bell = 0xffb63c;

function chest(k: Tools, parent: Group) {
  const g = joint(parent);
  k.box(g, mahogany, 0, 9, 0, 171, 17, 146, 8);
  for (const d of sides) {
    const wall = joint(g, 0, 49, 68 * d);
    wall.rotation.y = d === 1 ? 0 : PI;
    k.box(wall, 0xae203a, 0, 0, 0, 171, 83, 12, 6, 'velvet');
    for (const side of sides) {
      k.box(wall, brass, 0, side * 39, 0, 188, 9, 24, 4, 'brass');
      k.pin(wall, gold, [-85, side * 33, 7], [85, side * 33, 7], 1.84);
      k.box(wall, brass, side * 82, 0, 0, 12, 94, 22, 5, 'brass');
      k.ball(wall, gold, side * 82, 27, 10, 4, 4, 4, 'brass');
      k.ball(wall, gold, side * 82, -27, 10, 4, 4, 4, 'brass');
      k.star(wall, ivory, 57 * side, 0, 7, 12);
    }
    for (let i = -2; i <= 2; i++) {
      const jewel = k.box(wall, i % 2 ? teal : 0xce3e33, 26 * i, 0, 5, 33, 33, 6, 3, 'silk');
      jewel.rotation.z = PI / 4;
      k.star(wall, bell, 26 * i, 0, 8, i === 0 ? 25 : 9, 'brass');
    }
    k.box(g, teal, d * 83, 49, 0, 13, 83, 139, 5, 'silk');
    for (const y of [12, 87]) k.box(g, gold, d * 84, y, 0, 16, 9, 142, 3, 'brass');
  }
  const lid = joint(g, 0, 79, -69);
  lid.rotation.x = -1.18;
  k.box(lid, 0x5c2242, 0, 4, 67, 164, 14, 138, 7);
  k.box(lid, brass, 0, 5, 67, 170, 10, 145, 4, 'brass');
  k.box(lid, plum, 0, -3, 67, 157, 8, 129, 4, 'velvet');
  return fuse(g);
}

function cap(k: Tools, parent: Group) {
  const g = joint(parent);
  for (const d of sides) {
    const c = d === -1 ? plum : teal;
    k.cord(
      g,
      c,
      [
        [17 * d, 10, -3],
        [56 * d, 32, -1],
        [89 * d, 33, -5],
        [116 * d, 14, -8],
        [125 * d, -9, -1],
      ],
      [48, 39, 25, 14, 3],
      'velvet',
      31,
      16,
    );
    k.cord(
      g,
      gold,
      [
        [29 * d, 8, 43],
        [66 * d, 31, 34],
        [91 * d, 27, 19],
        [114 * d, 12, 7],
        [125 * d, -9, 4],
      ],
      [2, 2.1, 2, 1.5, 0.3],
      'brass',
    );
    for (let i = 0; i < 4; i++)
      k.star(g, i % 2 ? bell : ivory, d * (64 + 13 * i), 22 + 11 * sin(i * 1.34), 33 - i * 7, 6.9 - i * 0.72);
    const ball = joint(g, d * 125, -16, 0);
    k.ball(ball, bell, 0, 0, 0, 14, 15, 14, 'brass');
    k.ring(ball, brass, 0, -2, 0, 14, 1.54).rotation.x = PI / 2;
    k.disc(ball, 0x382134, 0, -4, 13, 2.6, 2, 'ink').rotation.x = PI / 2;
  }
  k.ball(g, scarlet, 0, 2, 0, 76, 32, 61, 'silk');
  k.ring(g, gold, 0, -9, 0, 72, 4.7).rotation.x = PI / 2;
  for (let j = 0; j < 24; j++) {
    const a = (j * PI) / 12;
    const p = joint(g, 70 * sin(a), -8, 70 * cos(a));
    p.rotation.y = a;
    k.box(p, j % 2 ? plum : teal, 0, 5, 0, 14, 14, 7, 3, 'velvet').rotation.z = PI / 4;
    k.ball(p, bell, 0, 5, 5, 2, 3, 2, 'brass');
  }
  return fuse(g);
}

function depth(x: number, y: number) {
  const h = (y - 7) / 78;
  return 75 * Math.sqrt(Math.max(0.005, 1 - (x / 84) ** 2 - h * h));
}

export class Jack extends Keeper {
  private readonly face: Expression;
  private readonly headdress: Group;
  private readonly toy: Group;
  private readonly crank: Group;
  private readonly coil: Mesh;
  private readonly rest: Float32Array;
  private readonly foot: Group;

  constructor(k: Tools, parent: Object3D) {
    super(k, parent, 'jack');
    this.toy = chest(k, this.root);
    const key = (this.crank = joint(this.toy, 88, 47, 0));
    k.disc(key, brass, 15, 0, 0, 6, 32).rotation.z = PI / 2;
    k.pin(key, gold, [30, 0, 0], [30, 35, 0], 4);
    k.ball(key, bell, 32, 36, 0, 14, 11, 11, 'brass');
    fuse(key);
    this.toy.rotation.y = 0.16;
    const foot = (this.foot = joint(this.root));
    k.disc(foot, mahogany, 0, 10, 0, 49, 21, 'wood', 41);
    k.ring(foot, gold, 0, 14, 0, 46, 6).rotation.x = PI / 2;
    fuse(foot);
    const wire: Point[] = [];
    for (let j = 0; j <= 96; j++) {
      const a = (j * PI) / 12;
      wire.push([31 * sin(a), j, 31 * cos(a)]);
    }
    this.coil = k.cord(this.root, gold, wire, 5.7, 'brass', 166, 9);
    this.coil.frustumCulled = false;
    this.rest = new Float32Array(this.coil.geometry.getAttribute('position').array);
    const head = joint(this.body);
    k.ball(head, 0xffcf93, 0, 7, 0, 84, 78, 75, 'skin', 56);
    k.ball(head, 0xe63227, 0, -4, 77, 14, 13, 15, 'porcelain');
    k.ball(head, ivory, -5, 1, 90, 3.7, 2.7, 1.23, 'glow');
    for (const d of sides) {
      const cheek = k.ball(head, 0xec6037, d * 54, -13, 53, 13, 12, 4, 'silk');
      cheek.rotation.y = d * 0.66;
      k.ball(head, 0xffac70, 50 * d, -10, 60, 4, 3, 1, 'silk');
    }
    for (let i = 0; i < 20; i++) {
      const a = (i * PI) / 10;
      const loop = joint(head, 66 * sin(a), -62, 66 * cos(a));
      loop.rotation.y = a;
      k.ball(loop, i % 2 ? 0xffb73c : ivory, 0, 0, 0, 16, 14, 29, 'cotton', 18).rotation.x = 0.19;
      k.ball(loop, i % 2 ? ivory : bell, 0, -6, 26, 6, 6, 6, 'velvet');
    }
    fuse(head);
    this.face = new Expression(k, this.body, {
      y: 20,
      separation: 26,
      radius: 21,
      tall: 25,
      lip: -28,
      width: 73,
      height: 36,
      tint: 0xb95133,
      slope: 0.32,
      browLimit: 47,
      surface: depth,
    });
    this.headdress = cap(k, this.body);
    this.headdress.position.y = 68;
  }

  protected animate(a: Action) {
    this.toy.visible = !a.hot;
    this.foot.visible = a.hot;
    this.crank.rotation.x = a.cycle * PI * 2;
    this.headdress.rotation.z = 0.089 * sin(a.t * 0.125) + 0.043 * a.lips;
    this.face.speak(a);
    // A helix joins the floor of the box to a point underneath the
    // moving collar. Its ends stay locked even in a full sideways lean.
    const start = a.hot ? 18 : 65;
    const end = v(0, -60, 0).applyMatrix4(this.body.matrix);
    this.coil.visible = end.y > start;
    if (!this.coil.visible) return;
    let n = 0;
    carve(this.coil, (p, _u, t) => {
      p.fromArray(this.rest, 3 * n++);
      const s = 1 - t;
      p.x += end.x * s * s;
      p.y += start + (end.y - start - 96) * s;
      p.z += end.z * s * s;
    });
  }
}
