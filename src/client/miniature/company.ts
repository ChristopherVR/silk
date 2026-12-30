import type { Group } from 'three';
import type { Actor, Role, Shot } from '../stage/plan.ts';
import { SQUASH } from '../iso.ts';
import { sat } from '../stage/plan.ts';
import type { Company, PlayPose, Doll } from './doll.ts';
import { shade } from './air.ts';

type Player = Actor & { role: Extract<Role, { kind: 'player' }> };
type Adjust = (doll: Doll, pose: PlayPose, actor: Player, seat: number) => void;

/** Stage the actual party. Close-ups can add eye lines and reactions to
 * the same animation keys, leaving the player's saved seat and kit alone. */
export class CompanyMarks {
  private readonly floor: Group;
  private readonly feet: ReturnType<typeof shade>[] = [];
  palm?: Group;
  constructor(parent: Group) {
    this.floor = parent;
    for (let i = 0; i < 4; i++) this.feet.push(shade(parent, 0, 1, 0, 158, 100, 0.73));
  }

  clear() {
    this.palm = undefined;
    for (const foot of this.feet) foot.visible = false;
  }

  place(s: Shot, company: Company, adjust: Adjust, height = 0) {
    let seat = 0;
    for (const a of s.actors) {
      const r = a.role;
      if (r.kind !== 'player') continue;
      const doll = company.player(this.floor, r.player);
      const { root } = doll;
      const h = a.stretch ?? 1,
        k = a.size ?? 1;
      const pose: PlayPose = { anim: r.anim, index: r.frame, time: s.tick + seat * 7 };
      root.scale.set(((a.flip ? -1 : 1) * k) / Math.sqrt(h), h * k, k);
      root.position.set(a.x, height + (a.lift ?? 0), a.y / SQUASH);
      root.rotation.z = -(a.lean ?? 0);
      adjust(doll, pose, a as Player, seat);
      doll.pose(pose);
      if (!seat) this.palm = doll.hands[1]!.grip;
      const mark = this.feet[seat]!;
      const air = sat((root.position.y - height) / 171);
      mark.position.set(root.position.x, height + 1.05, root.position.z + 3);
      mark.material.opacity = 0.7 - 0.58 * air;
      mark.scale.setScalar(Math.abs(root.scale.x) * (1 + 0.28 * air));
      mark.visible = root.visible;
      seat++;
    }
  }
}
