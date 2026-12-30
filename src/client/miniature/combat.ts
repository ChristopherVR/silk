import { Euler, type Group, type Vector3 } from 'three';
import type { bossPose, BossAnim } from '../art/boss.ts';
import type { Acting } from '../stage/plan.ts';
import type { Hand, HandPose } from './features.ts';
import { type Tools, type Point, v, joint, fuse, sin, cos, PI, gold } from './form.ts';

export type FightingPose = ReturnType<typeof bossPose>;

export interface Combatant {
  readonly root: Group;
  play(anim: BossAnim, index: number, phase: number, pink: boolean, shape?: number, acting?: Acting): void;
}

// Weapons are built with the blade pointing along +Y. A quarter turn
// puts the blade across the fingers and cancels the palm's inward tilt.
export const palmCurl = 1.76;
export function mount(tool: Group, hand: Hand) {
  tool.scale.setScalar(1 / hand.size);
  tool.rotation.set(-palmCurl, 0, -PI / 2, 'XYZ');
  return tool;
}

/** Targets in the shared boss poses refer to the grasp, not the wrist.
 * Subtract the transformed palm offset before solving the elbow. */
export function reach(
  hand: Hand,
  socket: Vector3,
  target: Point,
  angle: number | null,
  free: HandPose,
  length = 171,
  floor = 6,
  palmUp = false,
) {
  const [x, y, z] = target;
  const d = hand.side;
  const high = Math.max(y, palmUp ? 15 : 31 + z * 0.13);
  const cap = Math.asin(Math.min(1, (high - z * 0.13 - floor) / length));
  const held = angle !== null;
  const rot = palmUp
    ? 0
    : held
      ? -(angle > PI / 2 ? Math.max(PI - cap, angle) : Math.min(angle, cap))
      : d * (y > 150 ? -0.41 : y > 68 ? -1.19 : -2.39);
  const tilt = palmUp ? -PI / 2 : held ? palmCurl : 0.19;
  const offset = v(0, 17, held || palmUp ? 10.8 : 0)
    .multiplyScalar(hand.size)
    .applyEuler(new Euler(tilt, 0, rot, 'ZXY'));
  const wrist: Point = [x - offset.x, high - offset.y, z - offset.z];
  const elbow: Point = [(wrist[0] + socket.x) / 2 + 29 * d, Math.max(19, 0.5 * (wrist[1] + socket.y) - 26), z * 0.51];
  hand.pose([socket.x, socket.y, socket.z], elbow, wrist, rot, 0, tilt, held ? 'grip' : free);
}

/** Restore the window-of-opportunity cue from the painted combat cels. */
export class Daze {
  private readonly stars: Group[] = [];
  constructor(k: Tools, parent: Group) {
    for (let i = 0; i < 4; i++) {
      const star = joint(parent);
      k.star(star, 0x652b20, 0, 0, -2.4, 18);
      k.star(star, gold, 0, 0, -1.1, 16);
      k.star(star, 0xffdf54, 0, 0, 0.2, 13, 'glow');
      this.stars.push(fuse(star));
    }
  }
  place(anim: BossAnim, i: number, height: number) {
    this.stars.forEach((o, n) => {
      o.visible = anim === 'stagger';
      const theta = PI * (n * 0.5 + i * 0.0625);
      o.position.set(103 * cos(theta), height + 19 * sin(theta), 88 * sin(theta));
      o.rotation.z = theta * 2;
    });
  }
}
