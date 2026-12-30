import { Mesh, OrthographicCamera, Scene, type Object3D } from 'three';
import { RenderTexture } from 'pixi.js';
import type { Cel } from '../art/cels.ts';
import { heroBox, type HeroAnim } from '../art/hero.ts';
import { bossBox, bossPose, type BossAnim } from '../art/boss.ts';
import type { Acting, CastMember, Principal, Role } from '../stage/plan.ts';
import { Neighbour } from './neighbours.ts';
import { Penny } from './penny.ts';
import { Duel } from './duel.ts';
import { Stitcher } from './stitcher.ts';
import { Mangle } from './mangle.ts';
import { MothKing } from './mothking.ts';
import { Jack } from './jack.ts';
import { Kettle } from './kettle.ts';
import type { Combatant } from './combat.ts';
import type { Keeper as Performer, KeeperName } from './keeper.ts';
import type { BossKind } from '../../sim/types.ts';
import { Company } from './doll.ts';
import type { Lens } from './lens.ts';

type Box = ReturnType<typeof heroBox>;
const companies = { baron: Duel, stitcher: Stitcher, mangle: Mangle, kettle: Kettle, jack: Jack, mothking: MothKing };
type Keeper = keyof typeof companies;
export function hasModel(kind: BossKind): kind is Keeper {
  return Object.hasOwn(companies, kind);
}

/** Make the same actors available to the isometric renderer. A pose is
 * lit and projected once. All floor lights, shadows, depth sorting,
 * afterimages and hit flashes then use the game's normal sprite path. */
export class Plates {
  readonly company: Company;
  private readonly lens: Lens;
  private readonly camera = new OrthographicCamera(-1, 1, 1, -1, 5, 2200);
  private readonly stage = new Scene();
  private readonly frames = new Map<string, Cel>();
  private readonly keepers: Partial<Record<Keeper, Combatant>> = {};
  private penny?: Penny;
  private others: Partial<Record<'specs' | 'iron', Neighbour>> = {};
  private readonly width: number;
  private readonly height: number;
  private readonly limit: number;

  constructor(lens: Lens) {
    this.lens = lens;
    this.company = new Company(lens.tools);
    this.width = lens.small ? 336 : 512;
    this.height = lens.small ? 280 : 420;
    this.limit = lens.small ? 55 : 80;
    const c = this.camera;
    c.position.set(0, 127, 957);
    c.lookAt(0, 0, 0);
    c.layers.enable(1);
  }

  reset() {
    this.stage.traverse((obj) => {
      if (obj instanceof Mesh) obj.geometry.dispose();
    });
    for (const frame of this.frames.values()) frame.texture.destroy(true);
    this.frames.clear();
  }

  private draw(key: string, box: Box, act: () => void): Cel {
    const { frames, lens, camera: c, stage, width, height } = this;
    const old = frames.get(key);
    if (old) {
      frames.delete(key);
      frames.set(key, old);
      return old;
    }
    for (const actor of stage.children) actor.visible = false;
    act();

    // Fit the entire weapon arc without changing the character's actual
    // scale. Anchor at the floor, even for a pose high above the ground.
    const scale = Math.max((box.r - box.l + 12) / width, (box.b - box.t + 12) / height);
    const w = width * scale,
      h = height * scale;
    const x = (box.r + box.l) / 2,
      y = -(box.t + box.b) / 2;
    c.left = x - w / 2;
    c.right = x + w / 2;
    c.top = y + h / 2;
    c.bottom = y - h / 2;
    c.updateProjectionMatrix();
    lens.aperture = lens.veil = 0;
    const u = lens.light.uniforms;
    u.strength.value = 0;
    u.key.value.set(-0.57, 0.69, 0.69).normalize();
    u.rim.value.set(0.69, 0.51, -0.56).normalize();
    u.fill.value.set(0.54, 0.486, 0.54);
    u.warm.value.set(1.04, 0.978, 0.91);
    u.mist.value.set(1900, 2700);
    u.lampColor.value.setScalar(0);

    // Every output has identical dimensions. Reuse a cold texture after
    // the cache fills so running through a zone doesn't allocate forever.
    let texture: RenderTexture;
    if (frames.size >= this.limit) {
      const first = frames.keys().next().value!;
      texture = frames.get(first)!.texture as RenderTexture;
      frames.delete(first);
    } else texture = RenderTexture.create({ width, height, autoGarbageCollect: false });
    lens.expose(texture, c, stage);
    const frame = { texture, scale, anchor: { x: -c.left / w, y: c.top / h }, soles: box.soles };
    frames.set(key, frame);
    return frame;
  }

  hero(p: CastMember, anim: HeroAnim, i: number, back = false) {
    const key = ['p', p.hero, p.slot, p.weapon, anim, i, +back].join('/');
    return this.draw(key, heroBox(anim, i, p.weapon), () => {
      const doll = this.company.player(this.stage, p);
      doll.pose({ anim, index: i, time: i * 5, back });
    });
  }

  /** Borrow the rig for a story shot. A later combat frame takes it back. */
  principal(kind: KeeperName, parent: Object3D): Performer {
    const actor = (this.keepers[kind] ??= new companies[kind](this.lens.tools, parent));
    if (actor.root.parent !== parent) parent.add(actor.root);
    actor.root.visible = true;
    return actor as Performer;
  }

  keeper(kind: Keeper, anim: BossAnim, i: number, phase: number, pink: boolean, mouth?: number, acting?: Acting) {
    const key = [kind, anim, i, phase, +pink, mouth, acting?.gesture, acting?.frame, acting?.face].join('/');
    const box = bossBox(kind, anim, i);
    // The high wing rises over the tilted crown during a dive.
    if (kind === 'mothking' && anim === 'roll_a') box.t = -472;
    if (kind === 'stitcher') {
      const p = bossPose(kind, anim, i, acting);
      box.soles = [-85, 85].map((x) => [(x + p.x) * 1.3, p.y * 1.3]);
    }
    return this.draw(key, box, () => {
      const performer = (this.keepers[kind] ??= new companies[kind](this.lens.tools, this.stage));
      if (performer.root.parent !== this.stage) this.stage.add(performer.root);
      performer.root.visible = true;
      performer.play(anim, i, phase, pink, mouth, acting);
    });
  }

  friend(who: Principal, a: Acting, tied = 0) {
    const key = ['n', who, a.frame, a.face, a.gesture, a.mouth, tied].join('/');
    const box: Box = {
      l: -147,
      t: -220,
      r: 153,
      b: 17,
      soles: [
        [-27, 0],
        [27, 0],
      ],
    };
    return this.draw(key, box, () => {
      const k = this.lens.tools;
      const t = a.frame * 3;
      const wave = a.gesture === 'wave' || a.gesture === 'welcome';
      const point = a.gesture === 'point' || a.gesture === 'offer';
      const pose = {
        t,
        tied: Math.min(1, tied * 0.25),
        lips: a.mouth,
        blink: a.face === 3 || a.frame === 21 ? 0 : 1,
        tilt: 0.049 * Math.sin(t * 0.09),
        look: 0.58,
        gaze: 0.039,
        smile: a.face === 5 ? -0.06 : 0.36,
        shock: a.face === 4 ? 0.83 : 0,
        wave: wave ? 0.99 : a.gesture === 'protest' ? 0.74 : 0,
        point: +point,
        anger: a.face === 2 ? 0.9 : 0,
      };
      if (who === 'penny') {
        const p = (this.penny ??= new Penny(k, this.stage));
        p.root.visible = true;
        p.pose({ ...pose, point: wave ? 0.93 : pose.point, sass: a.face === 5 ? 0.78 : 0 });
      } else {
        const n = (this.others[who] ??= new Neighbour(k, this.stage, who));
        n.root.visible = true;
        n.pose(pose);
      }
    });
  }

  actor(r: Role) {
    if (r.kind === 'player') return this.hero(r.player, r.anim, r.frame);
    if (r.kind === 'friend' && r.who !== 'seamstress') return this.friend(r.who, r.acting, r.captive);
    if (r.kind === 'boss' && hasModel(r.boss)) return this.keeper(r.boss, 'stalk', 0, 1, false, r.acting.mouth, r.acting);
    return undefined;
  }
}
