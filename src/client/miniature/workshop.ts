import { Group, type Sprite } from 'three';
import { type Tools, type Point, joint, fuse, gold, brass, ivory, sin, cos, PI, sides, v } from './form.ts';
import type { Lens } from './lens.ts';
import { Weather, workshopWall } from './winter.ts';
import { button, reel, lamp, scroll, trim, oak, mahogany, teal, scarlet } from './tailoring.ts';
import { shade, gleam, Flecks } from './air.ts';

const colors = [teal, scarlet, 0xc69739, 0x443960, 0x94b295, 0xa94736, 0x615370, 0xe08f44];

function shelves(k: Tools, g: Group, x: number, z: number, size = 1) {
  const casework = joint(g, x, 0, z);
  casework.scale.setScalar(size);
  k.box(casework, 0x482034, 0, 328, 0, 319, 657, 21, 5);
  for (const side of sides) {
    k.box(casework, mahogany, side * 151, 327, 24, 25, 654, 94, 5);
    k.box(casework, oak, side * 151, 340, 72, 18, 600, 15, 4);
    k.box(casework, gold, side * 151, 340, 81, 3.5, 575, 3, 1, 'brass');
    trim(k, casework, side * 151, 661, 72, 17);
  }
  for (let i = 0; i < 6; i++) {
    k.box(casework, i === 0 ? oak : mahogany, 0, 12 + 129 * i, 38, 342, 27, 91, 5);
    k.box(casework, i === 0 ? gold : oak, 0, 16 + 129 * i, 79, 342, 7, 15, 2);
    if (i === 5) continue;
    const shelf = joint(casework, 0, 25 + 129 * i, 28);
    if (i === 2 || i === 4) {
      for (let j = 0; j < 4; j++) {
        const spool = joint(shelf, j * 68 - 102, 0, 15);
        spool.scale.setScalar(0.76 + 0.09 * sin(j * 41 + i * 3));
        k.lathe(
          spool,
          oak,
          0,
          0,
          0,
          [
            [0, 0],
            [41, 0],
            [41, 10],
            [31, 11],
            [31, 93],
            [41, 94],
            [41, 104],
            [0, 104],
          ],
          'wood',
          14,
        );
        k.disc(spool, colors[(j + i) % 8]!, 0, 52, 0, 34, 83, 'silk');
      }
    } else if (i === 1) {
      for (const s of sides) {
        k.box(shelf, s < 0 ? teal : scarlet, 68 * s, 54, 13, 130, 107, 72, 7, 'velvet');
        k.box(shelf, gold, 68 * s, 88, 12, 135, 7, 77, 3, 'brass');
        trim(k, shelf, 68 * s, 46, 48, 19);
      }
    } else {
      for (let j = 0; j < 7; j++) {
        const b = joint(shelf, j * 37 - 112, 0, 12);
        b.rotation.z = j === 6 ? -0.076 : 0;
        const h = 63 + 45 * (0.5 + 0.5 * cos(j * 79));
        k.box(b, colors[(2 * j + i) % 8]!, 0, h / 2, 0, 36, h, 67, 4.1, 'leather');
        for (const edge of [14, h - 15]) k.box(b, gold, 0, edge, 33, 35, 4, 4, 1.2, 'brass');
        k.box(b, mahogany, 0, h * 0.54, 33, 26, 17, 3, 1, 'leather');
      }
    }
  }
  return fuse(casework);
}

function bench(k: Tools, g: Group) {
  const table = joint(g, 0, 0, 42);
  k.box(table, 0x914031, -15, 195, 0, 827, 32, 258, 11);
  k.box(table, 0xd18341, -15, 207, 0, 831, 9, 258, 4);
  k.box(table, 0xad592e, -15, 211, 0, 830, 8, 255, 4);
  k.box(table, gold, -15, 190, 0, 823, 5, 259, 2, 'brass');
  for (const i of [-1, 0, 1]) {
    const drawer = joint(table, -15 + 252 * i, 138, 0);
    k.box(drawer, mahogany, 0, 0, 0, 248, 85, 213, 7);
    k.box(drawer, oak, 0, 0, 104, 232, 67, 15, 6);
    k.box(drawer, mahogany, 0, 0, 112, 219, 55, 11, 5);
    for (const d of sides) scroll(k, drawer, 20 * d, -13, 119, 60 * d, 37, 1.6);
    k.ball(drawer, brass, 0, 0, 121, 22, 17, 7, 'brass');
    k.ring(drawer, gold, 0, -15, 133, 17, 3.72);
    trim(k, drawer, 0, 0, 129, 10);
  }
  for (const sign of sides) {
    for (const f of sides) {
      k.lathe(
        table,
        mahogany,
        373 * sign - 15,
        0,
        91 * f,
        [
          [0, 0],
          [21, 0],
          [24, 9],
          [11, 34],
          [18, 121],
          [27, 162],
          [24, 190],
          [0, 190],
        ],
        'wood',
      );
    }
  }
}

export function cup(k: Tools, g: Group) {
  k.lathe(
    g,
    ivory,
    0,
    0,
    0,
    [
      [0, 0],
      [21, 0],
      [50, 6],
      [59, 11],
      [60, 14],
      [53, 15],
      [45, 11],
      [25, 6],
      [0, 5],
    ],
    'porcelain',
  );
  for (const r of [47, 57]) k.ring(g, gold, 0, r === 47 ? 12 : 15, 0, r, 1.1).rotation.x = PI / 2;
  k.lathe(
    g,
    ivory,
    0,
    5,
    0,
    [
      [0, 0],
      [17, 0],
      [20, 6],
      [15, 9],
      [27, 13],
      [34, 26],
      [37, 43],
      [39, 49],
      [36, 50],
      [34, 42],
      [30, 26],
      [18, 12],
      [0, 12],
    ],
    'porcelain',
    44,
  );
  k.disc(g, 0x893528, 0, 45, 0, 34, 1.4, 'porcelain');
  for (const [r, h] of [
    [17, 10],
    [37.7, 50],
    [39, 54],
  ] as const)
    k.ring(g, gold, 0, h, 0, r, 1.49).rotation.x = PI / 2;
  k.cord(
    g,
    ivory,
    [
      [-34, 41, 0],
      [-51, 45, 0],
      [-55, 34, 0],
      [-47, 23, 0],
      [-28, 21, 0],
    ],
    3.65,
    'porcelain',
  );
  for (let i = 0; i < 12; i++) {
    const motif = joint(g);
    motif.rotation.y = (2 * PI * i) / 12;
    trim(k, motif, 0, 36, 35, 5, i % 2 ? 'bud' : 'rose').rotation.x = -0.23;
    k.ball(motif, teal, 0, 25, 31, 2, 4, 1.6, 'porcelain', 10).rotation.x = -0.45;
  }
  fuse(g);
}

function scissors(k: Tools, parent: Group) {
  const g = joint(parent, 214, 221, 128);
  g.rotation.y = 0.23;
  for (const d of sides) {
    const pivot = joint(g);
    pivot.rotation.y = d * 0.082;
    k.pin(pivot, 0xebd7bf, [-71, 1.29 * d, 0], [21, 1.29 * d, 0], 0.44, 'steel', 5).scale.z = 1.41;
    k.ring(pivot, gold, 42, 1.5 * d, d * 11, 12.5, 2.94).rotation.x = PI / 2;
    k.cord(
      pivot,
      brass,
      [
        [8, d * 1.6, 0],
        [20, d * 1.61, d * 5],
        [33, d * 1.62, d * 7],
      ],
      3.47,
      'brass',
    );
  }
  k.disc(g, brass, 0, 0, 0, 6, 13);
  k.disc(g, gold, 0, 6.6, 0, 3, 1);
  return fuse(g);
}

export const saucer: Point = [-184, 215, 78];
export const atDesk: Point = [-129, 0, -123];
export const machineAt: Point = [92, 215, 31];

export class Workshop {
  readonly root: Group;
  readonly table: Group;
  readonly cup: Group;
  readonly door: Group;
  private readonly flecks: Flecks;
  private readonly weather: Weather;
  private readonly lights: Sprite[] = [];
  constructor(lens: Lens, parent: Group) {
    const k = lens.tools;
    const g = (this.root = joint(parent));
    this.weather = new Weather(lens, g);
    this.door = workshopWall(k, g);
    const room = joint(g);
    for (let i = 0; i < 29; i++) {
      const z = 73 * i - 451;
      k.box(room, i % 2 ? 0x73302d : 0x8a4230, 0, -11.5, z, 3270, 23, 72, 2);
    }
    const cabinet = shelves(k, g, 56, -475, 0.767);
    cabinet.traverse((o) => o.layers.set(1));
    const placeShelf = (parent: Group, x: number, z: number, size = 1) => {
      const copy = cabinet.clone();
      copy.position.set(x, 0, z);
      copy.scale.setScalar(size);
      parent.add(copy);
    };
    placeShelf(g, -711, -476, 0.77);
    for (const side of sides) {
      const wall = joint(room, side * 1136, 0, 418);
      wall.rotation.y = (-side * PI) / 2;
      k.box(wall, 0x26585d, 0, 600, 0, 1865, 1200, 23, 4, 'velvet');
      const row = joint(g, side * 1136, 0, 418);
      row.rotation.y = wall.rotation.y;
      for (let j = 0; j < 3; j++) placeShelf(row, side * (-721 + 365 * j), 13);
      for (const x of [-465, 265]) {
        lamp(k, wall, x, 386, 112, 1.05);
        gleam(g, side * 1011, 443, 418 + x * side, 176, 0xff9e45, 0.64);
      }
    }
    lamp(k, room, 56, 543, -426, 1.1);
    gleam(g, 56, 617, -383, 143, 0xffb644, 0.59);
    const foundation = joint(room, 0, 815, 409);
    k.box(foundation, mahogany, 0, 94, 0, 2670, 60, 2280, 3);
    for (let i = 0; i < 5; i++) k.box(foundation, oak, i * 403 - 808, 39, 0, 99, 95, 2300, 3);
    fuse(room).traverse((o) => o.layers.set(1));
    const table = (this.table = joint(g));
    const solid = joint(table);
    bench(k, solid);
    for (const [i, x] of [-388, -329, -281, 373, 311].entries()) {
      reel(k, solid, colors[i]!, x, 215, -21 + 12 * sin(i * 3), 0.62 + 0.11 * cos(i * 3));
      shade(table, x, 215.2, -21 + 12 * sin(i * 3), 77, 77, 0.7);
    }
    for (let i = 0; i < 13; i++) {
      const x = (i % 2 === 0 ? -284 : 334) + 38 * cos(i * 52),
        z = 117 + 24 * sin(i * 2.5);
      const r = 9 + 4 * sin(i);
      const b = button(k, solid, colors[i % 8]!, x, 215 + r * 0.162, z, r);
      b.rotation.y = i * 0.47;
    }
    scissors(k, solid);
    for (const d of sides) {
      const x = d < 0 ? -353 : 328;
      const l = lamp(k, solid, x, 215, 84, 1.32);
      this.lights.push(gleam(table, x, 305, 117, 154, 0xff942e, 0.74));
      this.lights.push(gleam(table, x, 300, 119, 62, 0xffcf66, 0.59));
      l.rotation.y = 0.3;
      shade(table, x, 215.2, 84, 148, 133, 0.74);
    }
    this.cup = joint(table, ...saucer);
    cup(k, this.cup);
    fuse(solid);
    shade(this.cup, 0, 0.4, 0, 163, 153, 0.5);
    shade(table, 92, 215.2, 31, 489, 212, 0.61);
    this.flecks = new Flecks(g);
  }

  dress(lens: Lens, t: number, cold: number, calm: boolean, thaw = 0) {
    const u = lens.light.uniforms;
    const time = calm ? 0 : t;
    u.key.value.set(-0.64, 0.79, 0.44).normalize();
    u.rim.value.set(0.66, 0.55, -0.73).normalize();
    u.lantern.value.set(-352, 298, 88);
    u.lampColor.value.set(0.64, 0.28, 0.068).multiplyScalar((1 - 0.54 * cold) * (1 + 0.07 * sin(time * 0.14)));
    u.fill.value.set(0.4 - 0.12 * cold, 0.393 - 0.07 * cold, 0.48 + 0.084 * cold);
    u.warm.value.set(1.08 - 0.31 * cold, 0.94 - 0.12 * cold, 0.77 + 0.24 * cold);
    u.fogColor.value.set(0.24 - 0.08 * cold, 0.157, 0.18 + 0.16 * cold);
    u.mist.value.set(lens.focus + 118, lens.focus + 1644);
    u.strength.value = 1;
    lens.lightAt(v(0, 287, 2), 507);
    this.weather.blow(time, thaw);
    this.lights.forEach((l, i) => (l.material.opacity = (0.67 + 0.058 * sin(0.117 * time + i)) * (1 - 0.55 * cold)));
    this.flecks.time.value = time;
  }
}
