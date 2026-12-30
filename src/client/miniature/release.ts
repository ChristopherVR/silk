import type { Group } from 'three';
import { lerp, TAU } from '../../sim/math.ts';
import { ENCORE_PEAK } from '../../sim/story.ts';
import { beat, hop, sat, type Shot } from '../stage/plan.ts';
import { type Tools, PI, joint, sin, cos, v } from './form.ts';
import type { Direction, KeeperName } from './keeper.ts';
import { Accents } from './accents.ts';
import { CompanyMarks } from './company.ts';
import { blink } from './features.ts';
import { bubble } from './mangle.ts';
import { Steam } from './kettle.ts';
import type { Lens } from './lens.ts';
import { Room } from './rooms.ts';
import { frame, vowel } from './motion.ts';
import type { Plates } from './plates.ts';
import type { Letter } from './letter.ts';
import { threadDyes } from './lock.ts';
import { baton } from './tailoring.ts';
import { cup } from './workshop.ts';
import { gleam, shade } from './air.ts';

export function keeperFor(id: string): KeeperName | undefined {
  switch (id) {
    case 'blue':
      return 'mangle';
    case 'gold':
      return 'kettle';
    case 'green':
      return 'jack';
    case 'silver':
      return 'mothking';
  }
}

function silverSilk(k: Tools, g: Group, letter: Letter) {
  const strip = joint(g);
  letter.saved(strip);
  // The silk winds around the paper. It leaves the hand-drawn heart in view.
  for (let i = 0; i < 7; i++) {
    const band = k.ring(strip, i % 2 ? 0xe8faff : 0x9daec5, -19 + 3.3 * i, 0, 2, 16.7, 1.76, 'silk');
    band.scale.x = 0.39;
    band.rotation.set(0, PI / 2, 0.028 * sin(i), 'ZXY');
  }
  return strip;
}

/** A keeper leaves the ring with the same actor, tool sockets and voice.
 * Gestures and prize flight are absolute so Films can jump into any beat. */
export class Release {
  readonly root: Group;
  private readonly rooms: Partial<Record<KeeperName, Room>> = {};
  private readonly players: CompanyMarks;
  private readonly effects: Accents;
  private readonly shadow: ReturnType<typeof shade>;
  private readonly saucer: Group;
  private readonly steam: Steam;
  private readonly bubbles: Group[];
  private readonly strip: Group;
  private readonly gifts: Record<KeeperName, Group>;
  private readonly shine: ReturnType<typeof gleam>;
  private readonly contact: ReturnType<typeof shade>;
  private readonly cupShadow: ReturnType<typeof shade>;

  constructor(lens: Lens, letter: Letter) {
    const k = lens.tools;
    const g = (this.root = joint(lens.root));
    this.players = new CompanyMarks(g);
    this.effects = new Accents(k, g);
    this.contact = shade(g, 0, 1, 0, 133, 87, 0.55);
    this.shadow = shade(g, 0, 0.9, 0, 307, 212, 0.72);
    this.saucer = joint(g);
    cup(k, this.saucer);
    this.steam = new Steam(k, this.saucer, 0, 54, 0);
    this.cupShadow = shade(g, 0, 0.89, 0, 158, 128, 0.61);
    this.bubbles = [0, 1, 2, 3].map(() => bubble(k, g, 0, 0, 0, 1));
    this.strip = silverSilk(k, g, letter);
    this.gifts = {
      mangle: baton(k, g, threadDyes[1]),
      kettle: baton(k, g, threadDyes[2]),
      jack: baton(k, g, threadDyes[3]),
      mothking: baton(k, g, 0xc4dbeb),
    };
    this.shine = gleam(g, 0, 0, 0, 94, 0xffc35b);
  }

  private reset() {
    this.root.visible = true;
    for (const r of Object.values(this.rooms)) r.root.visible = false;
    this.players.clear();
    this.effects.clear();
    this.strip.visible = this.saucer.visible = this.cupShadow.visible = false;
    this.shine.visible = this.contact.visible = false;
    this.bubbles.forEach((o) => (o.visible = false));
    for (const prop of Object.values(this.gifts)) prop.visible = false;
  }

  private wash(s: Shot) {
    if (s.calm) return;
    this.bubbles.forEach((o, i) => {
      const start = [6, 21, 77, 118][i]!;
      const until = i < 2 ? 92 : 183;
      const u = sat((s.t - start) / (until - start));
      o.visible = s.t >= start && s.t < until;
      const side = i % 2 ? -1 : 1;
      o.scale.setScalar((14 + 3 * i) * (0.41 + 0.59 * sat(13 * u)));
      o.position.set(118 + side * (96 + 40 * sin(u * PI * 0.76)), 216 + 134 * u, 61 + 24 * cos(u * TAU + i));
      if (i % 2) this.effects.ping(s.t - until, o.position.x, o.position.y, 61, false, 0.37);
    });
  }

  private tea(s: Shot, q: Direction, bx: number, scale: number) {
    const { t } = s;
    const drop = s.first === 'gold2' ? beat(t, 222, 84) : 1;
    const release = s.first === 'gold2' ? beat(t, 285, 37) : 1;
    const heat = 1 - beat(t, 149, 135);
    const cup = this.saucer;
    cup.visible = this.cupShadow.visible = true;
    cup.scale.setScalar(0.76);
    cup.rotation.y = -0.47;
    const x = lerp(-57, -37, drop);
    const y = lerp(178 + 4 * cos(s.tick * 0.051), 0, drop);
    const z = 131;
    cup.position.set(x, y, z);
    this.cupShadow.position.set(x, 1, z);
    this.cupShadow.material.opacity = 0.67 - 0.58 * sat(y / 153);
    this.steam.flow(t / 97, s.first === 'gold2' ? heat : 0, 0.62, -0.36);
    if (release < 1) {
      q.carry = true;
      q.left = [(x - bx + 14 + 69 * release) / scale, Math.max(15, y / scale), z / scale];
      q.gaze = -0.48 - 0.51 * drop;
      q.nod = 0.106 + 0.24 * drop;
    }
  }

  perform(lens: Lens, s: Shot, cast: Plates, kind: KeeperName) {
    this.reset();
    const room = (this.rooms[kind] ??= new Room(lens, this.root, kind));
    room.root.visible = true;
    const { tick, t, p, calm } = s;
    const index = s.at.index;
    const last = index === 0,
      reply = index === 2,
      gift = index === 3;
    const jack = kind === 'jack',
      silver = kind === 'mothking';
    const cue = s.actors.find((a) => a.role.kind === 'boss');
    if (!cue || cue.role.kind !== 'boss') throw new Error('Missing keeper in ' + s.id);
    const { acting } = cue.role;
    const actor = cast.principal(kind, room.root);
    const base = last ? 0 : 137;
    const lift = cue.lift ?? 0;
    const exit = gift ? beat(t, 15, 106) : 0;
    const arc = gift ? hop(t, 15, 106) : 0;
    const again = gift && jack ? hop(t - s.at.ticks - ENCORE_PEAK, -24, 48) : 0;
    const hope = gift ? beat(t, 83, 56) : 0;
    const air = acting.spring ?? 0;
    const present = reply && silver ? beat(t, 132, 72) : gift ? 1 : 0;
    const sad = last ? beat(t, 36, 71) : gift ? 1 - hope : reply ? 0.22 + 0.66 * beat(t, 91, 139) : 0.61;
    const surprise = last ? 0.76 * (1 - sad) : jack ? 0.92 * hop(t, 59, 67) : 0;
    const offer = gift ? 1 - beat(t, 19, 33) : present;
    const tires = last ? 0 : reply ? 0.29 * beat(t, 191, 61) : 0;
    const q: Direction = {
      t: tick,
      look: last ? -0.42 : -0.73 + 0.36 * hope,
      gaze: last ? -0.36 : gift ? -0.32 + 0.91 * arc : reply ? -0.49 + 0.73 * hop(t, 38, 131) : -0.58,
      blink: blink(t, 42, 126, 182, 315, 422),
      lips: vowel(s, kind),
      sad,
      alarm: surprise,
      angry: 0,
      smile: 0.036 - 0.23 * sad + 0.56 * hope + 0.36 * again,
      nod: 0.073 + 0.047 * sin(0.07 * tick) + 0.17 * sad - 0.31 * arc - 0.21 * surprise,
      lean: -(cue.lean ?? 0) + 0.062 * hop(t, 49, 89),
      yaw: last ? -0.32 + 0.26 * beat(t, 20, 102) : -0.53 + 0.21 * beat(t, 55, 69),
      wind: last ? 1 - p : reply ? 0.18 : gift ? 0.31 : 0.03,
      breath: (cue.stretch ?? 1) * (1 + 0.011 * sin(tick * 0.076)),
      spring: air,
      open: 'open',
    };
    const baseY = jack ? 147 + air * 0.72 : silver ? 131 : 106;
    const up = last ? 1 - beat(t, 18, 76) : gift ? again : reply ? hop(t, 51, 102) : 0;
    q.left = [-151 - 34 * offer, baseY + 41 * offer + 87 * up + 11 * cos(t * 0.076), 102];
    q.right = [135 - 39 * tires, baseY + 81 * up + 56 * tires + 9 * sin(t * 0.081), 98];
    if (reply && kind === 'mangle') this.wash(s);
    if ((gift || reply) && kind === 'kettle') this.tea(s, q, base, actor.scale);
    if (offer > 0.001) {
      q.spindle = !gift || t < 22;
      q.left = [lerp(q.left[0], -161 - 16 * arc, offer), lerp(q.left[1], 132 + 51 * arc, offer), 107];
    }
    actor.play('stalk', 0, 1, false, q.lips, acting, q);
    actor.root.position.set(base, lift, 0);
    this.shadow.position.set(base, 1, 0);
    this.shadow.material.opacity = 0.7 - 0.34 * sat(lift / 65);
    const n = Math.max(0, s.count - 1);
    this.players.place(s, cast.company, ({ root }, a, mark, i) => {
      root.position.set(-163 - 92 * i, mark.lift ?? 0, 68 + 39 * (i % 2) - 15 * i);
      a.yaw = 0.48 - 0.31 * hope;
      a.pitch = -0.33 - 0.19 * exit;
      a.look = 0.77 - 0.59 * hope;
      a.gaze = 0.66 + 0.25 * hope;
      a.blink = blink(t + 14 * i, 106, 149, 277, 379);
      a.smile = hope * 0.51 + 0.09 - 0.14 * sad;
      a.gasp = 0.22 + 0.29 * arc + 0.45 * again;
      a.sheathed = true;
      if (gift && i === 0) {
        a.reach = [74, 61 + 49 * exit, 34];
        a.spindle = beat(t, 109, 12);
        a.look = 0.76;
        a.gaze = 0.46;
        a.pitch = -0.18;
      }
    });
    if (index === 1 && !calm) this.effects.poof(t - 21, base, 2, 56, 0.76);
    if (present > 0) this.prize(s, kind, exit, arc, present, actor.hands[0]!.grip.getWorldPosition(v()));
    // Haze is measured from this shot's focus, including on a hard cut
    // from a close-up to a wide shot and when seeking straight to a frame.
    this.camera(lens, s, kind, n, air, lift);
    room.dress(lens, tick, calm, s.spread);
    lens.lightAt(v(reply ? 51 : 0, 157, 36), reply ? 429 : 572 + n * 63);
  }

  private prize(s: Shot, kind: KeeperName, send: number, arc: number, reveal: number, hand: ReturnType<typeof v>) {
    const gift = this.gifts[kind];
    gift.visible = true;
    gift.scale.setScalar(reveal);
    this.root.worldToLocal(hand);
    const palm = this.players.palm?.getWorldPosition(v()) ?? v(-89, 110, 102);
    this.root.worldToLocal(palm);
    const x = lerp(hand.x, palm.x, send);
    const y = lerp(hand.y, palm.y, send) + arc * 93;
    const z = lerp(hand.z, palm.z, send);
    gift.position.set(x, y, z);
    gift.rotation.z = s.calm || kind === 'mothking' ? 0 : -TAU * send + 0.15 * arc;
    this.shine.position.set(x, y + 46, z + 14);
    this.shine.visible = this.contact.visible = true;
    this.shine.material.opacity = reveal * (0.28 + 0.07 * sin(s.tick * 0.079));
    this.contact.position.set(x, 1, z);
    this.contact.material.opacity = reveal * 0.31;
    if (kind === 'mothking') {
      this.strip.visible = true;
      this.strip.position.set(x - 5, y + 79, z + 30);
      this.strip.rotation.set(-0.18, 0.12, -0.16 + 0.24 * arc);
      this.strip.scale.setScalar((0.87 + 0.06 * send) * reveal);
    }
    if (s.at.index === 3) this.effects.ping(s.t - 117, x, y + 37, z + 34, s.calm, 0.86);
  }

  private camera(lens: Lens, s: Shot, kind: KeeperName, n: number, spring: number, lift: number) {
    const { t } = s;
    const jack = kind === 'jack',
      silver = kind === 'mothking';
    const open = jack ? 212 : silver ? 189 : 157;
    const spread = n * 92;
    const centre = -spread * 0.45;
    switch (s.at.index) {
      case 0:
        frame(lens, s, [3, open + 12, 49, 743, -0.18, 0.083], [3, open + lift + spring + 7, 68, 466, 0.045, 0.024], beat(t, 7, 109));
        break;
      case 1:
        frame(
          lens,
          s,
          [centre, 166 + lift, 22, 966 + spread, 0.115, 0.192],
          [centre, 132 + lift, 24, 917 + spread, -0.051, 0.132],
          beat(t, 4, 169),
        );
        break;
      case 2:
        if (kind === 'mangle') {
          if (t < 118) frame(lens, s, [85, 162, 67, 793, 0.097, 0.118], [131, 175, 66, 595, -0.13, 0.04], beat(t, 1, 135));
          else frame(lens, s, [104, 158, 94, 427, -0.46, 0.046], [126, 151, 87, 354, -0.25, 0.017], beat(t, 114, 217));
        } else if (kind === 'kettle') {
          if (t < 85) frame(lens, s, [-64, 203, 123, 299, 0.14, 0.21], [-58, 201, 141, 276, -0.15, 0.15], t / 85);
          else if (t < 216) frame(lens, s, [101, 182, 94, 521, -0.281, 0.13], [112, 165, 76, 454, -0.079, -0.022], beat(t, 87, 131));
          else frame(lens, s, [25, 128, 63, 785, 0.175, 0.23], [36, 134, 65, 810, 0.063, 0.218]);
        } else if (jack) {
          const push = beat(t, 139, 137);
          frame(lens, s, [34, 171 + spring * 0.38, 63, 875, 0.05, 0.083], [106, 186 + spring * 0.68, 56, 481, -0.39, 0.037], push);
        } else if (t < 167) {
          frame(lens, s, [88, 217 + lift, 66, 564, -0.13, 0.084], [122, 205 + lift, 35, 343, -0.36, 0.019], beat(t, 0, 149));
        } else frame(lens, s, [-7, 181, 92, 545, -0.101, 0.053], [22, 186, 91, 489, 0.049, 0.013], beat(t, 163, 128));
        break;
      case 3:
        if (t < 145) {
          const pass = beat(t, 15, 106);
          const rise = hop(t, 15, 106);
          frame(
            lens,
            s,
            [-32, 159 + rise * 75, 95, silver ? 694 : 733, -0.14, 0.105],
            [-113, (silver ? 144 : 126) + rise * 67, 82, silver ? 605 : 545, 0.085, 0.104],
            pass,
          );
        } else {
          const wide = (silver || jack ? 1093 : 961) + spread;
          frame(lens, s, [centre, 169, 41, wide, -0.079, 0.165], [centre, 155, 51, wide + 69, 0.104, 0.105], beat(t, 145, 202));
        }
    }
  }
}
