import { type Group } from 'three';
import { TAU } from '../../sim/math.ts';
import { type Tools, type Point, PI, sin, cos, sides, joint, fuse, gold, brass, ivory } from './form.ts';
import { banner, button, clothPlate, drape, lamp, mahogany, night, oak, reel, scarlet, scroll, teal, trim } from './tailoring.ts';
import { Flecks, gleam, shade } from './air.ts';
import type { Lens } from './lens.ts';

function pull(k: Tools, parent: Group, x: number, y: number, z: number, s: number) {
  const g = joint(parent, x, y, z);
  g.scale.setScalar(s);
  k.box(g, mahogany, 0, 0, 0, 575, 241, 75, 22);
  k.box(g, 0x96502a, 0, 0, 41, 514, 192, 25, 9);
  k.box(g, 0x592638, 0, 0, 52, 483, 169, 20, 7);
  k.box(g, 0x79332b, 0, 0, 58, 467, 155, 14, 5);
  for (const d of sides) {
    k.box(g, brass, 0, d * 92, 56, 496, 4, 5, 2, 'brass');
    k.box(g, brass, d * 246, 0, 54, 5, 182, 5, 2, 'brass');
    for (const vertical of sides) {
      scroll(k, g, d * 141, vertical * 58, 66, d * 63, -vertical * 46, 3.41);
      k.ball(g, gold, d * 219, vertical * 56, 65, 7, 7, 7, 'brass');
    }
    k.ball(g, brass, 115 * d, 18, 62, 31, 34, 15, 'brass');
    k.ring(g, gold, 115 * d, 18, 76, 17, 3.2);
    k.ball(g, gold, 115 * d, 18, 83, 12, 12, 12, 'brass');
  }
  k.cord(
    g,
    brass,
    [
      [-116, 21, 88],
      [-110, -5, 104],
      [-69, -24, 119],
      [0, -28, 123],
      [69, -24, 119],
      [110, -5, 104],
      [116, 21, 88],
    ],
    9.1,
    'brass',
    42,
    12,
  );
  k.cord(
    g,
    gold,
    [
      [-110, 1, 107],
      [-69, -18, 126],
      [0, -23, 130],
      [69, -18, 126],
      [110, 1, 107],
    ],
    1.72,
    'brass',
    27,
    6,
  );
  return g;
}

/** The square wall is the inside of a haberdashery drawer. The boards
 * extend past the wings, letting the court be shot from the reverse angle. */
export class Court {
  readonly room: Group;
  readonly dust: Flecks;
  readonly lamps: Group[] = [];
  readonly radius: number;
  constructor(lens: Lens, parent: Group, r: number) {
    const g = (this.room = joint(parent));
    const k = lens.tools;
    this.radius = r;
    const solids = joint(g);
    clothPlate(lens, g, 'ring_baron', r);
    k.disc(solids, 0x7c3f21, 0, -38, 0, r + 7, 73, 'wood');
    for (const radius of [r * 0.638, r * 0.664, r * 0.879, r * 0.929, r * 0.976]) {
      k.ring(solids, radius > r * 0.9 ? brass : gold, 0, 1.2, 0, radius, 3.41, 'silk').rotation.x = PI / 2;
    }
    for (let j = 0; j < 64; j++) {
      const a = (j * TAU) / 64;
      const x = sin(a) * r,
        z = cos(a) * r;
      k.ball(solids, j % 4 ? gold : ivory, x * 0.931, 3, z * 0.931, 7, 6, 7, 'brass', 9);
      if (j % 4 === 0) trim(k, solids, x * 0.75, 3, z * 0.75, 22, 'rose').rotation.x = -PI / 2;
    }
    const walls = joint(g);
    for (const i of [-1, 0, 1]) {
      const wall = joint(walls);
      wall.rotation.y = (i * PI) / 2;
      k.box(wall, night, 0, 400, -1080, 2250, 1310, 90, 10);
      k.box(wall, 0x643422, 0, -39, -784, 2110, 60, 1412);
      for (let j = -1; j <= 1; j++) {
        pull(k, wall, 680 * j, 125, -867, 1.17);
        pull(k, wall, 680 * j, 417, -867, 1.17);
      }
      k.box(wall, 0x2f1927, 0, 272, -804, 2350, 9, 118, 2);
      k.box(wall, 0x85482e, 0, 568, -860, 2320, 33, 294, 6);
      k.box(wall, gold, 0, 554, -711, 2330, 9, 18, 2, 'brass');
    }
    k.box(solids, 0x4f2237, 0, -128, 0, 3050, 54, 3200);
    k.box(walls, 0x39162c, 0, 1194, 0, 5600, 90, 6100);
    fuse(walls).children.forEach((obj) => obj.layers.set(1));
    const backdrop = joint(solids, 0, 63, -684);
    k.box(backdrop, 0x64192e, 0, 218, 0, 406, 706, 54, 10, 'velvet');
    for (const d of sides) {
      k.box(backdrop, brass, 199 * d, 218, 30, 10, 662, 8, 4, 'brass');
      k.box(backdrop, gold, 184 * d, 218, 30, 2, 662, 8, 0.91, 'silk');
      scroll(k, backdrop, 6 * d, 334, 35, d * 128, 111, 4.7);
      scroll(k, backdrop, 6 * d, 54, 35, d * 128, -87, 4.7);
      k.cord(
        backdrop,
        brass,
        [
          [4 * d, 95, 33],
          [88 * d, 117, 33],
          [120 * d, 180, 33],
          [141 * d, 249, 33],
          [132 * d, 330, 33],
        ],
        2,
        'silk',
      );
      for (let i = 0; i < 8; i++) {
        const a = PI * (i / 18 - 0.46);
        const xx = d * (143 * cos(a)),
          yy = 229 + 129 * sin(a);
        k.ball(backdrop, gold, xx, yy, 35, 6.3, 18, 2, 'silk', 12).rotation.z = d * (0.47 + a);
      }
    }
    k.ring(backdrop, gold, 0, 223, 34, 87, 4);
    k.ring(backdrop, brass, 0, 223, 34, 78, 2);
    k.star(backdrop, gold, 0, 223, 34, 64);
    for (const side of sides) {
      for (let i = 0; i < 3; i++) {
        const x = side * (260 + 213 * i);
        const pole = joint(solids, x, 0, -600 + i * 173);
        const h = 370 - 42 * i;
        reel(k, pole, [0x193f47, 0x9c193a, 0x976233][i]!, 0, 0, 0, h / 104, i === 0);
        reel(k, pole, [0x7c213e, 0x415678, 0x153e40][i]!, 0, h, 0, 2.7);
        banner(k, pole, 0, h - 250, (41 * h) / 104, 106, i === 1 ? 0x591930 : teal);
        if (!i) continue;
        drape(k, solids, x + side * 45, 5, -472 + i * 203, 261, 718);
      }
      for (const off of [0, 1]) {
        const post = joint(solids, side * (585 + 22 * off), 0, -214 + 288 * off);
        k.lathe(
          post,
          oak,
          0,
          0,
          0,
          [
            [0, 0],
            [43, 0],
            [43, 20],
            [35, 28],
            [30, 55],
            [24, 63],
            [27, 82],
            [17, 113],
            [17, 505],
            [44, 528],
            [51, 544],
            [0, 544],
          ],
          'wood',
          24,
        );
        for (const [y, r] of [
          [21, 41],
          [63, 24],
          [87, 26],
          [105, 19],
          [501, 19],
          [527, 43],
        ] as const)
          k.ring(post, gold, 0, y, 0, r, 3.6).rotation.x = PI / 2;
      }
      const trimAt = (z: number): Point => [side * 612, 109 - 52 * sin(((z + 165) * PI) / 250), z];
      k.cord(
        solids,
        scarlet,
        Array.from({ length: 10 }, (_, i) => trimAt(-200 + i * 30)),
        9,
        'velvet',
      );
      for (let i = 0; i < 3; i++) {
        const x = side * (395 + 240 * i);
        const hanger = joint(g, x, 431 - i * 30 + side * 14, -349 + i * 228);
        this.lamps.push(hanger);
        k.disc(hanger, brass, 0, 177, 0, 3.2, 360, 'brass');
        const l = lamp(k, hanger, 0, -156, 0, 1.24);
        gleam(l, 0, 59, 23, 105, 0xff8b2d, 0.63);
        gleam(l, 0, 59, 22, 42, 0xffefa5, 0.72);
      }
      for (let i = 0; i < 9; i++) {
        const base = joint(solids, side * (432 + 42 * cos(i)), 9 + Math.abs(sin(i * 0.225)) * (23 + i * 1.32), -167 + i * 23);
        const b = button(k, base, [mahogany, brass, teal, 0xae3153][i % 4]!, 0, 0, 0, 23 + i * 1.32);
        b.rotation.set(i * 0.225, 0.128 * i, 0.19 * side);
      }
      reel(k, solids, side < 0 ? 0x5d1e35 : 0x165763, side * 537, 0, -167, 2.21, true);
      for (let j = 0; j < 5; j++) {
        const b = button(k, solids, [gold, 0x573326, teal, scarlet, brass][j]!, side * 513, 11 + 19 * j, 210, 60 - j * 2);
        b.rotation.set(0.051 * j, 0.37 * j, -0.04);
      }
      shade(g, side * 481, 1, 0, 384, 760, 0.52);
      shade(g, side * 396, 1, -409, 631, 470, 0.73);
    }
    fuse(solids);
    this.dust = new Flecks(g);
  }
  dress(lens: Lens, t: number, calm: boolean) {
    const u = lens.light.uniforms;
    u.key.value.set(-0.66, 0.76, 0.41).normalize();
    u.rim.value.set(0.72, 0.67, -0.62).normalize();
    u.lantern.value.set(391, 259, -163);
    u.lampColor.value.set(0.53, 0.26, 0.08);
    u.fill.value.set(0.41, 0.39, 0.485);
    u.warm.value.set(1.02, 0.92, 0.76);
    u.fogColor.value.set(0.237, 0.088, 0.161);
    u.mist.value.set(lens.focus + 143, lens.focus + 1433);
    const move = calm ? 0 : t;
    this.lamps.forEach((l, i) => (l.rotation.z = sin(move * 0.034 + i * 0.86) * 0.057));
    this.dust.time.value = move;
  }
}
