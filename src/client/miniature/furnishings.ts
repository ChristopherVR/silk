import { CanvasTexture, Mesh, PlaneGeometry, type Group, type Object3D } from 'three';
import { lerp } from '../../sim/math.ts';
import { beat, hop } from '../stage/plan.ts';
import { type Tools, type Point, joint, finish, fuse, sides, gold, brass, ivory, PI, sin, cos } from './form.ts';
import { trim, mahogany, oak, teal, scarlet, scroll } from './tailoring.ts';
import type { Lens } from './lens.ts';

/** The chair beside the window. The bottom of each runner is an arc of
 * a circle, centred on the pivot we rock about. */
export function rocker(k: Tools, parent: Object3D) {
  const g = joint(parent);
  const radius = 265;
  const chair = joint(g, 0, -radius, 0);
  for (const d of sides) {
    const x = 88 * d;
    const curve = Array.from({ length: 19 }, (_, i): Point => {
      const a = (i - 9) * 0.064;
      return [x, 9 + radius * (1 - cos(a)), radius * sin(a)];
    });
    k.cord(chair, oak, curve, 9, 'wood', 42);
    k.cord(
      chair,
      brass,
      curve.map(([u, y, z]) => [u + d * 7, y + 3, z]),
      2.55,
    );
    for (const e of sides) {
      const post = joint(chair, x, 15, e * 64);
      k.lathe(
        post,
        mahogany,
        0,
        0,
        0,
        [
          [0, 0],
          [11, 0],
          [8, 27],
          [7, 45],
          [15, 62],
          [14, 71],
          [8, 78],
          [7, 143],
          [12, 155],
          [0, 155],
        ],
        'wood',
        20,
      );
      for (const y of [29, 61, 71, 117, 143]) k.ring(post, gold, 0, y, 0, y < 60 ? 9 : 13, 2).rotation.x = PI / 2;
    }
    k.cord(
      chair,
      oak,
      [
        [x, 175, -82],
        [x, 174, -31],
        [x, 172, 56],
        [x, 174, 91],
        [x, 185, 84],
      ],
      12,
      'wood',
    );
    k.pin(chair, mahogany, [x, 85, -82], [x, 305, -133], 12, 'wood');
    k.ball(chair, gold, x, 305, -133, 14, 15, 14, 'brass');
  }
  k.box(chair, mahogany, 0, 98, 0, 199, 21, 171, 7);
  k.box(chair, brass, 0, 107, 0, 192, 8, 169, 4, 'brass');
  k.box(chair, scarlet, 0, 117, 0, 174, 24, 161, 12, 'velvet');
  k.box(chair, mahogany, 0, 294, -132, 169, 44, 15, 5);
  k.box(chair, scarlet, 0, 218, -101, 147, 144, 21, 13, 'velvet').rotation.x = -0.222;
  trim(k, chair, 0, 304, -119, 23);
  for (const d of sides) scroll(k, chair, d * 23, 286, -120, d * 47, 29, 1.91);
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 4; j++) k.ball(chair, gold, -49 + 32 * i, 164 + 36 * j, -78 - 8 * j, 3.8, 3.8, 3.2, 'brass');
  fuse(g);
  g.position.set(-356, radius, -225);
  return g;
}

export function valise(k: Tools, g: Group) {
  const v = joint(g);
  k.box(v, 0x85422f, 0, 41, 0, 131, 79, 57, 10, 'leather');
  for (const d of sides) {
    k.box(v, mahogany, d * 39, 42, 0, 14, 79, 61, 4, 'leather');
    k.box(v, brass, d * 39, 49, 32, 18, 24, 4, 2.51, 'brass');
    k.box(v, gold, d * 39, 48, 34, 9, 18, 3, 1.94, 'brass');
    for (const side of sides) k.ball(v, brass, d * 61, side * 34 + 41, 23, 8, 7.8, 7, 'brass');
  }
  k.cord(
    v,
    mahogany,
    [
      [-17, 79, 0],
      [-16, 94, 0],
      [0, 96, 0],
      [16, 94, 0],
      [17, 79, 0],
    ],
    4.78,
    'leather',
  );
  trim(k, v, 0, 43, 31, 17, 'rose');
  return fuse(v);
}

export function brassKey(k: Tools, g: Group) {
  const key = joint(g);
  k.pin(key, brass, [0, 0, 0], [0, 0, 81], 5.5);
  k.pin(key, gold, [1, 3, 0], [1, 3, 81], 2);
  for (const z of [42, 56, 74]) k.disc(key, gold, 0, 0, z, 8, 5).rotation.x = PI / 2;
  for (const d of sides) k.ring(key, gold, 9 * d, 6, 90, 13.7, 4.4);
  k.ring(key, brass, 0, -6, 90, 13.4, 4);
  k.ball(key, scarlet, 0, 1, 93, 8, 8, 4.9, 'porcelain');
  k.box(key, gold, 0, -8, 6, 7, 12, 15, 1.87, 'brass');
  return fuse(key);
}

function quilt() {
  const tile = document.createElement('canvas');
  tile.width = 1024;
  tile.height = 768;
  const c = tile.getContext('2d')!;
  const colors = ['#29334c', '#a92349', '#db5838', '#2a675f', '#6f3148', '#326281', '#b37c30'];
  for (let y = 0; y < 6; y++)
    for (let x = 0; x < 8; x++) {
      c.save();
      c.translate(x * 128 + 64, y * 128 + 64);
      c.rotate(((x + y) * PI) / 2);
      c.fillStyle = colors[(x * 3 + y * 4) % 7]!;
      c.fillRect(-65, -65, 130, 130);
      c.fillStyle = colors[(x * 2 + y * 3) % 7]!;
      c.beginPath();
      c.moveTo(-65, -65);
      c.lineTo(65, 65);
      c.lineTo(-65, 65);
      c.fill();
      c.strokeStyle = '#ffda88';
      c.lineWidth = 2.6;
      c.setLineDash([7, 7]);
      c.strokeRect(-58, -58, 116, 116);
      c.fillStyle = y % 2 ? '#ffc970' : '#ffe2a7';
      for (let j = 0; j < 6; j++) {
        c.rotate(PI / 3);
        c.beginPath();
        c.ellipse(0, 19, 6, 15, 0, 0, PI * 2);
        c.fill();
      }
      c.restore();
    }
  c.strokeStyle = '#edb348';
  c.lineWidth = 21;
  c.strokeRect(5, 5, 1014, 758);
  c.strokeStyle = '#ffecbf';
  c.lineWidth = 3;
  c.setLineDash([9, 6]);
  c.strokeRect(8, 8, 1008, 752);
  const print = new CanvasTexture(tile);
  print.anisotropy = 4;
  return print;
}

/** Shape the cloth over the upper casting, spool and handle. As the
 * corners fall they curl under the rim rather than passing through it. */
export class Quilt {
  readonly mesh: Mesh;
  constructor(lens: Lens, parent: Group) {
    const geo = finish(new PlaneGeometry(1, 1, 70, 50), 0xfff4df, 'velvet');
    const cloth = (this.mesh = new Mesh(geo, lens.light.print(quilt())));
    cloth.frustumCulled = false;
    parent.add(cloth);
  }
  drape(t: number) {
    this.mesh.visible = t >= 0;
    if (t < 0) return;
    const geo = this.mesh.geometry;
    const pos = geo.getAttribute('position'),
      uv = geo.getAttribute('uv');
    const swing = hop(t, 0, 127);
    for (let i = 0; i < pos.count; i++) {
      const u = uv.getX(i),
        v = 1 - uv.getY(i);
      const x = (u - 0.5) * 399,
        z = (v - 0.5) * 264;
      const f = beat(t, 31 + v * 24 + u * 6, 94);
      const sag = Math.max(0, Math.abs(x) - 162, Math.abs(z) - 57);
      const tuck = beat(t, 119 + 23 * Math.abs(2 * u - 1), 38);
      const rise = 42 * Math.exp(-((x - 54) ** 2 + z * z) / 1660);
      const y = 434 + rise - 2.43 * sag + 2.38 * sin(x * 0.14) + 5 * sin(0.026 * x) * sin(z * 0.076) + 0.078 * Math.min(x, 0);
      const ripple = sin(0.042 * x + v * 7 + t * 0.066);
      const fall = lerp(512 - z * 0.48 + 19 * ripple + 56 * swing, y, f);
      const a = beat(Math.abs(z), 51, 84) * tuck;
      const wheel = beat(x, 88, 44);
      const edge = 59 + 15 * wheel;
      const fold = Math.max(0, Math.abs(z) - edge);
      pos.setXYZ(
        i,
        92 + x - 405 * (1 - beat(t, 0, 76)) - 0.44 * Math.max(0, Math.abs(x) - 162) * Math.sign(x) * f,
        fall - 5 * a,
        32 + z - Math.sign(z) * (0.71 * fold * f + 11 * a) + 6 * ripple * f,
      );
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  }
}

export function finaleSign(lens: Lens, parent: Group) {
  const k = lens.tools;
  const g = joint(parent);
  const frame = joint(g);
  k.box(frame, mahogany, 0, 0, 0, 382, 95, 18, 18, 'wood');
  k.box(frame, gold, 0, 0, 8, 379, 89, 12, 15, 'brass');
  k.box(frame, teal, 0, 0, 17, 369, 79, 11, 17, 'velvet');
  for (const d of sides) {
    scroll(k, frame, 88 * d, 42, 6, 66 * d, 32, 4.2);
    scroll(k, frame, d * 109, -41, 2, 51 * d, -21, 3.6);
    trim(k, frame, d * 158, 0, 28, 14, 'star');
    k.cord(
      frame,
      brass,
      [
        [d * 137, 40, 0],
        [d * 137, 105, 0],
        [d * 137, 900, 0],
      ],
      3.1,
      'brass',
    );
  }
  trim(k, frame, 0, 48, 11, 16);
  fuse(frame);
  const canvas = document.createElement('canvas');
  canvas.width = 1240;
  canvas.height = 290;
  const ctx = canvas.getContext('2d')!;
  ctx.font = '241px Limelight, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff0c9';
  ctx.fillText('The End', 620, 157, 1200);
  const art = new Mesh(finish(new PlaneGeometry(281, 65), ivory, 'glow'), lens.light.print(new CanvasTexture(canvas)));
  g.add(art);
  art.position.z = 24;
  art.layers.set(1);
  return g;
}
