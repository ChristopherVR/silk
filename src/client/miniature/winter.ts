import { BufferAttribute, BufferGeometry, CanvasTexture, Group, Mesh, PlaneGeometry, Points, ShaderMaterial } from 'three';
import { type Tools, finish, joint, fuse, carve, sin, cos, PI, sides, gold, brass } from './form.ts';
import { drape, trim, oak, mahogany, teal } from './tailoring.ts';
import type { Lens } from './lens.ts';
import { gleam } from './air.ts';

const frost = 0xe8eafe;

/** A painted sky beyond the evergreen trees. The falling snow and
 * foreground branches travel at different speeds when the door opens. */
function sky(lens: Lens, parent: Group) {
  const canvas = document.createElement('canvas');
  canvas.width = 1536;
  canvas.height = 768;
  const g = canvas.getContext('2d')!;
  const gradient = g.createLinearGradient(0, 0, 0, 563);
  gradient.addColorStop(0, '#355689');
  gradient.addColorStop(0.36, '#6fa4cb');
  gradient.addColorStop(0.64, '#bedbef');
  gradient.addColorStop(0.8, '#fff0ba');
  gradient.addColorStop(0.94, '#f5ab8d');
  g.fillStyle = gradient;
  g.fillRect(0, 0, 1536, 768);
  const sun = g.createRadialGradient(725, 399, 29, 725, 399, 232);
  for (const [i, s] of ['#fff5c9', '#ffedacbc', '#ffc27800'].entries()) sun.addColorStop(i * 0.5, s);
  g.fillStyle = sun;
  g.fillRect(0, 0, 1536, 768);
  for (let i = 0; i < 4; i++) {
    g.fillStyle = ['#b7a2bb', '#8995b7', '#bfcae0', '#dde6f6'][i]!;
    g.beginPath();
    g.moveTo(0, 768);
    for (let j = 0; j <= 100; j++) g.lineTo(j * 15.36, 445 + 35 * i + sin(i * 2 + j * 0.19) * 42 + cos(j * 0.31 - i) * 22);
    g.lineTo(1536, 768);
    g.fill();
  }
  for (let i = 0; i < 92; i++) {
    const x = i * 17,
      y = 556 + 32 * cos(i * 0.11) + 29 * sin(i * 47.52);
    const h = 44 + 67 * (0.5 + 0.5 * sin(53 * i));
    g.save();
    g.translate(x, y);
    g.scale(h, h);
    g.fillStyle = ['#8596b9', '#8eabc1', '#a1b6cd'][i % 3]!;
    for (let j = 0; j < 3; j++) {
      g.beginPath();
      g.moveTo(0, -1 + 0.241 * j);
      g.lineTo(0.14 + 0.056 * j, -0.55 + 0.246 * j);
      g.lineTo(-0.14 - 0.056 * j, -0.55 + 0.246 * j);
      g.fill();
    }
    g.restore();
  }
  const map = new CanvasTexture(canvas);
  const mat = lens.light.print(map);
  const piece = new Mesh(finish(new PlaneGeometry(4430, 2215), 0xffffff, 'glow'), mat);
  piece.position.set(0, 469, -1650);
  piece.layers.set(1);
  parent.add(piece);
}

export class Weather {
  private readonly tick = { value: 0 };
  private readonly thaw = { value: 0 };
  private readonly caps: Group;
  private readonly orchard: Group;
  constructor(lens: Lens, parent: Group) {
    const k = lens.tools;
    const woods = joint(parent);
    const snow = (this.caps = joint(parent));
    const orchard = (this.orchard = joint(parent));
    sky(lens, woods);
    k.box(snow, 0xd8ddeb, 0, -28, -1030, 4028, 55, 1125, 9, 'glow');
    k.box(orchard, 0x96bc61, 0, -28, -1030, 4028, 55, 1125, 9, 'glow');
    for (let i = -5; i <= 5; i++) {
      const tree = joint(woods, 256 * i + (i % 2) * 25, -11, -1080 + 196 * sin(i * 24));
      const cap = joint(snow, ...tree.position.toArray());
      cap.scale.copy(tree.scale.setScalar(0.85 + 0.21 * sin(i * 41)));
      k.disc(tree, mahogany, 0, 157, 0, 25, 333, 'wood', 9);
      for (let j = 0; j < 4; j++) {
        const r = 155 - 26 * j;
        const tier = k.lathe(
          tree,
          [0x23575a, 0x2b6d62, 0x36816d, 0x438971][j]!,
          0,
          100 + j * 86,
          0,
          [
            [2, 0],
            [r * 0.92, 1],
            [r, 7],
            [r * 0.72, 34],
            [r * 0.27, 109],
            [1, 192],
          ],
          'glow',
          32,
        );
        const bank = k.lathe(
          cap,
          frost,
          0,
          122 + j * 86,
          0,
          [
            [5, 0],
            [r * 0.82, 0],
            [r * 0.9, 8],
            [r * 0.86, 15],
            [r * 0.69, 31],
            [r * 0.31, 100],
            [2, 181],
          ],
          'glow',
          32,
        );
        // Uneven scallops under the boughs, visible through the opened door.
        for (const part of [tier, bank])
          carve(part, (p, u) => {
            const angle = PI * u * 2;
            const branch = 0.27 * sin(6 * angle + i + j) + 0.73 * sin(9 * angle - i);
            p.y += Math.min(1, Math.hypot(p.x, p.z) / r) * branch * 17;
            p.multiplyScalar(1 + 0.04 * branch);
          });
      }
      if (Math.abs(i) > 3) continue;
      const shrub = joint(orchard, i * 217, 0, -738 + 79 * sin(11 * i));
      for (let j = 0; j < 5; j++) {
        const x = 45 * (j - 2),
          y = 60 + 47 * sin(i + j);
        k.ball(shrub, j % 2 ? 0x7dac56 : 0x548e53, x, y * 0.43, 0, 74, y * 0.73, 62, 'glow', 10);
        for (let o = 0; o < 4; o++)
          k.ball(
            shrub,
            o % 2 ? 0xffcb54 : 0xffe1bb,
            x + 26 * sin(i + j * 73 + o),
            0.85 * y - 16 * o,
            45 + 12 * sin(i + o),
            7,
            9,
            6,
            'glow',
            6,
          );
      }
      if (i % 2 === 0) continue;
      for (const d of sides) {
        k.pin(shrub, mahogany, [0, 0, 0], [d * 42, 226, 0], 13, 'wood', 4);
        for (let j = 0; j < 6; j++) {
          const x = d * (23 + 57 * cos(j)),
            y = 232 + 66 * sin(j) + 26 * sin(4 * i + j);
          k.ball(shrub, j % 2 ? 0xee9293 : 0xffbfac, x, y, 0, 66, 49, 58, 'glow', 10);
          for (let o = 0; o < 3; o++)
            k.ball(shrub, 0xffdec0, x + o * 28 - 28, y + 14 * cos(i + o * 3 + j), 48, 14, 10, 12, 'glow', 7);
        }
      }
    }
    for (const g of [woods, snow, orchard]) fuse(g).traverse((o) => o.layers.set(1));
    const geo = new BufferGeometry();
    const p = new Float32Array(3 * 435);
    for (let i = 0; i < p.length; i += 3) {
      p[i] = 1031 * cos(i * 1.1926);
      p[i + 1] = 329 + 328 * sin(i * 0.627);
      p[i + 2] = -809 + 284 * sin(i * 1.763);
    }
    geo.setAttribute('position', new BufferAttribute(p, 3));
    const mat = new ShaderMaterial({
      uniforms: { tick: this.tick, thaw: this.thaw },
      transparent: true,
      depthWrite: false,
      vertexShader: `
        uniform float tick;
        varying float bright;
        void main(){
          vec3 p=position;
          p.x+=45.*sin(.02*tick+p.z)+32.*cos(p.x+tick*.012);
          p.y=mod(p.y-tick*(.77+.26*sin(p.x)),680.)-17.;
          vec4 view=modelViewMatrix*vec4(p,1.);
          gl_Position=projectionMatrix*view;
          bright=.76+.19*sin(p.z);
          gl_PointSize=clamp(3350.*bright/(-view.z),1.3,9.);
        }`,
      fragmentShader: `
        varying float bright;
        uniform float thaw;
        void main() {
          float a=1.-smoothstep(.12,.51,length(gl_PointCoord-.5));
          gl_FragColor=vec4(1.,1.,1.,a*bright*(1.-thaw));
        }`,
    });
    const flakes = new Points(geo, mat);
    flakes.layers.set(1);
    parent.add(flakes);
  }
  blow(t: number, thaw = 0) {
    this.tick.value = t;
    this.thaw.value = thaw;
    this.caps.visible = thaw < 0.5;
    this.orchard.visible = !this.caps.visible;
  }
}

export function workshopWall(k: Tools, parent: Group) {
  // Both the window and the door are openings in a wall, with the
  // landscape visible at depth through the mullions.
  const wall = joint(parent, 0, 0, -498);
  const slab = (l: number, b: number, r: number, t: number) => {
    k.box(wall, 0x20535b, (l + r) / 2, (b + t) / 2, 0, r - l + 2, t - b + 1, 30, 1, 'velvet');
    for (let i = l + 24; i < r - 5; i += 72) {
      k.box(wall, 0x296069, i, (b + t) / 2, 16, 17, t - b, 1, 0.44, 'silk');
      for (let y = b + 252; y < t; y += 153) {
        k.star(wall, 0x568175, i, y, 18, 9, 'silk');
      }
    }
  };
  slab(-1514, 0, -539, 1390);
  slab(-539, 0, -93, 189);
  slab(-539, 664, -93, 1390);
  slab(-93, 0, 208, 1390);
  slab(208, 662, 601, 1390);
  slab(601, 0, 1552, 1390);
  const w = joint(wall, -316, 184, 24);
  for (const y of [0, 155, 311, 481]) {
    const thick = y === 0 || y === 481;
    k.box(w, oak, 0, y, 0, thick ? 493 : 454, thick ? 29 : 11, thick ? 76 : 14, 4);
    k.box(w, gold, 0, y + 4, thick ? 37 : 7, thick ? 487 : 454, 2.8, 4, 1.3, 'brass');
  }
  for (const i of [-2, -1, 0, 1, 2]) {
    const thick = Math.abs(i) === 2;
    k.box(w, oak, i * 112, 236, 2, thick ? 34 : 12, 470, thick ? 35 : 16, 3);
    k.box(w, brass, i * 112 + 3, 236, thick ? 19 : 10, 2.75, 470, 2.6, 1.2, 'brass');
  }
  for (const d of sides) drape(k, w, 223 * d, -119, 27, 152, 646, 0x972446);
  k.box(w, mahogany, 0, 521, 28, 638, 24, 49, 5);
  k.box(w, gold, 0, 527, 47, 651, 5, 9, 1.86, 'brass');
  for (const d of sides) {
    const x = 404 + 202 * d;
    k.box(wall, mahogany, x, 332, 41, 49, 693, 77, 8);
    k.box(wall, oak, x, 331, 81, 36, 633, 13, 4);
    k.box(wall, brass, x, 338, 89, 6, 664, 6, 2, 'brass');
    k.box(wall, brass, x, 41, 60, 70, 81, 93, 6, 'brass');
    trim(k, wall, x, 629, 94, 21);
  }
  k.box(wall, mahogany, 405, 683, 35, 507, 49, 121, 9);
  k.box(wall, brass, 405, 702, 46, 540, 9, 122, 3, 'brass');
  for (const [x0, x1] of [
    [-1465, 177],
    [632, 1487],
  ] as const) {
    for (let i = x0; i < x1; i += 63) {
      k.box(wall, 0x753729, i + 31, 78, 25, 61, 156, 25, 2.4);
    }
    for (const y of [12, 155]) k.box(wall, oak, (x0 + x1) / 2, y, 43, x1 - x0, 25, 47, 4);
  }
  fuse(wall);
  const hinge = joint(parent, 606, 0, -483);
  const door = joint(hinge, -202);
  k.box(door, mahogany, 0, 327, 0, 405, 661, 37, 5);
  for (const d of sides) {
    for (const [y, h] of [
      [173, 211],
      [461, 264],
    ] as const) {
      k.box(door, oak, d * 88, y, 20, 158, h, 14, 6);
      k.box(door, brass, d * 88, y, 27, 144, h - 14, 6, 3, 'brass');
      k.box(door, mahogany, d * 88, y, 32, 138, h - 20, 8, 4);
    }
    k.box(door, gold, 184 * d, 326, 22, 4.5, 632, 5, 1.65, 'brass');
  }
  k.box(door, 0x49202a, 0, 300, 44, 369, 62, 24, 9);
  k.box(door, brass, -148, 281, 61, 71, 121, 28, 10, 'brass');
  k.disc(door, gold, -148, 309, 81, 18, 44).rotation.x = PI / 2;
  k.ball(door, brass, -148, 309, 99, 26, 26, 17, 'brass');
  k.ball(door, teal, -148, 309, 114, 16, 16, 8, 'porcelain');
  k.ball(door, 0x230e22, -148, 258, 76, 10, 10, 2, 'ink');
  k.disc(door, 0x240d22, -148, 244, 75, 10, 24, 'ink', 5);
  const crest = joint(door, 0, 461, 31);
  k.ring(crest, gold, 0, 0, 7, 81, 5.1);
  k.disc(crest, teal, 0, 0, 9, 76, 14, 'porcelain').rotation.x = PI / 2;
  trim(k, crest, 0, 0, 17, 62, 'star');
  for (const d of sides) trim(k, door, d * 85, 178, 37, 29);
  fuse(door);
  gleam(parent, -345, 538, -463, 492, 0xffe3b8, 0.26);
  return hinge;
}
