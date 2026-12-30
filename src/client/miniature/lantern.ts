import { AdditiveBlending, Color, Mesh, ShaderMaterial, SphereGeometry, type Group } from 'three';
import { TAU, lerp } from '../../sim/math.ts';
import { gleam, shade } from './air.ts';
import { type Tools, joint, fuse, sin, cos, PI, gold, brass, ivory, sides, carve } from './form.ts';
import { teal } from './tailoring.ts';

/** A glass chimney sits over a real wick and two nested flames. Keep the
 * highlights in view-space so they shift when we move around the rug. */
function glass(parent: Group) {
  const skin = new Mesh(
    new SphereGeometry(1, 42, 26),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: { tint: { value: new Color(0xffbc54) } },
      vertexShader: `
      varying vec3 n;
      void main() {
        n=normalize(normalMatrix*normal);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `
      varying vec3 n;
      uniform vec3 tint;
      void main() {
        vec3 normal=normalize(n);
        float side=pow(1.-abs(normal.z),1.36);
        float glint=pow(max(0.,dot(normal,normalize(vec3(-.79,.31,.74)))),74.);
        float pane=exp(-pow(abs(normal.x-.82)*17.,2.))*(1.-smoothstep(.03,.51,abs(normal.y-.09)));
        gl_FragColor=vec4(tint*(.14+side)+vec3(.97,.91,.77)*(glint+.61*pane),.57);
      }`,
    }),
  );
  skin.position.set(0, 75, 0);
  skin.scale.set(43, 40, 43);
  skin.layers.set(1);
  parent.add(skin);
}

export class Lantern {
  private readonly wick: Group;
  private readonly bloom: ReturnType<typeof gleam>;
  private readonly blaze: ReturnType<typeof gleam>;
  constructor(k: Tools, g: Group) {
    const frame = joint(g);
    k.lathe(
      frame,
      teal,
      0,
      0,
      0,
      [
        [0, 0.2],
        [49, 0.2],
        [46, 5],
        [47, 10],
        [42, 12],
        [40, 15],
        [35, 22],
        [27, 24],
        [27, 28],
        [32, 31],
        [32, 37],
        [20, 40],
        [0, 40],
      ],
      'porcelain',
    );
    k.disc(frame, brass, 0, 43, 0, 18, 6, 'brass', 10);
    k.disc(frame, 0x561927, 0, 48, 0, 2.5, 10, 'cotton');
    for (const [h, r, w] of [
      [2, 49, 2.6],
      [9, 47, 1.4],
      [24, 29, 2],
      [32, 32, 3.1],
      [37, 32, 2],
      [43, 15, 2],
      [107, 38, 1.89],
      [141, 23, 2],
      [151, 27, 2.1],
    ] as const) {
      k.ring(frame, gold, 0, h, 0, r, w).rotation.x = PI / 2;
    }
    k.lathe(
      frame,
      teal,
      0,
      0,
      0,
      [
        [0, 103],
        [49, 103],
        [57, 108],
        [56, 112],
        [48, 121],
        [36, 129],
        [22, 135],
        [18, 143],
        [27, 149],
        [20, 153],
        [12, 156],
        [5, 158],
        [0, 158],
      ],
      'porcelain',
      64,
    );
    k.disc(frame, brass, 0, 144, 0, 18, 12);
    k.ring(frame, gold, 0, 163, 0, 11, 3.41);
    k.ring(frame, brass, 0, 163, -1, 14, 0.91);
    k.ball(frame, 0xc2182c, 0, 154, 16, 5, 5.1, 4, 'porcelain');
    const wave = Array.from({ length: 97 }, (_, i) => {
      const a = (i * TAU) / 96;
      return [56.9 * sin(a), 106 - 3.46 * cos(12 * a), 56.9 * cos(a)] as [number, number, number];
    });
    k.cord(frame, gold, wave, 2.65, 'brass', 145, 8);
    for (let i = 0; i < 12; i++) {
      const trim = joint(frame);
      trim.rotation.y = (i * TAU) / 12;
      const star = k.star(trim, ivory, 0, 116, 54, 6.35, 'glow');
      star.rotation.x = -0.61;
      k.ball(trim, gold, 0, 32, 32, 3, 3.9, 2.83, 'brass');
      k.ball(trim, brass, 0, 34, 34, 1.4, 1.7, 1.34, 'brass');
      k.ball(trim, 0x3b2a25, 0, 145, 17, 2.81, 3.42, 1.8, 'ink');
      for (const d of sides) {
        k.cord(
          trim,
          gold,
          [
            [0, 17, 39],
            [d * 4, 14, 43],
            [d * 8, 15, 42],
            [d * 9, 18, 40],
            [d * 5, 19, 39],
          ],
          [0.6, 1.06, 1.27, 1, 0.31],
          'brass',
          13,
          6,
        );
        k.cord(
          trim,
          brass,
          [
            [0, 126, 41],
            [d * 5, 127, 40],
            [d * 8, 131, 33],
            [d * 6, 133, 29],
          ],
          [0.9, 2, 1.43, 0.47],
          'brass',
          15,
          6,
        );
      }
      if (i % 3 === 0) {
        const brace = joint(trim);
        brace.rotation.y = PI / 4;
        k.cord(
          brace,
          gold,
          [
            [0, 39, 22],
            [0, 46, 33],
            [0, 60, 42],
            [0, 78, 44.82],
            [0, 95, 39],
            [0, 109, 29],
          ],
          2.1,
          'brass',
        );
      }
    }
    fuse(frame);
    glass(g);
    const flame = (this.wick = joint(g, 0, 49, 0));
    for (const d of [1, 0.66]) {
      const drop = k.lathe(
        flame,
        d === 1 ? 0xff9a16 : 0xfff5a0,
        0,
        0,
        (1 - d) * 23,
        [
          [0, 0],
          [8, 1],
          [14, 10],
          [13, 16],
          [9, 24],
          [4, 32],
          [0, 45],
        ],
        'glow',
        28,
      );
      drop.scale.setScalar(d);
      carve(drop, (p) => (p.x += (5.43 * sin(p.y * 0.133) * p.y) / 45));
    }
    fuse(flame);
    flame.traverse((o) => o.layers.set(1));
    this.bloom = gleam(g, 0, 67, 35, 171, 0xff9121, 0.54);
    this.blaze = gleam(g, 0, 69, 19, 67, 0xffc730, 0.65);
    shade(g, 0, 2, 4, 161, 123, 0.71);
  }

  glow(t: number, on: number) {
    const flicker = 0.056 * sin(t * 0.277) + 0.069 * sin(t * 0.133 + 1.4);
    this.wick.rotation.z = flicker;
    this.wick.scale.set(on, (1 + 0.67 * flicker) * on, on);
    this.bloom.material.opacity = (0.67 + flicker) * on;
    this.blaze.material.opacity = (0.76 + 0.61 * flicker) * on;
    return lerp(0.071, 1 + flicker, on);
  }
}
