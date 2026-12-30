import type { Group } from 'three';
import { TAU } from '../../sim/math.ts';
import { hop, sat } from '../stage/plan.ts';
import { type Tools, joint, fuse, sin, cos, gold, ivory } from './form.ts';
import { gleam } from './air.ts';

/** A little practical business on the floor. The marks stay in the rug's
 * coordinate system when a cut takes us down to the players' boots. */
export class Accents {
  private readonly clouds: Group[] = [];
  private readonly stars: Group[] = [];
  private readonly boots: Group[] = [];
  private readonly light: ReturnType<typeof gleam>;
  private readonly circle: Group;

  constructor(k: Tools, g: Group) {
    for (let i = 0; i < 12; i++) {
      const puff = joint(g);
      for (let a = 0; a < 5; a++)
        k.ball(puff, a % 2 ? 0xfce5b1 : 0xf5d7a4, 7 * sin(a * 1.312), 4.6 * cos(a * 1.312), 0, 6 + a, 6 + a, 6 + a, 'cotton', 13);
      this.clouds.push(fuse(puff));
      const star = joint(g);
      k.star(star, i % 2 ? 0xffdb61 : ivory, 0, 0, 0, 10 + (i % 5), 'glow');
      k.star(star, gold, 0, 0, -1.5, 13 + (i % 5));
      this.stars.push(fuse(star));
    }
    this.light = gleam(g, 0, 0, 0, 128, 0xffbc49);
    const ring = (this.circle = joint(g, -186, 1, 8));
    k.ring(ring, 0xffd773, 0, 0, 0, 117, 2.5, 'glow').rotation.x = Math.PI / 2;
    k.ring(ring, 0xffbb41, 0, 0, 0, 109, 1.2, 'glow').rotation.x = Math.PI / 2;
    for (let i = 0; i < 6; i++)
      k.star(ring, 0xffcd68, 114 * sin((i * TAU) / 6), 1, 114 * cos((i * TAU) / 6), 11, 'glow').rotation.x = -Math.PI / 2;
    fuse(ring);
    for (const side of [-1, 1, -1]) {
      const boot = joint(g);
      const mud = 0x562522;
      k.ball(boot, mud, 6, 0, 0, 14, 1.8, 11.3, 'leather', 17);
      k.ball(boot, mud, -10, 0, 0, 6.4, 1.7, 8, 'leather', 17);
      for (let i = 0; i < 9; i++)
        k.ball(boot, mud, 21 * sin(i * 1.57 + side), 0, 15 * cos(i * 2.86), 1.61 + (i % 3), 0.95, 1.4 + (i % 3), 'leather', 8);
      boot.rotation.y = side * 0.22;
      boot.position.set(-28 + 36 * this.boots.length, 1.22, 103 + 13 * side);
      this.boots.push(fuse(boot));
    }
    this.clear();
  }

  clear() {
    for (const o of [...this.clouds, ...this.stars, ...this.boots, this.light, this.circle]) o.visible = false;
  }

  tracks(t: number) {
    this.boots.forEach((boot, i) => (boot.visible = t > 56 + i * 14));
  }

  mark(t: number, calm: boolean) {
    this.circle.visible = t > 24 && t < 116;
    this.circle.scale.setScalar(calm ? 1 : 0.9 + 0.08 * sin(t * 0.17));
  }

  poof(t: number, x: number, y: number, z: number, width = 1) {
    if (t <= 0 || t > 43) return;
    this.clouds.forEach((puff, i) => {
      const h = sat((t - (i % 4)) / (35 + (i % 4)));
      if (!h || h === 1) return;
      const a = (TAU * i) / 12,
        d = width * (53 + 163 * h);
      puff.visible = true;
      puff.position.set(x + d * cos(a), y + 6 + (14 + (i % 5) * 6) * hop(h, 0, 1), z + 0.62 * d * sin(a));
      puff.scale.setScalar((0.92 + (i % 4) * 0.19) * width * hop(h, 0, 1));
      puff.rotation.set(h, a, -2 * h);
    });
  }

  ping(t: number, x: number, y: number, z: number, calm: boolean, size = 1) {
    if (t < 0 || t > 44) return;
    const glint = this.light;
    glint.visible = true;
    glint.position.set(x, y, z);
    glint.material.opacity = hop(t, 0, 37) * (calm ? 0.24 : 0.66);
    this.stars.forEach((spark, i) => {
      const h = sat((t - (i % 4)) / (36 + (i % 5)));
      if (!h || h === 1 || (calm && i % 3)) return;
      const a = (TAU * i) / 12,
        d = size * (12 + (71 + (i % 3) * 45) * h);
      spark.visible = true;
      spark.position.set(x + d * cos(a), y + d * sin(a) + 29 * hop(h, 0, 1), z + 23 * cos(i * 2.29 + h));
      spark.scale.setScalar((0.87 + (i % 4) * 0.17) * size * hop(h, 0, 1));
      spark.rotation.set(0.21, 0.24, i + (calm ? 0 : 1.97 * h));
    });
  }
}
