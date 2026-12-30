import { Group, Mesh, PlaneGeometry, Shape, type Object3D } from 'three';
import { TAU } from '../../sim/math.ts';
import { Eye, Mouth } from './features.ts';
import { type Tools, joint, fuse, gold, brass, sin, cos, PI, sides, carve } from './form.ts';
import { reel, scroll, trim, night, mahogany, teal } from './tailoring.ts';

const enamel = 0x1a1e32,
  nickel = 0xdfddc8,
  gilt = 0xffc15a;

/** The workshop sewing machine. Its wheel, needle, reel and fabric all
 * follow the same shaft. The stamped face articulates with the arm. */
export class Machine {
  readonly root: Group;
  readonly arm: Group;
  readonly cloth: Group;
  private readonly shaft: Group;
  private readonly bobbin: Group;
  private readonly wheel: Group;
  private readonly eyes: Eye[];
  private readonly mouth: Mouth;
  private readonly hem: Group[] = [];
  private readonly fabric: Mesh;
  private lastFeed = -1;
  private readonly feed: Group;
  constructor(k: Tools, parent: Object3D, combat = false) {
    const root = (this.root = joint(parent));
    const plinth = joint(root);
    k.box(plinth, mahogany, 0, 8, 0, 294, 18, 114, 8);
    k.box(plinth, brass, 0, 15, 0, 293, 4, 112, 2, 'brass');
    k.box(plinth, enamel, 0, 19, 0, 290, 9, 110, 4, 'porcelain');
    k.box(plinth, brass, 0, 23, 0, 274, 1.6, 97, 0.8, 'brass');
    k.box(plinth, night, 0, 23.9, 0, 269, 1.3, 92, 0.5, 'porcelain');
    k.disc(plinth, nickel, -89, 24.4, 0, 29, 1.2, 'steel');
    k.disc(plinth, 0x150e13, -89, 25, 0, 3.5, 0.2, 'ink');
    for (const side of sides) {
      k.ball(plinth, brass, side * 95, 9, 56, 21, 7, 3, 'brass');
      k.ball(plinth, teal, side * 95, 9, 59, 6.1, 4.6, 1.9, 'porcelain');
      for (const d of sides) {
        k.ball(plinth, gold, side * 95 + d * 14, 9, 58.6, 1.83, 1.83, 1.15, 'brass');
        k.ring(plinth, brass, side * 128, 24.8, 40 * d, 4.2, 0.9).rotation.x = PI / 2;
      }
    }
    for (let i = 0; i < 3; i++) k.disc(plinth, i === 1 ? gold : enamel, 78, 27 + i * 4, 0, 46 - i * 2, 5, 'brass', 44 - i * 2);
    fuse(plinth);
    const pivot = (this.arm = joint(root, 78, 33, 0));
    const housing = joint(pivot, -78, -33, 0);
    const a = joint(housing);
    const outline = new Shape();
    outline.moveTo(47, 38);
    outline.bezierCurveTo(71, 88, 41, 101, -3, 101);
    outline.bezierCurveTo(-43, 101, -52, 106, -65, 96);
    outline.bezierCurveTo(-73, 84, -86, 79, -99, 83);
    outline.bezierCurveTo(-116, 90, -118, 165, -110, 171);
    outline.bezierCurveTo(-98, 184, -66, 181, -48, 174);
    outline.bezierCurveTo(-3, 162, 57, 193, 90, 178);
    outline.bezierCurveTo(123, 163, 108, 80, 111, 38);
    outline.lineTo(47, 38);
    k.cutout(a, enamel, outline, 0, 0, -21, 42, 8, 'porcelain');
    for (const s of sides) {
      const side = joint(a, 0, 0, s * 29);
      k.cord(
        side,
        gold,
        [
          [-104, 93, 0],
          [-108, 158, 0],
          [-95, 174, 0],
          [-38, 169, 0],
          [0, 169, 0],
          [82, 175, 0],
          [104, 157, 0],
          [104, 44, 0],
        ],
        1.2,
        'brass',
        64,
        7,
      );
      k.cord(
        side,
        gold,
        [
          [-96, 90, 0],
          [-78, 94, 0],
          [-61, 108, 0],
          [-42, 110, 0],
          [-4, 107, 0],
          [41, 102, 0],
          [61, 80, 0],
          [53, 42, 0],
        ],
        1.08,
        'brass',
        53,
        7,
      );
      for (let i = 0; i < 3; i++) scroll(k, side, 96, 55 + i * 27, 0, -20 - 4 * i, 28, 0.98);
      trim(k, side, 79, 151, 0, 18);
      trim(k, side, -81, 149, 0, 13);
      scroll(k, side, -96, 98, 0.25, 29, 40, 1.55);
      scroll(k, side, 75, 112, 0.1, -33, 34, 1.47);
      scroll(k, side, 53, 166, 0.05, -17, -16, 0.97);
      k.ball(side, brass, 76, 53, 0, 9, 7, 1.42, 'brass');
      k.ball(side, teal, 76, 53, 1.2, 6, 4.7, 1.74, 'porcelain');
    }
    for (const [x, y, z, r] of [
      [-91, 181, 0, 13],
      [56, 185, 0, 17],
      [90, 187, 0, 5],
      [-89, 81, 0, 22],
      [-87, 87, -3, 27],
    ] as const) {
      k.disc(a, brass, x, y, z, r, 6);
      k.ring(a, gold, x, y + 2, z, r, 1.4).rotation.x = PI / 2;
    }
    k.disc(a, brass, 55, 206, 0, 2, 50);
    k.ball(a, gold, 55, 231, 0, 4, 3, 4, 'brass');
    k.disc(a, brass, -91, 190, 0, 5, 17);
    k.ball(a, gold, -91, 199, 0, 7, 4, 7, 'brass');
    // Tensioner, reverse lever and needle guides.
    k.disc(a, brass, -105, 130, 34, 10, 17).rotation.x = PI / 2;
    k.disc(a, enamel, -105, 130, 43, 7, 3).rotation.x = PI / 2;
    k.ring(a, gold, -105, 130, 45, 6, 1.4);
    k.disc(a, gold, -105, 130, 46, 3.4, 3).rotation.x = PI / 2;
    k.ball(a, brass, -91, 71, 0, 12, 9, 11, 'brass');
    k.disc(a, brass, -89, 66, 0, 7, 9);
    k.ring(a, gilt, -89, 62, 0, 7, 0.94).rotation.x = PI / 2;
    k.disc(a, brass, 120, 134, 0, 21, 26).rotation.z = PI / 2;
    // The foot straddles the moving needle. Its curved toe lifts clear
    // of the feed dogs to let the star patch underneath.
    k.pin(a, nickel, [-102, 78, -5], [-102, 39, -5], 2.7, 'steel');
    k.cord(
      a,
      brass,
      [
        [-102, 45, -5],
        [-102, 34, -5],
        [-97, 31, -5],
        [-93.5, 31, -5],
      ],
      2.36,
      'brass',
    );
    k.pin(a, brass, [-95, 31, -6], [-83, 31, -6], 1.86);
    for (const d of sides) {
      const x = -89 + d * 5;
      k.cord(
        a,
        gold,
        [
          [x, 31, -7],
          [x, 30, 0],
          [x, 31, 7],
          [x, 34.7, 11],
        ],
        [2.14, 1.93, 1.81, 1.06],
        'brass',
        18,
      );
      k.ball(a, gold, x, 34.7, 11, 1.073, 1.073, 1.073, 'brass');
    }
    k.cord(
      a,
      gilt,
      [
        [51, 209, 10],
        [-65, 202, 10],
        [-91, 199, 7],
        [-110, 173, 22],
        [-114, 132, 38],
        [-108, 124, 38],
        [-92, 86, 22],
        [-89, 62, 4],
      ],
      0.64,
      'silk',
      58,
    );
    fuse(a);
    this.bobbin = reel(k, housing, 0xf6b43f, 55, 188, 0, 0.364, true);
    const wheel = (this.wheel = joint(housing, 139, 134, 0));
    for (const d of sides) {
      k.ring(wheel, gold, d * 5, 0, 0, 51, 4.36).rotation.y = PI / 2;
      k.ring(wheel, brass, d * 5, 0, 0, 43, 2.03).rotation.y = PI / 2;
    }
    k.ring(wheel, mahogany, 0, 0, 0, 49, 6.4, 'leather').rotation.y = PI / 2;
    for (let i = 0; i < 8; i++) {
      const s = joint(wheel);
      s.rotation.x = (i * TAU) / 8;
      k.cord(
        s,
        brass,
        [
          [0, 0, 0],
          [0, 19, 5],
          [0, 33, 3],
          [0, 46, 0],
        ],
        [7, 3.78, 2.23, 4.5],
        'brass',
      );
      k.ball(s, gold, 5, 46, 0, 4, 5, 4, 'brass');
    }
    k.disc(wheel, gold, 0, 0, 0, 14, 21).rotation.z = PI / 2;
    k.disc(wheel, brass, 10, 0, 0, 9, 14).rotation.z = PI / 2;
    k.pin(wheel, gold, [0, 38, 0], [22, 38, 0], 3.2);
    k.ball(wheel, mahogany, 23, 38, 0, 10, 6, 6, 'wood');
    fuse(wheel);
    const needle = (this.shaft = joint(housing, -89, 0, 0));
    k.disc(needle, nickel, 0, 60, 0, 3.8, 36, 'steel');
    k.disc(needle, brass, 0, 44, 0, 5.53, 7);
    k.ring(needle, gold, 0, 46, 0, 5.4, 0.8).rotation.x = PI / 2;
    k.pin(needle, nickel, [0, 43, 0], [0, 25, 0], 1.37, 'steel', 0.77);
    k.pin(needle, nickel, [0, 25, 0], [0, 19, 0], 0.84, 'steel', 0.01);
    k.ball(needle, night, 0, 26, 0.78, 0.43, 1.6, 0.36, 'ink', 12);
    k.cord(
      needle,
      gilt,
      [
        [1, 57, 4],
        [2.7, 41, 4],
        [4, 34, 3],
        [2.25, 27, 1],
        [0.3, 26, 1],
      ],
      0.44,
      'silk',
    );
    fuse(needle);
    const feed = (this.feed = joint(housing, -89, 28, 0));
    k.cord(
      feed,
      gilt,
      [
        [0, 0, 0.5],
        [0.25, 0.37, 1.2],
        [0.1, 0.82, 1.1],
        [0, 1, 1],
      ],
      0.39,
      'silk',
    );
    const face = joint(housing, -7, 139, 30);
    if (combat) face.scale.set(1.25, 1.13, 1.11);
    this.eyes = sides.map((s) => new Eye(k, face, 21 * s, 0.4, 0, 14, 16.8, s, true, 0xad5922, 0xf4ac41));
    this.mouth = new Mouth(k, face, 0, -19.45, 1, 33.6, 15, 0.001, 0xc58a3c);
    const quilt = (this.cloth = joint(root, -89, 25.55, 0));
    const cover = joint(quilt);
    const surface = k.put(cover, new PlaneGeometry(1, 1, 54, 46), 0x19346c, 'velvet', 0, 0, 0);
    carve(surface, (p, u, t) => {
      const x = (u - 0.5) * 218,
        z = (0.56 - t) * 206;
      const fold = Math.max(0, Math.abs(x) / 105 - 0.29);
      p.set(x, -0.35 + fold * (4 + sin(0.125 * x + 0.03 * z) * 2.2 + 2.4 * cos(0.14 * x - 0.01 * z)), z);
    });
    surface.geometry.setAttribute('fiber', surface.geometry.getAttribute('position').clone());
    for (const s of sides) {
      for (let i = 0; i < 8; i++) {
        trim(k, cover, 45 * s, 2.4, 25 * i - 85, 2.24, 'star').rotation.x = -PI / 2;
      }
      k.cord(
        cover,
        0xe79837,
        [
          [s * 38, 1, -113],
          [s * 38, 1, 12],
          [s * 38, 1, 93],
        ],
        0.71,
        'silk',
        23,
      );
      for (let i = 0; i < 32; i++) {
        const x = s * 34,
          z = -89 + i * 5.8;
        k.cord(
          cover,
          0xffcc76,
          [
            [x, 0.06, z],
            [x, 0.31, z + 1.72],
            [x, 0.05, z + 3.4],
          ],
          0.29,
          'silk',
          4,
          5,
        );
      }
    }
    k.star(cover, 0xffb639, 0, 0.1, 0, 17, 'silk').rotation.x = -PI / 2;
    for (let i = 0; i < 5; i++) {
      const petal = joint(cover);
      petal.rotation.y = (i * TAU) / 5;
      k.cord(
        petal,
        0xffde65,
        [
          [0, 2.07, 0],
          [-0.3, 2.04, -6],
          [0, 2.04, -16],
        ],
        0.6,
        'silk',
        7,
        6,
      );
      for (const d of sides)
        k.cord(
          petal,
          gold,
          [
            [d * 5.25, 1.89, -6.8],
            [d * 2, 2.1, -13],
            [0, 2, -17],
          ],
          0.58,
          'silk',
          7,
          6,
        );
    }
    this.fabric = fuse(cover).children[0] as Mesh;
    const g = this.fabric.geometry;
    g.setAttribute('flat', g.getAttribute('position').clone());
    for (let i = 0; i < 11; i++) {
      const p = joint(quilt, 0, 2.42, -15 + i * 2.65);
      k.cord(
        p,
        0xffde8a,
        [
          [0, -0.45, -1.21],
          [0, 0.04, 0],
          [0, -0.31, 1.23],
        ],
        0.42,
        'silk',
        8,
        6,
      );
      this.hem.push(p);
    }
  }

  /** Only feed while the needle is above the cloth. The Seamstress's
   * wrists track this same offset, so her fingers never skate on a stitch. */
  static advance(num: number) {
    return 15 - 2.65 * (Math.floor(num) + Math.min(1, Math.max(0, ((num % 1) - 0.3) * 2.2)));
  }

  pose({
    drive = 0,
    nod = 0,
    tilt = 0,
    look = -0.55,
    gaze = -0.13,
    blink = 1,
    lips = 0,
    fear = 0,
    anger = 0,
    smile = 0.23,
    sewing = false,
    work = true,
  }) {
    this.cloth.visible = work;
    this.feed.visible = work;
    const phase = drive * TAU;
    const rise = 10.5 - 10.5 * cos(phase);
    this.shaft.position.y = rise;
    this.wheel.rotation.x = -phase;
    this.bobbin.rotation.y = -0.63 * phase;
    this.arm.rotation.x = nod * 0.15;
    this.arm.rotation.z = tilt * 0.16;
    this.feed.scale.y = Math.max(0.01, rise - 2.4);
    this.feed.visible = work && rise > 2.4;
    this.eyes.forEach((eye, i) => {
      const d = i * 2 - 1;
      const open = (1 + fear * 0.14 - 0.31 * anger) * blink;
      eye.pose(look, gaze, open, d * (0.13 + anger * 0.59 - fear * 0.46), 0.29 + fear * 0.14 + d * 0.086 * (1 - anger));
    });
    this.mouth.pose(0.36 * lips, smile, (fear + 0.46 * anger) * 0.68, 0.59, anger * 0.57);
    const num = sewing ? Math.min(10.6, drive) : 10.6;
    const z = (this.cloth.position.z = Machine.advance(num));
    this.hem.forEach((p, i) => (p.visible = i <= num));
    if (this.lastFeed !== z) {
      const g = this.fabric.geometry;
      const source = g.getAttribute('flat'),
        p = g.getAttribute('position');
      // The centre moves through the throat. The hem pours over the
      // edge of the base, all the way down to the workbench.
      for (let i = 0; i < p.count; i++) {
        const edge = Math.max(-source.getX(i) - 51, Math.abs(source.getZ(i) + z) - 50);
        const t = Math.max(0, Math.min(1, edge / 37));
        p.setY(i, source.getY(i) - 24 * t * t * (3 - 2 * t));
      }
      p.needsUpdate = true;
      g.computeVertexNormals();
      this.lastFeed = z;
    }
  }
}
