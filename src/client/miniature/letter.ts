import { CanvasTexture, Group, Mesh, PlaneGeometry, type Object3D } from 'three';
import { beat, hop, sat } from '../stage/plan.ts';
import { Eye } from './features.ts';
import type { Lens } from './lens.ts';
import { type Tools, type Point, finish, gold, ink, ivory, sin, cos, PI, sides, joint, fuse, carve } from './form.ts';
import { trim } from './tailoring.ts';
import { gleam, shade } from './air.ts';

function stationery(full: boolean) {
  const canvas = document.createElement('canvas');
  canvas.width = 900;
  canvas.height = 725;
  const g = canvas.getContext('2d')!;
  const wash = g.createLinearGradient(0, 0, 115, 737);
  for (const [i, col] of ['#f1c287', '#ffedbe', '#ffedbe', '#f3d496', '#d19153'].entries())
    wash.addColorStop([0, 0.12, 0.74, 0.77, 1][i]!, col);
  g.fillStyle = wash;
  g.fillRect(0, 0, 900, 725);
  for (let i = 0; i < 6024; i++) {
    g.fillStyle = i % 2 ? '#8c300e12' : '#ffffff34';
    g.fillRect(450 + 448 * cos(i * 164.8), 363 + 362 * sin(i * 27.1), 1 + 1.4 * cos(i), 1.6);
  }
  g.strokeStyle = '#c38548';
  g.lineWidth = 4;
  g.strokeRect(21, 19, 858, 686);
  g.lineWidth = 1.6;
  g.strokeRect(31, 29, 838, 666);
  for (let y = 135; y < 710; y += 110) {
    g.fillStyle = '#d9bf97';
    g.fillRect(36, y, 828, 2.5);
  }
  if (!full) {
    // The last line is inside a folded flap. Draw the underside, with a
    // little ink showing through and a crease that catches the key light.
    g.save();
    g.translate(0, 726);
    g.scale(1, -1);
    g.font = 'bold 65px "Segoe Print", "Bradley Hand", "Comic Sans MS", cursive';
    g.fillStyle = '#65314923';
    g.filter = 'blur(3px)';
    g.fillText('spring.', 85, 81, 389);
    g.font = 'bold 48px "Segoe Print", "Bradley Hand", "Comic Sans MS", cursive';
    g.fillText('Do try to rest.', 100, 144, 505);
    g.restore();
    const fold = g.createLinearGradient(0, 527, 0, 586);
    fold.addColorStop(0, '#9d4b1300');
    fold.addColorStop(0.37, '#9334128c');
    fold.addColorStop(0.4, '#ffeed1');
    fold.addColorStop(1, '#fef5d500');
    g.fillStyle = fold;
    g.fillRect(0, 527, 900, 60);
    g.strokeStyle = '#9a573f96';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(22, 692);
    g.lineTo(165, 554);
    g.lineTo(730, 554);
    g.lineTo(876, 692);
    g.stroke();
  }
  g.translate(79, 142);
  g.rotate(-0.025);
  g.fillStyle = '#3e2431';
  g.font = 'bold 77px "Segoe Print", "Bradley Hand", "Comic Sans MS", cursive';
  for (const [i, row] of [
    'Dear old friend,',
    'I’ve gone for',
    'new glasses.',
    'I’ll be home by',
    ...(full ? ['spring.'] : []),
  ].entries()) {
    g.fillText(row, i === 1 ? 79 : 0, i * 110, 726);
  }
  if (full) {
    g.font = 'bold 58px "Segoe Print", "Bradley Hand", "Comic Sans MS", cursive';
    g.fillText('Do try to rest.', 13, 516, 520);
  }
  g.strokeStyle = '#972541';
  g.lineWidth = 8;
  g.lineCap = 'round';
  g.translate(0, 31);
  g.beginPath();
  g.moveTo(629, 473);
  g.bezierCurveTo(502, 389, 615, 367, 623, 414);
  g.bezierCurveTo(641, 367, 743, 404, 629, 473);
  g.stroke();
  return new CanvasTexture(canvas);
}

class Moth {
  readonly root: Group;
  private readonly wings: Group[] = [];
  private readonly eyes: Eye[] = [];
  constructor(k: Tools, parent: Group) {
    const g = (this.root = joint(parent));
    const body = joint(g);
    k.ball(body, 0x916155, 0, -10, 1, 8, 14, 7, 'velvet');
    for (let i = 0; i < 3; i++) k.ball(body, 0xffcb64, 0, -20 + i * 6, 0, 5 + i * 1.92, 4.2, 4 + i * 1.92, 'silk');
    k.ball(body, 0x5e3439, 0, 3, 0, 16, 14, 13, 'velvet');
    for (const d of sides) {
      k.cord(
        body,
        ink,
        [
          [d * 5, 11, 1],
          [d * 7, 22, 1],
          [d * 15, 25, 1],
        ],
        [1.51, 1.2, 1.46],
        'velvet',
      );
      k.ball(body, gold, d * 15, 25, 1, 3, 4, 3, 'silk');
      k.cord(
        body,
        ink,
        [
          [d * 4, -10, 7],
          [d * 12, -14, 9],
          [d * 7, -23, 8],
        ],
        1.65,
      );
      k.ball(body, ivory, d * 6, -23, 8, 4, 3, 3, 'cotton');
      this.eyes.push(new Eye(k, g, d * 5.9, 5, 11, 5.1, 6.2, d));
      const wing = joint(g, d * 4, -3, -6);
      const solid = joint(wing);
      for (let i = 0; i < 2; i++) {
        const top = i === 0;
        const lobe = joint(solid, d * (top ? 24 : 21), top ? 16 : -7, 0);
        lobe.rotation.z = d * (top ? -0.82 : -1.91);
        lobe.scale.setScalar(top ? 1 : 0.71);
        k.ball(lobe, 0x683a4a, 0, 0, -0.4, 15, 32, 3, 'silk', 24);
        k.ball(lobe, 0xea9b56, 0, -3, 0, 13.5, 28, 3.2, 'silk');
        k.ball(lobe, 0xffdf94, 0, -4, 0.51, 11.4, 21, 3.11, 'velvet');
        k.ball(lobe, 0x994441, 0, 10, 3.5, 4.8, 6.1, 1.26, 'silk');
        k.ball(lobe, 0xffefa9, 0, 11, 4.4, 2, 3, 0.86, 'silk');
        for (let j = 0; j < 3; j++) k.ball(lobe, ivory, 7 * (j - 1), 26 - 4 * Math.abs(j - 1), 1.4, 1.93, 2.2, 1.1, 'silk', 8);
      }
      fuse(solid);
      this.wings.push(wing);
    }
    fuse(body);
  }
  pose(t: number, carry: number, calm: boolean) {
    const flap = calm ? 0.45 : 0.63 + 0.62 * sin(t * 0.63);
    for (const [i, d] of sides.entries()) {
      this.wings[i]!.rotation.y = d * flap;
      this.eyes[i]!.pose(0.44, carry * 1.2 - 0.87, 1, d * 0.17, 0.41);
    }
  }
}

/** The tear runs along matching edges. The moth peels the folded flap
 * from the right-hand corner. At the reunion we see it unfolded. */
export class Letter {
  readonly root: Group;
  readonly paper: Group;
  readonly slip: Group;
  private readonly moth: Moth;
  private readonly light: ReturnType<typeof gleam>;
  private readonly shadow: ReturnType<typeof shade>;
  private readonly kiss: Group;
  private readonly inscription: Group;
  private readonly scrap: Group;
  private readonly flap: Mesh;
  private readonly sheet: Mesh;
  private readonly unfolded: Mesh;
  private readonly flat: Float32Array;
  private lastTear = -Infinity;
  constructor(lens: Lens, parent: Group) {
    const g = (this.root = joint(parent));
    const k = lens.tools;
    this.paper = joint(g);
    this.slip = joint(g, 59, 30);
    this.moth = new Moth(k, g);
    const mat = lens.light.print(stationery(false));
    const filled = lens.light.print(stationery(true));
    const part = (sheet: Group, bottom: boolean, which = mat) => {
      const geo = finish(new PlaneGeometry(1, 1, 49, 10), 0xffffff, 'cotton');
      const piece = new Mesh(geo, which);
      sheet.add(piece);
      const uv = geo.getAttribute('uv');
      let i = 0;
      carve(piece, (p, u, t) => {
        const torn = 30 + 1.21 * sin(u * 38.9) + 1.37 * cos(u * 108.6) + 0.73 * sin(u * 54);
        const y = bottom ? torn * t : torn + (124 - torn) * t;
        uv.setXY(i++, u, y / 124);
        const curl = (u - 0.5) ** 2 * 6 + 1.28 * sin(u * 6.3 + y * 0.04);
        p.set((u - 0.5) * 154 - (bottom ? 59 : 0), y - (bottom ? 30 : 0), curl);
      });
      return piece;
    };
    this.sheet = part(this.paper, false);
    this.scrap = joint(this.slip);
    this.flap = part(this.scrap, true);
    this.flat = new Float32Array(this.flap.geometry.getAttribute('position').array);
    this.inscription = joint(this.slip);
    this.unfolded = part(this.inscription, true, filled);
    this.kiss = joint(this.paper, 62, 113, 2);
    trim(k, this.kiss, 0, 0, 0, 6, 'rose');
    this.light = gleam(this.moth.root, 0, 4, 0, 77, 0xffbb43, 0.28);
    this.shadow = shade(g, 0, 0.4, 0, 203, 51, 0.37);
  }

  /** The King preserved the torn strip. Its crease and ink must line up
   * with the workshop letter even when a replay skips the theft. */
  saved(parent: Group) {
    const scrap = new Mesh(this.flap.geometry.clone(), this.flap.material);
    const p = scrap.geometry.getAttribute('position');
    p.array.set(this.flat);
    p.needsUpdate = true;
    scrap.geometry.computeVertexNormals();
    scrap.position.set(59, 15, 0);
    parent.add(scrap);
  }

  private peel(tear: number) {
    const t = Math.min(47, Math.max(-22, tear));
    if (this.lastTear === t) return;
    this.lastTear = t;
    const edge = 1.26 - 1.69 * beat(t, -22, 31);
    const lift = 1 - beat(t, 9, 38);
    let i = 0;
    carve(this.flap, (p, u, v) => {
      p.fromArray(this.flat, i++ * 3);
      const curl = lift * Math.min(1, Math.max(0, (u - edge) / 0.6));
      p.x -= curl * 7;
      p.y += curl * (1 - 2.3 * v);
      p.z += curl * (14 + 36 * v);
    });
  }

  pose(t: number, tear: number, calm: boolean, full = false, held = false) {
    const s = sat((tear - 6) / 115);
    const away = beat(tear, 6, 114);
    if (!full) this.peel(tear);
    const hover = beat(tear, -107, 85);
    const flap = calm ? 0 : sin(t * 0.175);
    const snag = hop(tear, -22, 19);
    const airborne = hop(tear, 6, 114);
    const drop = full ? 0 : 24.4 * away;
    this.root.position.set(-114, 216 - drop, 141);
    this.root.scale.setScalar(1);
    this.root.rotation.set(0, -0.087, 0);
    this.shadow.visible = !held;
    this.shadow.position.y = drop + 0.4;
    const slope = -0.552 + 0.032 * snag;
    this.paper.rotation.x = slope;
    this.slip.visible = tear < 128 || full;
    this.slip.position.set(59 + 563 * away, 30 * cos(slope) + 158 * away + 33 * airborne + drop, 30 * sin(slope) + 86 * s);
    this.slip.rotation.set(slope + 0.57 * away + 0.18 * flap * airborne, 0.45 * away, -0.51 * airborne - 0.12 * flap * s);
    this.scrap.visible = !full;
    this.inscription.visible = full;
    this.sheet.material = full ? this.unfolded.material : this.flap.material;
    this.moth.root.visible = !full && hover > 0 && tear < 128;
    this.slip.updateMatrix();
    this.moth.root.position.fromBufferAttribute(this.flap.geometry.getAttribute('position'), 44).applyMatrix4(this.slip.matrix);
    this.moth.root.position.x += 5 + (1 - hover) * 157;
    this.moth.root.position.y += 23 + 81 * (1 - hover) - snag * 3;
    this.moth.root.position.z += 5 + 68 * (1 - hover);
    this.moth.root.rotation.set(-0.31, 0.27 + 0.27 * away, -0.21 + 0.28 * (1 - hover) + 0.062 * flap);
    this.moth.pose(t, s, calm);
    this.light.material.opacity = 0.13 + 0.18 * airborne;
  }
}

/** Detach the rim at its real hinge, then follow a ballistic arc into
 * the cup. Recompute the release pose when scrubbing from another scene. */
export class Splash {
  readonly root: Group;
  private readonly beads: Object3D[] = [];
  private readonly rings: Mesh[] = [];
  private readonly flash: ReturnType<typeof gleam>;
  constructor(k: Tools, parent: Group, pos: Point) {
    const g = (this.root = joint(parent, pos[0], pos[1] + 46, pos[2]));
    for (let i = 0; i < 13; i++) this.beads.push(k.ball(g, 0xd28043, 0, 0, 0, 2.51, 3.91, 2.51, 'porcelain'));
    for (let i = 0; i < 2; i++) this.rings.push(k.ring(g, 0xd08e49, 0, 0.22, 0, 25, 0.88, 'porcelain'));
    this.flash = gleam(g, 2, 28, 0, 23, 0xffedc1, 0.49);
  }
  pose(elapsed: number, calm: boolean) {
    this.root.visible = elapsed > 0 && elapsed < 40 && !calm;
    if (!this.root.visible) return;
    this.beads.forEach((b, i) => {
      const t = sat(elapsed / (25 + 9 * sin(i * 81)));
      const a = i * 15.7 + i * 0.41;
      const r = 13 + t * (18 + 13 * cos(i * 113));
      b.position.set(r * cos(a), 4 * t * (1 - t) * (39 + 11 * cos(i * 79)) - 5, r * sin(a));
      b.scale.setScalar(1 - 0.81 * t);
      b.visible = t < 1;
    });
    this.rings.forEach((b, i) => {
      const p = sat((elapsed - i * 6) / 28);
      b.scale.setScalar(0.17 + 1.12 * p);
      b.rotation.x = PI / 2;
      b.visible = p > 0 && p < 1;
    });
    this.flash.material.opacity = 0.7 * (1 - sat(elapsed / 11));
  }
}
