import { Shape, type Group, type Object3D } from 'three';
import { bossPose, BOSS_FRAMES, type BossAnim } from '../art/boss.ts';
import type { Acting } from '../stage/plan.ts';
import { type Combatant, Daze, mount, reach } from './combat.ts';
import { reel } from './tailoring.ts';
import { type Tools, v, joint, fuse, PI, brass, gold, sides, sin, cos } from './form.ts';
import { Machine } from './machine.ts';
import { Hand } from './features.ts';

const iron = 0x3b3147;
const lacquer = 0xa41835;

class Shears {
  readonly root: Group;
  private readonly blades: Group[] = [];
  constructor(k: Tools, hand: Hand, pink: boolean) {
    const g = (this.root = mount(joint(hand.grip), hand));
    // One shaft and two hinged blades. The leather wrapping passes
    // straight through the palm, with the loops just behind the glove.
    k.disc(g, 0x742337, 0, 1, 0, 8, 55, 'leather');
    for (let j = 0; j < 6; j++) k.ring(g, brass, 0, -16 + j * 7, 0, 8, 1.23).rotation.x = PI / 2 + 0.16;
    for (const d of sides) {
      const blade = joint(g, 0, 32, d * 3.26);
      const shape = new Shape();
      shape.moveTo(-6, -5);
      shape.lineTo(-1.6, 135);
      shape.bezierCurveTo(10, 123, 15, 44, 12, 21);
      shape.lineTo(6, -6);
      shape.closePath();
      k.cutout(blade, pink ? 0xff659e : d === 1 ? 0xc7d9ee : 0x8294ac, shape, 0, 0, -1.54, 3.47, 1.37, pink ? 'glow' : 'steel');
      k.pin(blade, 0xfff7d5, [-6, 6, 3], [-1.8, 134, 3], 2.3, 'glow', 0.08);
      k.pin(blade, pink ? 0xb72072 : 0x57709f, [9, 8, 3], [1.1, 127, 3], 2, 'silk', 0.23);
      k.cord(
        blade,
        lacquer,
        [
          [0, 0, 0],
          [5, -17, 0],
          [12, -38, 0],
        ],
        6,
        'leather',
      );
      k.ring(blade, lacquer, 13, -54, 0, 13, 5, 'leather').scale.y = 1.38;
      k.ring(blade, gold, 13, -54, 3, 15, 1.7).scale.y = 1.38;
      if (pink) k.star(blade, 0xffe9f8, 1, 114, 3, 14, 'glow');
      blade.scale.x = d;
      this.blades.push(fuse(blade));
    }
    k.disc(g, brass, 0, 32, 0, 12, 19).rotation.x = PI / 2;
    k.ball(g, gold, 0, 32, 10, 10, 10, 4, 'brass');
    k.pin(g, iron, [-4, 28, 14], [4, 36, 14], 1.8, 'ink');
  }
  part(angle: number) {
    this.blades[0]!.rotation.z = angle;
    this.blades[1]!.rotation.z = -angle;
  }
}

function treadle(k: Tools, parent: Group) {
  const g = joint(parent);
  for (const d of sides) {
    k.box(g, iron, 85 * d, 6, 0, 83, 12, 74, 5.5, 'steel');
    k.box(g, brass, 85 * d, 11, 0, 78, 4, 68, 2, 'brass');
    for (const a of sides) {
      const x = 85 * d + a * 27;
      for (const b of sides) {
        k.cord(
          g,
          iron,
          [
            [x, 9, b * 24],
            [x + 4 * a, 22, b * 26],
            [85 * d + 10 * a, 49, b * 15],
            [85 * d + 24 * a, 74, b * 19],
          ],
          7.4,
          'steel',
        );
        k.ball(g, gold, x, 14, b * 24, 6, 6, 6, 'brass');
      }
    }
    k.ring(g, brass, 85 * d, 33, 27, 16, 3.7);
    k.pin(g, iron, [85 * d, 13, 25], [85 * d, 66, 22], 4.4, 'steel');
    k.ball(g, gold, 85 * d, 33, 28, 7, 7, 6, 'brass');
  }
  k.pin(g, iron, [-85, 31, 0], [85, 31, 0], 7, 'steel');
  return fuse(g);
}

/** The machine on her cast-iron stand. A rocker carries the pedestal
 * and both arms, with the same frame targets as the other keepers. */
export class Stitcher implements Combatant {
  readonly root: Group;
  private readonly head: Machine;
  private readonly stand: Group;
  private readonly pedal: Group;
  private readonly gloves: Hand[];
  private readonly tools: Shears[];
  private readonly daze: Daze;
  private readonly threads: Group;
  private readonly exhaust: Group[] = [];

  constructor(k: Tools, parent: Object3D) {
    const g = (this.root = joint(parent));
    g.scale.setScalar(1.3);
    this.stand = treadle(k, g);
    const pedal = (this.pedal = joint(g, 0, 28, 0));
    k.box(pedal, iron, 0, 0, 0, 84, 5, 88, 2.5, 'steel');
    for (let j = -4; j <= 4; j++) k.box(pedal, j % 2 ? brass : gold, j * 8, 2, 0, 4, 3, 79, 1.4, 'brass');
    fuse(pedal);
    const machine = (this.head = new Machine(k, g, true));
    const threads = (this.threads = joint(machine.arm, -78, -33, 0));
    reel(k, threads, 0xe52944, 55, 183, 0, 0.6);
    k.disc(threads, brass, 55, 246, 0, 5, 17);
    k.ball(threads, gold, 55, 254, 0, 9, 8, 9, 'brass');
    k.cord(
      threads,
      0xe52944,
      [
        [55, 224, 14],
        [3, 212, 11],
        [-42, 208, 8],
        [-91, 201, 8],
      ],
      2.9,
      'silk',
    );
    for (const d of sides) {
      const x = d * 104;
      k.ball(machine.root, brass, x, 13, 53, 19, 14, 13, 'brass');
      k.ball(machine.root, gold, x, 12, 62, 13, 11, 7, 'brass');
    }
    fuse(threads);
    for (let a = 0; a < 4; a++) {
      const steam = joint(machine.root);
      for (let i = 0; i < 4; i++)
        k.ball(steam, i % 2 ? 0xffedcb : 0xf4c5af, 7 * cos(i * 1.97), 8 * sin(i * 1.97), 0, 8, 10, 8, 'cotton', 10);
      this.exhaust.push(fuse(steam));
    }
    this.gloves = sides.map((d) => new Hand(k, g, d, 1.32, 0xb17a31, false, 8.5));
    this.tools = [false, true].map((pink) => new Shears(k, this.gloves[1]!, pink));
    this.daze = new Daze(k, g);
  }

  play(anim: BossAnim, index: number, phase: number, pink: boolean, shape?: number, acting?: Acting) {
    const p = bossPose('stitcher', anim, index, acting);
    const t = index / BOSS_FRAMES[anim];
    const beat = sin(t * 2 * PI);
    const out = anim === 'dead',
      tired = out || anim === 'stagger' || anim === 'sleep' || anim === 'recover';
    const active = anim.endsWith('_a') || anim === 'roar';
    const casting = anim.startsWith('cast');
    const rolling = anim === 'roll_a';
    const lean = rolling ? 0.16 : p.lean;
    const stretch = rolling ? 1 + 0.04 * beat : p.stretch;
    const lift = out ? 1 : Math.max(38, 72 + 69 * (stretch - 1));
    const turn = anim === 'spin_a' ? t * 2 * PI : 0;
    this.root.position.set(p.x * 1.3, -p.y * 1.3, 0);
    this.root.rotation.y = turn;
    this.stand.visible = this.pedal.visible = !out;
    this.stand.scale.y = lift / 74;
    this.pedal.position.y = lift * 0.36;
    this.pedal.rotation.x = 0.29 * beat;
    this.threads.visible = phase > 1 && !out;
    const m = this.head;
    const phaseSpeed = active ? 1 : anim === 'stalk' ? 0.5 : 0.27;
    // The needle points towards the opponent, with the wheel on the far side.
    m.root.scale.set(-0.94 / Math.sqrt(stretch), 0.9 * stretch, 0.92);
    m.root.rotation.set(0.022 + (tired ? 0.079 : 0), 0.21, -lean * 0.44, 'YXZ');
    m.root.position.set(lean * 38, lift, 0);
    m.pose({
      work: false,
      drive: out ? 0 : t * phaseSpeed,
      nod: tired ? 0.32 : -0.18 * beat,
      tilt: lean,
      blink: tired ? 0 : 1,
      look: -p.look[0],
      gaze: -p.look[1],
      lips: shape ?? (p.mouth === 'roar' ? 2.9 : p.mouth === 'teeth' ? 1.4 : p.mouth === 'puff' ? 0.9 : 0),
      fear: p.eye === 'wide' ? 0.88 : 0,
      anger: p.eye === 'angry' ? 1 : 0.12,
      smile: out ? 0.08 : active ? -0.12 : 0.18,
    });
    this.exhaust.forEach((cloud, i) => {
      cloud.visible = phase > 2 && !out;
      const f = (t + i * 0.25) % 1;
      cloud.position.set(107 + 12 * sin(i) + 42 * f, 187 + 89 * f, 0);
      cloud.scale.setScalar(0.12 + sin(f * PI) * 0.91);
    });
    this.daze.place(anim, index, 270);
    const held = out || casting ? null : p.held;
    this.tools.forEach((tool, i) => {
      tool.root.visible = held !== null && +pink === i;
      tool.part(active ? 0.04 : anim.endsWith('_w') ? 0.189 : 0.107 + 0.034 * beat);
    });
    m.root.updateMatrix();
    for (const [i, d] of sides.entries()) {
      const h = this.gloves[i]!;
      h.root.visible = h.arm.body.visible = !out;
      if (out) continue;
      const [x, y] = i ? p.right : p.left;
      const socket = v(-d * 104, 13, 61).applyMatrix4(m.root.matrix);
      const z = Math.abs(x) < 143 ? 117 : 99;
      const height = rolling ? 98 + d * 31 * beat : -y;
      reach(h, socket, [x, height, z], i ? held : null, casting || acting ? 'open' : tired ? 'relax' : 'fist', 170, 20);
    }
  }
}
