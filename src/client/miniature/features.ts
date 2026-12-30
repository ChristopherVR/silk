import { Group, Mesh, PlaneGeometry, type Object3D } from 'three';
import { TAU } from '../../sim/math.ts';
import { sat } from '../stage/plan.ts';
import { type Tools, type Point, type Finish, joint, v, ink, ivory, gold, brass, sides, sin, cos, PI, fuse } from './form.ts';

/** The pupil rides the curved eyeball. Hinging the brow separately keeps
 * the direction of a glance readable even in a very small reaction shot. */
export class Eye {
  readonly root: Group;
  readonly white: Group;
  readonly eye: Mesh;
  readonly brow: Group;
  readonly shut: Group;
  readonly h: number;
  readonly w: number;

  constructor(
    k: Tools,
    parent: Object3D,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    side: number,
    lashes = false,
    tint = 0x532227,
    brow = ink,
  ) {
    const root = (this.root = joint(parent, x, y, z));
    const g = (this.white = joint(root));
    this.h = h;
    this.w = w;
    const lip = joint(g);
    k.ball(lip, tint, 0, -1.1, -2.4, w * 1.13, h * 1.13, w * 0.53, 'velvet', 32);
    k.ball(lip, 0x21111c, 0, 0.4, -0.94, w * 1.07, h * 1.07, w * 0.56, 'ink', 36);
    const eye = (this.eye = k.ball(g, 0x000000, 0, 0, 1.16, w, h, w * 0.56, 'eye', 44));
    const pos = eye.geometry.getAttribute('position');
    const uv = eye.geometry.getAttribute('uv');
    for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / w, pos.getY(i) / h);
    if (lashes) {
      for (let i = 0; i < 3; i++) {
        const a = 0.26 + i * 0.29;
        const start = w * cos(a) * side,
          base = h * sin(a);
        k.cord(
          lip,
          ink,
          [
            [start * 0.87, base * 0.87, 2],
            [start + side * w * 0.22, base + w * 0.05, 1],
            [start + side * w * 0.33, base + w * 0.42, 2],
          ],
          [w * 0.09, w * 0.075, 0.022],
          'ink',
        );
      }
    }
    fuse(lip);
    const lid = (this.shut = joint(root, 0, -1, 1));
    k.cord(
      lid,
      0x2c171c,
      [
        [-w, 1, 1],
        [0, -h * 0.24, w * 0.32],
        [w, 1, 1],
      ],
      [0.4, w * 0.085, w * 0.091, w * 0.084, 0.39],
      'ink',
    );
    const b = (this.brow = joint(root, 0, h + 6, 0));
    k.cord(
      b,
      brow,
      [
        [-side * w * 1.13, -h * 0.18, -0.7],
        [-side * w * 0.48, 1, 1],
        [side * w * 0.32, h * 0.16, 0.3],
        [side * w * 1.1, -0.11 * h, -3.1],
      ],
      [0.36, w * 0.145, w * 0.148, w * 0.111, 0.16],
      'hair',
      22,
      10,
    );
  }

  pose(x: number, y: number, open: number, angle: number, up: number) {
    const w = this.w,
      h = this.h;
    this.white.visible = open > 0.24;
    this.shut.visible = !this.white.visible;
    this.white.scale.y = Math.max(0.048, open);
    this.white.position.y = (open - 1) * h * 0.38;
    const dye = this.eye.geometry.getAttribute('dye');
    const u = 0.47 * x,
      t = 0.37 * y;
    if (Math.abs(dye.getX(0) - u) + Math.abs(dye.getY(0) - t) > 0.001) {
      for (let i = 0; i < dye.count; i++) dye.setXY(i, u, t);
      dye.needsUpdate = true;
    }
    this.brow.position.y = h * (1.05 * open - 0.26 + up);
    this.brow.position.z = w * (0.54 - 0.4 * sat(up));
    this.brow.rotation.z = angle;
  }
}

/** Layered, curved oral surfaces. Changing vowels exposes the inside of
 * the cheeks, upper teeth and a tongue that lifts off the lower lip. */
export class Mouth {
  readonly root: Group;
  private readonly layers: Mesh[] = [];
  private readonly arc: number;
  private readonly width: number;
  private readonly height: number;
  surface?: (x: number, y: number) => number;
  private last = '';
  constructor(k: Tools, parent: Group, x: number, y: number, z: number, w: number, h: number, arc = 0, lip = 0x541320) {
    this.root = joint(parent, x, y, z);
    this.width = w;
    this.height = h;
    this.arc = arc;
    for (const colour of [lip, 0x340e1a, 0xeb5251, 0xffeed1]) {
      const geo = new PlaneGeometry(1, 1, 22, 5);
      const p = k.put(this.root, geo, colour, colour === 0x340e1a ? 'ink' : 'skin', 0, 0, 0);
      p.frustumCulled = false;
      this.layers.push(p);
    }
    this.pose(0, 0.22);
  }

  pose(gap: number, smile = 0.22, round = 0, teeth = 0.4, slant = 0) {
    const key = [gap, smile, round, teeth, slant].map((a) => Math.round(a * 100)).join('_');
    if (key === this.last) return;
    this.last = key;
    const w = this.width,
      h = this.height;
    const half = w * (0.5 - 0.25 * round) * (0.69 + 0.31 * Math.min(1, gap * 2 + Math.abs(smile)));
    this.layers.forEach((mesh, j) => {
      mesh.visible = !j || (gap > 0.055 && (j !== 3 || teeth > 0) && (j !== 2 || gap > 0.32));
      if (!mesh.visible) return;
      const geo = mesh.geometry;
      const p = geo.getAttribute('position');
      const uv = geo.getAttribute('uv');
      for (let i = 0; i < p.count; i++) {
        const u = uv.getX(i) * 2 - 1,
          s = uv.getY(i);
        const side = j === 2 ? u * 0.75 : u;
        const bulge = Math.sqrt(Math.max(0, 1 - side * side));
        const x = side * (half + (!j ? w * 0.026 : 0));
        const line = h * (smile * (side * side - 0.36) + 0.27 * slant * side);
        const high = line + h * 0.33 * gap * bulge;
        const low = line - h * 0.66 * gap * bulge;
        let a = high,
          b = low;
        if (j === 0) {
          a += h * (0.036 + 0.039 * bulge);
          b -= h * (0.036 + 0.039 * bulge);
        } else if (j === 2) {
          a = low + (high - low) * (0.35 * (1 - u * u) + 0.029);
          b = low + (high - low) * 0.018;
        } else if (j === 3) {
          a = high;
          b = a - (high - low) * Math.min(0.88, teeth * (0.5 / (gap + 0.09)));
        }
        const y = b + (a - b) * s;
        const contact = this.surface ? this.surface(x, y) : -this.arc * (x * x + y * y);
        const z = contact + 0.18 * j + 0.16 * bulge;
        p.setXYZ(i, x, y, z);
      }
      p.needsUpdate = true;
      geo.computeVertexNormals();
    });
  }
}

export function blink(t: number, ...starts: number[]) {
  let a = 1;
  for (const start of starts) a = Math.min(a, sat((Math.abs(t - start) - 2) / 4));
  return a;
}

/** An articulated rubber hose. Each end disappears into its sleeve or
 * glove, and the centre keeps its round section when the elbow bends. */
export class Hose {
  readonly body: Mesh;
  private readonly width: number;
  private readonly taper: number;
  constructor(k: Tools, base: Group, width: number, color = 0x392139, style: Finish = 'silk', taper = 1) {
    this.width = width;
    this.taper = taper;
    this.body = k.put(base, new PlaneGeometry(1, 1, 12, 14), color, style, 0, 0, 0);
    this.body.frustumCulled = false;
  }
  set(a: Point, b: Point, c: Point) {
    const geo = this.body.geometry;
    const p = geo.getAttribute('position');
    const dir = v(),
      across = v(0, 0, 1),
      up = v(),
      centre = v(),
      u = v();
    let k = 0;
    for (let i = 0; i <= 14; i++) {
      const t = i / 14,
        s = 1 - t;
      for (let l = 0; l < 3; l++) {
        centre.setComponent(l, s * s * a[l]! + 2 * s * t * b[l]! + t * t * c[l]!);
        dir.setComponent(l, s * (b[l]! - a[l]!) + t * (c[l]! - b[l]!));
      }
      dir.normalize();
      if (!i && Math.abs(dir.z) > 0.9) across.set(0, 1, 0);
      up.crossVectors(across, dir).normalize();
      across.crossVectors(dir, up).normalize();
      const r = this.width * (s + this.taper * t);
      for (let j = 0; j <= 12; j++) {
        const angle = (j / 12) * TAU;
        u.copy(across).multiplyScalar(cos(angle)).addScaledVector(up, sin(angle));
        p.setXYZ(k, centre.x + r * u.x, centre.y + r * u.y, centre.z + r * u.z);
        geo.getAttribute('normal').setXYZ(k++, u.x, u.y, u.z);
      }
    }
    p.needsUpdate = geo.getAttribute('normal').needsUpdate = true;
  }
}

export type HandPose = 'fist' | 'open' | 'point' | 'relax' | 'grip' | 'sew';

/** On the bench the camera is only a few stitches from her fingers.
 * Let the knuckle and pad meet at the bend, with the nail on the back. */
function finger(k: Tools, base: Group, tip: Group, length: number, i: number, colour: number, band: boolean) {
  const r = i === 3 ? 3.12 : 3.73;
  k.lathe(
    base,
    colour,
    0,
    0,
    0,
    [
      [0, -5],
      [r * 0.85, -4],
      [r * 1.12, -1],
      [r * 1.08, 2],
      [r * 0.97, length * 0.67],
      [r, length * 0.94],
      [r * 0.95, length + 1],
      [r * 0.75, length + 2.2],
      [0, length + 3],
    ],
    'skin',
    20,
  );
  if (band) {
    k.disc(base, brass, 0, 7, 0, r * 1.12, 2.8, 'brass');
    for (const h of [5.6, 8.4]) k.ring(base, gold, 0, h, 0, r * 1.11, 0.39).rotation.x = PI / 2;
    k.ball(base, 0x246769, 0, 7, -r * 1.04, 1.45, 1.35, 1.29, 'porcelain');
  }
  fuse(base);
  base.add(tip);
  k.lathe(
    tip,
    colour,
    0,
    0,
    0,
    [
      [0, -3],
      [r * 0.71, -2],
      [r * 0.96, -0.2],
      [r * 0.98, 1.6],
      [r * 0.86, length * 0.89],
      [r * 0.7, length + 1],
      [r * 0.41, length + 1.83],
      [0, length + 2.17],
    ],
    'skin',
    20,
  );
  const nail = joint(tip, 0, length * 0.65, -r * 0.83);
  nail.rotation.x = 0.112;
  k.ball(nail, 0xe39176, 0, -0.12, 0, r * 0.68, length * 0.36, 0.52, 'skin', 18);
  k.ball(nail, 0xffb699, 0, 0, -0.09, r * 0.642, length * 0.331, 0.59, 'skin', 20);
  k.ball(nail, 0xffe2c5, 0.86, length * 0.115, -0.53, 0.42, 0.72, 0.14, 'skin', 10);
  fuse(tip);
}

/** Wrist is the pivot at the base of the palm. Four fingers for a human
 * hand, three for a glove, with a separately opposed thumb in either case. */
export class Hand {
  readonly root: Group;
  readonly arm: Hose;
  readonly fingers: Group[] = [];
  readonly tips: Group[] = [];
  readonly thumb: Group;
  readonly palm: Group;
  readonly grip: Group;
  readonly side: number;
  readonly size: number;

  constructor(k: Tools, parent: Group, side: number, size: number, sleeve = 0x392033, skin = false, width = 6.45) {
    this.size = size;
    this.side = side;
    this.arm = new Hose(k, parent, width, sleeve, skin ? 'velvet' : 'silk', skin ? 0.64 : 0.94);
    const root = (this.root = joint(parent));
    root.scale.set(size * side, size, size);
    const palm = (this.palm = joint(root));
    const color = skin ? 0xf9b38a : ivory;
    const style = skin ? 'skin' : 'cotton';
    const cuff = joint(palm);
    k.ball(cuff, skin ? sleeve : 0xffd7a4, 0, -1.5, 0, skin ? 13.4 : 7.5, skin ? 10.5 : 5.1, skin ? 12 : 7, skin ? 'velvet' : 'silk');
    k.ball(cuff, skin ? 0xf4d5a8 : 0xf1c088, 0, 1, 0, 14, 6.2, 11, 'silk');
    k.ball(cuff, ivory, 0, 3, 0, 14.6, 5.1, 11.9, 'cotton');
    k.ring(cuff, skin ? 0xe7ae6a : 0xd89056, 0, 1, 0, 13, 0.8, 'silk').rotation.x = PI / 2;
    if (skin) {
      for (let i = 0; i < 12; i++)
        k.ball(cuff, 0xffe9c6, 12.5 * cos((TAU * i) / 12), 4, 10.7 * sin((TAU * i) / 12), 3.2, 3.1, 2.8, 'cotton');
    }
    k.ball(cuff, color, 0, 16, 0, 15.2, skin ? 14.9 : 15.9, skin ? 9.2 : 10.8, style, skin ? 32 : 20);
    fuse(cuff);
    const count = skin ? 4 : 3;
    for (let i = 0; i < count; i++) {
      const u = (i / (count - 1)) * 2 - 1;
      const digit = joint(palm, u * 9.8, 23.1 - 2.3 * u * u, 0);
      this.fingers.push(digit);
      const length = 10.8 - 1.7 * u * u - 1.4 * u;
      const tip = joint(digit, 0, length, 0);
      if (skin) {
        finger(k, digit, tip, length, i, color, i === 2 && side === 1);
      } else {
        const r = 5.46;
        k.ball(digit, color, 0, length * 0.47, 0, r, length * 0.69 + 2, r * 0.97, style, 14);
        k.ball(tip, color, 0, length * 0.45, 0, r * 0.95, length * 0.5 + r * 0.85, r * 0.96, style, 14);
      }
      this.tips.push(tip);
    }
    const thumb = (this.thumb = joint(palm, -10, 13, 6));
    k.ball(thumb, color, 0, 5, 0, 7, 12, 6.8, style);
    k.ball(thumb, color, 1.9, 13, 0, 6.2, 9.5, 6.1, style).rotation.z = -0.34;
    fuse(thumb);
    this.grip = joint(palm, 0, 17, 10.8);
  }

  pose(shoulder: Point, elbow: Point, wrist: Point, angle: number, yaw: number, tilt: number, pose: HandPose, curl = 0) {
    this.arm.set(shoulder, elbow, wrist);
    this.root.position.set(...wrist);
    this.root.rotation.set(tilt, yaw, angle, 'ZXY');
    const index = pose === 'point';
    const grasp = pose === 'grip' || pose === 'fist';
    this.fingers.forEach((d, i) => {
      const u = (i / (this.fingers.length - 1)) * 2 - 1;
      if (pose === 'sew') {
        // Shorter digits curl further to press the cloth next to the index.
        d.rotation.set(0.07 + 0.064 * u * u + 0.05 * u, 0, -0.156 * u);
        this.tips[i]!.rotation.x = 0.113 + 0.077 * u * u + 0.056 * u;
        return;
      }
      const f = grasp || (index && i > 0) ? 1 : pose === 'relax' ? 0.31 + 0.09 * u : curl;
      d.rotation.set(0.12 + f * 1.08, 0, -u * (1 - f) * (index ? 0.064 : 0.28));
      this.tips[i]!.rotation.x = 0.09 + f * (pose === 'grip' ? 1.12 : 1.91);
    });
    this.thumb.position.set(-10, 13, 6);
    if (pose === 'sew') {
      this.thumb.position.set(-9, 11, 2.3);
      this.thumb.rotation.set(0.02, 0, 0.64);
    } else if (pose === 'grip') {
      this.thumb.position.set(-12, 10, 11);
      this.thumb.rotation.set(0.58, -0.48, -1.13);
    } else {
      this.thumb.rotation.set(grasp ? 0.46 : 0.23, 0, grasp ? -1.27 : index ? -0.29 : 0.82 - 0.57 * curl);
    }
  }
}

export class Feet {
  readonly boots: Group[] = [];
  readonly legs: Hose[] = [];
  constructor(k: Tools, parent: Group, size: number, color = 0x562332, leg = 0x322136, heel = gold) {
    for (const sign of sides) {
      const g = joint(parent);
      this.legs.push(new Hose(k, parent, 7.4 * size, leg));
      g.scale.setScalar(size);
      this.boots.push(g);
      const shoe = joint(g);
      k.ball(shoe, 0x261322, 0, 4, 6, 23, 5, 36, 'leather');
      k.ball(shoe, heel, 0, 6.4, 6, 23.6, 4.6, 36.3, 'brass');
      k.ball(shoe, color, 0, 13, 12, 22.6, 12, 30.7, 'leather');
      k.ball(shoe, color, 0, 19, -5, 17, 18, 18, 'leather');
      k.ball(shoe, 0xb96237, 0, 30, -6, 19, 5.5, 18, 'leather');
      k.ball(shoe, heel, 0, 33, -6, 18, 3.2, 17, 'brass');
      k.cord(
        shoe,
        0x361723,
        [
          [-15, 17, 25],
          [-9, 21, 28],
          [0, 22, 29],
          [9, 21, 28],
          [15, 17, 25],
        ],
        0.87,
        'leather',
      );
      k.box(shoe, brass, 0, 25, 14, 18, 9, 5, 1.4, 'brass');
      k.box(shoe, heel, 0, 26, 15.6, 15, 7.5, 3.5, 1.3, 'brass');
      k.box(shoe, color, 0, 26, 17.2, 9, 3.9, 3, 1.1, 'leather');
      k.ball(shoe, heel, 15 * sign, 20, 3, 2.8, 2.8, 2.9, 'brass');
      fuse(shoe);
    }
  }
  place(i: number, hip: Point, foot: Point, bend: number, yaw: number, tip = 0) {
    const shoe = this.boots[i]!;
    const h = shoe.scale.y;
    shoe.position.set(...foot);
    shoe.rotation.set(tip, yaw, 0, 'YXZ');
    this.legs[i]!.set(
      hip,
      [(foot[0] + hip[0]) / 2, (foot[1] + hip[1]) / 2 + 10, hip[2] + bend],
      [foot[0], foot[1] + 24 * h, foot[2] - 3 * h],
    );
  }
}
