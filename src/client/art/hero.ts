import { WEAPONS, type WeaponId } from '../../sim/data.ts';
import type { HeroId } from '../../sim/types.ts';
import { drawHand } from './hands.ts';
import { detail, expression } from './paint.ts';
import { oval, sheen } from './brass.ts';
import { HOOK } from '../ribbon.ts';
import { INK, blob, blobPath, glove, gouache, hose, line, pen, pieEye, round, shoe, type Ctx, type EyeMood, type Pt } from './ink.ts';

/** Outfit colour per party slot: thread, shorts, scarf. */
export const SLOT_COLORS = ['#d8432f', '#2f9c95', '#e3a72f', '#8562b8'] as const;

export type HeroAnim =
  | 'idle' | 'listen' | 'sheepish' | 'cheer' | 'hurry' | 'run' | 'item' | 'pinned' | 'attack0' | 'attack1' | 'attack2' | 'heavy' | 'rise' | 'spin' | 'cast' | 'dodge' | 'parry' | 'heal' | 'special' | 'thread' | 'hurt' | 'down' | 'dead' | 'jump' | 'hang';

/** Drawings per action. Attack-like ones are split windup / active / recover: see `heroFrame`. */
export const HERO_FRAMES: Record<HeroAnim, number> = {
  idle: 8, listen: 12, sheepish: 10, cheer: 6, hurry: 8, run: 8, item: 6, pinned: 4, attack0: 6, attack1: 6, attack2: 6, heavy: 7, rise: 6, spin: 6, cast: 5, dodge: 7, parry: 4, heal: 7, special: 6, thread: 4, hurt: 3, down: 6, dead: 1, jump: 4, hang: 8,
};

interface Pose {
  x: number;
  y: number;
  /** Vertical stretch; width compensates to keep the volume. */
  stretch: number;
  lean: number;
  head: number;
  nod: number;
  left: Pt;
  right: Pt;
  footL: Pt;
  footR: Pt;
  weapon: number | null;
  eye: EyeMood;
  mouth: 'smile' | 'teeth' | 'oh' | 'flat';
  open: boolean;
  curl: number;
}

const REST: Pose = {
  x: 0, y: 0, stretch: 1, lean: 0, head: 0, nod: 0, left: [-34, -40], right: [36, -42],
  footL: [-15, 0], footR: [15, 0], weapon: -0.9, eye: 'open', mouth: 'smile', open: false, curl: 0,
};

const sin = (t: number) => Math.sin(t * Math.PI * 2);

/** Three key drawings (back, strike, settle) spread over six frames, snapping between them. */
function strike(i: number, back: Partial<Pose>, hit: Partial<Pose>, settle: Partial<Pose>): Partial<Pose> {
  const base = i < 2 ? back : i < 4 ? hit : settle;
  return i === 1 ? { ...base, stretch: (base.stretch ?? 1) * 0.94 } : i === 3 ? { ...base, stretch: 1.02 } : base;
}

export function poseFor(anim: HeroAnim, i: number, weapon: WeaponId): Pose {
  const t = i / HERO_FRAMES[anim];
  let p: Partial<Pose> = {};
  switch (anim) {
    case 'idle':
      // The constant bounce every cartoon of the era had.
      p = { stretch: 1 + sin(t) * .024, head: sin(t + .25) * .048, nod: sin(t + .12) * 2, left: [-34 + sin(t) * 3, -35 + sin(t) * 3], right: [51 - sin(t) * 2, -56 + sin(t) * 4], weapon: -1.02 + sin(t + .37) * .078, eye: i === 6 ? 'shut' : 'open' };
      break;
    case 'listen': {
      // Set the weapon aside and answer with a small nod.
      const nod = i === 8 ? 1 : i === 7 || i === 9 ? .48 : 0;
      p = { stretch: 1 + .015 * sin(t) - .04 * nod, head: -.08 + .16 * nod, nod: 3 * nod,
        left: [-33, -36 + 2 * sin(t)], right: [35, -33 + 2 * sin(t)], weapon: null,
        eye: i === 8 ? 'shut' : 'open' };
      break;
    }
    case 'sheepish': {
      // Look down at the sole, set the foot down, then show both palms.
      const peek = [0, .29, .71, 1, 1, .61, .21, 0, 0, 0][i]!;
      const up = [0, 0, 0, 0, 0, .17, .62, 1, .93, .88][i]!;
      p = { stretch: 1 - peek * .06 + up * .04, lean: .12 * peek - .115 * up,
        head: .29 * peek - .1 * up, nod: 5 * peek, footR: [17 + peek * 19, -peek * 19],
        left: [-41 - peek * 8 - up * 17, -33 - peek * 12 - up * 62],
        right: [45 + up * 9, -37 - 39 * up], weapon: null, open: true,
        eye: i === 5 ? 'shut' : 'wide', mouth: i > 1 ? 'oh' : 'smile' };
      break;
    }
    case 'cheer': {
      // No blades near a party member or the thread they're reaching for.
      const up = [.32, .76, 1, 1, .75, .35][i]!;
      p = { stretch: .96 + .1 * up, head: -.12 * up, lean: -.04 * up, nod: -2,
        left: [-39 - up * 14, -35 - 63 * up], right: [39 + up * 12, -39 - 68 * up],
        footL: [-18 - 8 * up, -12 * up], footR: [17 + 7 * up, -7 * up],
        weapon: null, open: true, eye: i === 3 ? 'shut' : 'open', mouth: 'smile' };
      break;
    }
    case 'hurry':
    case 'run': {
      const s = sin(t);
      const c = Math.cos(t * Math.PI * 2);
      p = {
        y: -Math.abs(c) * 9, stretch: 1 + Math.abs(c) * 0.07 - 0.03, lean: 0.17, nod: Math.abs(s) * 3, head: -0.09 + s * 0.07,
        footL: [s * 32, -Math.max(0, c) * 22], footR: [-s * 32, -Math.max(0, -c) * 22],
        left: [-s * 25 - 23, -34 - Math.abs(s) * 12], right: [62 + s * 9, -55 - s * 9], weapon: -.88 + s * .19,
      };
      if (anim === 'hurry') {
        p.weapon = null;
        p.right = [30 + s * 15, -41 - s * 9];
      }
      break;
    }
    case 'attack0':
      p = strike(i,
        { lean: -0.24, stretch: 1.06, right: [-32, -78], left: [30, -46], weapon: -2.5, eye: 'angry', mouth: 'teeth' },
        { lean: 0.34, stretch: 0.92, right: [66, -34], left: [-42, -56], weapon: 0.25, footR: [34, 0], footL: [-28, 0], eye: 'angry', mouth: 'teeth' },
        { lean: 0.16, right: [50, -26], weapon: 0.8, footR: [24, 0], eye: 'angry', mouth: 'flat' });
      break;
    case 'attack1':
      p = strike(i,
        { lean: 0.18, stretch: 0.94, right: [10, -16], left: [-36, -54], weapon: 2.2, eye: 'angry', mouth: 'teeth' },
        { lean: 0.1, stretch: 1.1, right: [60, -86], left: [-44, -30], weapon: -0.8, footR: [30, 0], footL: [-26, 0], eye: 'angry', mouth: 'teeth' },
        { lean: -0.06, right: [30, -92], weapon: -1.6, footR: [22, 0], eye: 'angry', mouth: 'flat' });
      break;
    case 'attack2':
      p = strike(i,
        { lean: -0.32, x: -8, stretch: 0.9, right: [-19, -42], left: [45, -65], weapon: .12, footL: [-32, 0], eye: 'angry', mouth: 'flat' },
        { lean: 0.46, x: 14, stretch: 0.92, right: [82, -50], left: [-54, -62], weapon: 0, footR: [44, 0], footL: [-40, -4], eye: 'angry', mouth: 'teeth' },
        { lean: 0.24, x: 8, right: [60, -40], weapon: 0.2, footR: [34, 0], footL: [-28, 0], eye: 'open', mouth: 'oh' });
      break;
    case 'heavy':
      p = i < 4
        ? { lean: -0.25 - i * 0.04, stretch: 1.02 + i * 0.025, right: [-67 - i * 2, -75 - i * 7], left: [32, -52], weapon: -2.17 - i * .14, footL: [-26, 0], footR: [24, i > 1 ? -12 : 0], eye: 'angry', mouth: 'teeth' }
        : i === 4
          ? { lean: .47, x: 10, stretch: .81, right: [77, -29], left: [50, -37], weapon: .21, footR: [42, 0], footL: [-38, 0], eye: 'angry', mouth: 'teeth' }
          : { lean: .34, x: 8, stretch: .86 + (i - 5) * .07, right: [68, -25], left: [38, -26], weapon: .18, footR: [36, 0], footL: [-30, 0], eye: 'shut', mouth: 'oh' };
      break;
    case 'rise':
      p = strike(i,
        { lean: 0.3, stretch: 0.76, right: [-26, -28], left: [45, -38], weapon: 3.23, footL: [-26, 0], footR: [26, 0], eye: 'angry', mouth: 'flat' },
        { lean: -0.16, y: -10, stretch: 1.2, right: [40, -122], left: [-46, -30], weapon: -1.25, footL: [-20, -4], footR: [18, -14], eye: 'angry', mouth: 'teeth' },
        { lean: -0.1, stretch: 1.02, right: [57, -100], left: [-40, -44], weapon: -1.42, footR: [22, 0], eye: 'open', mouth: 'oh' });
      break;
    case 'spin': {
      // Arms flung wide and swapped from side to side: a top, seen by a camera that only knows two views.
      const s = i % 2 ? -1 : 1;
      p = { lean: s * 0.14, stretch: 0.94 + (i % 3) * 0.04, right: [s * 66, -52], left: [s * -54, -58], weapon: s > 0 ? 0 : Math.PI, footL: [-12 * s, i % 3 ? 0 : -12], footR: [18 * s, 0], eye: 'angry', mouth: 'teeth' };
      break;
    }
    case 'cast':
      p = i < 2
        ? { lean: -0.34, stretch: 0.92, left: [-52, -92], right: [38, -34], footL: [-28, 0], footR: [22, -8], eye: 'angry', mouth: 'flat' }
        : { lean: 0.4, x: 6, stretch: 0.96, left: [74, -62], open: true, right: [-34, -40], weapon: 2.4, footR: [38, 0], footL: [-34, 0], eye: 'wide', mouth: 'teeth' };
      break;
    case 'dodge':
      p = i === 0
        ? { lean: 0.5, stretch: 0.78, weapon: null, eye: 'shut', mouth: 'flat' }
        : i === 6 ? { lean: 0.1, stretch: 0.8, footL: [-26, 0], footR: [28, 0], eye: 'open' } : { curl: (i / 5) * Math.PI * 2, eye: 'shut', mouth: 'flat', weapon: null };
      break;
    case 'parry':
      p = { lean: i < 2 ? -0.2 : 0, stretch: [0.86, 1.12, 1.06, 1][i]!, right: [61, -83], left: [42, -35], weapon: -1.6, footL: [-26, 0], footR: [20, i === 1 ? -14 : 0], eye: i < 2 ? 'wide' : 'open', mouth: 'teeth' };
      break;
    case 'heal':
      p = i < 2
        ? { stretch: 0.93, left: [22, -34], eye: 'open', mouth: 'oh', open: true }
        : { lean: -0.2, stretch: 1.04 + sin(i / 2) * 0.05, left: [17, -88], head: -0.25, eye: 'shut', mouth: 'oh' };
      break;
    case 'special':
      p = i < 3
        ? { lean: -0.38, stretch: 0.88, right: [-46, -84], left: [46, -66], weapon: -0.05, footR: [28, -16], eye: 'angry', mouth: 'teeth' }
        : { lean: 0.42, stretch: 0.95, right: [72, -58], left: [-46, -40], weapon: null, open: true, footR: [38, 0], footL: [-32, 0], eye: 'wide', mouth: 'smile' };
      break;
    case 'thread':
      p = { lean: -0.26, stretch: 0.93 + (i % 2) * 0.02, left: [40, -56 + (i % 2) * 2], right: [54, -50], weapon: null, footL: [-34, 0], footR: [18, 0], eye: i === 3 ? 'shut' : 'angry', mouth: 'teeth' };
      break;
    case 'hurt':
      p = { lean: -0.45, y: [-14, -9, 0][i]!, stretch: [1.16, 1.06, 0.84][i]!, left: [-66, -71], right: [52, -84], footL: [-34, -6], footR: [32, -14], weapon: null, open: true, eye: 'cross', mouth: 'oh' };
      break;
    case 'item':
      p = i < 3
        ? { lean: -0.2, stretch: 0.96, left: [-38, -92], right: [34, -30], eye: 'open', mouth: 'flat' }
        : { lean: 0.24, left: [58, -64], open: true, right: [30, -34], footR: [28, 0], eye: 'angry', mouth: 'oh' };
      break;
    case 'pinned':
      p = { x: (i % 2) * 6 - 3, lean: i % 2 ? 0.12 : -0.12, stretch: 0.88, left: [-44, -70 - (i % 2) * 14], right: [46, -58 - ((i + 1) % 2) * 14], weapon: null, open: true, eye: 'wide', mouth: 'teeth' };
      break;
    case 'hang':
      p = { lean: 0.04, head: -0.08 + sin(t) * 0.06, stretch: 0.99 + sin(t) * 0.025,
        left: [-46, -98], right: [46, -98], footL: [-27 - 8 * sin(t), -10 - 6 * sin(t)],
        footR: [14 + 12 * sin(t), -6 + 6 * sin(t)], weapon: null, eye: 'wide', mouth: 'smile' };
      break;
    case 'down':
      p = { stretch: 0.62 + sin(t) * 0.02, left: [-46, -5], right: [48, -4], footL: [-30, 0], footR: [32, 0], nod: 10 + sin(t) * 3, weapon: null, open: true, eye: 'shut', mouth: 'flat' };
      break;
    case 'jump':
      // Off the boards, over the top, and two of coming down again.
      p = ([
        { stretch: 1.2, lean: 0.12, left: [-40, -84], right: [44, -90], footL: [-18, 2], footR: [10, -4], weapon: -1.5, mouth: 'teeth' as const },
        { stretch: 0.96, left: [-50, -66], right: [54, -64], footL: [-22, -20], footR: [24, -16], weapon: -0.9, mouth: 'oh' as const },
        { stretch: 1.06, lean: 0.06, left: [-50, -92], right: [52, -94], footL: [-24, -8], footR: [20, -12], weapon: -1.3, mouth: 'smile' as const },
        { stretch: 1.12, lean: 0.06, left: [-46, -102], right: [50, -100], footL: [-20, -2], footR: [18, -10], weapon: -1.4, eye: 'wide' as const, mouth: 'smile' as const },
      ] satisfies Partial<Pose>[])[i]!;
      break;
    case 'dead':
      p = { stretch: 0.5, left: [-54, -3], right: [54, -3], nod: 12, footL: [-36, 0], footR: [36, 0], weapon: null, open: true, eye: 'cross', mouth: 'flat' };
      break;
  }
  const pose = { ...REST, ...p };
  if (pose.weapon !== null && pose.weapon > 0 && pose.weapon < Math.PI) {
    // At the bottom of a swing let the wrist turn over, keeping the point
    // above the boards. The mallet needs room for its broad striking face.
    const type = WEAPONS[weapon].type;
    const reach = type === 'hook' ? 158 : type === 'sling' ? 74 : 100;
    const clearance = type === 'mallet' ? 31 : type === 'hook' ? 14 : 6;
    const flipped = pose.weapon > Math.PI / 2;
    const floor = Math.asin(Math.min(1, (5 - pose.right[1] - clearance) / reach));
    if (flipped) pose.weapon = Math.max(pose.weapon, Math.PI - floor);
    else pose.weapon = Math.min(pose.weapon, floor);
  }
  return pose;
}

/** The box belongs to this pose. A raised hook needs headroom, a low
 * thrust needs width. Include the handle as well as the striking end. */
export function heroBox(anim: HeroAnim, i: number, weapon: WeaponId) {
  const p = poseFor(anim, i, weapon);
  const soles = p.curl ? [] : [p.footL, p.footR].map(([x, y]): Pt => [x + p.x + 3, y + p.y]);
  const body = { l: -114, t: -195, r: 115, b: 34, soles };
  if (p.weapon === null || p.curl) return body;
  const dx = Math.cos(p.weapon), dy = Math.sin(p.weapon);
  const x = p.right[0] + p.x, y = p.right[1] + p.y;
  const len = WEAPONS[weapon].type === 'hook' ? 165 : 124;
  return {
    soles,
    l: Math.min(body.l, Math.floor(x + Math.min(len * dx, -68 * dx) - 44)),
    r: Math.max(body.r, Math.ceil(x + Math.max(len * dx, -68 * dx) + 44)),
    t: Math.min(body.t, Math.floor(y + Math.min(len * dy, -68 * dy) - 44)),
    b: Math.max(body.b, Math.ceil(y + Math.max(len * dy, -68 * dy) + 44)),
  };
}

function face(c: Ctx, p: Pose, y: number): void {
  for (const x of [-7, 26]) {
    c.beginPath();
    c.ellipse(x, y + 11, 5, 3, -0.15, 0, Math.PI * 2);
    c.fillStyle = '#dd61466e';
    c.fill();
    for (const [dx, dy] of [[-2, 0], [1, -2], [2, 1.6]] as const) oval(c, x + dx, y + 11 + dy, 1, 1, '#b94224');
  }
  pieEye(c, 0, y, 8, 11.3, p.eye, [1, 0], -0.3);
  pieEye(c, 20, y - 1, 7, 11, p.eye, [1, 0], 0.3);
  if (p.eye === 'open') {
    line(c, [[-11, y - 13], [-7, y - 16], [7, y - 9]], 3.2);
    line(c, [[15, y - 11], [24, y - 21], [29, y - 10]], 2.7);
  }
  oval(c, 13, y + 8, 4.7, 3.3, '#f1a867', 1.5);
  oval(c, 14, y + 6.8, 3.3, 1.8, '#ffdfa2');
  const m = y + 15;
  if (p.mouth === 'smile') {
    blob(c, [[-1, m - 1], [12, m + 2], [25, m - 3], [21, m + 6], [13, m + 11], [6, m + 7]], '#4b1720', { line: 2.1, shade: 0 });
    line(c, [[9, m + 5], [13, m + 3], [17, m + 5]], 3.4, '#fa785c');
    line(c, [[-2, m + 1], [-1, m - 2], [3, m - 2]], 1.8);
  }
  else if (p.mouth === 'flat') line(c, [[4, m + 2], [13, m], [22, m + 2]], 3.6);
  else if (p.mouth === 'teeth') {
    blob(c, [[0, m], [13, m + 2], [25, m - 3], [22, m + 5], [12, m + 8], [4, m + 6]], '#fff9d9', { line: 2.2, shade: 0 });
    line(c, [[4, m + 3], [14, m + 5], [23, m + 1]], 1.2, '#7d4732');
  }
  else {
    c.beginPath();
    c.ellipse(13, m + 2, 5, 6.5, 0, 0, Math.PI * 2);
    c.fillStyle = '#4a0f1a';
    c.fill();
    c.lineWidth = 3;
    c.strokeStyle = INK;
    c.stroke();
  }
}

/** A rim can catch the light on both the rounded face and the lip. */
function flange(c: Ctx, y: number, material: 'wood' | 'gold', r: () => number): void {
  const gold = material === 'gold';
  const pts = round(0, y, 36, 9.5, r, 0.014);
  blob(c, pts, gold ? '#c28225' : '#b96931', { line: 4 });
  const grain = c.createLinearGradient(-35, y - 6, 32, y + 8);
  const tones = gold ? ['#99601e', '#ffdf7b', '#fff8cd', '#d49835', '#8b4616', '#e1a531']
    : ['#98502a', '#ffbb57', '#ffdf90', '#d5863d', '#9b5226', '#e29739'];
  tones.forEach((f, i) => grain.addColorStop(i / (tones.length - 1), f));
  c.save();
  blobPath(c, pts);
  c.clip();
  c.fillStyle = grain;
  c.fillRect(-39, y - 11, 78, 22);
  for (let i = -28; i < 34; i += 5) line(c, [[i, y], [i + 3, y + 8]], 1.3, '#85320d6c');
  c.beginPath();
  c.ellipse(0, y - 3, 34, 7, 0, 0, Math.PI * 2);
  c.fillStyle = gold ? '#f0bb50' : '#dc9047';
  c.fill();
  c.strokeStyle = '#8e441d';
  c.lineWidth = 1.7;
  c.stroke();
  line(c, [[-31, y - 4], [-10, y - 12], [20, y - 8]], 2, '#ffe3a5');
  line(c, [[-21, y + 1], [-8, y + 3], [13, y + 1]], 1.5, '#f7c975');
  c.restore();
}

/** Thread-spool head. */
function bobbinHead(c: Ctx, p: Pose, color: string, back: boolean, r: () => number): void {
  const painted = detail(c, 'silk_' + SLOT_COLORS.findIndex((s) => s === color), -38.5, -43, 77, 84);
  if (!painted) {
    const silk = () => blobPath(c, [[-28, -29], [0, -31], [28, -29], [31, 0], [28, 29], [0, 30], [-28, 29], [-31, 0]]);
    gouache(c, silk, color, { line: 4.5, shade: 0.28 });
    c.save();
    silk();
    c.clip();
    const gleam = c.createLinearGradient(-32, 0, 32, 0);
    gleam.addColorStop(0, '#5c162877');
    gleam.addColorStop(0.22, '#ffdf9c44');
    gleam.addColorStop(0.36, '#fff9bf16');
    gleam.addColorStop(1, '#470d21a6');
    c.fillStyle = gleam;
    c.fillRect(-32, -33, 64, 66);
    for (let i = 0; i < 15; i++) {
      const y = -27 + i * 4;
      line(c, [[-33, y], [-5, y + 6], [33, y - 3]], 1.6, '#4c0b276e');
      line(c, [[-27, y - 1], [-17, y + 1], [-11, y + 0.6]], 1.3, '#fff0a660');
    }
    for (const y of [-18, 5, 7, 23]) line(c, [[-32, y], [0, y - 3], [34, y - 20]], 2, '#490e1e72');
    c.restore();
    flange(c, 30, 'wood', r);
  }
  if (!back) {
    const skin = c.createRadialGradient(1, -6, 4, 6, -4, 35);
    skin.addColorStop(0, '#ffefcb');
    skin.addColorStop(0.64, '#ffdc9d');
    skin.addColorStop(1, '#c57745');
    oval(c, 9, 1, 25.4, 24.6, skin, 2.2);
    face(c, p, -4);
  }
  if (!painted) {
    flange(c, -31, 'wood', r);
    oval(c, 0, -33, 9, 3, INK);
  }
  const tail: Pt[] = [[1, -33], [5 - p.lean * 16, -63 + p.nod], [-27, -51 + p.nod * 1.3]];
  line(c, tail, 6.5);
  line(c, tail, 3.5, color);
  line(c, [[-5, -50 + p.nod], [-12, -55 + p.nod], [-22, -52 + p.nod]], 1.6, '#ffcd85');
}

/** Upturned-thimble head. */
function thimbleHead(c: Ctx, p: Pose, color: string, back: boolean, r: () => number): void {
  if (detail(c, back ? 'helmet_back' : 'helmet', -39, -44, 78, 81)) {
    if (!back) {
      c.save();
      c.translate(-3.5, 3.2);
      c.scale(0.84, 0.84);
      face(c, p, -4);
      c.restore();
    }
  } else {
    gouache(c, () => blobPath(c, [[-30, 24], [-28, -8], [-21, -34], [0, -43], [21, -34], [28, -8], [30, 24], [0, 30]]), '#b9c6cc', { line: 5, shade: 0.24 });
    c.fillStyle = 'rgba(29,20,16,.4)';
    for (let row = 0; row < 3; row++) {
      for (let i = -3 + row; i <= 3 - row; i++) {
        c.beginPath();
        c.ellipse(i * 8 + (row % 2) * 2, -20 - row * 7.5, 1.9, 1.5, 0, 0, Math.PI * 2);
        c.fill();
      }
    }
    line(c, [[-20, -24], [-23, -6]], 5, 'rgba(255,255,255,.75)');
    if (!back) {
      blob(c, round(11, 3, 21, 19, r, 0.015), '#f9e6c4', { line: 0, shade: 0.08, dx: -3, dy: -3 });
      face(c, p, -2);
    }
    flange(c, 28, 'gold', r);
  }
  if (!back && !detail(c, 'cravat', -21, 33, 39, 22)) {
    blob(c, round(-2, 39, 24, 8, r, 0.03), color, { line: 4.5, shade: 0.2, dx: -3, dy: -3 });
  }
}

/** Zipper-pull head: brass slider, tab for a quiff. */
function zipHead(c: Ctx, p: Pose, color: string, back: boolean, r: () => number): void {
  c.save();
  c.translate(-2, -34);
  c.rotate(-0.5 - p.nod * 0.06 - p.lean * 0.6);
  if (!detail(c, 'pull_tab', -12, -44, 24, 48)) {
    gouache(c, () => { c.beginPath(); c.roundRect(-9, -40, 18, 42, 8); }, color, { line: 5, dx: -3, dy: -3 });
    c.beginPath();
    c.ellipse(0, -28, 3.5, 5.5, 0, 0, Math.PI * 2);
    c.fillStyle = INK;
    c.fill();
  }
  c.restore();
  if (detail(c, back ? 'slider_back' : 'slider', -35, -37, 70, 72)) {
    if (!back) {
      c.save();
      c.translate(1.6, 2);
      c.scale(0.87, 0.94);
      face(c, p, -4);
      c.restore();
    }
  } else {
    gouache(c, () => blobPath(c, [[-22, -32], [0, -38], [22, -32], [33, -14], [26, 14], [14, 32], [0, 36], [-14, 32], [-26, 14], [-33, -14]]), '#e0b64c', { line: 5, shade: 0.22 });
    line(c, [[-22, -20], [-20, 6]], 5, 'rgba(255,255,255,.7)');
    if (!back) {
      blob(c, round(10, -2, 21, 19, r, 0.015), '#f9e6c4', { line: 0, shade: 0.08, dx: -3, dy: -3 });
      face(c, p, -7);
    }
  }
  // Teeth run down the chin like a goatee.
  const nickel = sheen(c, -8, 0, 16, 0, ['#594341', '#fafffb', '#9ca7b4', '#382737']);
  for (let i = 0; i < 3; i++) {
    const x = i % 2 ? -4 : -9, y = 31 + i * 5;
    c.beginPath();
    c.roundRect(x, y, 13, 6, 1);
    c.fillStyle = nickel;
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 1.2;
    c.stroke();
  }
}

/** Patchwork doll: calico face, woollen bunches, one button eye. */
function patchHead(c: Ctx, p: Pose, color: string, back: boolean, r: () => number): void {
  for (const s of [-1, 1]) {
    c.save();
    c.translate(s * 27, -21);
    c.scale(-s, 1);
    c.rotate(s * p.nod * 0.07 - 0.14 + p.lean * s);
    const braid = detail(c, 'ponytail', -31, -14, 41, 48);
    c.restore();
    if (!braid) {
      for (let i = 0; i < 4; i++) hose(c, [s * 24, -18], [s * (46 + i * 3) + p.nod, -4 + i * 11 + p.nod * s], s * -10, 6, color);
      blob(c, round(s * 28, -18, 7, 7, r), '#fff3cf', { line: 3.5, shade: 0 });
    }
  }
  if (!detail(c, 'calico', -35, -34, 70, 70)) {
    gouache(c, () => blobPath(c, round(0, 0, 33, 32, pen(12), 0.02, 14)), '#e9c9a0', { line: 5 });
  }
  if (back) {
    blob(c, round(0, -5, 34, 33, r), '#602036', { line: 3 });
    for (let i = -5; i <= 5; i++) {
      const strand: Pt[] = [[i * 4, -26], [i * 8, 2], [i * 4.5, 25 - i * i * 0.35]];
      line(c, strand, 4.9, i % 2 ? '#9b3b5f' : '#b14b62');
      line(c, strand, 1.3, '#d67688');
    }
    c.save();
    c.scale(1, -1);
    detail(c, 'braids', -35, -29, 70, 44);
    c.restore();
  }
  if (!detail(c, 'braids', -37, -41, 74, 51)) {
    gouache(c, () => blobPath(c, [[-32, -2], [-30, -26], [0, -38], [30, -26], [33, -4], [14, -18], [-12, -20]]), color, { line: 4.5, dx: -3, dy: -4 });
  }
  if (back) return;
  gouache(c, () => { c.beginPath(); c.roundRect(-27, 2, 19, 17, 3); }, '#7fa8b8', { line: 3, shade: 0.1, dx: -2, dy: -2 });
  for (const [x, y] of [[-27, 7], [-27, 14], [-20, 19], [-12, 19]] as const) line(c, [[x - 3, y], [x + 3, y + 1]], 2.5, '#fff3cf');
  face(c, p, -2);
  if (p.eye !== 'cross' && p.eye !== 'shut') {
    for (const h of [-3, 2]) line(c, [[-8, -7 + h], [-11, -7 + h], [-13, -10 + h]], 2.4);
  }
  if (!detail(c, 'button_eye', 9, -14, 23, 25)) {
    blob(c, round(21, -2, 10, 11, r), '#2f7f7a', { line: 3.6, shade: 0.15, dx: -2, dy: -2 });
    for (const x of [-1, 1]) line(c, [[21 + 4 * x, -6], [21 - 4 * x, 2]], 2.5, '#fcd773');
  }
}

const HEADS: Record<HeroId, typeof bobbinHead> = { bobbin: bobbinHead, thimble: thimbleHead, zip: zipHead, patch: patchHead };
const SHORTS: Record<HeroId, string> = { bobbin: '', thimble: '#4d6fa8', zip: '#3b4a5a', patch: '#a9604f' };

/** Draw one cel. Origin is the ground between the feet; the figure faces right, about 135 units tall. */
export function drawHero(c: Ctx, hero: HeroId, slot: number, anim: HeroAnim, i: number, back: boolean, weapon: WeaponId): void {
  const p = poseFor(anim, i, weapon);
  const r = pen(i * 31 + anim.length * 7 + slot + 5);
  const color = SLOT_COLORS[slot] ?? SLOT_COLORS[0];
  const head = () => {
    const mood = back ? 5 : p.eye === 'shut' ? 3 : p.eye === 'cross' || p.mouth === 'oh' ? 4
      : p.eye === 'angry' || p.mouth === 'teeth' ? 2 : anim === 'idle' || anim === 'listen' || anim === 'heal' ? 0 : 1;
    if (!expression(c, hero, mood, color)) return HEADS[hero](c, p, color, back, r);
    if (hero === 'bobbin') {
      const sway = p.nod - p.lean * 15;
      c.beginPath();
      c.moveTo(.1, -32);
      c.bezierCurveTo(8, -57, -13, -57 + sway, -25, -47 + sway);
      c.quadraticCurveTo(-41, -35 + sway, -53, -47 + sway * 1.4);
      for (const [w, tint] of [[5.9, INK], [3.9, color]] as const) {
        c.lineWidth = w;
        c.strokeStyle = tint;
        c.lineCap = 'round';
        c.stroke();
      }
      line(c, [[-43, -42 + sway], [-35, -41 + sway], [-26, -48 + sway]], .95, '#ffd48f');
    }
  };

  if (p.curl) {
    c.save();
    c.translate(0, -42);
    c.rotate(p.curl);
    blob(c, round(0, 8, 36, 34, r), color, { line: 5 });
    shoe(c, -16, 38, 11, 0.3, '#6b3a22', r);
    shoe(c, 14, 36, 11, -0.2, '#6b3a22', r);
    c.save();
    c.scale(0.86, 0.86);
    c.translate(2, -10);
    head();
    c.restore();
    glove(c, -28, 18, 10, 0.4, true, r);
    glove(c, 28, 16, 10, 2.6, true, r);
    c.restore();
    return;
  }

  c.save();
  c.translate(p.x, p.y);
  if (anim === 'hang') {
    // A pair of brass stirrups, with leather grips held between the palms.
    for (const side of [-1, 1]) {
      const strap: Pt[] = [[side * 4, -HOOK + 3], [side * 45, -138], [side * 46, -85]];
      line(c, strap, 9, INK);
      line(c, strap, 5.2, '#c67a26');
      line(c, strap, 1.8, '#fff4ac');
      blob(c, round(side * 46, -84, 6, 5, r), '#f0992b', { line: 2.6 });
    }
    blob(c, round(0, -HOOK, 18, 18, r), '#e49a33', { line: 4, shade: 0.3 });
    blob(c, round(0, -HOOK, 11, 11, r), '#8b4b2a', { line: 2.6 });
  }
  const hip: Pt = [p.lean * 6, -27 * p.stretch];
  const chest: Pt = [hip[0] + p.lean * 42, hip[1] - 26 * p.stretch];
  for (const [foot, side] of [[p.footL, -1], [p.footR, 1]] as const) {
    const toe = (anim === 'run' || anim === 'hurry') && foot[1] < 0 ? -foot[0] * 0.017 : 0;
    const joint: Pt = [hip[0] + side * 9, hip[1] + 3];
    const ankle: Pt = [foot[0] + 10 * Math.sin(toe) - 2, foot[1] - 11 * Math.cos(toe)];
    const bend = 6 + (foot[1] < -5 ? 13 : 1);
    const knee: Pt = [(joint[0] + ankle[0]) * .5 + bend, (joint[1] + ankle[1]) * .5 - bend * .4];
    line(c, [joint, knee, ankle], 13, INK);
    line(c, [joint, knee, ankle], 8.2, '#42283a');
    line(c, [joint, [knee[0] + 4, knee[1] - 1], [ankle[0] + 2, ankle[1]]], 2.7, '#99634c');
    c.save();
    c.translate(foot[0], foot[1]);
    c.rotate(toe);
    if (!detail(c, 'boot', -12, -20, 32, 24)) shoe(c, 0, -3, 12, 0, '#9a4522', r);
    c.restore();
  }

  const both = p.weapon !== null && (anim === 'heavy' || anim === 'parry' || anim === 'attack2') &&
    (WEAPONS[weapon].type === 'hook' || WEAPONS[weapon].type === 'mallet');
  const angle = p.weapon ?? -Math.PI / 2;
  const grip: Pt = both ? [p.right[0] - Math.cos(angle) * 27, p.right[1] - Math.sin(angle) * 27] : p.left;
  const drawRight = () => drawHand(c, {
    shoulder: [chest[0] + 14, chest[1] + 4], at: p.right, side: 1, open: p.open,
    back, angle: anim === 'hang' ? angle : p.weapon, weapon: anim === 'hang' ? undefined : weapon, colour: color,
  }, r);

  const drawLeft = () => {
    if (anim === 'heal') {
      // A little bottle of machine oil.
      c.save();
      c.translate(p.left[0] + 7, p.left[1] - 12);
      c.rotate(i < 2 ? 0 : -0.9);
      blob(c, [[-9, -10], [9, -10], [10, 14], [-10, 14]], '#f0b13c', { line: 4, shade: 0.15, dx: -2, dy: -2 });
      line(c, [[0, -12], [0, -23]], 7);
      c.restore();
    }
    drawHand(c, {
      shoulder: [chest[0] - 14, chest[1] + 4], at: grip, side: -1, open: p.open && anim !== 'heal',
      back, angle: both || anim === 'hang' ? angle : null, colour: color,
    }, r);
  };

  const behind = back || (anim === 'special' && i < 3);
  if (behind) drawRight();
  const nearHand = both || anim === 'heal' || anim === 'hang' || (!back && p.left[0] < -22);
  if (!nearHand) drawLeft();

  c.save();
  c.translate(hip[0], hip[1]);
  c.rotate(p.lean * 0.8);
  const w = 1 / Math.sqrt(p.stretch);
  blob(c, [[-13 * w, -34 * p.stretch], [13 * w, -34 * p.stretch], [23 * w, -4], [16 * w, 9], [-16 * w, 9], [-23 * w, -4]], INK, { line: 4, shade: 0 });
  gouache(c, () => blobPath(c, [[-21 * w, -12], [21 * w, -12], [23 * w, 2], [15 * w, 11], [-15 * w, 11], [-23 * w, 2]]), SHORTS[hero] || color, { line: 4 });
  line(c, [[-18 * w, -8], [0, -5], [18 * w, -8]], 5, color);
  const hem = (y: number, col: string) => line(c, [[-18 * w, y - 3], [0, y + 2], [18 * w, y - 3]], 1.5, col);
  hem(-8, '#ffd58494');
  c.setLineDash([2, 2.5]);
  hem(5, '#ffdc868f');
  c.setLineDash([]);
  if (!back) for (const x of [-6, 8]) {
    oval(c, x, -3, 4.6, 5.2, sheen(c, x - 5, -5, 9, 6), 1.8);
    oval(c, x - 1.5, -4.7, 1.4, 2, '#fff7cb');
  }
  c.restore();

  c.save();
  c.translate(chest[0], chest[1] + 4);
  c.rotate(p.lean * 0.8);
  const gust = anim === 'run' || anim === 'hurry' || anim === 'hang' ? -9 + sin(i / 4) * 4 : p.nod;
  if (hero === 'patch') {
    blob(c, [[-20, -8], [20, -8], [22, 7], [10, 11], [1, 4], [-9, 12], [-22, 8]], '#782f62', { line: 2.7, dx: -2, dy: -3 });
    c.setLineDash([2, 2]);
    for (const s of [-1, 1]) line(c, [[s, 1], [s * 14, 14], [s * 19, 2]], 1.5, '#e8ae60');
    c.setLineDash([]);
    oval(c, 0, 1, 4, 4, sheen(c, -4, -3, 7, 7), 2);
  } else {
    const gold = hero === 'zip';
    const scarf = gold ? '#ee9724' : '#0e7b74';
    const light = gold ? '#ffe88f' : '#6ac1a5';
    const edge = gold ? '#fff7c5' : '#f3ba52';
    blob(c, [[-9, -1], [-35, -9 + gust], [-56, -2 + gust], [-60, 11 + gust], [-43, 6 + gust], [-29, 13 + gust], [-15, 9]], scarf, { line: 3.3, shade: 0.32, dx: -2, dy: -4 });
    line(c, [[-55, 5 + gust], [-42, -6 + gust], [-22, 1]], 2, light);
    line(c, [[-54, 7 + gust], [-44, 2 + gust], [-32, 8 + gust]], 1.7, edge);
    blob(c, [[-24, -6], [24, -6], [16, 7], [-9, 10], [-22, 5]], scarf, { line: 2.7, dx: -2, dy: -3 });
    line(c, [[-18, -1], [4, 7], [16, -1]], 1.5, light);
    c.setLineDash([3, 2]);
    line(c, [[-18, 3], [0, 9], [16, 2]], 1.5, edge);
    c.setLineDash([]);
    if (hero === 'bobbin' && !back) {
      if (!detail(c, 'cravat', -28, -5, 32, 20)) blob(c, round(-13, 2, 7, 6, r), '#116461', { line: 2.8 });
    } else if (gold) oval(c, -13, 2, 6, 6, sheen(c, -18, -1, 11, 6), 2.4);
  }
  c.restore();

  c.save();
  c.translate(chest[0] + p.lean * 24, chest[1] - 42 * p.stretch + p.nod);
  c.rotate(p.lean * 0.5 + p.head);
  c.scale(w, 0.5 + p.stretch / 2);
  head();
  c.restore();

  if (!behind) drawRight();
  if (nearHand) drawLeft();
  c.restore();
}
