import { type Group, type Object3D } from 'three';
import { lerp } from '../../sim/math.ts';
import { beat, hop, type Shot } from '../stage/plan.ts';
import { Flecks, shade } from './air.ts';
import { Accents } from './accents.ts';
import { CompanyMarks } from './company.ts';
import type { Company } from './doll.ts';
import { blink } from './features.ts';
import { joint, fuse, sin, PI, sides, gold, brass, ivory, v } from './form.ts';
import { Lantern } from './lantern.ts';
import type { Lens } from './lens.ts';
import { frame } from './motion.ts';
import { button, clothPlate, mahogany, teal, reel, scarlet, scroll } from './tailoring.ts';

export class Awakening {
  readonly root: Group;
  private readonly lamp: Lantern;
  private readonly dust: Flecks;
  private readonly marks: CompanyMarks;
  private readonly effects: Accents;

  constructor(lens: Lens, parent: Object3D) {
    const g = (this.root = joint(parent));
    const k = lens.tools;
    const rug = clothPlate(lens, g, 'oak', 279, 0.8, true);
    const boards = joint(g);
    k.box(boards, 0x28655d, 0, -14, 0, 2600, 27, 1680, 1, 'velvet');
    k.box(boards, 0x29544e, 0, 0, -482, 218, 1, 659, 0.1, 'velvet');
    for (let i = 0; i < 13; i++) k.box(boards, ivory, 0, 0.4, -287 - 37 * i, 3, 1.9, 17, 0.7, 'silk');
    k.box(boards, mahogany, 0, 221, -674, 2300, 564, 97, 16);
    for (let j = 0; j < 4; j++) k.box(boards, j % 2 ? brass : gold, 0, 16 + j * 21, -618, 2250, 8 + j * 3, 11, 3, 'brass');
    for (const d of sides) {
      k.box(boards, 0x215358, d * 109, 0, -482, 3, 1, 659, 0.1, 'silk');
      for (let i = 0; i < 5; i++) {
        scroll(k, boards, d * (27 + i * 170), 131, -617, d * 48, 31, 3.8);
        const thread = reel(
          k,
          boards,
          [d > 0 ? teal : scarlet, d > 0 ? brass : teal, 0x663442, 0x813341, 0x445184][i]!,
          d * (167 + i * 138),
          0,
          -507 + 62 * sin(i * 1.72 + d * 1.04),
          1.36 + 0.17 * (i % 4) + 0.131 * d,
        );
        thread.rotation.y = i * 0.094;
      }
      for (let i = 0; i < 8; i++)
        button(k, boards, [teal, gold, mahogany, scarlet][i % 4]!, d * (351 + 18 * sin(i * 2.512)), 8 + i * 14, 107, 44 + i * 1.1);
      shade(g, d * 352, 1, 93, 238, 261, 0.64);
      reel(k, boards, d > 0 ? teal : scarlet, d * 397, 0, -94, 2.39, true);
      k.cord(
        boards,
        d > 0 ? teal : scarlet,
        [
          [d * 355, 41, -64],
          [d * 336, 5, 0],
          [d * 315, 3, 93],
          [d * 291, 4, 104],
          [d * 270, 3, 171],
          [d * 296, 3, 211],
          [d * 412, 3, 203],
        ],
        2.26,
        'silk',
      );
      const thimble = joint(boards, d * 289, 0, -237);
      k.disc(thimble, brass, 0, 55, 0, 55, 109, 'brass', 36);
      for (const y of [7, 18, 107]) k.ring(thimble, gold, 0, y, 0, 56 - 0.18 * y, 3.6).rotation.x = PI / 2;
      for (let i = 0; i < 13; i++) {
        const rim = joint(thimble);
        rim.rotation.y = (i - 6) * 0.25;
        for (let j = 0; j < 5; j++) k.ball(rim, 0x6e3c33, 0, 32 + j * 14, 49 - j * 2.5, 3.55, 4.13, 1.01, 'leather', 8);
      }
      for (let j = 0; j < 59; j++) {
        const stud = joint(boards);
        stud.rotation.y = (d * j * PI) / 59;
        k.ball(stud, gold, 0, 1.24, 275, 4, 2, 3.35, 'silk', 9);
      }
    }
    k.ring(boards, brass, 0, 0.6, 0, 277, 2.52, 'silk').rotation.x = PI / 2;
    k.ring(boards, gold, 0, 0.8, 0, 269, 0.91, 'silk').rotation.x = PI / 2;
    fuse(boards);
    rug.renderOrder = 1;
    this.lamp = new Lantern(k, g);
    this.dust = new Flecks(g);
    this.marks = new CompanyMarks(g);
    this.effects = new Accents(k, g);
  }

  perform(lens: Lens, s: Shot, company: Company) {
    const { t, calm } = s;
    const call = s.since(1);
    const breathe = calm ? 0 : sin(t * 0.071);
    const seats = Math.max(0, s.count - 1);
    this.effects.clear();
    this.marks.clear();
    const light = this.lamp.glow(calm ? 0 : t, beat(t, 4, 31));
    this.dust.time.value = calm ? 0 : t;
    let firstX = -98;
    this.marks.place(s, company, ({ root }, a, actor, i) => {
      const { x } = actor;
      if (!i) firstX = x;
      const when = call - 89 - (i % 2) * 7 - (i > 1 ? 12 : 0);
      const pop = hop(when, 0, 38);
      const wake = beat(when, -69, 24);
      const up = beat(when, -13, 18);
      const glance = beat(when, 18, 27);
      const left = x < 0 ? 1 : -1;
      const lean = 0.136 * breathe - 0.7 + 0.52 * wake;
      a.sheathed = true;
      a.sleep = 1 - up;
      a.tilt = lean * (1 - up) - 0.14 * pop + 0.098 * glance;
      a.blink = (wake - beat(when, -21, 7) + up) * blink(when, 43);
      a.smile = lerp(0.02, 0.51, glance);
      a.gasp = 0.07 + 0.13 * breathe * breathe + 0.37 * wake + 0.41 * pop;
      a.gaze = 0.11 + 0.54 * wake - 0.46 * glance;
      a.look = 0.26 - 0.52 * wake + 0.42 * glance;
      a.pitch = 0.061 - 0.19 * wake - 0.22 * pop;
      a.yaw = 0.21 + 0.14 * glance;
      root.position.x -= left * (1 - glance) * 15;
      root.position.z += i < 2 ? 19 * (1 - glance) : 0;
      const settle = beat(call, 113, 42);
      if (i > 1) root.position.x -= left * 52 * (1 - settle);
      if (!calm) root.scale.y *= 1 + 0.143 * settle;
      root.rotation.z += left * (-0.21 + 0.05 * breathe) * (1 - up);
      if (!i && !calm) this.effects.poof(when - 38, x, 1, 22, 0.48);
    });
    const side = firstX > 0 ? 1 : -1;
    if (calm) frame(lens, s, [seats ? 0 : firstX * 0.42, 86, -2, 587 + seats * 82, 0, 0.181]);
    else if (call < 0) {
      frame(
        lens,
        s,
        [1, 71, -3, 636 + seats * 84, 0.21 * side, 0.376],
        [seats ? 0 : firstX * 0.51, 64, 18, 439 + seats * 78, -0.067 * side, 0.114],
        beat(t, 0, 176),
      );
    } else if (call < 72) {
      frame(
        lens,
        s,
        [firstX + side * 13, 61, 42, 216, 0.18 * -side, 0.064],
        [firstX + side * 16, 55, 45, 178, -0.09 * side, 0.12],
        beat(call, 0, 71),
        17,
      );
    } else {
      frame(
        lens,
        s,
        [seats ? 0 : firstX * 0.44, 101, 7, 522 + seats * 107, 0.041 * side, 0.163],
        [0, 175 + seats * 17, 0, 848 + seats * 81, 0, 0.612, 2.72],
        beat(call, 87, 73),
        8,
      );
    }
    const u = lens.light.uniforms;
    u.key.value.set(-0.58, 0.63, 0.42).normalize();
    u.rim.value.set(0.44, 0.74, -0.63).normalize();
    u.lantern.value.set(0, 84, 41);
    u.lampColor.value.set(0.91, 0.51, 0.14).multiplyScalar(light);
    u.fill.value.set(0.37, 0.36, 0.48);
    u.warm.value.set(0.86, 0.78, 0.71);
    u.mist.value.set(lens.focus + 170, lens.focus + 913);
    u.fogColor.value.set(0.11, 0.143, 0.185);
    lens.lightAt(v(0, 96, 7), 443);
  }
}
