import { CanvasTexture, Mesh, PlaneGeometry, type Object3D, type Group } from 'three';
import { TAU } from '../../sim/math.ts';
import { detail } from '../art/paint.ts';
import { type Tools, type Point, sin, cos, PI, sides, joint, fuse, gold, brass, ivory, carve, finish } from './form.ts';
import type { Lens } from './lens.ts';

export const mahogany = 0x602637;
export const oak = 0x9f5126;
export const teal = 0x16545d;
export const scarlet = 0xa41a36;
export const night = 0x1d2137;

/** Sample the very same stitched fabric as the overhead game camera. */
export function clothPlate(lens: Lens, g: Group, name: string, r: number, y = 0, circular = false) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 768;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#6a3524';
  if (!circular) ctx.fillRect(0, 0, 768, 768);
  detail(ctx, name, 0, 0, 768, 768);
  const map = new CanvasTexture(canvas);
  map.anisotropy = 4;
  const geo = new PlaneGeometry(r * 2, r * 2);
  const rug = new Mesh(finish(geo, 0xfff9ec, 'velvet'), lens.light.print(map));
  rug.rotation.x = -PI / 2;
  rug.position.y = y;
  g.add(rug);
  if (circular) rug.layers.set(1);
  return rug;
}

export function reel(k: Tools, parent: Object3D, color: number, x: number, y: number, z: number, size = 1, rich = false) {
  const g = joint(parent, x, y, z);
  g.scale.setScalar(size);
  k.lathe(
    g,
    oak,
    0,
    0,
    0,
    [
      [0, 0],
      [39, 0],
      [42, 2],
      [42, 8],
      [40, 10],
      [29, 11],
      [29, 93],
      [40, 94],
      [42, 97],
      [42, 102],
      [39, 104],
      [10, 104],
      [8, 101],
      [8, 93],
      [0, 92],
    ],
    'wood',
    36,
  );
  k.disc(g, 0x301324, 0, 93.8, 0, 8, 0.9, 'ink');
  k.disc(g, color, 0, 52, 0, 33.5, 83, 'silk');
  for (const n of [3, 8, 97, 102]) k.ring(g, gold, 0, n, 0, 41.6, 1.14).rotation.x = PI / 2;
  k.ring(g, gold, 0, 104, 0, 18, 1.1).rotation.x = PI / 2;
  for (const n of [10, 94]) k.ring(g, 0x682322, 0, n, 0, 34, 1.5, 'wood').rotation.x = PI / 2;
  const rows = rich ? 29 : 12;
  for (let i = 0; i < rows; i++) {
    const ring = k.ring(g, color, 0, 12.6 + (i * 78) / (rows - 1), 0, 33.37 + sin(i * 15) * 0.36, rich ? 1.57 : 1.18, 'silk');
    ring.rotation.x = PI / 2 + 0.034 * sin(i * 7);
    ring.rotation.z = i * 32;
  }
  if (rich) {
    for (let i = 0; i < 7; i++) {
      const turn = k.ring(g, color, 0, 48 + i * 3, 0, 34.9, 0.76, 'silk');
      turn.rotation.x = PI / 2 + 0.34 * sin(i * 62);
      turn.scale.y = 1.064;
    }
    for (let i = 0; i < 12; i++) {
      const a = (i * TAU) / 12;
      k.ball(g, gold, 33 * sin(a), 104, 33 * cos(a), 1.84, 0.86, 1.84, 'brass', 8);
    }
  }
  return fuse(g);
}

/** The Machine throws this same object into court. Model it about the
 * centre of the grip so it can pass from one hand to the next. */
export function baton(k: Tools, parent: Group, dye = 0xdf1831) {
  const g = joint(parent);
  k.disc(g, brass, 0, -2, 0, 7.4, 65);
  k.ball(g, gold, 0, -36, 0, 12, 8, 12, 'brass');
  k.disc(g, brass, 0, -41, 0, 15, 6, 'brass', 9);
  k.ring(g, gold, 0, -42, 0, 14, 1.2).rotation.x = PI / 2;
  reel(k, g, dye, 0, 27, 0, 0.62, true);
  k.ball(g, gold, 0, 94, 0, 7, 5, 7, 'brass');
  k.ring(g, ivory, 0, 59, 0, 22, 0.65, 'silk').rotation.x = PI / 2 + 0.05;
  return fuse(g);
}

export function button(k: Tools, parent: Object3D, color: number, x: number, y: number, z: number, r: number) {
  const g = joint(parent, x, y, z);
  g.scale.setScalar(r / 20);
  k.lathe(
    g,
    color,
    0,
    0,
    0,
    [
      [0, -3],
      [17, -3],
      [20, -2],
      [20, 2],
      [18, 4],
      [16, 4],
      [14, 1],
      [0, 1],
    ],
    'porcelain',
    24,
  );
  k.ring(g, brass, 0, 3, 0, 14.5, 0.65).rotation.x = PI / 2;
  for (const i of sides)
    for (const j of sides) {
      k.ball(g, 0x39172b, i * 4.35, 1, j * 4.35, 2.52, 0.54, 2.53, 'ink', 10);
    }
  return g;
}

export function trim(k: Tools, g: Object3D, x: number, y: number, z: number, r: number, style: 'star' | 'bud' | 'rose' = 'bud') {
  const button = joint(g, x, y, z);
  button.scale.setScalar(r);
  if (style === 'star') k.star(button, gold, 0, 0, 0, 1);
  else {
    for (let j = 0; j < 5; j++) {
      const a = (j * TAU) / 5;
      k.ball(
        button,
        style === 'bud' ? gold : 0xbc2845,
        -0.51 * sin(a),
        0.51 * cos(a),
        0,
        0.32,
        0.55,
        0.21,
        style === 'bud' ? 'brass' : 'cotton',
        8,
      ).rotation.z = a;
    }
    k.ball(button, 0xffdc7e, 0, 0, 0.13, 0.36, 0.36, 0.26, 'brass', 8);
  }
  return button;
}

/** An S-scroll with a raised central rib. Repeated on the Machine's
 * enamel, the drawer pull and the two sides of the workshop door. */
export function scroll(
  k: Tools,
  parent: Object3D,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  radius: number,
  hue = gold,
) {
  const points: Point[] = [
    [0, 0, 0],
    [0.159, 0.13, 0.01],
    [0.45, 0.55, 0],
    [0.83, 0.73, 0],
    [1, 0.41, 0],
    [0.87, 0.25, 0.01],
    [0.74, 0.35, 0],
    [0.811, 0.44, 0.01],
  ];
  const at = (u: number, t: number, d: number) => [x + w * u, y + h * t, z + d] as Point;
  k.cord(
    parent,
    hue,
    points.map(([u, t, d]) => at(u, t, d)),
    [0.2, 1.04, 1.09, 1, 0.66, 0.45, 0.76, 0.41].map((v) => v * radius),
    'brass',
    32,
  );
  for (let i = 0; i < 3; i++) {
    const u = i * 0.113,
      v = i * 0.122;
    k.cord(
      parent,
      hue,
      [at(0.18 + u, 0.14 + v, 0), at(0.27 + u, 0.43 + v, 0), at(0.264 + u, 0.59 + v, 0), at(0.31 + u, 0.69 + v, 0)],
      [0.25, radius * 1.22, radius * 0.68, 0.17],
      'brass',
      9,
      6,
    );
  }
}

/** Directional, fluted stage curtains with heavy hems and two braided ties. */
export function drape(k: Tools, parent: Object3D, x: number, y: number, z: number, width: number, height: number, color = 0x781630) {
  const g = joint(parent, x, y, z);
  const at = (u: number, t: number): Point => {
    const fold = TAU * (u * 5 + 0.03 * sin(u * 11) + t * 0.084);
    const pulled = 1 - 0.69 * Math.exp(-((t - 0.405) ** 2) / 0.055) + t * 0.3;
    const deep = (0.077 * cos(fold) + 0.022 * cos(fold * 2)) * width * pulled;
    return [(u - 0.5) * width * pulled, t * height + (0.5 + 0.5 * sin(fold)) * width * 0.059, deep + (0.4 - t) ** 2 * width * 0.75];
  };
  const material = k.put(g, new PlaneGeometry(1, 1, 96, 21), color, 'velvet', 0, 0, 0);
  carve(material, (p, u, t) => {
    p.set(...at(u, t));
  });
  for (const t of [0.046, 0.068]) {
    const path = Array.from({ length: 95 }, (_, i) => at(i / 94, t));
    k.cord(g, gold, path, width * 0.009, 'brass', 140, 5);
  }
  for (let i = 0; i < 3; i++) {
    const path = Array.from(
      { length: 33 },
      (_, j) =>
        [
          0.224 * width * cos((TAU * j) / 32),
          height * 0.42 + width * 0.022 * (i + sin((TAU * j) / 32)),
          0.056 * width * sin((TAU * j) / 32),
        ] as Point,
    );
    k.cord(g, i === 1 ? brass : gold, path, 0.017 * width, 'silk', 40, 6);
  }
  const tassel = joint(g, width * 0.073, height * 0.433, width * 0.088);
  tassel.scale.setScalar(width * 0.006);
  k.ball(tassel, gold, 0, 0, 0, 6, 6, 6, 'brass');
  k.disc(tassel, 0xe09c43, 0, -14, 0, 8, 18, 'silk', 3);
  return fuse(g);
}

export function lamp(k: Tools, parent: Object3D, x: number, y: number, z: number, size: number) {
  const g = joint(parent, x, y, z);
  g.scale.setScalar(size);
  k.lathe(
    g,
    brass,
    0,
    0,
    0,
    [
      [0, 2],
      [29, 2],
      [33, 6],
      [31, 12],
      [24, 14],
      [13, 19],
      [9, 25],
      [17, 32],
      [17, 37],
      [0, 37],
    ],
    'brass',
    28,
  );
  k.ring(g, gold, 0, 11, 0, 31, 2.2).rotation.x = PI / 2;
  k.ring(g, 0xe6b65b, 0, 35, 0, 17, 2).rotation.x = PI / 2;
  k.ball(g, 0xffd875, 0, 58, 0, 23, 32, 23, 'glow', 24);
  for (let i = 0; i < 6; i++) {
    const rib = joint(g);
    rib.rotation.y = (TAU * i) / 6;
    k.cord(
      rib,
      gold,
      [
        [11, 30, 0],
        [21, 39, 0],
        [24, 59, 0],
        [19, 78, 0],
        [14, 83, 0],
      ],
      1.45,
      'brass',
    );
    k.ball(rib, 0x5ab5a0, 22.1, 59, 0, 2.8, 5.7, 4.2, 'porcelain', 10);
  }
  k.lathe(
    g,
    teal,
    0,
    0,
    0,
    [
      [0, 81],
      [34, 81],
      [32, 85],
      [23, 88],
      [16, 103],
      [8, 105],
      [0, 105],
    ],
    'porcelain',
    32,
  );
  k.ring(g, gold, 0, 83, 0, 33.8, 2.1).rotation.x = PI / 2;
  k.ball(g, brass, 0, 107, 0, 8, 5, 8, 'brass');
  k.ring(g, gold, 0, 119, 0, 9, 2.1);
  return fuse(g);
}

export function banner(k: Tools, g: Object3D, x: number, y: number, z: number, w: number, color = teal) {
  const a = joint(g, x, y, z);
  a.scale.setScalar(w / 120);
  const mat = k.put(a, new PlaneGeometry(1, 1, 50, 9), color, 'velvet', 0, 0, 0);
  carve(mat, (p, u, t) =>
    p.set((u - 0.5) * 120, t * (220 + 33 * Math.sin(PI * u)), 6 * sin(TAU * (3 * u - 0.25)) * (1 - t * 0.3) + t * 8),
  );
  for (const d of sides) {
    k.cord(
      a,
      gold,
      [
        [d * 57, 3, 3],
        [d * 57, 132, 6],
        [d * 57, 213, 8],
      ],
      1.65,
      'brass',
    );
    k.cord(
      a,
      gold,
      [
        [d * 56, 4, 2],
        [d * 26, 27, 8],
        [0, 34, 4],
      ],
      1.8,
      'silk',
    );
    scroll(k, a, d * 5, 64, 9, d * 36, 39, 2.14);
  }
  k.disc(a, gold, 0, 245, 13, 3, 146).rotation.z = PI / 2;
  k.ring(a, brass, 0, 141, 9, 32, 2.9);
  k.star(a, ivory, 0, 142, 10, 24);
  return a;
}
