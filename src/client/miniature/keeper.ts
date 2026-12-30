import { type Group, type Object3D } from 'three';
import { BOSS_FRAMES, bossPose, type BossAnim } from '../art/boss.ts';
import { rigOf } from '../art/bodies.ts';
import { type Acting, sat } from '../stage/plan.ts';
import { blink, Eye, Feet, Hand, Mouth, type HandPose } from './features.ts';
import { type Tools, type Point, v, joint, PI, sin, cos, ink, sides } from './form.ts';
import { type Combatant, Daze, reach } from './combat.ts';
import { type KeeperName, regalia } from './regalia.ts';

export type { KeeperName } from './regalia.ts';

interface Features {
  lips: number;
  blink: number;
  look: number;
  gaze: number;
  smile: number;
  alarm: number;
  angry: number;
  sad: number;
}

/** The same joints take orders from the combat clock or from a live
 * performance. In a close-up each beat can override either hand. */
export interface Direction extends Partial<Features> {
  t: number;
  nod?: number;
  lean?: number;
  yaw?: number;
  breath?: number;
  right?: Point;
  left?: Point;
  carry?: boolean;
  spindle?: boolean;
  open?: HandPose;
  spring?: number;
  wind?: number;
}

export interface Action extends Features {
  cycle: number;
  t: number;
  active: boolean;
  hot: boolean;
  asleep: boolean;
  wind: number;
}

/** Expressions wrap around the actor. Each sculpt supplies its surface
 * function in head-local coordinates so the lips stay attached on a turn. */
export class Expression {
  private readonly eyes: Eye[];
  private readonly smile: Mouth;
  private readonly browLimit: number;
  constructor(
    k: Tools,
    g: Group,
    opts: {
      y: number;
      separation: number;
      radius: number;
      tall: number;
      width: number;
      height: number;
      lip: number;
      surface: (x: number, y: number) => number;
      lashes?: boolean;
      tint?: number;
      slope?: number;
      browLimit?: number;
    },
  ) {
    const { y, separation, radius, tall, width, height, lip, surface, lashes = false, tint = 0x73242f, slope = 0.23 } = opts;
    this.browLimit = (opts.browLimit ?? Infinity) - y;
    this.eyes = sides.map((d) => {
      const x = d * separation;
      const eye = new Eye(k, g, x, y, surface(x, y) + 2, radius, tall, d, lashes, tint, ink);
      eye.root.rotation.y = d * slope;
      return eye;
    });
    const z = surface(0, lip);
    this.smile = new Mouth(k, g, 0, lip, z, width, height, 0, 0x611f2b);
    this.smile.surface = (x, h) => surface(x, lip + h) - z + 0.87;
  }

  speak(a: Action) {
    for (const [i, d] of sides.entries()) {
      const open = a.blink * (0.94 + 0.17 * a.alarm - 0.31 * a.angry - 0.18 * a.sad);
      this.eyes[i]!.pose(
        a.look,
        a.gaze,
        open,
        d * (0.16 + 0.54 * a.angry - 0.62 * a.sad - 0.31 * a.alarm),
        0.41 + 0.19 * a.alarm + 0.23 * a.sad + 0.062 * d + 0.044 * sin(a.t * 0.058),
      );
      const brow = this.eyes[i]!.brow;
      brow.position.y = Math.min(this.browLimit, brow.position.y);
      if (Number.isFinite(this.browLimit)) brow.position.z += 6;
    }
    this.smile.pose(0.326 * a.lips, a.smile, 0.59 * a.alarm + 0.17 * a.sad, 0.43 + 0.32 * a.angry, a.angry * 0.38);
  }
}

const footwear = { mangle: 0x90304a, kettle: 0x242333, mothking: 0x594263 } as const;
export abstract class Keeper implements Combatant {
  readonly kind: KeeperName;
  readonly root: Group;
  readonly body: Group;
  readonly hands: Hand[];
  readonly feet?: Feet;
  private readonly daze: Daze;
  private readonly props: Group[];
  readonly scale: number;

  constructor(k: Tools, parent: Object3D, kind: KeeperName) {
    const g = (this.root = joint(parent));
    const rig = rigOf(kind);
    this.kind = kind;
    this.scale = rig.size;
    g.scale.setScalar(rig.size);
    this.body = joint(g);
    const hose = kind === 'jack' ? 0x532a77 : kind === 'mothking' ? 0x573b65 : 0x352130;
    this.hands = sides.map((d) => new Hand(k, g, d, 1.3, hose, false, 8.9));
    if (kind !== 'jack') this.feet = new Feet(k, g, 1.29, footwear[kind], hose);
    this.daze = new Daze(k, g);
    this.props = [false, true].map((pink) => regalia(k, this.hands[1]!, kind, pink));
  }

  protected abstract animate(a: Action): void;

  play(anim: BossAnim, index: number, phase: number, pink: boolean, shape?: number, acting?: Acting, stage?: Direction) {
    const { root, body, kind, scale } = this;
    const p = bossPose(kind, anim, index, acting);
    const rig = rigOf(kind);
    const t = stage?.t ?? (acting ? acting.frame * 4 : index * 6);
    const time = acting ? t / 96 : index / BOSS_FRAMES[anim];
    const turn = anim === 'spin_a' ? time * PI * 2 : 0;
    const roll = anim === 'roll_a' && kind !== 'mothking';
    const dive = anim === 'roll_a' && kind === 'mothking';
    const active = anim.endsWith('_a') || anim === 'roar';
    const defeated = anim === 'dead';
    const stagger = anim === 'stagger';
    const tired = stagger || defeated || anim === 'recover' || anim === 'sleep';
    const lift = kind === 'mothking' && !defeated ? 34 : 0;
    const spring = stage?.spring ?? acting?.spring ?? 0;
    const lean = stage?.lean ?? (roll ? 0.22 : dive ? 0.56 : p.lean);
    const height = kind === 'jack' ? 210 : kind === 'mothking' ? 139 : 141;
    const stretch = (stage?.breath ?? p.stretch) * (roll ? 1 + 0.039 * sin(t * 0.23) : 1);
    const width = 1 / Math.sqrt(stretch);
    const y = (height - 42) * stretch + 42 + lift + spring - (defeated ? 28 : 0);
    root.position.set(p.x * scale, -p.y * scale, 0);
    root.rotation.y = turn;
    root.scale.setScalar(scale);
    body.position.set(lean * (kind === 'jack' ? 107 : 47), y, 0);
    body.rotation.set(
      stage?.nod ?? (tired ? 0.19 : active ? -0.09 : 0),
      stage?.yaw ?? (kind === 'mothking' ? 0.23 : 0.29) - lean * 0.13,
      -lean * 0.81,
      'YXZ',
    );
    body.scale.set(width, stretch, width);
    body.updateMatrix();
    const angry = stage?.angry ?? (acting ? +(acting.face === 2) : +(p.eye === 'angry'));
    const alarm = stage?.alarm ?? (acting ? +(acting.face === 4) : +(p.eye === 'wide'));
    const sad = stage?.sad ?? (acting ? +(acting.face === 5) : tired ? 0.8 : 0);
    const blinkNow =
      stage?.blink ?? (acting ? (acting.face === 3 ? 0 : blink(t, 167, 246, 398)) : p.eye === 'shut' || p.eye === 'cross' ? 0 : 1);
    const lips = stage?.lips ?? shape ?? (p.mouth === 'roar' ? 2.61 : p.mouth === 'teeth' ? 1.36 : p.mouth === 'puff' ? 1 : 0);
    this.animate({
      t,
      cycle: time,
      active,
      hot: phase > 1 && !defeated,
      asleep: tired,
      alarm,
      angry,
      sad,
      blink: blinkNow,
      lips,
      look: stage?.look ?? p.look[0],
      gaze: stage?.gaze ?? -p.look[1],
      smile: stage?.smile ?? 0.24 - 0.47 * sad - 0.21 * alarm - 0.27 * angry,
      wind: stage?.wind ?? (active ? 1 : tired ? 0 : 0.36),
    });
    this.daze.place(anim, index, kind === 'jack' ? 303 : kind === 'mothking' ? 301 : 322);

    const held = stage || defeated ? null : p.held;
    this.props.forEach((o, i) => (o.visible = held !== null && +pink === i));
    const reachScale = rig.reach ?? 1;
    for (const [i, d] of sides.entries()) {
      if (this.feet) {
        const foot = i ? p.footR : p.footL;
        const stride = roll ? sin(time * 2 * PI) * d : 0;
        this.feet.place(
          i,
          [d * 44 + body.position.x * 0.36, y - 66 * stretch, 0],
          [foot[0] + 28 * stride, -foot[1] + Math.max(0, stride) * 27 + lift * 0.5, d * 9],
          16,
          0.24 + 0.41 * d,
          -0.37 * sat(-foot[1] * 0.036) * d,
        );
      }
      const hand = this.hands[i]!;
      const target = d > 0 ? p.right : p.left;
      const chosen = d > 0 ? stage?.right : stage?.left;
      const z = Math.abs(target[0]) < 124 ? 143 : 101;
      const raised = roll ? 112 + d * 34 * cos(time * PI * 2) : -target[1] * reachScale + lift + spring * 0.72;
      const socket = v(d * (rig.shoulder ?? 94), -(rig.socket ?? 22), 24).applyMatrix4(body.matrix);
      const free: HandPose = stage?.open ?? (tired ? 'relax' : acting || alarm > 0.6 || anim.startsWith('grab') ? 'open' : 'fist');
      reach(
        hand,
        socket,
        chosen ?? [target[0] * reachScale, raised, z],
        i ? held : stage?.spindle ? -PI / 2 : null,
        free,
        169,
        26,
        !i && stage?.carry,
      );
    }
  }
}
