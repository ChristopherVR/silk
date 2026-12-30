import { Group, type Object3D } from 'three';
import type { HeroId } from '../../sim/types.ts';
import { TAU } from '../../sim/math.ts';
import { type Tools, type Point, sin, cos, PI, sides, joint, fuse, brass, gold, ink } from './form.ts';
import { Eye, Mouth } from './features.ts';
import { reel, trim, teal, scarlet, mahogany } from './tailoring.ts';

const silver = 0xd2c9b1;
const flax = 0xffc37e;

function bobbin(k: Tools, a: Group, thread: number) {
  const main = reel(k, a, thread, 0, -33, -3, 0.649, true);
  main.scale.set(0.792, 0.649, 0.792);
  k.cord(
    a,
    thread,
    [
      [0, 32, 0],
      [-3, 43, 0],
      [-20, 48, -1],
      [-39, 43, 0],
      [-50, 36, -1],
      [-55, 28, -3],
      [-48, 26, -2],
    ],
    [2.3, 2.73, 2.54, 2.19, 1.97, 1.4, 0.45],
    'silk',
    29,
  );
}

function thimble(k: Tools, a: Group) {
  k.lathe(
    a,
    silver,
    0,
    -35,
    -3,
    [
      [0, 0],
      [35, 0],
      [35, 12],
      [28, 55],
      [25, 62],
      [19, 67],
      [12, 69],
      [0, 69],
    ],
    'steel',
    44,
  );
  for (let j = 0; j < 7; j++) {
    const radius = 33.5 - 1.14 * j;
    for (let i = 0; i < 21; i++) {
      if ((i < 3 || i > 18) && j < 5) continue;
      const p = (TAU * (i + (j % 2) * 0.5)) / 21;
      const shell = joint(a, sin(p) * radius, j * 7 - 17, cos(p) * radius - 3);
      shell.rotation.set(0, p, 0);
      k.ball(shell, 0x706259, 0, 0, 0, 2.51, 2.45, 0.83, 'steel', 9);
      k.ball(shell, 0x433142, 0, 0.34, 0.28, 1.92, 1.79, 0.62, 'steel', 8);
    }
  }
  k.disc(a, 0x615345, 0, -28, -3, 36, 13, 'steel');
  for (const y of [-31, -20]) k.ring(a, gold, 0, y, -3, 35, 2.16).rotation.x = PI / 2;
  for (let j = 0; j < 16; j++) {
    const sprig = joint(a, 0, -25, -3);
    sprig.rotation.y = (j * TAU) / 16;
    for (const s of sides) k.ball(sprig, brass, s * 3, 0, 36, 1.52, 3.8, 0.85, 'brass', 9).rotation.z = 0.82 * s;
  }
  k.ring(a, brass, 0, -34, -3, 37, 2.64).rotation.x = PI / 2;
}

function zip(k: Tools, a: Group) {
  k.box(a, brass, 0, -3, 0, 62, 67, 46, 11, 'brass');
  k.box(a, gold, 0, 0, 8, 61, 63, 36, 11, 'brass');
  k.box(a, 0x5e3322, 0, 2, 17, 55, 55, 22, 9, 'brass');
  k.box(a, 0x643e25, 0, 13, -24, 30, 36, 16, 6, 'steel');
  for (const d of sides) {
    for (let j = 0; j < 5; j++) k.box(a, gold, 29 * d, 19 - j * 10, 1, 9, 7, 18, 2, 'brass');
    k.box(a, gold, d * 12, 35, -9, 8, 23, 12, 3, 'brass');
  }
  k.pin(a, brass, [-18, 42, -9], [18, 42, -9], 4.3);
  const tab = joint(a, 0, 42, -9);
  tab.rotation.set(-0.53, -0.09, 0.49);
  k.ring(tab, gold, 0, 18, 0, 15, 5.61).scale.y = 1.28;
  k.box(tab, brass, 0, 3, 0, 23, 6, 7, 2, 'brass');
  trim(k, a, 0, -23, -23, 8, 'star');
}

function patch(k: Tools, a: Group) {
  k.ball(a, 0xdca377, 0, -1, -2, 36, 34, 31, 'cotton');
  for (const d of sides) {
    const tied = joint(a, d * 31, 17, -9);
    tied.rotation.z = -0.42 * d;
    for (let i = 0; i < 7; i++) {
      const points: Point[] = [
        [d * -14, 4, -8 + i * 2],
        [0, 8 + i, 0],
        [d * (9 + i), 4 + i * 2, -8 + i * 3],
        [d * (12 + i), -8 + i, 0],
        [d * (20 + i), -18 + 2 * i, 3],
        [d * (29 - i), -14 + 2 * i, 1],
      ];
      k.cord(tied, i % 2 ? 0xa53a62 : 0x722342, points, [3.22, 5.32, 4.81, 4.4, 3.17, 0.91], 'hair', 22, 7);
    }
    for (let i = 0; i < 7; i++) {
      const u = 16 - i * 2;
      k.cord(
        a,
        i % 2 ? 0x772143 : 0x9a305b,
        [
          [0, 30, -21],
          [d * u, 32, 4],
          [d * 21, 25, 13],
          [d * 28, 17, 20],
          [d * 32, 6, 8],
        ],
        [3.1, 4.21, 4.43, 3.88, 0.7],
        'hair',
        15,
      );
    }
    const ribbon = joint(a, d * 25, 25, 11);
    ribbon.rotation.z = -d * 0.29;
    for (const s of sides) k.ball(ribbon, 0xffad3a, 7 * s, 0, 0.3, 7, 9, 4, 'silk').rotation.z = s * 0.38;
    k.ball(ribbon, gold, 0, 0, 4, 5, 6, 4, 'brass');
  }
  k.ball(a, 0x388993, -21, -10, 22, 7, 6.1, 1.4, 'cotton').rotation.y = -0.48;
  for (let i = 0; i < 5; i++) {
    k.pin(a, mahogany, [-25 + i * 2.41, -7, 22 + i], [-27 + i * 2.73, -9, 22 + i], 0.56, 'cotton');
    k.pin(a, mahogany, [2 + i, 23 - i * 1.82, 23 + i * 1.89], [6 + i, 24 - i * 1.82, 23 + i * 1.89], 0.52, 'cotton');
  }
  k.disc(a, 0x332532, 12, 4, 34, 13, 4, 'wood').rotation.x = PI / 2;
  k.disc(a, teal, 12, 4, 37, 12.1, 4, 'porcelain').rotation.x = PI / 2;
  k.ring(a, brass, 12, 4, 39, 10.7, 1.62);
  for (const d of sides) k.pin(a, gold, [7, 4 - 5 * d, 40], [17, 4 + 5 * d, 40], 1.36, 'silk');
}

/** A curved fabric insert under the eyes. Lids, cheeks and the mouth
 * remain attached when the actor flinches or looks over a shoulder. */
export class Face {
  readonly root: Group;
  private readonly eyes: Eye[] = [];
  private readonly mouth: Mouth;
  constructor(k: Tools, parent: Object3D, hero: HeroId, thread: number) {
    const g = (this.root = joint(parent));
    const rigid = joint(g),
      patchwork = hero === 'patch';
    if (hero === 'bobbin') bobbin(k, rigid, thread);
    if (hero === 'thimble') thimble(k, rigid);
    if (hero === 'zip') zip(k, rigid);
    if (patchwork) patch(k, rigid);
    const depth = hero === 'zip' ? 30 : hero === 'thimble' ? 32 : 29;
    const y = hero === 'thimble' ? 3 : 0;
    if (!patchwork) k.ball(rigid, hero === 'thimble' ? 0x72382b : 0x8f392c, 0, y, depth - 5, 27.18, 26.23, 10.8, 'velvet', 32);
    k.ball(rigid, patchwork ? 0xefba8d : flax, 0, y, depth - 4.3, 25.91, 25.17, 11.5, 'cotton', 36);
    for (const d of sides) {
      if (!patchwork || d < 0) {
        const eye = new Eye(k, g, 10.36 * d, y + 4, depth + 5.7, 8.86, 11.62, d, patchwork, 0xc26937, ink);
        eye.root.rotation.y = 0.19 * d;
        this.eyes.push(eye);
      }
      if (!patchwork) k.ball(rigid, 0xeb7850, 16.3 * d, y - 6.2, depth + 4, 4.4, 2.5, 1.34, 'cotton').rotation.y = d * 0.33;
      for (let i = 0; i < 3; i++) {
        k.ball(rigid, 0x9f4738, d * (15 + 2.65 * i), y - 5.3 - (i % 2) * 1.33, depth + 5.68 - i * 0.93, 0.74, 0.81, 0.69, 'skin', 8);
      }
    }
    k.ball(rigid, hero === 'patch' ? scarlet : 0xf79148, 0, y - 2, depth + 7.4, 3.37, 2.45, 2.86, 'skin');
    fuse(rigid);
    this.mouth = new Mouth(k, g, 0, y - 10.4, depth + 6.83, 24.6, 14.6, 0.008, 0x54201f);
    this.mouth.surface = (x, y) => -10.79 + 11.5 * Math.sqrt(Math.max(0, 1 - (x / 25.91) ** 2 - ((y - 10.4) / 25.17) ** 2));
  }
  pose(look: number, gaze: number, openness: number, anger: number, shock: number, smile: number, gap: number, teeth: number) {
    for (const [i, eye] of this.eyes.entries()) {
      const d = i * 2 - 1;
      eye.pose(
        look,
        gaze,
        openness * (1 - 0.219 * anger + 0.124 * shock),
        d * (-0.16 + anger * 0.67 - 0.46 * shock),
        0.32 + 0.2 * shock - 0.142 * anger + d * 0.083,
      );
    }
    this.mouth.pose(gap, smile, 0.71 * shock, teeth, 0.084);
  }
}
