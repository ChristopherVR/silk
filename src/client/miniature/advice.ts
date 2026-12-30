import type { Group, Object3D } from 'three';
import { beat, hop, type Shot } from '../stage/plan.ts';
import { type Point, fuse, joint, cos, sin, v, sides, brass, gold, ivory } from './form.ts';
import { CompanyMarks } from './company.ts';
import type { Company } from './doll.ts';
import { blink } from './features.ts';
import { rocker } from './furnishings.ts';
import { Neighbour } from './neighbours.ts';
import { clothPlate, lamp, reel, button, teal, oak, scarlet, mahogany, scroll } from './tailoring.ts';
import { Lantern } from './lantern.ts';
import { frame, vowel } from './motion.ts';
import { Flecks, gleam, shade } from './air.ts';
import type { Lens } from './lens.ts';

function trail(t: number): Point {
  return [-154 + 38 * t, 2.82, 96 + 16 * t + 23 * sin(t * 0.34)];
}

/** Replay of the call heard over the party's first steps. Live play stays
 * under player control while this angle shows who's giving directions. */
export class Advice {
  readonly root: Group;
  private readonly specs: Neighbour;
  private readonly marks: CompanyMarks;
  private readonly shadow: ReturnType<typeof shade>;
  private readonly stitching: Group[] = [];
  private readonly glint: ReturnType<typeof gleam>;
  private readonly warm: Lantern;
  private readonly chair: Group;
  private readonly dust: Flecks;

  constructor(lens: Lens, parent: Object3D) {
    const k = lens.tools;
    const g = (this.root = joint(parent));
    const floor = joint(g);
    const colours = [0x40706a, 0x91443d, 0xb67d3f, 0xaf8c6b, 0x675878, 0x28646c];
    for (let i = -7; i <= 7; i++)
      for (let j = -3; j <= 4; j++) {
        const x = i * 158,
          z = j * 158;
        k.box(floor, colours[(42 + 3 * i + j * 5 + Math.abs(2 * j - i)) % 6]!, x, -12, z, 157.92, 23, 157.92, 2.3, 'cotton');
        for (let n = 0; n < 5; n++) {
          k.box(floor, ivory, x + 75, 0.32, z - 61 + n * 31, 2, 1, 19, 0.3, 'cotton');
          k.box(floor, ivory, x - 61 + n * 31, 0.32, z + 75, 19, 1, 2, 0.3, 'cotton');
        }
      }
    k.box(floor, mahogany, 0, 226, -462, 2430, 763, 36, 6);
    k.box(floor, oak, 0, 124, -439, 2301, 93, 27, 9);
    for (let j = 0; j < 4; j++) k.box(floor, j % 2 ? brass : gold, 0, 40 + j * 22, -416, 2335, 8, 16, 3, 'brass');
    for (const d of sides) {
      for (let i = 0; i < 6; i++) {
        const x = d * (114 + i * 150);
        scroll(k, floor, x, 285, -423, 52 * d, 63, 4.1);
        reel(k, floor, [teal, scarlet, brass][(i + 1) % 3]!, x, 0, -353, 1.2 + 0.29 * (i % 3));
      }
      const lantern = lamp(k, floor, 347 * d, 245, -217, 1.21);
      k.pin(floor, brass, [347 * d, 389, -217], [347 * d, 725, -217], 3.5);
      gleam(g, lantern.position.x, 321, -187, 141, 0xffaf49, 0.52);
      for (let i = 0; i < 5; i++) button(k, floor, [teal, brass, scarlet, ivory, mahogany][i]!, 487 * d, 9 + 18 * i, -72, 55);
    }
    for (let i = 0; i < 4; i++)
      reel(k, floor, [teal, brass, 0xe38a39, scarlet][i]!, 161 + 81 * i, 0, -211 + 42 * sin(i * 4), 1.56 + 0.41 * cos(i * 2));
    fuse(floor);
    this.chair = rocker(k, g);
    this.chair.position.set(-286, 265, -181);
    shade(g, -277, 1, -182, 346, 329, 0.58);
    this.warm = new Lantern(k, joint(g, -29, 0, -69));
    clothPlate(lens, g, 'oak', 281, 0.9, true);
    this.marks = new CompanyMarks(g);
    this.specs = new Neighbour(k, g, 'specs');
    this.shadow = shade(g, -201, 1.22, 63, 178, 112, 0.66);
    this.dust = new Flecks(g);
    for (let i = 0; i < 24; i++) {
      const stitch = joint(g, ...trail(i));
      const end = trail(i + 0.64);
      const delta: Point = [end[0] - stitch.position.x, 1, end[2] - stitch.position.z];
      k.pin(stitch, brass, [0, 0, 0], delta, 4.3, 'silk');
      k.pin(stitch, 0xffeb64, [0, 1, 0], [delta[0], 2, delta[2]], 3, 'glow');
      this.stitching.push(fuse(stitch));
    }
    this.glint = gleam(g, 0, 0, 0, 48, 0xffdf68, 0.88);
  }

  perform(lens: Lens, s: Shot, company: Company) {
    const { t, calm, p } = s;
    const trace = s.first === 'wake_home';
    const move = calm ? 0 : t;
    const lift = hop(t, 13, 29) * 26;
    const panic = trace ? 0 : beat(p, 0.62, 0.16);
    const hey = trace ? 0 : beat(t, 0, 19) - beat(t, 115, 48);
    const arm = trace ? beat(t, 0, 24) - beat(t, 153, 61) : 0;
    this.warm.glow(move, 1);
    this.chair.rotation.set(0.045 * sin(move * 0.044), 0.33, 0);
    this.specs.root.position.set(-195, 0, 61);
    this.specs.pose({
      t: s.tick,
      lips: vowel(s, 'specs'),
      blink: blink(t, 23, 114, 185, 291),
      tilt: -0.119 * hey + 0.086 * sin(0.046 * t),
      nod: 0.14 * hop(t, 25, 41) - 0.089 * hey + 0.096 * panic,
      yaw: trace ? 0.68 - 0.31 * beat(t, 176, 81) : -0.171 + 0.38 * beat(t, 34, 97) - 0.23 * beat(t, 203, 56),
      wave: hey + 0.88 * panic + 0.94 * beat(p, 0.75, 0.14) * +trace,
      point: arm,
      lift,
      gaze: trace ? -0.25 : 0.08,
      look: trace ? 0.76 : 0.34 * cos(t * 0.032),
      shock: panic * 0.93 + hop(t, 92, 49),
      smile: 0.43 - 0.23 * panic,
    });
    this.shadow.material.opacity = 0.69 - (0.34 * lift) / 26;
    this.marks.clear();
    const seats = Math.max(0, s.count - 1);
    this.marks.place(s, company, ({ root }, a, o, i) => {
      const run = o.role.anim === 'hurry';
      const dash = beat(p, 0.649 - i * 0.039, 0.36);
      root.position.set(87 + 104 * i + 223 * dash, 0, 64 + 26 * i + 138 * dash);
      root.scale.x = Math.abs(root.scale.x) * (run ? 1 : -1);
      a.yaw = 0.46;
      a.look = 0.67;
      a.gaze = run ? 0.08 : 0.26;
      a.blink = blink(t + i * 14, 48, 127, 268);
      a.sheathed = true;
    });
    const sew = beat(t, 10, 139) * 24;
    this.stitching.forEach((o, i) => {
      o.visible = trace && i < sew;
      o.scale.setScalar(0.2 + 0.8 * beat(sew, i, 0.9));
    });
    this.glint.visible = trace && sew > 0 && sew < 24;
    this.glint.position.set(...trail(sew));
    if (!trace) {
      if (t < 106 || calm) frame(lens, s, [-155, 111, 61, 542, -0.24, 0.134], [-178, 114, 71, 417, -0.081, 0.068], beat(t, 0, 95));
      else frame(lens, s, [-191, 119, 88, 263, 0.17, 0.036], [-192, 121, 92, 229, -0.16, 0.049], beat(t, 121, 214));
    } else {
      const chase = beat(p, 0.68, 0.31);
      frame(
        lens,
        s,
        [-46 + seats * 47, 97, 49, 774 + seats * 105, 0.101, 0.211],
        [62 + seats * 47 + 96 * chase, 72, 132, 993 + seats * 115, -0.191, 0.541],
        beat(t, 1, 148),
      );
    }
    const u = lens.light.uniforms;
    u.key.value.set(-0.51, 0.73, 0.48).normalize();
    u.rim.value.set(0.59, 0.71, -0.58).normalize();
    u.lantern.value.set(-29, 81, -52);
    u.lampColor.value.set(0.77, 0.36, 0.07);
    u.fill.value.set(0.419, 0.352, 0.45);
    u.warm.value.set(1.02, 0.92, 0.8);
    u.mist.value.set(lens.focus + 106, lens.focus + 1199);
    u.fogColor.value.set(0.16, 0.104, 0.19);
    this.dust.time.value = move;
    lens.lightAt(v(-73 + seats * 53, 129, 63), trace ? 504 + seats * 68 : 311);
  }
}
