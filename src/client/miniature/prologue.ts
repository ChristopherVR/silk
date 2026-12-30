import { Group, type Object3D } from 'three';
import { lerp } from '../../sim/math.ts';
import { beat, hop, sat, type Shot } from '../stage/plan.ts';
import { gleam, shade } from './air.ts';
import { blink } from './features.ts';
import { type Point, sin, PI, v, joint } from './form.ts';
import { Letter, Splash } from './letter.ts';
import type { Lens } from './lens.ts';
import { Lock } from './lock.ts';
import { Machine } from './machine.ts';
import { frame, vowel } from './motion.ts';
import { Seamstress } from './seamstress.ts';
import { atDesk, machineAt, saucer, Workshop } from './workshop.ts';
import { baton } from './tailoring.ts';

/** One continuous set. Every prop and joint is placed from absolute story
 * time, including objects that change hands. Scrub and skip need no replay. */
export class Prologue {
  readonly root: Group;
  readonly workshop: Workshop;
  readonly woman: Seamstress;
  readonly machine: Machine;
  readonly letter: Letter;
  readonly lock: Lock;
  private readonly loose: Group;
  private readonly splash: Splash;
  private readonly glint: ReturnType<typeof gleam>;
  private readonly spool: Group;
  readonly feet: ReturnType<typeof shade>;
  private readonly spoolShade: ReturnType<typeof shade>;

  constructor(lens: Lens, parent: Object3D) {
    const k = lens.tools;
    const g = (this.root = joint(parent));
    this.workshop = new Workshop(lens, g);
    this.woman = new Seamstress(k, g);
    this.machine = new Machine(k, g);
    this.splash = new Splash(k, g, saucer);
    this.letter = new Letter(lens, g);
    this.lock = new Lock(k, this.workshop.door);
    this.loose = this.woman.rims[0]!.clone();
    g.add(this.loose);
    this.glint = gleam(g, 3, 246, 35, 38, 0xffdc7c, 0.8);
    this.spool = baton(k, g);
    this.feet = shade(g, 0, 0.3, 0, 265, 134, 0.66);
    this.spoolShade = shade(g, 0, 215.4, 0, 139, 91, 0.67);
    this.reset();
  }

  reset() {
    const { workshop, woman, machine } = this;
    workshop.door.rotation.y = 0;
    workshop.cup.visible = true;
    workshop.cup.position.set(...saucer);
    workshop.table.visible = true;
    woman.root.visible = false;
    woman.root.position.set(...atDesk);
    woman.root.rotation.set(0, 0, 0);
    woman.rims[0]!.visible = true;
    machine.root.visible = true;
    machine.root.scale.setScalar(1);
    machine.root.position.set(...machineAt);
    machine.root.rotation.set(0, 0, 0);
    this.lock.root.visible = this.letter.root.visible = this.loose.visible = false;
    this.feet.visible = this.glint.visible = this.splash.root.visible = false;
    this.spool.visible = this.spoolShade.visible = false;
  }

  private first(lens: Lens, s: Shot) {
    const { woman: w, machine: m } = this;
    const { t, tick, first } = s;
    const sewing = first === 'intro1',
      hit = first === 'intro2';
    const jump = hit ? hop(t, 0, 29) : 0;
    const reaction = hit ? beat(t, 1, 11) : 0;
    const look = hit ? beat(t, 18, 26) : 0;
    const reach = hit ? beat(t, 62, 37) : 0;
    const tap = hit ? hop(t, 94, 19) + 0.68 * hop(t, 112, 17) : 0;
    const doubleTake = hit ? beat(t, 126, 16) : 0;
    const inspect = hit && t >= 62 ? { reach, tap, doubleTake } : undefined;
    const together = sewing ? beat(t, 111, 64) : 1;
    const laugh = first === 'intro3' ? hop(t, 46, 42) + 0.7 * hop(t, 94, 46) : 0;
    const drive = sewing ? Math.min(10.5, t / 14) : 10.5;
    const feed = Machine.advance(sewing ? drive : 10.6);
    const left: Point = [52, 261.05 + 10 * jump, 134 + feed];
    const right: Point = [184, 261.15 + 8 * jump, 97 + feed];
    const yaw = 0.48 - 0.04 * together - 0.82 * look + 0.265 * reach + 0.19 * doubleTake;
    const nod = 0.36 - 0.24 * together + 0.07 * laugh + 0.21 * look - 0.23 * jump - 0.24 * reach - 0.23 * doubleTake;
    w.root.visible = true;
    const slip = hit ? 0.21 + 0.52 * reaction - 0.24 * tap - 0.51 * doubleTake : first === 'intro3' ? beat(t, 126, 54) * 0.21 : 0;
    w.pose({
      t: tick,
      yaw,
      nod,
      tilt: -0.038 + 0.049 * sin(tick * 0.054) + look * 0.148 - 0.19 * reach - 0.107 * doubleTake,
      gaze: -0.66 + 0.64 * together - 0.89 * look + 0.58 * jump + 0.39 * reach + 0.37 * doubleTake,
      look: 0.54 + 0.26 * together - look * 1.58 + 0.4 * reach + 0.26 * doubleTake,
      surprised: reaction * (1 - 0.55 * reach + 0.84 * doubleTake),
      smile: 0.32 + 0.14 * laugh - 0.09 * look + 0.09 * doubleTake,
      slip,
      blink: blink(tick, 106, 241, 367, 450, 495),
      lips: vowel(s, 'seamstress'),
      left,
      right,
      check: inspect,
    });
    const follow = hit ? beat(t, 11, 19) : 0;
    m.pose({
      drive,
      sewing,
      look: -0.68 - 0.17 * follow,
      gaze: -0.69 + 0.91 * together - 1.03 * follow,
      smile: 0.31 + 0.23 * laugh - 0.46 * reaction,
      blink: blink(tick, 139, 278, 351, 490),
      fear: reaction * 0.91,
      tilt: 0.017 * sin(drive * PI * 2),
    });
    this.glint.visible = !s.calm && first === 'intro3' && t < 27;
    this.glint.material.opacity = 0.97 * hop(t, 0, 27);
    if (sewing) {
      if (t < 82) {
        frame(lens, s, [3, 248, 30, 102, -0.43, 0.43, 1.43], [2, 253, 31, 148, -0.24, 0.26, 1.43], t / 82, 18);
      } else {
        frame(lens, s, [-8, 362, 15, 699, 0.13, 0.17], [-12, 364, 4, 619, 0.025, 0.121], beat(t, 60, 148));
      }
    } else if (!hit) {
      frame(lens, s, [-49, 380, 4, 633, -0.022, 0.157], [-61, 390, 0, 605, 0.124, 0.125], s.p, 13);
    } else {
      this.drop(t, w, s.calm);
      if (t < 13) frame(lens, s, [-109, 386, -20, 397, 0.194, 0.111]);
      else if (t < 62)
        frame(lens, s, [-184, 278, 78, 244, -0.25, 0.54, 1.4], [-184, 263, 78, 212, -0.11, 0.51, 1.42], beat(t, 8, 56), 19);
      else frame(lens, s, [-131, 392, -22, 396, -0.115, 0.024], [-94, 379, -14, 437, -0.051, 0.046]);
    }
  }

  private drop(t: number, w: Seamstress, calm: boolean) {
    const rim = this.loose;
    if (t < 3) return;
    // Take the rim off its fixed mark on the spectacles. The release
    // point is the same even after a seek into the splash.
    const f = sat((t - 3) / 26),
      air = hop(t, 3, 26);
    w.rims[0]!.visible = false;
    rim.visible = t < 33;
    rim.position.set(
      lerp(-119, saucer[0], f),
      lerp(363, 253, f) + air * 41 - Math.min(10, Math.max(0, t - 29) * 4),
      lerp(-20, saucer[2], f),
    );
    rim.rotation.set(0.26 - 1.31 * f, 0.24 + 2 * PI * f, 0.13 - 0.64 * f);
    this.splash.pose(t - 29, calm);
  }

  private leave(lens: Lens, s: Shot) {
    const { workshop: room, machine: m, woman: w, letter } = this;
    const { t } = s;
    const start = beat(t, 0, 72),
      turn = beat(t, 121, 36),
      out = beat(t, 129, 65);
    const x = lerp(164, 413, start);
    const z = lerp(-214, -323, start) - 411 * out;
    const walk = (1 - beat(t, 47, 16) + beat(t, 132, 9)) * sin(t * 0.196);
    const wave = beat(t, 52, 24) * (1 - beat(t, 109, 28));
    room.door.rotation.y = -1.28 * (beat(t, 22, 48) - beat(t, 190, 42));
    w.root.position.set(x, 0, z);
    w.root.rotation.y = 1.52 * (1 - beat(t, 27, 47)) - 0.11 - 2.99 * turn;
    w.root.visible = t < 211;
    w.rims[0]!.visible = false;
    w.pose({
      t,
      yaw: -0.27 + 0.24 * turn,
      nod: 0.084 + 0.08 * hop(t, 84, 32),
      tilt: 0.07,
      step: walk,
      look: -0.37,
      gaze: -0.21,
      blink: blink(t, 54, 112),
      smile: 0.57,
      wave,
      left: wave ? [-140 - 18 * sin(0.22 * t) * wave, 176 + wave * 182, 34 + 54 * wave] : undefined,
    });
    this.feet.visible = true;
    this.feet.position.set(x, 1, z);
    m.pose({ drive: 10.5, look: 0.8, gaze: 0.59, blink: blink(t, 88, 159), smile: 0.15 - 0.37 * beat(t, 103, 80), work: false });
    this.note(s, -345);
    letter.root.visible = true;
    if (t < 158) {
      frame(lens, s, [322, 294, -244, 980, 0.558, 0.069, 0.98], [419, 306, -328, 968, 0.437, 0.039, 1], beat(t, -15, 167), 10);
    } else {
      frame(lens, s, [186, 371, -67, 633, -0.22, 0.049, 1.15], [84, 322, 14, 608, -0.17, 0.141, 1.15], beat(t, 151, 112), 12);
    }
  }

  private note(s: Shot, tear: number) {
    this.workshop.cup.position.x = -241;
    this.letter.root.visible = true;
    this.letter.pose(s.tick, tear, s.calm);
  }

  private steal(lens: Lens, s: Shot) {
    const { t, tick } = s;
    const steal = s.since(1),
      fear = beat(steal, -38, 34);
    const snatch = hop(steal, -6, 42);
    this.note(s, steal);
    this.machine.pose({
      work: false,
      drive: 10.5,
      lips: vowel(s, 'stitcher'),
      nod: 0.22 - 0.45 * fear,
      tilt: -0.67 * snatch + 0.056 * sin(0.071 * t),
      look: -0.72 + 1.64 * beat(steal, 6, 103),
      gaze: -0.72 + 0.88 * beat(steal, 23, 80),
      blink: blink(tick, 1147, 1448),
      fear,
      smile: 0.14 - 0.33 * fear,
    });
    if (steal < 21) {
      frame(lens, s, [-113, 279, 108, 297, -0.165, 0.566, 1.48], [-95, 267, 113, 273, -0.039, 0.446, 1.55], s.p, 17);
    } else {
      frame(lens, s, [-28, 308, 89, 486, -0.29, 0.124], [109, 373, 71, 448, 0.042, 0.111], beat(steal, 6, 126), 11);
    }
  }

  private wait(lens: Lens, s: Shot) {
    const { t, tick, first } = s;
    const word = first === 'intro7',
      q = s.since(0);
    const gasp = word ? hop(q, 48, 44) : hop(q, 31, 32);
    const slide = word ? beat(q, 49, 32) : 1;
    const rise = word ? 0 : beat(q, 37, 97);
    this.note(s, 336);
    this.machine.pose({
      drive: 10.5 + 0.18 * rise,
      nod: 0.53 - 0.94 * gasp - 0.56 * slide,
      tilt: 0.21 - 0.6 * gasp - 0.27 * slide + rise * 0.28,
      look: -0.84 + 0.76 * slide + 0.58 * rise,
      gaze: -0.71 + 0.54 * slide + 0.43 * gasp,
      blink: blink(t, 32, 129),
      fear: 0.11 + 0.77 * slide + 0.1 * sin(0.14 * tick),
      lips: vowel(s, 'stitcher'),
      smile: -0.26 - 0.17 * rise,
      work: false,
    });
    if (word) frame(lens, s, [59, 321, 67, 503, -0.26, 0.215], [82, 346, 65, 293, -0.069, 0.079], beat(t, 26, 81), 16);
    else frame(lens, s, [89, 347, 66, 249, 0.18, 0.024], [87, 345, 69, 204, 0.087, -0.043], beat(t, -15, 181), 14);
  }

  private bind(lens: Lens, s: Shot) {
    const { t } = s;
    const stitch = s.since(1);
    this.lock.root.visible = stitch > -18;
    this.lock.pose(stitch, s.calm);
    const anger = beat(t, 14, 21);
    this.machine.pose({
      drive: 10.5 + Math.max(0, t - 87) * 0.124,
      work: false,
      look: 0.74 - 0.57 * anger,
      blink: blink(t, 11, 71),
      gaze: 0.09 - 0.25 * anger,
      anger,
      fear: 1 - anger,
      lips: vowel(s, 'stitcher'),
      smile: -0.23,
      nod: -0.19 + 0.51 * hop(t, 84, 44),
      tilt: -0.34 * hop(t, 43, 111),
    });
    this.note(s, 440);
    if (stitch < -8) {
      frame(lens, s, [84, 352, 60, 297, -0.22, 0.032], [93, 351, 51, 345, -0.27, -0.23], s.p * 2, 16);
    } else {
      this.workshop.table.visible = false;
      this.machine.root.visible = false;
      frame(lens, s, [374, 360, -358, 747, -0.26, 0.19, 1], [400, 309, -368, 921, 0.066, -0.01, 1], beat(stitch, -9, 151), 8);
      if (stitch > 155)
        frame(lens, s, [405, 326, -318, 482, 0.082, 0.145, 1.24], [405, 310, -327, 838, 0.04, 0.103, 1.25], beat(stitch, 157, 99));
    }
  }

  private summon(lens: Lens, s: Shot) {
    const { machine: m, spool: r } = this;
    const { t } = s;
    const h = hop(t, 59, 41);
    const toss = sat((t - 202) / 58);
    const jump = hop(t, 202, 86);
    const raise = beat(t, 66, 48);
    m.pose({
      drive: 10.5 + raise,
      work: false,
      look: -0.117 - 0.81 * raise,
      blink: blink(t, 47, 109, 203),
      gaze: 0.08 - 0.58 * raise + 0.58 * jump,
      anger: 0.85 - 0.31 * raise,
      lips: vowel(s, 'stitcher'),
      tilt: 0.39 * h - 0.21 * jump,
      nod: 0.24 * h - 0.44 * hop(t, 149, 55),
      smile: -0.17,
    });
    r.visible = this.spoolShade.visible = true;
    const x = -87 - 58 * raise;
    r.position.set(x - 393 * toss * toss, 259 + 42 * hop(t, 62, 52) + 109 * jump, 49 + 39 * raise + 68 * toss);
    r.rotation.set(0.09 * jump, 0.43 * sin(toss * PI), 0.19 * hop(t, 62, 52) + 2 * PI * toss * toss);
    this.spoolShade.position.set(r.position.x, 215.4, r.position.z);
    this.spoolShade.material.opacity = 0.61 * (1 - jump);
    this.workshop.cup.visible = false;
    if (t < 86) frame(lens, s, [81, 356, 68, 282, -0.26, -0.1], [81, 356, 68, 235, -0.33, -0.134], beat(t, -11, 103));
    else frame(lens, s, [-6, 315, 57, 591, -0.22, 0.16], [-79, 320, 73, 621, -0.11, 0.13], beat(t, 78, 124));
  }

  perform(lens: Lens, s: Shot) {
    this.reset();
    const a = s.first;
    const worry =
      a === 'intro7' ? 0.11 + 0.26 * s.p : a === 'intro8' ? 0.37 + 0.51 * s.p : a === 'intro9' || a === 'intro10' ? 0.84 : 0;
    if (a === 'intro1' || a === 'intro2' || a === 'intro3') this.first(lens, s);
    else if (a === 'intro4') this.leave(lens, s);
    else if (a === 'intro5') this.steal(lens, s);
    else if (a === 'intro7' || a === 'intro8') this.wait(lens, s);
    else if (a === 'intro9') this.bind(lens, s);
    else this.summon(lens, s);
    this.workshop.dress(lens, s.tick, worry, s.calm);
    if (a === 'intro1' && s.t < 82) lens.lightAt(v(5, 261, 20), 211);
    if ((a === 'intro4' && s.t < 158) || (a === 'intro9' && s.since(1) >= -8)) lens.lightAt(v(399, 310, -391), 445);
  }
}
