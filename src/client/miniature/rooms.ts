import type { Group, Object3D } from 'three';
import { type Tools, type Point, PI, fuse, joint, v, brass, gold, ivory, ink, sides, sin, cos } from './form.ts';
import { clothPlate, drape, lamp, oak, mahogany, scarlet, teal, scroll, trim } from './tailoring.ts';
import { Flecks, gleam, shade } from './air.ts';
import type { Lens } from './lens.ts';
import type { KeeperName } from './keeper.ts';
import { bubble } from './mangle.ts';

const copper = 0xbe5f2c,
  cream = 0xfed9a2,
  blue = 0x295878,
  pine = 0x27504a;

function laundry(k: Tools, g: Group, left: Group) {
  const wall = joint(g, 0, 0, -652);
  for (let j = 0; j < 7; j++)
    for (let i = -6; i <= 6; i++) {
      const x = 155 * i + 77 * (j % 2);
      k.box(wall, [0x2c6973, 0x327581, 0x2b646d][(i + 6 + j * 2) % 3]!, x, 39 + j * 78, 0, 154, 77, 17, 6, 'porcelain');
    }
  for (const x of [-427, 0, 427]) {
    for (let i = -1; i <= 1; i++) k.disc(wall, [brass, copper, gold][i + 1]!, x + 27 * i, 211, 24, 19.4, 419).rotation.z = PI / 2;
  }
  for (const d of sides) {
    const pipe: Point[] = [
      [d * 703, 371, 53],
      [d * 456, 371, 53],
      [d * 365, 362, 53],
      [d * 341, 285, 53],
      [d * 341, 242, 53],
      [d * 287, 191, 53],
      [d * 36, 191, 53],
    ];
    k.cord(wall, copper, pipe, 26, 'brass', 42, 14);
    for (const x of [124, 212, 465, 636]) k.disc(wall, brass, d * x, x > 300 ? 371 : 191, 53, 32, 24).rotation.z = PI / 2;
    const axle = joint(wall, d * 495, 371, 97);
    k.ring(axle, scarlet, 0, 0, 0, 56, 12, 'leather');
    for (let i = 0; i < 4; i++) k.disc(axle, scarlet, 0, 0, 0, 6, 114, 'leather').rotation.z = (i * PI) / 4;
    k.ball(axle, gold, 0, 0, 0, 16, 16, 15, 'brass');

    const stack = joint(d < 0 ? left : g, d * 447, 0, -241);
    stack.rotation.y = -d * 0.34;
    for (let j = 0; j < 5; j++) {
      const layer = joint(stack, 7 * sin(j), 23 + 45 * j, 0);
      layer.rotation.y = sin(j * 3.71) * 0.12;
      const c = [cream, blue, ivory, 0xb73452, ivory][j]!;
      k.box(layer, c, 0, 0, 0, 227, 47, 145, 17, 'cotton');
      k.box(layer, j % 2 ? cream : blue, -76, 1, 0, 9, 48, 147, 4, 'cotton');
      k.box(layer, j % 2 ? cream : blue, -61, 1, 0, 5, 48, 147, 2, 'cotton');
      k.pin(layer, 0xbd904d, [-86, -1, 72], [99, -1, 72], 1.1, 'cotton');
    }
    const peg = joint(stack, 87, 319, 0);
    peg.rotation.z = -0.28 * d;
    for (const sign of sides) k.box(peg, oak, 12 * sign, 0, 0, 22, 212, 42, 6).rotation.z = -sign * 0.106;
    k.ring(peg, brass, 0, 0, 22, 17, 5);
    k.pin(peg, brass, [-29, 8, 22], [-32, -52, 22], 3.3);
    const soap = joint(d < 0 ? left : g, d * 472, 37, 64);
    soap.rotation.y = 0.24 * d;
    k.box(soap, d > 0 ? 0xf28e83 : 0x86cec2, 0, 0, 0, 148, 72, 87, 19, 'porcelain');
    trim(k, soap, 0, 0, 44, 21, 'rose');
    for (let j = 0; j < 12; j++) bubble(k, soap, 81 * sin(3 * j), -23 + 8 * j, -25 + 41 * cos(2 * j), 18 + 7 * sin(j * 17));
  }
  // The tap, the water manifold and two porcelain handles.
  k.pin(wall, brass, [-88, 191, 54], [88, 191, 54], 36);
  k.cord(
    wall,
    gold,
    [
      [0, 180, 58],
      [0, 261, 81],
      [0, 335, 144],
      [0, 346, 234],
      [0, 299, 274],
    ],
    21,
    'brass',
    32,
    18,
  );
  k.disc(wall, brass, 0, 292, 275, 29, 22);
  k.disc(wall, ink, 0, 280, 275, 23, 3, 'ink');
  for (const d of sides) {
    k.pin(wall, brass, [d * 68, 192, 63], [d * 68, 262, 63], 13);
    k.pin(wall, ivory, [d * 68 - 30, 264, 64], [d * 68 + 30, 264, 64], 11, 'porcelain');
    k.ball(wall, d === 1 ? blue : scarlet, d * 68, 268, 63, 17, 15, 17, 'porcelain');
  }
}

function pan(k: Tools, g: Group, x: number, y: number, z: number, size: number) {
  const p = joint(g, x, y, z);
  p.scale.setScalar(size);
  k.ring(p, brass, 0, 0, 0, 19, 5.4);
  k.box(p, mahogany, 0, -62, 0, 21, 91, 15, 6);
  for (let j = 0; j < 3; j++) k.ball(p, gold, 0, -23 - j * 29, 8, 5, 5, 3.7);
  k.lathe(
    p,
    copper,
    0,
    -171,
    0,
    [
      [0, -19],
      [56, -19],
      [73, -7],
      [79, 24],
      [72, 24],
      [64, 0],
      [0, 0],
    ],
    'brass',
    32,
  ).rotation.x = PI / 2;
  k.ring(p, gold, 0, -171, 23, 78, 3.5);
  k.ring(p, brass, 0, -171, 1, 49, 4);
  k.star(p, gold, 0, -171, 2, 31);
}

function pantry(k: Tools, g: Group, left: Group) {
  const wall = joint(g, 0, 0, -611);
  for (let i = -6; i <= 6; i++) {
    k.box(wall, pine, 147 * i, 289, 0, 146, 639, 19, 3);
    k.box(wall, 0x163739, 147 * i, 301, 11, 108, 451, 3, 1);
    for (const d of sides) k.box(wall, 0x774026, 147 * i + 57 * d, 301, 12, 8, 479, 8, 2);
  }
  k.pin(wall, gold, [-950, 449, 85], [950, 449, 85], 10);
  for (let j = -4; j <= 4; j++) {
    const x = 181 * j;
    k.ring(wall, gold, x, 439, 86, 15, 4).rotation.y = PI / 2;
    const p = joint(wall, x, 423, 86);
    p.rotation.y = 0.19 * cos(j * 41);
    p.rotation.z = 0.13 * sin(j * 26);
    pan(k, p, 0, 0, 0, j % 2 ? 0.84 : 1.17);
  }
  k.box(wall, mahogany, 0, 88, 17, 1790, 139, 103, 12);
  k.box(wall, brass, 0, 151, 17, 1789, 8, 108, 4, 'brass');
  for (const d of sides) {
    const tray = joint(d < 0 ? left : g, 455 * d, 0, -249);
    tray.rotation.y = -0.51 * d;
    for (let i = 0; i < 3; i++) {
      const bottle = joint(tray, d * (i - 1) * 106, 0, 15 - 52 * i);
      bottle.scale.setScalar(0.83 + 0.28 * i);
      k.lathe(
        bottle,
        [0x507952, 0x9b4d25, teal][i]!,
        0,
        0,
        0,
        [
          [0, 0],
          [39, 0],
          [48, 12],
          [48, 115],
          [42, 132],
          [17, 151],
          [16, 213],
          [22, 219],
          [22, 227],
          [0, 227],
        ],
        'porcelain',
        30,
      );
      k.disc(bottle, oak, 0, 235, 0, 17, 28, 'wood', 20);
      k.disc(bottle, cream, 0, 75, 0, 49, 71, 'cotton');
      for (const y of [44, 105, 183]) k.ring(bottle, brass, 0, y, 0, y > 160 ? 17 : 49, 2.7).rotation.x = PI / 2;
      trim(k, bottle, 0, 75, 48, 22, i % 2 ? 'rose' : 'bud');
    }
    const stack = joint(d < 0 ? left : g, d * 449, 0, 19);
    for (let i = 0; i < 4; i++) {
      const y = i * 16 + 5;
      k.disc(stack, i % 2 ? 0xb7d6d1 : ivory, 0, y, 0, 69, 16, 'porcelain', 94);
      k.ring(stack, gold, 0, y + 8, 0, 93, 2.9).rotation.x = PI / 2;
    }
    for (let i = 0; i < 3; i++) {
      const fruit = joint(stack, 38 * cos(i * 2.14), 93, 39 * sin(i * 2.14));
      k.ball(fruit, i === 2 ? 0xf89f29 : scarlet, 0, 0, 0, 37, 33, 36, 'porcelain');
      k.pin(fruit, oak, [0, 25, 0], [7, 48, 0], 3.81, 'wood');
      k.ball(fruit, 0x619247, 18, 38, 0, 17, 5, 9, 'silk').rotation.z = 0.5;
    }
  }
}

function block(k: Tools, parent: Group, x: number, y: number, z: number, size: number, i: number) {
  const g = joint(parent, x, y + size * 0.5, z);
  g.rotation.y = 0.12 * sin(i * 225);
  g.scale.setScalar(size / 100);
  const c = [scarlet, teal, blue, 0xc87324][i % 4]!;
  k.box(g, 0xf4bf6f, 0, 0, 0, 100, 100, 100, 6);
  for (const d of sides) {
    k.box(g, c, 0, 0, d * 49, 84, 84, 5, 2, 'silk');
    k.box(g, c, d * 49, 0, 0, 5, 84, 84, 2, 'silk');
    k.star(g, cream, 0, 0, d * 51, 31);
    k.ring(g, gold, d * 53, 0, 0, 29, 6).rotation.y = PI / 2;
  }
}

function locomotive(k: Tools, g: Group) {
  k.box(g, scarlet, 0, 36, 0, 216, 34, 95, 6);
  k.box(g, brass, 0, 52, 0, 221, 6, 99, 2, 'brass');
  k.disc(g, teal, -36, 92, 0, 43, 149, 'wood').rotation.z = PI / 2;
  for (const x of [-112, -80, -15, 21]) k.ring(g, gold, x, 92, 0, 44, 4).rotation.y = PI / 2;
  k.disc(g, mahogany, -69, 154, 0, 14, 61, 'wood', 23);
  k.disc(g, brass, -69, 182, 0, 26, 8);
  k.box(g, blue, 69, 111, 0, 81, 112, 88, 6);
  k.box(g, scarlet, 69, 172, 0, 99, 18, 104, 5);
  for (const d of sides) {
    k.box(g, cream, 66, 121, 44 * d, 51, 49, 7, 3, 'glow');
    k.pin(g, brass, [66, 94, 47 * d], [66, 149, 47 * d], 4);
    for (let i = 0; i < 3; i++) {
      const x = i * 71 - 76;
      k.disc(g, mahogany, x, 36, d * 51, 34, 18, 'wood').rotation.x = PI / 2;
      k.ring(g, brass, x, 36, d * 60, 29, 4);
      k.star(g, gold, x, 36, d * 61, 19);
    }
  }
  k.disc(g, gold, -113, 91, 0, 29, 11).rotation.z = PI / 2;
  k.ball(g, ivory, -117, 91, 0, 17, 22, 22, 'glow');
}

function toyland(k: Tools, g: Group, left: Group) {
  const stage = joint(g, 0, 0, -653);
  for (let j = 0; j < 88; j++) {
    const x = 899 * sin(j * 1.17),
      y = 291 + 284 * cos(j * 24.79);
    k.star(stage, j % 2 ? gold : 0xffffdb, x, y, 2, 5 + 11 * (0.5 + 0.5 * sin(j * 83.15)), j % 3 ? 'brass' : 'glow');
  }
  for (const d of sides) {
    for (let j = 0; j < 3; j++) {
      const x = d * (501 + 148 * j);
      drape(k, stage, x, 0, 177 - 62 * j, 511, 733, 0x8b143a);
      const xx = d * (373 + j * 108);
      for (let i = 0; i < 3 + (j % 2); i++) block(k, d < 0 ? left : g, xx, 105 * i, -343 + 56 * j, 105, i + j);
    }
    block(k, d < 0 ? left : g, d * 393, 0, -156, 116, 4);
    block(k, d < 0 ? left : g, d * 497, 0, -102, 107, 5);
    const toy = joint(d < 0 ? left : g, d * 401, 1, 27);
    toy.rotation.y = 0.49 * d;
    toy.scale.x = d;
    locomotive(k, toy);
  }
}

/** A foil-stamped book returns throughout the space under the floor. */
function book(k: Tools, g: Group, x: number, y: number, z: number, i: number) {
  const cover = [0x256162, 0x841c3d, 0x694168, 0x4b363c][i % 4]!;
  const b = joint(g, x, y + 34, z);
  b.rotation.y = 0.21 * cos(i * 7);
  k.box(b, cream, 0, 0, 0, 249, 52, 136, 4, 'cotton');
  for (const d of sides) k.box(b, cover, 0, 27 * d, 0, 262, 11, 159, 5, 'leather');
  for (let j = -2; j <= 2; j++) k.pin(b, brass, [-114, j * 9, 68], [114, j * 9, 68], 0.72, 'silk');
  k.disc(b, cover, 0, 0, 72, 33, 261, 'leather').rotation.z = PI / 2;
  for (const x of [-105, -94, 94, 105]) k.ring(b, gold, x, 0, 72, 33, 2.8).rotation.y = PI / 2;
  trim(k, b, 0, 0, 103, 23, 'star');
  for (const d of sides) scroll(k, b, 26 * d, -2, 104, d * 51, 14, 1.81);
}

function library(k: Tools, g: Group, left: Group) {
  const damask = joint(g, 0, 0, -651);
  for (let j = -4; j <= 4; j++) {
    const panel = joint(damask, j * 191, 0, 4);
    k.box(panel, j % 2 ? 0x4b274f : 0x5f325d, 0, 275, 0, 182, 596, 21, 6, 'velvet');
    for (let i = 0; i < 4; i++) {
      const y = 87 + i * 135;
      k.star(panel, 0xc3836a, 0, y, 17, 18);
      for (const d of sides) scroll(k, panel, d * 17, y, 15, d * 54, 63, 3.34, 0x995466);
    }
  }
  for (const d of sides) {
    const pile = joint(d < 0 ? left : g, d * 424, 0, -302);
    pile.rotation.y = -0.25 * d;
    for (let i = 0; i < 4; i++) book(k, pile, 15 * sin(47 * i), 66 * i, 0, i + (d > 0 ? 1 : 0));
    for (let i = 0; i < 3; i++) {
      const plant = joint(d < 0 ? left : g, d * (377 + 61 * i), 0, 7 - 86 * i);
      plant.scale.setScalar([0.9, 1.46, 0.6][i]!);
      plant.rotation.z = -d * 0.14;
      k.lathe(
        plant,
        cream,
        0,
        0,
        0,
        [
          [17, -6],
          [19, 7],
          [14, 47],
          [25, 56],
          [3, 65],
        ],
        'cotton',
        23,
      );
      k.lathe(
        plant,
        i === 1 ? 0xb52b43 : 0x873471,
        0,
        49,
        0,
        [
          [1, 0],
          [53, 2],
          [58, 8],
          [50, 24],
          [32, 39],
          [8, 46],
          [0, 46],
        ],
        'velvet',
        28,
      );
      for (let j = 0; j < 9; j++) {
        const a = (j * PI) / 4.5;
        k.ball(plant, ivory, 46 * sin(a), 75 + sin(j) * 4, 45 * cos(a), 6, 7, 6, 'cotton', 9);
      }
    }
    const wax = joint(d < 0 ? left : g, d * 398, 264, -301);
    k.disc(wax, gold, 0, 8, 0, 66, 13, 'brass', 71);
    k.disc(wax, ivory, 0, 56, 0, 30, 94, 'cotton');
    for (let i = 0; i < 6; i++) k.ball(wax, cream, 27 * sin(i), 94, 27 * cos(i), 7, 13 + 9 * cos(i * 37), 7, 'cotton');
    k.ball(wax, 0xffbd4d, 0, 128, 0, 19, 38, 19, 'glow');
    k.ball(wax, 0xfff6c5, 0, 122, 11, 13, 22, 13, 'glow');
  }
}

const paints = {
  mangle: { base: 0x225365, dress: laundry },
  kettle: { base: 0x213336, dress: pantry },
  jack: { base: 0x152751, dress: toyland },
  mothking: { base: 0x342243, dress: library },
};

export class Room {
  readonly root: Group;
  private readonly kind: KeeperName;
  private readonly wing: Group;
  private readonly dust: Flecks;
  private readonly lights: ReturnType<typeof gleam>[] = [];
  constructor(lens: Lens, parent: Object3D, kind: KeeperName) {
    const g = (this.root = joint(parent));
    const k = lens.tools;
    this.kind = kind;
    const { base, dress } = paints[kind];
    clothPlate(lens, g, 'ring_' + kind, 720);
    const building = joint(g);
    k.box(building, base, 0, 189, -689, 3074, 1387, 60, 2, 'velvet');
    k.box(building, kind === 'mangle' ? 0x6e989a : mahogany, 0, -48, 0, 3430, 89, 2274, 2);
    k.disc(building, oak, 0, -11, 0, 725, 18, 'wood');
    for (const d of sides) k.box(building, base, d * 1124, 207, 0, 66, 1230, 2280, 8, 'velvet');
    fuse(building).traverse((o) => o.layers.set(1));
    const set = joint(g);
    this.wing = joint(g);
    const left = joint(this.wing);
    dress(k, set, left);
    fuse(left);
    for (const d of sides) {
      shade(d < 0 ? this.wing : g, d * 438, 1, -188, 398, 571, 0.72);
      shade(d < 0 ? this.wing : g, d * 461, 0.92, 12, 320, 210, 0.58);
      if (kind === 'mothking') {
        this.lights.push(gleam(d < 0 ? this.wing : g, d * 398, 399, -275, 152, 0xffbd63, 0.56));
      } else {
        const x = d * 312;
        const y = kind === 'jack' ? 389 : 331;
        k.disc(set, brass, x, y + 186, -379, 3, 376);
        lamp(k, set, x, y - 171, -379, 1.44);
        this.lights.push(gleam(g, x, y - 88, -341, 156, kind === 'mangle' ? 0xffebae : 0xff902f));
      }
    }
    fuse(set);
    this.dust = new Flecks(g);
  }

  dress(lens: Lens, t: number, calm: boolean, spread: number) {
    // Slide the near wing with the extra seats. The room's centre,
    // lighting and rug stay fixed as the party grows.
    this.wing.position.x = -0.79 * spread;
    const u = lens.light.uniforms;
    const cold = this.kind === 'mangle',
      moon = this.kind === 'mothking';
    u.key.value.set(-0.64, 0.81, 0.42).normalize();
    u.rim.value.set(0.39, 0.5, -0.77).normalize();
    u.lantern.value.set(307, 271, -99);
    u.lampColor.value.set(0.42, 0.22, 0.13);
    u.fill.value.set(moon ? 0.39 : 0.44, cold ? 0.46 : 0.371, moon ? 0.59 : 0.5);
    u.warm.value.set(cold ? 0.94 : 1.04, 0.94, moon ? 0.97 : cold ? 0.94 : 0.79);
    u.fogColor.value.set(moon ? 0.2 : 0.15, cold ? 0.21 : 0.094, moon ? 0.28 : 0.178);
    u.mist.value.set(lens.focus + 97, lens.focus + 1466);
    const time = calm ? 0 : t;
    this.lights.forEach((l, i) => (l.material.opacity = 0.52 + 0.045 * sin(time * 0.12 + 3 * i)));
    this.dust.time.value = time;
    lens.lightAt(v(0, 168, 0), 578);
  }
}
