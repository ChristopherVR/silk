import type { Group, Object3D } from 'three';
import { bossPose, type BossAnim } from '../art/boss.ts';
import type { Acting } from '../stage/plan.ts';
import { Baron } from './baron.ts';
import { type Tools, v, joint, fuse, PI, brass, gold, sides } from './form.ts';
import { type Combatant, Daze, mount, reach } from './combat.ts';

/** The duel pin has the same reach as the tool in the encounter data.
 * Keep the entire parry blade pink, including at the top of a backswing. */
export function rapier(k: Tools, grip: Group, pink: boolean) {
  const g = joint(grip);
  const c = pink ? 0xff65a8 : 0xcbd7ee;
  k.disc(g, 0x8b3032, 0, -1, 0, 8.3, 59, 'leather');
  for (let i = 0; i < 8; i++) k.ring(g, brass, 0, -24 + i * 7, 0, 8.08, 1.24).rotation.x = PI / 2 + 0.21;
  for (const y of [-27, 28]) k.disc(g, gold, 0, y, 0, 14, 6, 'brass', 16);
  k.ring(g, brass, 0, -43, 0, 12, 5.3).scale.y = 1.16;
  k.ring(g, c, 0, -43, 2, 12, 4.1, pink ? 'glow' : 'steel').scale.y = 1.16;
  k.cord(
    g,
    0xda2033,
    [
      [4, -43, -10],
      [2, -42, 1],
      [-5, -42, 9],
      [-10, -39, 12],
      [-10, -28, 7],
    ],
    2.37,
    'silk',
  );
  k.ball(g, gold, 0, 31, 0, 23, 9, 23, 'brass');
  k.disc(g, c, 0, 101, 0, 13, 140, pink ? 'glow' : 'steel', 0.28);
  k.pin(g, 0xfff9e5, [-3, 37, 11], [-0.5, 161, 0.96], 2.1, 'glow', 0.08);
  k.pin(g, pink ? 0xcd316d : 0x67618e, [8, 41, 8], [0.44, 160, 0.6], 1.7, 'silk', 0.06);
  for (const d of sides) k.ball(g, pink ? 0xff59a3 : 0xbe1627, 15 * d, 30, 13, 4.9, 4.8, 4.4, 'porcelain');
  if (pink) {
    k.ball(g, 0xffffeb, 0, 148, 6, 2.7, 22, 2, 'glow');
    k.ball(g, 0xffffeb, 0, 148, 6, 17, 3, 2, 'glow');
    k.ball(g, 0xffc5f2, 0, 148, 5, 6.5, 7.1, 3, 'glow');
  }
  return fuse(g);
}

/** Combat uses absolute hand targets, since a thrust needs to reach its
 * mark even when the cushion is leaning or squashed. */
export class Duel implements Combatant {
  readonly actor: Baron;
  readonly root: Group;
  private readonly blades: Group[];
  private readonly daze: Daze;

  constructor(k: Tools, parent: Object3D) {
    const actor = (this.actor = new Baron(k, parent));
    this.root = actor.root;
    for (const h of actor.hands) this.root.add(h.arm.body, h.root);
    const sword = actor.hands[1]!;
    this.blades = [false, true].map((p) => mount(rapier(k, sword.grip, p), sword));
    this.daze = new Daze(k, this.root);
  }

  play(anim: BossAnim, index: number, phase: number, pink: boolean, shape?: number, acting?: Acting) {
    const { actor, root } = this;
    const p = bossPose('baron', anim, index, acting);
    const roll = !!p.spin;
    const ko = anim === 'dead' || anim === 'stagger';
    const tired = ko || anim === 'recover' || anim === 'sleep';
    const t = acting ? acting.frame * 2 : index * 6;
    const lips = shape ?? (p.mouth === 'roar' ? 2.84 : p.mouth === 'teeth' ? 1.24 : p.mouth === 'puff' ? 1 : 0);
    const up = p.eye === 'wide',
      angry = p.eye === 'angry';
    const stunned = p.eye === 'cross' || p.eye === 'shut';
    actor.pose(
      {
        t,
        lips,
        speech: shape !== undefined || lips > 0,
        look: p.look[0],
        gaze: -p.look[1],
        blink: stunned ? 0 : 1,
        yaw: roll ? 0.12 : tired ? 0.18 : 0.37 - 0.09 * p.lean,
        tilt: -p.lean * 0.86 - (p.spin || 0),
        nod: tired ? 0.18 : -0.078,
        emotion: angry ? 0.98 : tired ? 0.43 : 0.25,
        surprise: up ? 0.77 : ko ? 0.44 : 0,
        stretch: p.stretch,
        twitch: ko ? 0.65 : phase > 1 ? 0.18 : 0,
      },
      true,
    );
    actor.pins(phase > 1, roll);
    root.position.set(p.x, -p.y, 0);
    const body = actor.body;
    const cy = roll ? 120 : anim === 'dead' ? 89 : 50 + 88 * p.stretch;
    body.position.set(p.lean * 77, cy, 0);
    body.updateMatrix();
    this.daze.place(anim, index, cy + 142);
    this.blades.forEach((blade, i) => (blade.visible = p.held !== null && +pink === i));
    for (const [i, d] of sides.entries()) {
      const hand = actor.hands[i]!;
      const shoe = actor.feet.boots[i]!;
      hand.root.visible = hand.arm.body.visible = shoe.visible = actor.feet.legs[i]!.body.visible = !roll;
      if (roll) continue;
      const f = d === 1 ? p.footR : p.footL;
      actor.feet.place(
        i,
        [body.position.x * 0.6 + d * 37, cy - 72 * p.stretch, 5],
        [f[0], -f[1], d * 9],
        18,
        0.28 + d * 0.36,
        f[1] * 0.008 * d,
      );
      const [gx, gy] = d > 0 ? p.right : p.left;
      const gz = Math.abs(gx - body.position.x) < 120 ? 135 : 71;
      const socket = v(d * 98, -5, 18).applyMatrix4(body.matrix);
      reach(hand, socket, [gx, -gy, gz], d > 0 ? p.held : null, tired ? 'relax' : up || acting ? 'open' : 'fist');
    }
  }
}
