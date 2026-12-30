import { Group, type Object3D } from 'three';
import { lerp } from '../../sim/math.ts';
import { beat, hop, sat, type Shot } from '../stage/plan.ts';
import { rapier } from './duel.ts';
import { mount, palmCurl } from './combat.ts';
import { Baron } from './baron.ts';
import { Accents } from './accents.ts';
import { CompanyMarks } from './company.ts';
import type { Company } from './doll.ts';
import { Court } from './court.ts';
import { shade } from './air.ts';
import { blink, Hose } from './features.ts';
import { v, joint, sin, PI, sides } from './form.ts';
import type { Lens } from './lens.ts';
import { frame, vowel } from './motion.ts';
import { Penny } from './penny.ts';
import { baton } from './tailoring.ts';

export class Auditorium {
  readonly root: Group;
  readonly court: Court;
  private readonly marks: CompanyMarks;
  private readonly effects: Accents;
  readonly baron: Baron;
  readonly penny: Penny;
  readonly prize: Group;
  readonly baronShade: ReturnType<typeof shade>;
  readonly pennyShade: ReturnType<typeof shade>;
  readonly threadShade: ReturnType<typeof shade>;
  private readonly needle: Group;
  private readonly loose: Hose;
  private readonly bootShades: ReturnType<typeof shade>[] = [];

  constructor(lens: Lens, parent: Object3D) {
    const k = lens.tools;
    const g = (this.root = joint(parent));
    this.court = new Court(lens, g, 720);
    this.marks = new CompanyMarks(g);
    this.effects = new Accents(k, g);
    this.baron = new Baron(k, g);
    const hand = this.baron.hands[1]!;
    this.needle = mount(rapier(k, hand.grip, false), hand);
    this.penny = new Penny(k, g);
    this.prize = baton(k, g);
    this.loose = new Hose(k, g, 2.6, 0xda2544, 'silk');
    this.baronShade = shade(g, 0, 0.9, 0, 312, 196, 0.53);
    this.pennyShade = shade(g, 0, 0.85, 0, 179, 138, 0.68);
    this.threadShade = shade(g, 0, 0.8, 0, 118, 79, 0.51);
    for (const d of sides) this.bootShades.push(shade(g, 54 * d, 1, 0, 101, 124, 0.76));
  }

  private oath(lens: Lens, s: Shot) {
    const b = this.baron,
      p = this.penny;
    const { t, tick } = s;
    const oath = s.since(0),
      aside = s.since(1),
      deny = s.since(2),
      retort = s.since(3);
    const catchIt = hop(t, 17, 21);
    const catchUp = beat(t, 19, 37),
      tug = beat(oath, 103, 83);
    const crook = beat(aside, 47, 31);
    const glance = beat(aside, -17, 25),
      indignant = beat(deny, -16, 23);
    const turn = hop(deny, 7, 39),
      check = beat(deny, 87, 25);
    const jump = hop(retort, -9, 36),
      tie = beat(retort, -7, 39);
    const drop = beat(retort, -68, 53);
    const who = s.voice;
    const step = beat(aside, -8, 27);
    const flick = tug * 0.79 - 0.41 * check;
    b.root.position.set(96, 0, -7);
    b.pose({
      t: tick,
      pose: drop ? 'shock' : aside < -9 ? 'swear' : deny < 85 ? 'hold' : 'inspect',
      previous: drop ? 'inspect' : aside < -9 ? 'hold' : deny < 85 ? 'swear' : 'hold',
      progress: drop ? drop : aside < -9 ? catchUp : deny < 85 ? beat(aside, -9, 33) : check,
      emotion: 0.29 - 0.18 * glance + 0.85 * indignant - 0.95 * check,
      surprise: 0.15 * catchIt + crook * 0.54 * (1 - indignant) + check * 0.8,
      yaw: -0.117 - 0.51 * glance + 0.21 * indignant + 0.31 * check,
      tilt: 0.156 * turn - 0.047 * tug + 0.12 * check,
      nod: 0.21 * catchIt - 0.16 * catchUp + 0.21 * glance + 0.13 * check + 0.048 * sin(t * 0.046),
      lift: 32 * turn,
      stretch: 1 - 0.13 * catchIt + 0.07 * hop(t, 38, 25) + 0.07 * hop(oath, 127, 55) + 0.13 * turn - 0.08 * hop(deny, 84, 19),
      lips: vowel(s, 'baron'),
      speech: who === 'baron',
      blink: blink(t, 23, 116, 260, 384, 477, 627),
      look: 0.103 - 0.85 * glance + 0.73 * check + 0.61 * hop(deny, 112, 19) - 0.79 * hop(deny, 136, 19),
      gaze: 0.31 - 0.64 * glance - 0.45 * check,
      twitch: flick + 0.057 * sin(t * 0.12),
    });
    p.root.position.set(-287 + 52 * step - 13 * jump, 0, 45);
    p.pose({
      t: tick,
      yaw: 0.47 - 0.116 * jump,
      tilt: 0.16 * crook - 0.13 * jump + 0.047 * sin(t * 0.06),
      look: 0.71,
      gaze: 0.56 - 0.99 * jump,
      nod: -0.11 + 0.14 * jump,
      step: sin(PI * step),
      tied: tie,
      shock: jump,
      sass: glance - jump,
      lift: 46 * jump,
      smile: 0.19 + 0.28 * crook + 0.31 * beat(retort, 29, 18),
      blink: blink(t, 88, 296, 422, 565, 657),
      lips: vowel(s, 'penny'),
      point: beat(aside, 12, 25) - beat(aside, 96, 19),
    });
    const r = this.prize;
    const held = b.hands[0]!.grip.getWorldPosition(v());
    const catchAt = sat(t / 19);
    const wind = beat(deny, 109, 52);
    const snap = drop;
    const toGround = hop(retort, -68, 53);
    r.position.set(
      lerp(held.x + 507 * (1 - catchAt), -64, snap),
      lerp(held.y + 133 * (1 - catchAt * catchAt), 44, snap) + 82 * toGround,
      lerp(held.z, 24, snap),
    );
    r.rotation.set(
      0.09 * wind * (1 - snap),
      0.54 * catchAt + 0.51 * wind + 1.2 * snap + (s.calm ? 0 : 4 * PI * tie),
      -(1 - catchAt) * PI * 2 + (-0.11 - 0.19 * tug + wind * 0.28) * (1 - snap) - 2 * PI * snap,
    );
    // Penny's bow unwinds from the landed spindle. Both ends of the
    // thread are anchored to the models, clear of the faces and captions.
    const length = beat(retort, -19, 12) - beat(retort, 24, 12);
    if (length > 0) {
      const at = r.position;
      const end = p.body.localToWorld(v(53, -34 + tie * 15, 19));
      const start = v(at.x - 19, at.y + 38 + 24 * tie, at.z + 12);
      const finish = start.clone().lerp(end, length);
      const mid = start.clone().lerp(finish, 0.5);
      this.loose.body.visible = true;
      this.loose.set([start.x, start.y, start.z], [mid.x, mid.y - 34 * length, mid.z + 39 * length], [finish.x, finish.y, finish.z]);
    }
    if (oath < 71) frame(lens, s, [-19, 146, 4, 926, -0.26, 0.259], [-29, 157, 17, 854, -0.116, 0.137], beat(t, -2, 96));
    else if (aside < 0) frame(lens, s, [116, 161, 43, 597, -0.19, 0.056], [102, 166, 61, 577, -0.074, -0.074], beat(oath, 65, 153), 13);
    else if (deny < 0) frame(lens, s, [-250, 84, 61, 365, 0.07, 0.027], [-218, 97, 62, 368, 0.22, -0.027], beat(aside, 8, 132), 18);
    else if (retort < -21) {
      if (deny < 96) frame(lens, s, [42, 137, 29, 527, -0.38, 0.04], [75, 154, 56, 384, -0.275, -0.133], beat(deny, 0, 91));
      else frame(lens, s, [87, 157, 91, 231, -0.176, 0.037], [80, 157, 88, 276, -0.087, 0.08], beat(deny, 101, 74), 17);
    } else frame(lens, s, [-176, 115, 42, 492, 0.075, 0.174], [-230, 95, 53, 387, 0.155, 0.086], beat(retort, -5, 114));
  }

  private audience(lens: Lens, s: Shot, company: Company) {
    const { t, tick, first, voice, calm } = s;
    const halt = first === 'halt',
      lesson = first === 'warning',
      last = !halt && !lesson;
    const { baron: b, penny: p, marks, effects } = this;
    const boss = s.actors.find((a) => a.key === 'baron')!;
    const friend = s.actors.find((a) => a.role.kind === 'friend')!;
    const lift = boss.lift ?? 0,
      skip = friend.lift ?? 0;
    b.root.position.set(boss.x, 0, boss.y / 0.62);
    p.root.position.set(friend.x, 0, friend.y / 0.62);
    const boast = beat(t, 88, 30);
    const aside = halt ? s.since(1) : 0;
    const pounce = halt ? s.since(2) : 0;
    const sit = beat(aside, -14, 31);
    const fury = beat(pounce, -5, 20);
    const land = beat(t, 105, 24);
    const move = beat(t, 45, 71),
      jump = hop(t, 45, 71);
    const hit = hop(t, 196, 42);
    const look = beat(t, 57, 24),
      snap = beat(t, 154, 25);
    const reply = last ? s.since(1) : 0;
    const change = beat(reply, -7, 25);
    const seats = Math.max(0, s.count - 1);

    marks.place(s, company, (doll, a, actor, i) => {
      const root = doll.root;
      const dodge = actor.role.anim === 'dodge';
      const mock = last ? look : 0;
      if (i > 0) {
        // Keep the back row in the clear between the two towers of buttons.
        root.position.x = -219 - i * 69 - 13 * (lesson ? land : last ? 1 : 0);
        root.position.z = 97 + i * 73;
        a.yaw = 0.54;
        a.look = 0.69;
        a.gaze = lesson ? 0.21 + 0.68 * jump : 0.32 - 0.83 * mock;
        a.blink = blink(t + i * 7, 8, 114, 218, 311, 372);
        a.gasp = 0.41 + (lesson ? 0.43 * jump : 0);
        a.smile = last ? 0.43 : 0.17;
        if (last) {
          const recoil = hop(t, 207 + 5 * i, 29);
          const gasp = beat(t, 180 + 4 * i, 34);
          a.gaze += 1.28 * gasp - 0.64 * recoil;
          a.blink *= blink(t, 215 + 5 * i);
          a.smile -= 0.68 * gasp;
          a.gasp += 0.31 * gasp;
          a.pitch = -0.19 * gasp;
          root.scale.y *= 1 - 0.22 * recoil;
          root.rotation.z += recoil * 0.17;
        }
        return;
      }
      a.look = 0.62;
      a.gaze = halt ? 0.47 : lesson ? 0.25 + 0.72 * jump : 0.41 - 0.99 * mock + 0.91 * snap;
      a.pitch = -0.09 - 0.16 * (lesson ? jump : 0) + 0.32 * mock * (1 - snap);
      a.yaw = 0.49;
      if (halt) {
        a.tilt = 0.09 * hop(t, 6, 58) - 0.085 * sit;
        a.gasp = 0.42 + 0.37 * hop(t, 3, 31) + 0.24 * hop(pounce, 11, 47);
        a.smile = 0.07 + 0.45 * sit - 0.39 * fury;
        a.blink = blink(t, 29, 174, 262, 417);
      }
      if (lesson) {
        root.position.z += 48 * hop(t, 72, 61);
        // The roll carries a little momentum. Check the lunge at the gold
        // stitching on his side, leaving room for even the long hook.
        root.position.x += 61 * (beat(t, 100, 29) - beat(t, 224, 44));
        if (dodge) {
          root.scale.x = Math.abs(root.scale.x);
          a.roll = beat(t, 78, 47) * 2 * PI;
          a.blink = 0;
          root.position.y += 9 * sin(a.roll) ** 2;
        } else if (actor.role.anim !== 'attack1') {
          a.blink = blink(t, 48, 126, 216);
          a.smile = 0.09 + 0.52 * beat(t, 206, 18);
          a.gasp = 0.44 + 0.49 * jump;
        }
        if (actor.role.anim === 'attack1' && actor.role.frame === 2) a.attack = 0.011;
      }
      if (last) {
        const duck = hop(t, 211, 28);
        const flinch = beat(t, 211, 19);
        root.position.x += flinch * 23;
        root.scale.y *= 1 - 0.32 * duck;
        root.scale.x *= 1 + 0.13 * duck;
        a.blink = blink(t, 28, 108, 174, 225);
        a.smile = 0.34 - 0.69 * look + 0.49 * change;
        a.gasp = 0.24 + 0.36 * snap;
        a.tilt = 0.16 * look - 0.26 * snap + 0.27 * duck;
        a.pitch -= 0.24 * flinch;
        a.gaze -= 0.21 * flinch;
        a.look = 0.58 - 0.76 * beat(t, 116, 25) + 0.73 * snap;
      }
    });

    const shared = { t: tick, stretch: boss.stretch, lift, lips: vowel(s, 'baron'), speech: voice === 'baron' };
    const pal = { t: tick, lift: skip, lips: vowel(s, 'penny'), tied: 1 };
    if (halt) {
      b.pose({
        ...shared,
        previous: t < 88 ? 'ready' : aside < -17 ? 'stop' : pounce < -5 ? 'boast' : 'fret',
        pose: t < 88 ? 'stop' : aside < -17 ? 'boast' : pounce < -5 ? 'fret' : 'hands',
        progress: t < 88 ? beat(t, 0, 19) : aside < -17 ? boast : pounce < -5 ? sit : fury,
        yaw: -0.52 + 0.34 * boast + 0.78 * sit - 0.28 * fury,
        tilt: 0.12 * hop(t, 0, 29) - 0.12 * sit + 0.22 * fury,
        nod: 0.19 - 0.32 * boast + 0.22 * sit - 0.26 * hop(pounce, 15, 44),
        emotion: 0.97 - 0.68 * boast - 0.18 * sit + 0.85 * fury,
        surprise: 0.031 + 0.6 * (sit - fury),
        look: -0.81 + 0.51 * boast + 1.03 * sit,
        gaze: -0.46 + 0.77 * boast - 0.61 * sit,
        blink: blink(t, 81, 169, 285, 348, 429),
        twitch: 0.35 * boast + 0.22 * sit - 0.81 * fury,
      });
      p.pose({
        ...pal,
        look: -0.75 + 0.71 * sit - 0.79 * fury,
        shock: 0.58 * fury,
        sass: sit - 0.68 * fury,
        yaw: -0.41 + 0.36 * sit - 0.39 * fury,
        tilt: -0.06 + 0.21 * sit - 0.36 * fury,
        smile: 0.16 + 0.39 * sit,
        nod: -0.09 + 0.11 * hop(aside, 7, 52),
        gaze: 0.49 - 0.43 * sit + 0.64 * fury,
        blink: blink(t, 103, 214, 293, 394),
      });
      if (calm) frame(lens, s, [-42 - seats * 24, 124, 21, 1024 + seats * 114, 0.01, 0.19]);
      else if (t < 112)
        frame(
          lens,
          s,
          [-19 - seats * 34, 117, 30, 946 + seats * 116, -0.08, 0.163],
          [36, 132, 13, 767, -0.18, 0.09],
          beat(t, 7, 104),
        );
      else if (aside < 0) frame(lens, s, [57, 130, 21, 491, -0.24, 0.01], [79, 161, 63, 329, -0.143, -0.135], beat(t, 110, 167), 15);
      else if (pounce < 0) frame(lens, s, [318, 97, 63, 332, -0.21, 0.06], [315, 98, 60, 305, -0.081, 0.045], beat(aside, 0, 67));
      else frame(lens, s, [150, 163, 37, 503, 0.134, 0.031], [107, 166, 66, 412, 0.246, -0.053], beat(pounce, 1, 66));
    } else if (lesson) {
      b.pose({
        ...shared,
        pose: t < 41 ? 'fold' : t < 110 ? 'leap' : t < 188 ? 'ready' : 'shock',
        previous: t < 41 ? 'hands' : t < 110 ? 'fold' : t < 188 ? 'leap' : 'ready',
        progress: t < 41 ? beat(t, 1, 33) : t < 110 ? beat(t, 41, 18) : t < 188 ? beat(t, 110, 22) : beat(t, 188, 18),
        yaw: 0.31 - 0.91 * beat(t, 0, 29) + 1.09 * land,
        tilt: -(boss.lean ?? 0),
        nod: 0.16 + 0.23 * jump - 0.15 * hit,
        look: 0.74 - 1.51 * beat(t, 0, 16) + 1.5 * land,
        gaze: -0.41 - 0.58 * jump + 0.73 * hit,
        blink: blink(t, 43, 118, 201, 213, 219),
        twitch: 0.2 + 0.6 * jump - 0.83 * hit,
        emotion: 0.85 - 0.53 * move - 0.3 * hit,
        surprise: 0.35 * jump + 0.71 * hit,
      });
      p.pose({
        ...pal,
        look: -0.81,
        shock: 0.54 * hit,
        sass: 0.53,
        yaw: -0.47,
        tilt: 0.127 * sin(t * 0.078),
        smile: 0.44,
        nod: -0.048 - 0.19 * jump,
        gaze: 0.83 * jump + 0.07,
        blink: blink(t, 24, 129, 240),
      });
      effects.mark(t, calm);
      if (!calm) effects.poof(t - 116, -186, 1, 19);
      effects.ping(t - 196, -96, 92, 88, calm, 0.87);
      const jolt = calm ? 0 : s.jolt * sin(t * 0.84);
      if (calm) frame(lens, s, [-27 - seats * 20, 189, 18, 1120 + seats * 101, 0.02, 0.16]);
      else if (t < 147)
        frame(
          lens,
          s,
          [6 - seats * 27, 139 + jump * 98 + jolt, 22, 962 + seats * 117 + 202 * jump, 0.041, 0.161],
          [-19 - seats * 27, 132 + jump * 98 + jolt, 21, 975 + seats * 121 + 202 * jump, -0.042, 0.19],
          move,
          7,
        );
      else frame(lens, s, [-74, 122 + jolt, 46, 637, 0.13, 0.096], [-131, 119 + jolt, 37, 627, 0.026, 0.058], beat(t, 175, 74), 10);
    } else {
      b.pose({
        ...shared,
        pose: t < 58 ? 'boast' : t < 154 ? 'fold' : 'hands',
        previous: t < 58 ? 'shock' : t < 154 ? 'boast' : 'fold',
        progress: t < 58 ? beat(t, 0, 25) : t < 154 ? look : snap,
        emotion: 0.29 - 0.28 * look + 0.98 * snap,
        surprise: 0.77 * (look - snap),
        yaw: 0.44 - 0.16 * look + 0.17 * snap,
        tilt: -0.17 * look + 0.31 * snap - 0.14 * hop(t, 211, 37),
        nod: 0.041 + 0.41 * look - 0.53 * snap + 0.051 * sin(t * 0.11),
        blink: blink(t, 48, 68, 156, 215),
        look: 0.71,
        gaze: -0.39 - 0.55 * look + 0.76 * snap - 0.45 * beat(t, 206, 31),
        twitch: 0.13 + 0.76 * look - 0.87 * snap + 0.19 * sin(t * 0.44) * snap,
      });
      p.pose({
        ...pal,
        look: -0.69 + 0.72 * change,
        yaw: -0.54 + 0.48 * change,
        gaze: 0.39 * (1 - change),
        nod: -0.12,
        shock: 0.41 * snap,
        sass: 0.62 + 0.37 * change,
        tilt: 0.13 - 0.22 * change,
        smile: 0.36 + 0.31 * change,
        blink: blink(t, 72, 168, 270, 327),
      });
      effects.tracks(t);
      if (t >= 146) this.unsheathe(t, calm);
      if (calm) frame(lens, s, [-47 - seats * 26, 184, 19, 1104 + seats * 107, 0.028, 0.183]);
      else if (t < 61) frame(lens, s, [-65, 129, 25, 694, -0.02, 0.061], [-81, 111, 36, 597, 0.16, 0.147]);
      else if (t < 146) frame(lens, s, [-35, 57, 77, 445, 0.154, 0.439], [-4, 39, 97, 313, 0.267, 0.57], beat(t, 61, 82), 10);
      else if (t < 201) frame(lens, s, [-159, 146, 76, 384, 0.22, 0.088], [-161, 157, 71, 284, 0.182, -0.085], beat(t, 146, 53));
      else if (t < 220) frame(lens, s, [-55, 226, 44, 765, 0.13, -0.124], [-61, 154, 46, 668, 0.124, -0.11], beat(t, 201, 21), 10);
      else if (reply < 0) frame(lens, s, [-61, 154, 46, 668, 0.124, -0.11], [-45, 161, 47, 578, 0.076, -0.105], beat(t, 220, 60), 10);
      else frame(lens, s, [281, 86, 8, 342, -0.156, 0.032], [278, 98, -2, 304, -0.052, 0.084], beat(reply, 3, 63));
    }
    this.contacts(lift, skip);
  }

  /** While the Baron is staring at the muddy prints he reaches behind
   * the cushion. The point clears his pins before the wrist turns over. */
  private unsheathe(t: number, calm: boolean) {
    const find = beat(t, 146, 27);
    const grasp = t >= 173;
    const pull = beat(t, 174, 31);
    const flick = beat(t, 193, 28);
    const attack = beat(t, 208, 21);
    const settle = beat(t, 229, 19);
    const blade = this.needle;
    const hand = this.baron.hands[1]!;
    blade.visible = grasp;
    const x = 125 - 73 * find + 107 * pull + 17 * attack - 27 * settle;
    const y = -62 + 41 * find + 76 * pull - 72 * attack + 21 * settle;
    const z = 34 - 154 * find + 196 * flick;
    hand.pose(
      [102, -3, 17],
      [154 + 34 * pull - 21 * settle, -5 - 31 * find + 51 * pull - 57 * attack, 19 - 111 * find + 116 * flick],
      [x, y + 2 * sin(t * 0.11), z],
      2.4 + 0.58 * find - 1.18 * pull - 0.53 * flick - 1.17 * attack + 0.46 * settle,
      0.03 * (1 - find),
      0.15 + (palmCurl - 0.15) * find,
      grasp ? 'grip' : 'open',
      0.31 + 0.68 * find,
    );
    if (t < 233 || t > 279) return;
    const end = blade.localToWorld(v(0, 162, 0));
    this.effects.ping(t - 233, end.x, end.y, end.z + 6, calm, 0.49);
  }

  private warning(lens: Lens, s: Shot) {
    const { t } = s;
    const { baron: b, penny: p, prize } = this;
    const turn = beat(t, 116, 28);
    const tug = beat(t, 226, 42);
    const skip = hop(t, 283, 43);
    const scold = beat(t, 298, 24);
    b.root.position.set(96, 0, -8);
    b.pose({
      t,
      pose: t < 224 ? 'swear' : 'hold',
      previous: t < 224 ? 'inspect' : 'swear',
      progress: t < 224 ? turn : tug,
      look: -0.42 - 0.35 * tug,
      gaze: 0.09 - 0.69 * tug,
      yaw: -0.18 - 0.35 * tug,
      nod: -0.14 * turn + 0.29 * tug,
      tilt: 0.097 * turn - 0.16 * scold,
      twitch: 0.58 * turn - 0.69 * scold,
      emotion: 0.26 + 0.6 * scold,
      surprise: 0.34 * skip,
      blink: blink(t, 58, 138, 272, 348),
    });
    p.root.position.set(-244, 0, 58);
    p.pose({
      t,
      yaw: 0.46 - 0.29 * scold,
      tilt: 0.17 - 0.27 * skip,
      look: 0.62 - 0.28 * scold,
      gaze: 0.52 - 0.65 * scold,
      smile: 0.12 - 0.38 * turn,
      shock: skip,
      blink: blink(t, 59, 181, 296, 385),
      lift: skip * 37,
      tied: 1,
      sass: 1 - skip,
      point: scold,
    });
    prize.visible = true;
    prize.position.copy(b.hands[0]!.grip.getWorldPosition(v()));
    prize.rotation.set(0.08, 0.11, -0.21 + 0.27 * tug);
    if (t < 115) frame(lens, s, [24, 136, 27, 864, 0.06, 0.16], [-24, 146, 43, 676, -0.04, 0.056], beat(t, 0, 115));
    else if (t < 244) frame(lens, s, [45, 194, 72, 431, -0.18, 0.016], [66, 168, 91, 372, -0.09, -0.081], beat(t, 114, 125));
    else frame(lens, s, [-173, 124, 67, 544, 0.22, 0.12], [-225, 97, 83, 353, 0.09, 0.031], beat(t, 245, 127));
    this.contacts(0, skip * 37);
  }

  private red(lens: Lens, s: Shot, company: Company) {
    const { t, tick, at, calm } = s;
    const { baron: b, penny: p, prize: r, marks, effects } = this;
    const first = at.index === 0,
      flop = at.index === 1,
      word = at.index === 2,
      gift = at.index === 3;
    const extra = Math.max(0, s.count - 1);
    const boss = s.actors.find((a) => a.key === 'baron')!;
    const neighbour = s.actors.find((a) => a.role.kind === 'friend' && a.role.who === 'penny');
    const lift = boss.lift ?? 0,
      skip = neighbour?.lift ?? 0;
    const sag = first ? beat(t, 57, 124) : flop ? beat(t, 10, 95) : word ? 1 - beat(t, 7, 37) : 0;
    const watch = word ? beat(t, 33, 29) - beat(t, 186, 41) : 0;
    const release = gift ? beat(t, 15, 106) : 0;
    const send = gift ? hop(t, 15, 106) : 0;
    const sigh = word ? beat(t, 144, 139) : 0;
    const joy = gift ? beat(t, 109, 23) : 0;
    b.root.position.set(105, 0, -10);
    b.pose({
      t: tick,
      pose: first || flop ? 'fold' : word ? 'hold' : 'reach',
      previous: first ? 'boast' : flop ? 'fret' : word ? 'fold' : 'hold',
      progress: first || flop ? sag : word ? beat(t, 18, 39) : beat(t, 7, 38),
      lips: vowel(s, 'baron'),
      speech: s.voice === 'baron',
      yaw: -0.29 + 0.19 * sag - 0.15 * watch - 0.13 * sigh - 0.16 * release,
      emotion: 0.05 * sag,
      surprise: first ? 0.75 - 0.37 * sag : 0.49 * sag + 0.24 * watch + 0.47 * sigh,
      look: -0.66 + 0.53 * sag,
      gaze: -0.34 - 0.51 * sag + 0.48 * watch + 0.71 * release - 0.54 * sigh,
      blink: blink(t, 33, 126, 251) * (flop ? 1 - beat(t, 53, 47) + beat(t, 159, 14) : 1),
      tilt: 0.17 * sag - 0.12 * sigh + 0.09 * send,
      nod: 0.26 * sag - 0.16 * watch + 0.23 * sigh - 0.14 * release,
      stretch: flop ? boss.stretch : word ? 0.69 + 0.32 * beat(t, 0, 56) : 1 - 0.13 * sag,
      lift,
      twitch: 0.33 + 0.33 * sag + 0.23 * watch - 0.57 * joy,
    });
    b.pins(!gift, false);
    p.root.visible = !!neighbour;
    if (neighbour) {
      p.root.position.set(322, 0, 79);
      p.pose({
        t: tick,
        lift: skip,
        yaw: -0.39,
        tilt: -0.09 - 0.11 * sag + 0.18 * joy,
        look: -0.72,
        gaze: 0.29 + 0.61 * send,
        smile: 0.09 + 0.49 * joy,
        shock: 0.21 * send,
        sass: sag,
        tied: 1,
        blink: blink(t, 88, 178, 227),
      });
    }
    marks.place(s, company, ({ root }, a, _actor, i) => {
      root.position.x = -156 - i * 84;
      root.position.z = 51 + 51 * i;
      a.gaze = 0.28 + 0.53 * release + 0.13 * send;
      a.look = 0.59 - 0.51 * release;
      a.smile = 0.18 + 0.38 * joy;
      a.pitch = -0.14 - 0.26 * release;
      a.gasp = 0.35 + 0.44 * joy;
      a.blink = blink(t + i * 8, 49, 135, 196, 263);
      if (gift && !i) {
        a.reach = [71, 57 + 47 * release, 33];
        a.spindle = beat(t, 109, 12);
      }
    });
    if (first) {
      frame(lens, s, [97, 148, 63, 582, -0.24, 0.069], [86, 121, 94, 303, -0.14, 0.012], beat(t, 5, 162));
      if (!calm) effects.poof(t - 103, 102, 87, 7, 0.76);
    } else if (flop) {
      if (!calm) effects.poof(t - 22, 111, 0, -10, 1.02);
      frame(
        lens,
        s,
        [29 - extra * 41, 133, 14, 960 + extra * 108, -0.05, 0.178],
        [24 - extra * 41, 107, 43, 916 + extra * 116, -0.131, 0.106],
      );
    } else {
      const grasp = b.hands[0]!.grip.getWorldPosition(v());
      r.visible = true;
      const catchAt = marks.palm?.getWorldPosition(v()) ?? v(-89, 117, 87);
      r.position.copy(grasp).lerp(catchAt, release);
      r.position.y += 132 * send;
      r.rotation.set(0.038, 0.08 + 0.044 * t * release, -0.21 * (1 - release) + 0.12 * sigh + (calm ? 0 : 2 * PI * release));
      r.scale.setScalar(word ? Math.max(0.001, beat(t, 27, 24)) : 1);
      if (word) {
        if (t < 170) frame(lens, s, [13, 141, 46, 681, 0.122, 0.16], [24, 162, 79, 512, -0.081, 0.085], beat(t, 0, 164));
        else frame(lens, s, [48, 132, 84, 385, -0.28, 0.026], [16, 139, 95, 439, -0.22, 0.062], beat(t, 174, 161));
      } else {
        effects.ping(t - 118, r.position.x, r.position.y + 51, r.position.z, calm, 0.87);
        frame(
          lens,
          s,
          [3 - extra * 46, 167, 53, 989 + extra * 121, 0.066, 0.147],
          [-16 - extra * 47, 139, 45, 930 + extra * 122, -0.071, 0.098],
          beat(t, 0, 241),
          9,
        );
      }
    }
    this.contacts(lift, skip);
  }

  contacts(lift: number, pennyLift: number) {
    const b = this.baron.root.position;
    const p = this.penny.root.position;
    this.baronShade.position.set(b.x, 1, b.z);
    this.pennyShade.position.set(p.x, 1, p.z);
    this.baronShade.material.opacity = 0.63 - 0.39 * sat(lift / 121);
    this.pennyShade.material.opacity = 0.64 - 0.35 * sat(pennyLift / 75);
    this.bootShades.forEach((foot, i) => {
      const at = this.baron.sole(i);
      foot.position.set(at.x + b.x, 1.11, at.z + b.z);
      foot.material.opacity = 0.77 * (1 - sat(at.y / 79));
    });
    const h = this.prize.position;
    this.threadShade.position.set(h.x, 0.95, h.z);
    this.threadShade.material.opacity = 0.54 * (1 - sat((h.y - 44) / 82));
  }
  perform(lens: Lens, s: Shot, company: Company) {
    const { court } = this;
    this.marks.clear();
    this.effects.clear();
    this.prize.visible = s.id === 'intro';
    this.needle.visible = this.loose.body.visible = false;
    this.prize.scale.setScalar(1);
    this.baron.pins(false, false);
    this.penny.root.visible = true;
    if (s.id === 'intro') {
      this.oath(lens, s);
      this.contacts(32 * hop(s.since(2), 7, 39), 46 * hop(s.since(3), -9, 36));
    } else if (s.id === 'advice') this.warning(lens, s);
    else if (s.id === 'red') this.red(lens, s, company);
    else this.audience(lens, s, company);
    this.pennyShade.visible = this.penny.root.visible;
    this.threadShade.visible = this.prize.visible;
    court.dress(lens, s.tick, s.calm);
    lens.lightAt(v(-27, 125, 16), 626);
  }
}
