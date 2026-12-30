import type { Group } from 'three';
import { lerp } from '../../sim/math.ts';
import { beat, hop, type Shot } from '../stage/plan.ts';
import { Accents } from './accents.ts';
import { shade } from './air.ts';
import { CompanyMarks } from './company.ts';
import type { Company } from './doll.ts';
import { blink } from './features.ts';
import { joint, v, sin, PI } from './form.ts';
import { brassKey, finaleSign, Quilt, rocker, valise } from './furnishings.ts';
import type { Lens } from './lens.ts';
import { threadDyes } from './lock.ts';
import { frame, vowel } from './motion.ts';
import { Neighbour } from './neighbours.ts';
import { Penny } from './penny.ts';
import type { Prologue } from './prologue.ts';
import { reel } from './tailoring.ts';

/** Revisit the very same bench, needle, glasses, torn note and door.
 * Both endings are seekable. No state depends on the previous shot. */
export class Finale {
  readonly root: Group;
  private readonly home: Prologue;
  private readonly chair: Group;
  private readonly key: Group;
  private readonly bag: Group;
  private readonly rug: Quilt;
  private readonly marks: CompanyMarks;
  private readonly effects: Accents;
  private readonly thread: Group[];
  private readonly sign: Group;
  private readonly penny: Penny;
  private readonly auntie: Neighbour;
  private readonly contacts: ReturnType<typeof shade>[];

  constructor(lens: Lens, stage: Prologue) {
    this.home = stage;
    const k = lens.tools;
    const g = (this.root = joint(stage.root));
    this.chair = rocker(k, g);
    shade(g, -356, 0.4, -225, 315, 318, 0.56);
    this.rug = new Quilt(lens, g);
    this.sign = finaleSign(lens, g);
    this.key = brassKey(k, g);
    this.bag = valise(k, g);
    this.marks = new CompanyMarks(g);
    this.effects = new Accents(k, g);
    this.thread = threadDyes.map((dye) => reel(k, g, dye, 0, 0, 0, 0.64, true));
    this.penny = new Penny(k, g);
    this.auntie = new Neighbour(k, g, 'specs');
    this.contacts = [0, 1, 2].map(() => shade(g, 0, 1, 0, 198, 120, 0.69));
  }

  hide() {
    this.root.visible = this.key.visible = false;
  }

  private reset() {
    this.home.reset();
    this.root.visible = true;
    this.home.workshop.cup.visible = false;
    this.chair.rotation.set(0, 0.29, 0);
    this.sign.visible = this.key.visible = this.bag.visible = false;
    this.penny.root.visible = this.auntie.root.visible = false;
    this.rug.drape(-1);
    this.marks.clear();
    this.effects.clear();
    this.thread.forEach((r) => (r.visible = false));
    this.contacts.forEach((o) => (o.visible = false));
  }

  private door(lens: Lens, s: Shot, company: Company) {
    const { workshop, lock, machine } = this.home;
    const { t, calm } = s;
    const rise = beat(t, 155, 72);
    const open = beat(t, 216, 62);
    workshop.table.visible = machine.root.visible = false;
    workshop.door.rotation.y = -open * 1.45;
    lock.root.visible = rise < 1;
    lock.pose(253, calm, rise);
    this.marks.place(s, company, ({ root }, a, _actor, i) => {
      root.position.set(223 - 96 * i, 0, -126 + i * 21);
      a.yaw = 1.09;
      a.look = 0.74;
      a.gaze = 0.83;
      a.pitch = -0.41;
      a.blink = blink(t + i * 7, 42, 129, 173);
      a.gasp = 0.23 + 0.56 * rise;
    });
    this.thread.forEach((r, i) => {
      const when = 26 + i * 41;
      const show = beat(t, when, 22),
        seek = beat(t, 155, 66);
      r.visible = show > 0;
      r.scale.setScalar(0.69 * show);
      r.position.set(264 + i * 93 + seek * 65, 62 + hop(t, when, 41) * 62 - 62 * seek, -79 + 48 * seek);
      r.rotation.set(0, show * PI * 1.33, (0.08 + 0.31 * seek) * sin(4 * i + 0.044 * t));
    });
    if (!calm) this.effects.poof(t - 213, 411, 20, -251);
    const n = Math.max(0, s.count - 1);
    if (calm) frame(lens, s, [338 - n * 41, 267, -298, 1222 + n * 139, 0.13, 0.151]);
    else if (t < 129)
      frame(lens, s, [275 - n * 37, 225, -241, 1271 + n * 122, -0.127, 0.217], [337, 262, -301, 1068, 0.056, 0.146], beat(t, 3, 154));
    else if (t < 219) frame(lens, s, [404, 327, -334, 741, 0.135, 0.081], [404, 279, -366, 556, 0.03, 0.172], beat(t, 124, 90));
    else
      frame(lens, s, [342, 225, -217, 1102, 0.17, 0.142], [301 - n * 36, 219, -264, 1281 + n * 103, 0.039, 0.158], beat(t, 214, 64));
    lens.lightAt(v(373, 297, -278), 617);
  }
  private machine(lens: Lens, s: Shot, company: Company) {
    const { t, first, calm, tick } = s;
    const { letter, machine: m } = this.home;
    const door = first === 'door2',
      defeat = first === 'stitcher_end',
      cut = first === 'end1';
    const show = first === 'true1',
      read = first === 'true2',
      dawns = first === 'true3',
      key = first === 'true4';
    const lift = show ? beat(t, 107, 61) : read || dawns ? 1 : key ? 1 - beat(t, 47, 71) : 0;
    const extra = Math.max(0, s.count - 1);
    const time = key ? Math.min(t, 139) : cut ? Math.min(t, 93) : t;
    const stop = key ? 139 : 93;
    const drive =
      key || cut ? 0.5 + 6 * ((2 * time) / stop - (time / stop) ** 2) : door ? t * 0.068 : show ? beat(t, 0, 128) * 4.5 : 6.5;
    const relief = dawns ? beat(t, 123, 134) : key ? 1 : 0;
    const dropped = cut ? beat(t, 96, 115) : 0;
    m.pose({
      drive,
      work: cut || door,
      look: door || dawns ? -0.3 : -0.74,
      gaze: door ? -0.78 : show ? -0.49 + 0.41 * lift : dawns ? 0.41 - 0.94 * relief : key ? 0.17 + 0.53 * beat(t, 176, 62) : -0.22,
      anger: door ? 0.82 : 0.06,
      fear: door ? 0.06 : show ? 0.72 - 0.54 * lift : defeat ? 0.56 : dawns ? 0.95 - 0.71 * relief : 0.34,
      lips: vowel(s, 'stitcher'),
      smile: defeat || cut ? -0.13 : relief * 0.34 + 0.08,
      blink: (1 - dropped) * blink(t, 37, 133, 215, 305),
      nod: door ? 0.39 * beat(t, 113, 104) : 0.39 * relief + 0.28 * dropped - 0.14 * lift + 0.036 * sin(t * 0.17),
      tilt: door ? 0.19 * sin(t * 0.143) : 0.076 * sin(t * 0.08) + 0.31 * relief,
    });
    this.marks.place(s, company, ({ root }, a, _actor, i) => {
      root.position.set(-141 - i * 94, 0, 239 + 17 * i);
      a.look = 0.76;
      a.gaze = 0.85;
      a.pitch = -0.43;
      a.yaw = 0.63;
      a.blink = blink(t + i * 8, 80, 152, 221, 308);
      a.gasp = 0.49;
      a.smile = door ? 0.02 : 0.29;
      if ((cut || show || read || dawns) && !i) {
        // A player climbs onto the edge of the bench to lift the letter.
        // The cue is sampled by Films too, including if we arrive midway.
        const approach = show || cut;
        const climb = approach ? beat(t, 0, 59) : 1;
        const air = approach ? hop(t, 0, 64) : 0;
        root.position.set(-173 + 18 * climb, climb * 215 + air * 87, 240 - 109 * climb);
        if (air > 0.19) {
          a.anim = 'jump';
          a.index = Math.min(3, Math.floor(t / 16));
        }
        const up = cut ? hop(t, 43, 114) : lift;
        a.reach = [56 + up, 51 + 37 * up, 23];
        a.pitch = -0.39 + 0.28 * climb;
        a.gaze = 0.77 - 0.51 * climb;
        a.sheathed = true;
      }
    });
    if (show || read || dawns || key) {
      letter.pose(tick, -240, calm, true, true);
      letter.root.visible = lift > 0.003;
      letter.root.scale.setScalar(lift * 0.86);
      letter.root.position.set(lerp(-92, -37, lift), lerp(273, 300, lift), 148);
      letter.root.rotation.set(0.361, 0.044, -0.098 + 0.03 * sin(tick * 0.061));
    }
    if (defeat) frame(lens, s, [91, 331, 65, 429, 0.14, 0.141], [83, 349, 62, 256, -0.074, 0.02], beat(t, 9, 120));
    else if (door) {
      if (t < 114)
        frame(
          lens,
          s,
          [-20 - extra * 41, 163, 115, 1128 + extra * 112, -0.138, 0.13],
          [14, 181, 99, 1020, -0.013, 0.124],
          beat(t, 0, 111),
        );
      else frame(lens, s, [113, 332, 67, 454, -0.086, 0.12], [84, 344, 69, 272, -0.071, -0.043], beat(t, 119, 156));
    } else if (cut) {
      this.effects.ping(t - 92, 3, 251, 39, calm, 0.54);
      if (t < 69) frame(lens, s, [-45 - extra * 37, 188, 149, 1024 + extra * 96, 0.03, 0.127]);
      else if (t < 157) frame(lens, s, [1, 257, 35, 157, -0.45, 0.23], [1, 267, 34, 112, -0.27, 0.12], beat(t, 66, 88), 17);
      else frame(lens, s, [69, 349, 91, 436, 0.074, 0.03], [0, 320, 111, 601, -0.174, 0.13], beat(t, 147, 149));
    } else if (show) {
      if (t < 83) frame(lens, s, [-48 - extra * 39, 201, 133, 911 + extra * 111, 0.013, 0.161]);
      else frame(lens, s, [-23, 306, 108, 607, 0.09, 0.12], [-31, 311, 115, 498, 0.016, 0.104], beat(t, 80, 187), 9);
    } else if (read) {
      frame(lens, s, [-37, 352, 137, 324, 0.114, 0.263], [-39, 351, 135, 262, -0.041, 0.18], beat(t, 11, 371));
    } else if (dawns) {
      if (t < 123) frame(lens, s, [96, 347, 64, 223, 0.21, 0.09], [89, 345, 63, 267, 0.15, 0.01], beat(t, 9, 107));
      else frame(lens, s, [61, 348, 95, 453, 0.14, 0.036], [34, 336, 108, 527, 0.037, 0.126], beat(t, 117, 176));
    } else if (key) {
      const turn = beat(t, 187, 62);
      const entry = beat(t, 241, 78);
      if (t < 81) this.home.workshop.table.visible = false;
      if (t < 81) frame(lens, s, [226, 351, 36, 224, 1.297, 0.106], [229, 349, 21, 179, 1.16, 0.069], beat(t, 3, 76));
      else if (t < 175) frame(lens, s, [2, 261, 42, 174, -0.47, 0.147], [1, 260, 38, 134, -0.29, 0.21], beat(t, 83, 55));
      else {
        m.root.visible = this.home.workshop.table.visible = false;
        const key = this.key;
        key.visible = true;
        this.home.workshop.door.rotation.y = -1.3 * entry;
        key.position.set(-350, 254, 79 + 46 * (1 - turn));
        key.rotation.set(0, 0, -PI * 1.29 * turn);
        this.home.workshop.door.add(key);
        if (t < 251) frame(lens, s, [256, 255, -324, 271, 0.58, 0.099], [251, 258, -307, 216, 0.78, 0.052], beat(t, 172, 81));
        else frame(lens, s, [358, 297, -331, 714, 0.21, 0.096], [391, 304, -364, 868, 0.19, 0.081], beat(t, 256, 96));
        lens.lightAt(v(369, 271, -289), 558);
      }
    }
  }
  private homecoming(lens: Lens, s: Shot, company: Company) {
    const { workshop, letter, woman: w, machine: m, feet } = this.home;
    const { first, t, tick, calm } = s;
    const back = s.id === 'truth';
    const end = !first;
    const alone = first === 'end4';
    const n = Math.max(0, s.count - 1);
    const stroke = s.at.card.lines.length > 1 ? s.since(1) : -1;
    const enter = first === 'end2' ? beat(t, 34, 108) : 1;
    const travel = end ? 1 : beat(t, 9, 201);
    const sit = back ? (end ? 1 : beat(t, 205, 52)) : 0;
    workshop.door.rotation.y = -1.41 * enter;
    this.chair.rotation.x = back || calm ? 0 : 0.076 * sin(tick * 0.054);
    m.pose({
      drive: 6.5,
      work: false,
      look: back ? -0.76 : -0.46,
      blink: back ? blink(t, 45, 177, 261, 366) : 0,
      smile: back ? 0.51 : 0.06,
      gaze: 0.58 * travel,
      nod: back ? -0.32 * travel : 0.22,
      tilt: back ? -0.24 * sit : 0.14,
    });
    this.marks.place(s, company, ({ root }, a, actor, i) => {
      root.position.set(end ? n * 64 - i * 128 : back ? 287 - i * 112 : -113 - i * 113, actor.lift ?? 0, 317 + (i % 2) * 51);
      root.scale.x = Math.abs(root.scale.x) * (back && !end ? -1 : 1);
      a.yaw = end ? 0.08 : 0.52;
      a.pitch = end ? -0.027 : -0.34;
      a.look = end ? 0.06 : 0.46;
      a.gaze = end ? 0.071 : 0.71;
      a.blink = blink(t + i * 14, 127, 219, 281, 394);
      a.smile = back || end ? 0.56 : 0.12;
      a.gasp = back || end ? 0.51 : 0.19;
    });
    if (back) {
      const wave = end ? 0.86 : beat(t, 46, 21) - beat(t, 128, 36);
      const pos = end ? 1 : beat(t, 0, 88);
      const x = lerp(412, -129, end ? 1 : beat(t, 76, 134));
      const z = -643 + 417 * pos + 98 * travel;
      const walk = end || calm ? 0 : sin(t * 0.239) * (1 - sit);
      const carry = sit < 1 ? 53.75 * sit : undefined;
      w.root.position.set(x, 0, z);
      w.root.visible = true;
      w.root.rotation.y = end ? 0 : -0.79 * hop(t, 54, 159);
      w.pose({
        t: tick,
        yaw: end ? 0.14 : 0.31 * travel - 0.31 * hop(t, 76, 73),
        nod: 0.06 + 0.16 * travel + 0.07 * hop(stroke, 59, 41),
        tilt: 0.011 + 0.065 * sin(t * 0.044),
        look: 0.24 + 0.34 * travel,
        gaze: -0.27 * travel,
        blink: blink(t, 56, 144, 259, 368, 471),
        lips: vowel(s, 'seamstress'),
        smile: 0.49,
        wave,
        step: walk,
        carry,
        left: wave > 0 ? [-143 + 17 * wave * sin(t * 0.24), 183 + 169 * wave, 72] : undefined,
      });
      feet.visible = true;
      feet.position.set(x, 0.4, z);
      const bag = this.bag;
      bag.visible = true;
      // The wrist follows the stride. Hang the handle from the actual
      // grip so neither the turn in the doorway nor a seek breaks contact.
      bag.rotation.set(-0.12 * walk, w.root.rotation.y, 0, 'YXZ');
      if (carry === undefined) bag.position.set(x + 139, 0, z + 36.5);
      else {
        w.hands[1]!.grip.getWorldPosition(bag.position);
        this.root.worldToLocal(bag.position);
        bag.position.sub(v(0, 96, 0).applyQuaternion(bag.quaternion));
        bag.position.y = Math.max(0, bag.position.y);
      }
      const shadow = this.contacts[2]!;
      shadow.visible = true;
      shadow.position.set(bag.position.x, 1.01, bag.position.z);
      shadow.rotation.set(-PI / 2, bag.rotation.y, 0, 'YXZ');
      if (!end) {
        if (t < 83)
          frame(lens, s, [409, 295, -311, 1081, 0.54, 0.091, 0.96], [359, 312, -243, 958, 0.56, 0.036, 0.98], beat(t, 0, 94));
        else if (t < 163) {
          m.root.visible = workshop.table.visible = false;
          frame(lens, s, [x, 397, z + 19, 532, -0.72, 0.043], [x - 16, 381, z + 32, 509, -0.51, 0.036], beat(t, 83, 88));
        } else if (t < 204) frame(lens, s, [20, 365, -50, 794, 0.302, 0.109], [2, 361, -18, 733, 0.132, 0.086], beat(t, 157, 51));
        else if (stroke < 0) frame(lens, s, [-68, 356, -3, 722, 0.14, 0.136], [-77, 364, 19, 658, 0.03, 0.09], beat(t, 183, 139));
        else frame(lens, s, [-93, 386, -12, 511, 0.12, 0.04], [-55, 388, 17, 563, 0.15, 0.023], beat(stroke, 0, 236));
      }
    } else if (first === 'end2') {
      m.root.visible = workshop.table.visible = false;
      frame(lens, s, [401, 298, -328, 837, -0.05, 0.06], [364, 272, -219, 1133, 0.152, 0.176], beat(t, 6, 177));
    } else {
      this.rug.drape(first === 'end3' ? t - 6 : 196);
      if (first === 'end3') {
        this.effects.ping(t - 201, 188, 308, 123, calm, 0.51);
        frame(lens, s, [-13 - n * 47, 231, 63, 1124 + n * 127, 0.114, 0.067], [6 - n * 36, 214, 89, 931 + n * 111, 0.02, 0.153]);
      }
      if (alone) {
        letter.root.visible = true;
        letter.pose(tick, 348, calm);
        if (stroke < 0) {
          workshop.table.visible = m.root.visible = letter.root.visible = this.rug.mesh.visible = false;
          frame(lens, s, [-341, 173, -183, 697, 0.34, 0.108, 0.93], [-366, 179, -206, 603, 0.23, 0.092, 0.96], beat(t, 0, 218), 14);
        } else frame(lens, s, [-98, 259, 111, 438, 0.11, 0.52], [-106, 265, 116, 344, -0.05, 0.493], beat(stroke, 0, 185));
      }
    }
    if (end) {
      const d = n * 64 + 188,
        skip = 27 * hop(t % 71, 4, 31);
      this.penny.root.visible = this.auntie.root.visible = this.sign.visible = true;
      this.auntie.root.position.set(-d, 0, 295);
      this.penny.root.position.set(d, 0, 295);
      this.contacts.slice(0, 2).forEach((p, i) => {
        p.position.set(i ? d : -d, 1, 295);
        p.visible = true;
      });
      this.penny.pose({
        t,
        lift: skip,
        yaw: -0.14,
        smile: 0.52,
        look: -0.22,
        shock: (0.57 * skip) / 27,
        blink: blink(t, 129, 246),
        point: 0.76,
      });
      this.auntie.pose({ t, yaw: 0.28, look: 0.32, wave: 0.84, smile: 0.48, blink: blink(t, 72, 229) });
      this.sign.position.set(5, 589 + (calm ? 0 : 454 * (1 - beat(t, 0, 36)) - 12 * hop(t, 35, 21)), 348);
      this.sign.rotation.z = calm ? 0 : sin(t * 0.11) * 0.032 * (1 - beat(t, 86, 81));
      frame(lens, s, [0, 282, 158, 1463 + n * 31, 0.017, 0.137], [0, 274, 173, 1543 + n * 27, -0.033, 0.183], beat(t, 18, 246), 5);
      lens.lightAt(v(-16, 256, 72), 712);
    }
  }

  perform(lens: Lens, s: Shot, company: Company) {
    this.reset();
    const spring = s.id === 'truth' && s.first !== 'stitcher_end';
    const thaw = spring ? (s.first === 'true4' ? beat(s.t, 144, 147) : s.first === 'true5' || !s.first ? 1 : 0) : 0;
    const workshop = (s.first.startsWith('true') && s.first !== 'true5') || ['stitcher_end', 'end1', 'door2'].includes(s.first);
    if (s.first === 'door1') this.door(lens, s, company);
    else if (workshop) this.machine(lens, s, company);
    else this.homecoming(lens, s, company);
    const focus = lens.lampTarget.clone(),
      extent = lens.extent;
    this.home.workshop.dress(lens, s.tick, s.id === 'door' ? 0.67 : workshop ? 0.31 : 0, s.calm, thaw);
    if (s.first === 'door1' || (s.first === 'true4' && s.t >= 175) || !s.first) lens.lightAt(focus, extent);
  }
}
