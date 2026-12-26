import type { WeaponId } from '../../sim/data.ts';
import type { HeroId } from '../../sim/types.ts';
import { drawWeapon } from './weapons.ts';
import { INK, blob, blobPath, glove, gouache, grin, hose, line, pen, pieEye, round, shoe, type Ctx, type EyeMood, type Pt } from './ink.ts';

/** Outfit colour per party slot: thread, shorts, scarf. */
export const SLOT_COLORS = ['#d8432f', '#2f9c95', '#e3a72f', '#8562b8'] as const;

export type HeroAnim =
  | 'idle' | 'run' | 'item' | 'pinned' | 'attack0' | 'attack1' | 'attack2' | 'heavy' | 'rise' | 'spin' | 'cast' | 'dodge' | 'parry' | 'heal' | 'special' | 'thread' | 'hurt' | 'down' | 'dead' | 'jump';

/** Drawings per action. Attack-like ones are split windup / active / recover: see `heroFrame`. */
export const HERO_FRAMES: Record<HeroAnim, number> = {
  idle: 8, run: 8, item: 6, pinned: 4, attack0: 6, attack1: 6, attack2: 6, heavy: 7, rise: 6, spin: 6, cast: 5, dodge: 7, parry: 4, heal: 7, special: 6, thread: 4, hurt: 3, down: 6, dead: 1, jump: 4,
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

function poseFor(anim: HeroAnim, i: number): Pose {
  const t = i / HERO_FRAMES[anim];
  let p: Partial<Pose> = {};
  switch (anim) {
    case 'idle':
      // The constant bounce every cartoon of the era had.
      p = { stretch: 1 + sin(t) * 0.045, nod: sin(t + 0.12) * 3, left: [-36 + sin(t) * 3, -40 + sin(t) * 4], right: [37 - sin(t) * 3, -42 + sin(t) * 4], eye: i === 6 ? 'shut' : 'open' };
      break;
    case 'run': {
      const s = sin(t);
      const c = Math.cos(t * Math.PI * 2);
      p = {
        y: -Math.abs(c) * 9, stretch: 1 + Math.abs(c) * 0.07 - 0.03, lean: 0.17, nod: Math.abs(s) * 3,
        footL: [s * 32, -Math.max(0, c) * 22], footR: [-s * 32, -Math.max(0, -c) * 22],
        left: [-s * 34 - 6, -44 - Math.abs(s) * 6], right: [s * 26 + 18, -44 - Math.abs(s) * 6], weapon: -1.2 + s * 0.2,
      };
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
        { lean: -0.32, x: -8, stretch: 0.9, right: [-28, -44], left: [44, -52], weapon: 0, footL: [-32, 0], eye: 'angry', mouth: 'flat' },
        { lean: 0.46, x: 14, stretch: 0.92, right: [82, -50], left: [-54, -62], weapon: 0, footR: [44, 0], footL: [-40, -4], eye: 'angry', mouth: 'teeth' },
        { lean: 0.24, x: 8, right: [60, -40], weapon: 0.2, footR: [34, 0], footL: [-28, 0], eye: 'open', mouth: 'oh' });
      break;
    case 'heavy':
      p = i < 4
        ? { lean: -0.3 - i * 0.04, stretch: 1.04 + i * 0.03, right: [-20, -112], left: [4, -108], weapon: -2.2 - i * 0.12, footL: [-26, 0], footR: [24, i > 1 ? -12 : 0], eye: 'angry', mouth: 'teeth' }
        : i === 4
          ? { lean: 0.5, x: 10, stretch: 0.8, right: [70, -14], left: [52, -26], weapon: 0.5, footR: [42, 0], footL: [-38, 0], eye: 'angry', mouth: 'teeth' }
          : { lean: 0.36, x: 8, stretch: 0.86 + (i - 5) * 0.07, right: [62, -12], left: [38, -26], weapon: 0.6, footR: [36, 0], footL: [-30, 0], eye: 'shut', mouth: 'oh' };
      break;
    case 'rise':
      p = strike(i,
        { lean: 0.3, stretch: 0.76, right: [-26, -8], left: [34, -40], weapon: 2.7, footL: [-26, 0], footR: [26, 0], eye: 'angry', mouth: 'flat' },
        { lean: -0.16, y: -10, stretch: 1.2, right: [40, -122], left: [-46, -30], weapon: -1.25, footL: [-20, -4], footR: [18, -14], eye: 'angry', mouth: 'teeth' },
        { lean: -0.1, stretch: 1.02, right: [18, -112], left: [-40, -44], weapon: -1.7, footR: [22, 0], eye: 'open', mouth: 'oh' });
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
      p = { lean: i < 2 ? -0.2 : 0, stretch: [0.86, 1.12, 1.06, 1][i]!, right: [44, -94], left: [48, -44], weapon: -1.75, footL: [-26, 0], footR: [20, i === 1 ? -14 : 0], eye: i < 2 ? 'wide' : 'open', mouth: 'teeth' };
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
      p = { lean: -0.45, y: [-14, -9, 0][i]!, stretch: [1.16, 1.06, 0.84][i]!, left: [-52, -88], right: [52, -84], footL: [-34, -6], footR: [32, -14], weapon: -2, open: true, eye: 'cross', mouth: 'oh' };
      break;
    case 'item':
      p = i < 3
        ? { lean: -0.2, stretch: 0.96, left: [-38, -92], right: [34, -30], eye: 'open', mouth: 'flat' }
        : { lean: 0.24, left: [58, -64], open: true, right: [30, -34], footR: [28, 0], eye: 'angry', mouth: 'oh' };
      break;
    case 'pinned':
      p = { x: (i % 2) * 6 - 3, lean: i % 2 ? 0.12 : -0.12, stretch: 0.88, left: [-44, -70 - (i % 2) * 14], right: [46, -58 - ((i + 1) % 2) * 14], weapon: null, open: true, eye: 'wide', mouth: 'teeth' };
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
  return { ...REST, ...p };
}

function face(c: Ctx, p: Pose, y: number): void {
  pieEye(c, 1, y, 8.5, 13, p.eye, [0.5, 0], -0.3);
  pieEye(c, 21, y, 7.5, 12.5, p.eye, [0.5, 0], 0.3);
  const m = y + 18;
  if (p.mouth === 'smile') line(c, [[1, m - 1], [13, m + 8], [25, m - 3]], 3.6);
  else if (p.mouth === 'flat') line(c, [[4, m + 2], [13, m], [22, m + 2]], 3.6);
  else if (p.mouth === 'teeth') grin(c, 13, m - 1, 12, 7, 5, false);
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

/** Thread-spool head. */
function bobbinHead(c: Ctx, p: Pose, color: string, back: boolean, r: () => number): void {
  line(c, [[4, -38], [16, -62 + p.nod], [34, -54 + p.nod * 2]], 7);
  line(c, [[4, -38], [16, -62 + p.nod], [34, -54 + p.nod * 2]], 3, color);
  gouache(c, () => blobPath(c, [[-25, -26], [0, -27], [25, -26], [29, 0], [25, 26], [0, 28], [-25, 26], [-29, 0]]), color, { line: 5 });
  c.globalAlpha = 0.35;
  for (let i = 0; i < 6; i++) {
    const y = -20 + i * 8 + r();
    line(c, [[-25, y], [0, y + 5], [25, y]], 1.8);
  }
  c.globalAlpha = 1;
  if (!back) {
    // A cream face patch keeps the eyes readable on every thread colour.
    blob(c, round(11, 2, 22, 21, r, 0.015), '#f9e6c4', { line: 0, shade: 0.08, dx: -3, dy: -3 });
    face(c, p, -3);
  }
  for (const y of [-31, 30]) blob(c, round(0, y, 35, 9, r, 0.012), '#d79c57', { line: 5, shade: 0.2, dx: -4, dy: -4 });
  c.beginPath();
  c.ellipse(0, -33, 9, 3, 0, 0, Math.PI * 2);
  c.fillStyle = INK;
  c.fill();
}

/** Upturned-thimble head. */
function thimbleHead(c: Ctx, p: Pose, color: string, back: boolean, r: () => number): void {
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
  blob(c, round(0, 28, 35, 8, r, 0.012), '#d9b252', { line: 5, shade: 0.2, dx: -4, dy: -4 });
  // Scarf in the player's colour.
  blob(c, round(-2, 39, 24, 8, r, 0.03), color, { line: 4.5, shade: 0.2, dx: -3, dy: -3 });
  blob(c, [[-18, 38], [-34, 40 + p.nod], [-48, 50 + p.nod * 2], [-40, 56 + p.nod], [-20, 46]], color, { line: 4, shade: 0 });
}

/** Zipper-pull head: brass slider, tab for a quiff. */
function zipHead(c: Ctx, p: Pose, color: string, back: boolean, r: () => number): void {
  c.save();
  c.translate(-2, -34);
  c.rotate(-0.5 - p.nod * 0.06 - p.lean * 0.6);
  gouache(c, () => { c.beginPath(); c.roundRect(-9, -40, 18, 42, 8); }, color, { line: 5, dx: -3, dy: -3 });
  c.beginPath();
  c.ellipse(0, -28, 3.5, 5.5, 0, 0, Math.PI * 2);
  c.fillStyle = INK;
  c.fill();
  c.restore();
  gouache(c, () => blobPath(c, [[-22, -32], [0, -38], [22, -32], [33, -14], [26, 14], [14, 32], [0, 36], [-14, 32], [-26, 14], [-33, -14]]), '#e0b64c', { line: 5, shade: 0.22 });
  line(c, [[-22, -20], [-20, 6]], 5, 'rgba(255,255,255,.7)');
  if (!back) {
    blob(c, round(10, -2, 21, 19, r, 0.015), '#f9e6c4', { line: 0, shade: 0.08, dx: -3, dy: -3 });
    face(c, p, -7);
  }
  // Teeth run down the chin like a goatee.
  for (let i = 0; i < 3; i++) line(c, [[-7, 30 + i * 6], [7, 30 + i * 6]], 4, i % 2 ? INK : '#c8ccd0');
}

/** Patchwork doll: calico face, woollen bunches, one button eye. */
function patchHead(c: Ctx, p: Pose, color: string, back: boolean, r: () => number): void {
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) hose(c, [s * 24, -18], [s * (46 + i * 3) + p.nod, -4 + i * 11 + p.nod * s], s * -10, 6, color);
    blob(c, round(s * 28, -18, 7, 7, r), '#fff3cf', { line: 3.5, shade: 0 });
  }
  gouache(c, () => blobPath(c, round(0, 0, 33, 32, pen(12), 0.02, 14)), '#e9c9a0', { line: 5 });
  gouache(c, () => blobPath(c, [[-32, -2], [-30, -26], [0, -38], [30, -26], [33, -4], [14, -18], [-12, -20]]), color, { line: 4.5, dx: -3, dy: -4 });
  if (back) return;
  gouache(c, () => { c.beginPath(); c.roundRect(-27, 2, 19, 17, 3); }, '#7fa8b8', { line: 3, shade: 0.1, dx: -2, dy: -2 });
  for (const [x, y] of [[-27, 7], [-27, 14], [-20, 19], [-12, 19]] as const) line(c, [[x - 3, y], [x + 3, y + 1]], 2.5, '#fff3cf');
  face(c, p, -2);
  if (p.eye === 'open' || p.eye === 'angry') {
    blob(c, round(21, -2, 9.5, 11, r), '#2f7f7a', { line: 3.6, shade: 0.15, dx: -2, dy: -2 });
    for (const [x, y] of [[18, -5], [24, -5], [18, 2], [24, 2]] as const) blob(c, round(x, y, 1.5, 1.7, r), INK, { line: 0.5, shade: 0 });
  }
}

const HEADS: Record<HeroId, typeof bobbinHead> = { bobbin: bobbinHead, thimble: thimbleHead, zip: zipHead, patch: patchHead };
const SHORTS: Record<HeroId, string> = { bobbin: '', thimble: '#4d6fa8', zip: '#3b4a5a', patch: '#a9604f' };

/** Draw one cel. Origin is the ground between the feet; the figure faces right, about 135 units tall. */
export function drawHero(c: Ctx, hero: HeroId, slot: number, anim: HeroAnim, i: number, back: boolean, weapon: WeaponId): void {
  const p = poseFor(anim, i);
  const r = pen(i * 31 + anim.length * 7 + slot + 5);
  const color = SLOT_COLORS[slot] ?? SLOT_COLORS[0];
  const head = HEADS[hero];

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
    head(c, p, color, back, r);
    c.restore();
    glove(c, -28, 18, 10, 0.4, true, r);
    glove(c, 28, 16, 10, 2.6, true, r);
    c.restore();
    return;
  }

  c.save();
  c.translate(p.x, p.y);
  const hip: Pt = [p.lean * 6, -27 * p.stretch];
  const chest: Pt = [hip[0] + p.lean * 42, hip[1] - 26 * p.stretch];
  hose(c, [hip[0] - 8, hip[1]], p.footL, 5, 7.5);
  hose(c, [hip[0] + 8, hip[1]], p.footR, 5, 7.5);
  shoe(c, p.footL[0], p.footL[1] - 3, 11, 0, '#6b3a22', r);
  shoe(c, p.footR[0], p.footR[1] - 3, 11, 0, '#6b3a22', r);

  const arm = (hand: Pt, side: number) => hose(c, [chest[0] + side * 14, chest[1] + 2], hand, side * 9, 7);
  const held = () => {
    if (p.weapon === null) return;
    c.save();
    c.translate(p.right[0], p.right[1]);
    c.rotate(p.weapon);
    drawWeapon(c, weapon, color, r);
    c.restore();
  };

  const drawLeft = () => {
    arm(p.left, -1);
    if (anim === 'heal') {
      // A little bottle of machine oil.
      c.save();
      c.translate(p.left[0] + 7, p.left[1] - 12);
      c.rotate(i < 2 ? 0 : -0.9);
      blob(c, [[-9, -10], [9, -10], [10, 14], [-10, 14]], '#f0b13c', { line: 4, shade: 0.15, dx: -2, dy: -2 });
      line(c, [[0, -12], [0, -23]], 7);
      c.restore();
    }
    glove(c, p.left[0], p.left[1], 11.5, p.left[0] < 0 ? 2.6 : -0.4, !p.open, r);
  };

  if (back) {
    held();
    arm(p.right, 1);
    glove(c, p.right[0], p.right[1], 11.5, 0, !p.open, r);
  }
  drawLeft();

  c.save();
  c.translate(hip[0], hip[1]);
  c.rotate(p.lean * 0.8);
  const w = 1 / Math.sqrt(p.stretch);
  blob(c, [[-13 * w, -34 * p.stretch], [13 * w, -34 * p.stretch], [23 * w, -4], [16 * w, 9], [-16 * w, 9], [-23 * w, -4]], INK, { line: 4, shade: 0 });
  gouache(c, () => blobPath(c, [[-21 * w, -12], [21 * w, -12], [23 * w, 2], [15 * w, 11], [-15 * w, 11], [-23 * w, 2]]), SHORTS[hero] || color, { line: 4 });
  if (!back) for (const x of [-6, 8]) blob(c, round(x, -4, 4, 4, r), '#fff3cf', { line: 2, shade: 0 });
  c.restore();

  c.save();
  c.translate(chest[0] + p.lean * 24, chest[1] - 36 * p.stretch + p.nod);
  c.rotate(p.lean * 0.5 + p.head);
  c.scale(w, 0.5 + p.stretch / 2);
  head(c, p, color, back, r);
  c.restore();

  if (!back) {
    held();
    arm(p.right, 1);
    glove(c, p.right[0], p.right[1], 11.5, p.open ? 0 : (p.weapon ?? 0), !p.open, r);
  }
  c.restore();
}
