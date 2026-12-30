import { Euler, Group, type Object3D } from 'three';
import type { CastMember } from '../stage/plan.ts';
import { WEAPONS, type WeaponId } from '../../sim/data.ts';
import type { HeroId } from '../../sim/types.ts';
import { TAU, lerp } from '../../sim/math.ts';
import { HERO_FRAMES, SLOT_COLORS, poseFor, type HeroAnim } from '../art/hero.ts';
import { HOOK } from '../ribbon.ts';
import { type Tools, type Point, disposeForms, joint, fuse, sin, cos, PI, sides, gold, brass, ink, v } from './form.ts';
import { Face } from './faces.ts';
import { Feet, Hand } from './features.ts';
import { toolFor } from './implements.ts';
import { teal, scarlet } from './tailoring.ts';

const colors = { bobbin: teal, thimble: 0x194d60, patch: 0x8a3867, zip: 0xe99b36 };
const breeches = { thimble: 0x365d99, patch: 0x9a4646, zip: 0x343b53 };

function dress(k: Tools, body: Group, hero: HeroId, dye: number) {
  const shirt = joint(body);
  const short = hero === 'bobbin' ? dye : breeches[hero];
  k.ball(shirt, ink, 0, 14, 0, 19, 20, 16, 'velvet');
  k.ball(shirt, short, 0, 1.8, 0, 22.5, 13.8, 18, 'velvet');
  k.ring(shirt, brass, 0, 9, 0, 18, 1.7).rotation.x = PI / 2;
  k.ring(shirt, dye, 0, 12, 0, 18.9, 2.4, 'silk').rotation.x = PI / 2;
  for (const d of sides) {
    k.ball(shirt, gold, 8 * d, 3, 17, 4.5, 4.75, 2.2, 'brass');
    k.ball(shirt, short, 11 * d, -3, 0, 11, 9, 15, 'velvet');
    k.ball(shirt, colors[hero], 11 * d, 25, 2, 17, 7.5, 18, 'silk').rotation.z = d * 0.28;
    k.ball(shirt, colors[hero], 7 * d, 19, 16, 9.54, 6.61, 3.57, 'silk').rotation.z = d * 0.71;
    k.cord(
      shirt,
      gold,
      [
        [d * 2, 22, 18],
        [d * 12, 20, 18],
        [d * 25, 28, 7],
        [d * 19, 28, -10],
      ],
      1,
      'silk',
      13,
    );
  }
  k.ball(shirt, colors[hero], 0, 24, 18, 6.7, 6.91, 6.84, 'silk');
  k.ring(shirt, gold, 0, 27, 0, 25, 1.71, 'silk').rotation.x = PI / 2;
  fuse(shirt);
  const tails = joint(body, -16, 23, -10);
  for (const d of sides) {
    const flounce = joint(tails);
    flounce.rotation.z = d * 0.18;
    k.cord(
      flounce,
      colors[hero],
      [
        [0, 1, 0],
        [-14, 3, -5],
        [-33, 0, -4],
        [-44, -11, 1],
        [-47, -9, 1],
      ],
      [4.3, 6.4, 5.5, 2, 0.21],
      'silk',
    );
    k.cord(
      flounce,
      gold,
      [
        [0, 4, 4],
        [-12, 6, 1],
        [-29, 4, 0.4],
        [-43, -9, 3],
      ],
      1,
      'silk',
    );
  }
  return fuse(tails);
}

export interface PlayPose {
  anim: HeroAnim;
  index: number;
  time: number;
  back?: boolean;
  yaw?: number;
  tilt?: number;
  pitch?: number;
  blink?: number;
  look?: number;
  gaze?: number;
  /** Spin around the centre of mass during a roll, in radians. */
  roll?: number;
  smile?: number;
  gasp?: number;
  attack?: number;
  sleep?: number;
  sheathed?: boolean;
  /** Right palm centre, for reaching up to a prop during dialogue. */
  reach?: Point;
  /** Turn the hand around a vertical spindle. Close at the catch. */
  spindle?: number;
}

function harness(k: Tools, parent: Group) {
  const brace = joint(parent);
  k.ball(brace, brass, 0, HOOK, 0, 9, 9, 9, 'brass');
  for (const d of sides) {
    k.cord(
      brace,
      0xb76727,
      [
        [0, HOOK - 3, 0],
        [d * 41, 137, 0],
        [d * 46, 82, 14],
      ],
      3.42,
      'leather',
    );
    k.disc(brace, gold, d * 46, 82, 14, 4.5, 6);
  }
  return fuse(brace);
}

/** A playable miniature and its acting double use one skeleton. The
 * keyed wrist and foot targets come from the original combat poses. */
export class Doll {
  readonly root: Group;
  readonly head: Face;
  readonly hero: HeroId;
  readonly slot: number;
  readonly hands: Hand[] = [];
  readonly feet: Feet;
  readonly body: Group;
  readonly build: Group;
  private readonly tails: Group;
  private readonly clothes: Group;
  private readonly oil: Group;
  private readonly pulley: Group;
  private weaponId: WeaponId;
  private weapon: Group;
  private readonly k: Tools;
  private readonly brace: Group;

  constructor(k: Tools, parent: Object3D, hero: HeroId, slot: number, weapon: WeaponId) {
    this.k = k;
    this.hero = hero;
    this.slot = slot;
    const color = Number.parseInt((SLOT_COLORS[slot] ?? SLOT_COLORS[0]).slice(1), 16);
    this.root = joint(parent);
    this.body = joint(this.root, 0, 63, 0);
    const g = (this.build = joint(this.body, 0, -63, 0));
    this.clothes = joint(g);
    this.tails = dress(k, this.clothes, hero, color);
    this.head = new Face(k, g, hero, color);
    this.feet = new Feet(k, g, 0.634, 0x84351c, 0x462333);
    for (const sign of sides) this.hands.push(new Hand(k, g, sign, 0.649, ink, false, 4.92));
    this.weaponId = weapon;
    const grip = this.hands[1]!.grip;
    this.weapon = toolFor(k, grip, weapon);
    this.weapon.rotation.z = -PI / 2;
    this.weapon.scale.setScalar(1 / this.hands[1]!.size);
    const bar = (this.brace = joint(grip));
    k.disc(bar, 0x8c3e29, -29, 0, 0, 6.4, 52, 'leather').rotation.z = PI / 2;
    k.ball(bar, brass, -57, 0, 0, 8.3, 7, 7, 'brass');
    fuse(bar);
    const oil = (this.oil = joint(g));
    k.ball(oil, scarlet, 0, 6, 0, 9.6, 12, 9, 'porcelain');
    k.disc(oil, gold, 0, 15, 0, 4.5, 6);
    k.disc(oil, brass, 0, 22, 0, 2.86, 8, 'brass', 1);
    fuse(oil);
    this.pulley = harness(k, g);
  }

  equip(id: WeaponId) {
    if (id === this.weaponId) return;
    this.weaponId = id;
    this.weapon.removeFromParent();
    const hand = this.hands[1]!;
    this.weapon = toolFor(this.k, hand.grip, id);
    this.weapon.scale.setScalar(1 / hand.size);
    this.weapon.rotation.z = -PI / 2;
  }

  pose(a: PlayPose) {
    const { anim, index, time: t, back = false } = a;
    const id = this.weaponId;
    const p = poseFor(anim, Math.min(HERO_FRAMES[anim] - 1, Math.max(0, index | 0)), id);
    const { x, lean } = p;
    const run = anim === 'run' || anim === 'hurry';
    const sleep = a.sleep ?? 0;
    const roll = a.roll ?? p.curl;
    const h = roll ? 0.28 : sleep;
    const y = roll ? -2 : -p.y;
    const bob = roll ? 0 : 0.97 * sin(t * 0.147);
    const steady = anim === 'down' || anim === 'dead';
    const stretch = steady ? 0.76 + (p.stretch - 0.5) * 0.56 : p.stretch;
    this.body.position.set(x, 63 + y - 16 * h, 0);
    this.body.rotation.z = -roll;
    this.build.position.y = -63;
    const hip = 31 * stretch,
      shoulder = hip + 23 * stretch;
    const chest = 45 * lean,
      step = run ? sin((index * TAU) / 8) : 0;
    const s = 1 / Math.sqrt(stretch);
    this.clothes.position.set(6 * lean, hip, 0);
    this.clothes.rotation.set(0.11, back ? 2.87 : 0.29, -lean * 0.78, 'ZYX');
    this.clothes.scale.set(s, stretch, s);
    this.tails.rotation.z = (run ? -0.24 : 0.03) + 0.16 * sin(t * (run ? 0.28 : 0.133));
    const turn = a.yaw ?? (back ? 2.69 : run ? 0.58 : 0.38);
    const pitch = (a.pitch ?? -0.046) + (steady ? 0.16 : 0);
    const head = this.head.root;
    const cuddle = roll ? 1 : sleep;
    const high = hip + 62 * stretch - p.nod + bob;
    head.position.set(chest + 11 * lean, lerp(high, 71, cuddle), 6 + 6 * cuddle);
    head.rotation.set(pitch, turn, (a.tilt ?? 0) - p.head - lean * 0.65 - 0.19 * sleep, 'YXZ');
    head.scale.setScalar(1 - 0.184 * cuddle);
    const anger = p.eye === 'angry' ? 1 : 0;
    const shock = p.eye === 'wide' || p.eye === 'cross' ? 0.82 : 0;
    const open = a.blink ?? (p.eye === 'shut' || p.eye === 'cross' || roll ? 0 : 0.96);
    const smile = a.smile ?? (p.mouth === 'smile' ? 0.39 : p.mouth === 'teeth' ? -0.07 : 0);
    const gap = a.gasp ?? (p.mouth === 'oh' ? 0.71 : p.mouth === 'teeth' ? 0.45 : steady ? 0 : 0.44);
    this.head.pose(a.look ?? 0.43, a.gaze ?? 0.052, open, anger, shock, smile, gap, p.mouth === 'teeth' ? 1 : 0.43);
    this.pulley.visible = anim === 'hang';
    this.oil.visible = anim === 'heal';
    const weapon = p.weapon !== null && !roll && !a.sheathed && !a.reach;
    this.weapon.visible = weapon;
    const kind = WEAPONS[id].type;
    const both = weapon && ['parry', 'attack2', 'heavy'].includes(anim) && (kind === 'mallet' || kind === 'hook');
    this.brace.visible = both;
    // Position the shaft first. Both wrist targets are solved from this
    // centre line, even on a backswing across the body.
    const depth = back ? -22 : Math.abs(p.right[0] - chest) < 43 ? 55 : 26;
    const main: Point = [p.right[0], Math.max(-p.right[1], 18 + depth * 0.13), depth];
    const aim = a.attack ?? p.weapon ?? -PI / 2;
    const width = kind === 'hook' ? 22 : kind === 'mallet' ? 33 : kind === 'snips' ? 18 : kind === 'sling' ? 19 : 3;
    const reach = kind === 'hook' ? 158 : kind === 'sling' ? 74 : 100;
    const edge = Math.asin(Math.min(1, (main[1] - depth * 0.13 - width) / reach));
    const angle = aim <= 0 || aim > PI ? -aim : aim > PI / 2 ? -Math.max(aim, PI - edge) : -Math.min(aim, edge);
    const support: Point = [main[0] - 27 * cos(angle), main[1] - 27 * sin(angle), depth];
    for (const [i, d] of sides.entries()) {
      const limb = this.hands[i]!;
      const f = d < 0 ? p.footL : p.footR;
      const foot: Point = [lerp(f[0], d * 16, cuddle), lerp(-f[1], 14, cuddle), d * (7 + step * 7)];
      this.feet.place(
        i,
        [6 * lean + 9 * d, hip + 2, 0],
        foot,
        4 + Math.max(0, -f[1] * 0.52),
        back ? 2.72 : 0.38 + 0.22 * d,
        run && f[1] < 0 ? -f[0] * 0.018 : 0,
      );
      const hold = weapon && (d === 1 || both);
      const point = d > 0 ? p.right : p.left;
      const [gx, gy, gz]: Point =
        d > 0 && a.reach
          ? a.reach
          : hold
            ? d > 0
              ? main
              : support
            : [
                lerp(point[0], 25 * d, cuddle),
                lerp(Math.max(15, -point[1]), 39, cuddle),
                this.pulley.visible ? 14 : back ? -13 : point[0] * d < 11 || this.oil.visible ? 49 : 19,
              ];
      const raised = gy > 64;
      const spindle = d > 0 ? a.spindle : undefined;
      let rot = spindle !== undefined ? PI / 2 : hold ? angle : raised ? -0.37 * d : -2.39 * d;
      if (this.pulley.visible) rot = (PI / 2) * d;
      const tilt = spindle !== undefined ? 1.81 : hold ? (d > 0 ? 1.81 : 0.47) : raised ? 0.017 : -0.25;
      if (d > 0) this.weapon.rotation.set(-tilt, 0, -PI / 2, 'XYZ');
      const offset = v(0, 17, 10.8)
        .multiplyScalar(limb.size)
        .applyEuler(new Euler(tilt, 0, rot, 'ZXY'));
      const wrist: Point = [gx - offset.x, gy - offset.y, gz - offset.z];
      const begin: Point = [chest + d * 14, shoulder - 5, -1];
      const elbow: Point = [
        (wrist[0] + begin[0]) * 0.5 + 12 * d,
        Math.max(9, (wrist[1] + begin[1]) * 0.5 - (raised ? 11 : 8)),
        gz * 0.29,
      ];
      limb.pose(
        begin,
        elbow,
        wrist,
        rot,
        0,
        tilt,
        hold || this.pulley.visible || spindle === 1 ? 'grip' : p.open || (a.reach && d > 0) ? 'open' : 'fist',
        spindle,
      );
      if (d < 0) this.oil.position.set(gx, gy, gz);
    }
  }

  dispose() {
    this.weapon.removeFromParent();
    disposeForms(this.root);
  }
}

/** A seat keeps its own gloves, equipment and clothes as we move the
 * company between rooms and back to the normal game camera. */
export class Company {
  private readonly cast = new Map<number, Doll>();
  private readonly tools: Tools;

  constructor(k: Tools) {
    this.tools = k;
  }

  clearStage() {
    for (const doll of this.cast.values()) doll.root.visible = false;
  }

  player(parent: Object3D, player: CastMember) {
    const { hero, weapon, slot } = player;
    let doll = this.cast.get(slot);
    if (!doll || doll.hero !== hero) {
      doll?.dispose();
      doll = new Doll(this.tools, parent, hero, slot, weapon);
      this.cast.set(slot, doll);
    }
    doll.equip(weapon);
    const { root } = doll;
    if (root.parent !== parent) parent.add(root);
    root.visible = true;
    root.position.set(0, 0, 0);
    root.rotation.set(0, 0, 0);
    root.scale.set(1, 1, 1);
    return doll;
  }
}
