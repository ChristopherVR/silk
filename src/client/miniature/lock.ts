import { Group, type Mesh, type Sprite } from 'three';
import { beat, hop, sat } from '../stage/plan.ts';
import { gleam } from './air.ts';
import { type Tools, type Point, joint, sin, cos, sides, gold, brass, ivory, ink, PI, fuse } from './form.ts';
import { trim, mahogany } from './tailoring.ts';

export const threadDyes = [0xdc2448, 0x2c94e2, 0xffbf34, 0x4cc07f];

/** The four cords terminate in sockets on the escutcheon. Their length
 * is indexed directly into the tube, keeping the anchor points fixed. */
export class Lock {
  readonly root: Group;
  readonly plate: Group;
  readonly shackle: Group;
  private readonly runs: { metal: Group; cord: Mesh; finial: Group; spark: Sprite; paths: Point[] }[] = [];
  constructor(k: Tools, hinge: Group) {
    const root = (this.root = joint(hinge, -202, 309, 132));
    const plate = (this.plate = joint(root));
    const fence = joint(plate);
    const arc = (this.shackle = joint(plate, 0, 0, -6));
    k.cord(
      arc,
      gold,
      [
        [53, 14, 2],
        [53, 91, 2],
        [34, 121, 1],
        [0, 132, 0],
        [-34, 121, 1],
        [-53, 91, 2],
        [-53, 14, 2],
      ],
      13,
      'brass',
      65,
      16,
    );
    k.box(fence, 0x6f3113, 0, 0, 0, 185, 148, 51, 17, 'brass');
    k.box(fence, gold, 0, 0, 13, 178, 143, 37, 14, 'brass');
    k.box(fence, mahogany, 0, 0, 30, 158, 121, 20, 8, 'leather');
    k.ring(fence, brass, 0, 0, 43, 49, 6);
    k.disc(fence, gold, 0, 0, 44, 46, 12).rotation.x = PI / 2;
    k.disc(fence, 0xf5b34c, 0, 0, 52, 39, 8).rotation.x = PI / 2;
    k.disc(fence, ink, 0, 9, 57, 13, 3, 'ink').rotation.x = PI / 2;
    k.disc(fence, ink, 0, -11, 57, 14, 26, 'ink', 6);
    for (const d of sides) for (const e of sides) trim(k, fence, d * 66, e * 42, 41, 9);
    for (let i = 0; i < 4; i++) {
      const x = (i % 2) * 2 - 1,
        y = i < 2 ? 1 : -1;
      const dye = threadDyes[i]!;
      const anchor = joint(root, x * 222, y * 186, -37);
      k.disc(anchor, brass, 0, 0, 0, 31, 47).rotation.x = PI / 2;
      k.disc(anchor, gold, 0, 0, 34, 26, 25).rotation.x = PI / 2;
      k.disc(anchor, dye, 0, 0, 49, 21, 8, 'silk').rotation.x = PI / 2;
      trim(k, anchor, 0, 0, 54, 14, 'star');
      const metal = joint(fence, x * 79, y * 6, 38);
      k.disc(metal, brass, 0, 0, 0, 10.5, 12).rotation.x = PI / 2;
      k.ball(metal, dye, 0, 0, 4, 7, 7, 5, 'porcelain');
      const start = joint(root);
      const path: Point[] = [
        [222 * x, 186 * y, -13],
        [172 * x, 166 * y, -8],
        [94 * x, 153 * y, -8],
        [112 * x, 79 * y, -5],
        [71 * x, 38 * y, -2],
        [59 * x, 18 * y, 0],
      ];
      const at = (u: number): Point => {
        const f = u * (path.length - 1);
        const a = Math.min(path.length - 2, Math.floor(f));
        const p = path[a]!,
          q = path[a + 1]!;
        return [p[0] + (q[0] - p[0]) * (f - a), p[1] + (q[1] - p[1]) * (f - a), p[2] + (q[2] - p[2]) * (f - a)];
      };
      const paths = Array.from({ length: 65 }, (_, j) => at(j / 64));
      const cord = k.cord(start, dye, paths, 9.5, 'silk', 64, 12);
      for (const [u, w] of [
        [0.406, 16],
        [0.605, 13],
      ] as const) {
        const p = at(u);
        k.pin(root, brass, [p[0], p[1], -91], [p[0], p[1], 9], w);
        k.ball(root, gold, p[0], p[1], 11, w, w, 8, 'brass');
        k.ball(root, dye, p[0], p[1], 18, w * 0.65, w * 0.65, 4, 'porcelain');
      }
      const finial = joint(root);
      k.ball(finial, ivory, 0, 0, 0, 11, 11, 11, 'glow');
      const spark = gleam(finial, 0, 0, 9, 86, dye, 0.65);
      this.runs.push({ metal: anchor, cord, paths, finial, spark });
    }
    fuse(fence);
  }
  pose(t: number, calm = false, release = 0) {
    const bang = hop(t, 174, 26);
    this.plate.position.y = (1 - beat(t, 124, 46)) * 212 - 516 * release * release;
    this.plate.rotation.z = calm ? 0 : 0.09 * bang + 0.39 * release;
    this.plate.scale.setScalar((0.02 + 0.98 * beat(t, 114, 51)) * (1 + (calm ? 0 : 0.12 * bang)));
    this.plate.visible = t > 114 && release < 0.94;
    this.shackle.position.y = 45 * (1 - beat(t, 167, 22)) + 68 * sat(release * 5);
    this.runs.forEach(({ metal, cord, paths, finial, spark }, i) => {
      const through = beat(t, 6 + 36 * i, 49) * (1 - release);
      const count = Math.round(64 * through);
      cord.visible = through > 0;
      cord.geometry.setDrawRange(0, 72 * count);
      finial.position.set(...paths[count]!);
      finial.visible = through > 0 && through < 1;
      sparkle(spark, through, calm);
      metal.scale.setScalar(0.84 + 0.16 * beat(t, 6 + 36 * i, 19));
    });
  }
}

function sparkle(s: Sprite, f: number, calm: boolean) {
  s.material.opacity = calm ? 0.22 : 0.8 + 0.092 * sin(f * 8);
  s.material.rotation = cos(f * 7);
}
