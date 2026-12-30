import { type Mesh, type Group } from 'three';
import { type Tools, type Point, joint, fuse, sides, PI, sin, cos } from './form.ts';

const red = 0xc0193a;

/** The four turns of the Baron's thread, shared by the court and the rescue. */
export class Bindings {
  private readonly loops: Mesh[] = [];
  private readonly bow: Group;
  private readonly depth: number;

  constructor(k: Tools, body: Group, radius = 62, depth = 0.76, low = -34) {
    this.depth = depth;
    for (let i = 0; i < 4; i++) {
      // Sweep along the thread. A torus is indexed across its cross section,
      // so clipping its draw range makes the whole loop appear at once.
      const r = radius - i * 0.6;
      const circle: Point[] = Array.from({ length: 53 }, (_, j) => {
        const angle = (j * PI) / 26;
        return [r * cos(angle), r * sin(angle), 0];
      });
      const rope = k.cord(body, i % 2 ? red : 0xe83c4f, circle, 3.1, 'silk', 52, 8);
      rope.rotation.x = PI / 2;
      rope.rotation.y = 0.12 * sin(i * 5);
      rope.scale.y = depth;
      rope.position.y = low + 4.9 * i;
      this.loops.push(rope);
    }
    const bow = (this.bow = joint(body, -radius * 0.68, low + 6, radius * depth * 0.744));
    bow.rotation.set(0.3, -0.43, 0.29);
    for (const d of sides) {
      const lobe = k.ring(bow, red, d * 12, 5, 0, 9.8, 3.84, 'silk');
      lobe.scale.set(1.21, 0.58, 1);
      lobe.rotation.z = 0.5 * d;
      k.cord(
        bow,
        red,
        [
          [0, -2, 0],
          [d * 8, -12, 2],
          [d * 11, -22, 1],
          [d * 14, -27, -1],
        ],
        [2, 4.61, 4.1, 3.91],
        'silk',
      );
    }
    k.ball(bow, 0xf33351, 0, 0, 2, 7, 7, 6, 'silk');
    fuse(bow);
  }

  pose(t: number, tied: number): void {
    this.loops.forEach((rope, i) => {
      const f = Math.min(1, Math.max(0, 4 * tied - i));
      rope.visible = f > 0.02;
      rope.geometry.setDrawRange(0, Math.ceil(f * 52) * 48);
      rope.scale.x = 1.25 - 0.25 * f;
      rope.scale.y = rope.scale.x * this.depth;
      // Each loop must retain its oval in world space.
      rope.rotation.z = 0;
      rope.rotation.y = (i % 2 ? 1 : -1) * (0.045 + 0.03 * sin(t * 0.09) * (1 - f));
    });
    this.bow.visible = tied > 0.72;
    this.bow.scale.setScalar(Math.max(0.01, (tied - 0.72) / 0.28));
  }
}
