import { WEAPONS, type WeaponId } from '../../sim/data.ts';
import { oval, sheen } from './brass.ts';
import { INK, glove, type Ctx, type Pt } from './ink.ts';
import { drawWeapon } from './weapons.ts';

/** Sleeve to wrist. Aim the cuff back along the tangent at the end of the arm.
 * Keep the elbow clear of the body on short reaches and straighten on impact. */
function reach(c: Ctx, shoulder: Pt, hand: Pt, side: number, cloth = '#372533'): number {
  const [x, y] = hand;
  const dx = x - shoulder[0], dy = y - shoulder[1];
  const len = Math.hypot(dx, dy);
  const fold = Math.max(0, 1 - len / 70);
  const u = shoulder[0] + dx * .42 + side * (8 + 20 * fold);
  const v = shoulder[1] + dy * .62 + (dy > 5 ? 9 : 17) * fold;
  const theta = Math.atan2(y - v, x - u);
  c.save();
  c.lineCap = 'round';
  for (const [width, col, light] of [[11.4, INK, 0], [7.5, cloth, 0], [2.1, '#ffc17659', -2]] as const) {
    c.strokeStyle = col;
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(shoulder[0], shoulder[1] + light);
    c.quadraticCurveTo(u, v + light, x, y + light);
    c.stroke();
  }
  c.restore();
  return theta;
}

function wrist(c: Ctx, x: number, y: number, theta: number): void {
  c.save();
  c.translate(x, y);
  c.rotate(theta);
  oval(c, -10, 0, 6.1, 10.8, sheen(c, -12, -11, 1, 21, ['#fff4cd', '#ffdda5', '#ae6937']), 2.3);
  oval(c, -8.3, 0, 5, 9.2, '#ac633f', 1.7);
  c.restore();
}

/** A plump curved finger. Local +x is the long axis of the grip.
 * The palm and the roots lie behind the metal. The tips curl over it. */
function knuckle(c: Ctx, x: number, y: number, rx: number, ry: number, tilt: number): void {
  c.save();
  c.translate(x, y);
  c.rotate(tilt);
  const fill = c.createRadialGradient(-rx * .33, -ry * .32, .1, 0, 0, ry * 1.38);
  fill.addColorStop(0, '#ffefd1');
  fill.addColorStop(.44, '#ffdca6');
  fill.addColorStop(.9, '#d79057');
  fill.addColorStop(1, '#a55c3a');
  oval(c, 0, 0, rx, ry, fill, 1.8);
  c.beginPath();
  c.ellipse(0, 0, rx * .68, ry * .77, 0, 3.64, 4.69);
  c.strokeStyle = '#fff5d3';
  c.lineWidth = 1.3;
  c.stroke();
  c.restore();
}

function fingers(c: Ctx, back: boolean, rings: boolean): void {
  if (back) {
    knuckle(c, 0, 0, 11.5, 11.4, .12);
    knuckle(c, 6, -5.3, 5, 7.6, .58);
    c.beginPath();
    for (let x = -4; x <= 3; x += 3.8) {
      c.moveTo(x, -.5);
      c.quadraticCurveTo(x + 1.8, 2, x + 1.4, 5.6);
    }
    c.lineWidth = 1.45;
    c.strokeStyle = '#965538';
    c.stroke();
    return;
  }
  if (rings) {
    // The thumb goes through the near ring, the first two fingers through the far one.
    knuckle(c, -5.7, 7.2, 4.7, 6.2, -.56);
    knuckle(c, 1.3, 7.6, 5.3, 7.4, -.46);
    knuckle(c, 5.5, .4, 5.1, 8.6, .42);
    knuckle(c, -.7, -7.2, 7.9, 4.4, -.2);
    return;
  }
  knuckle(c, -7.8, 1.3, 4.8, 7.7, -.47);
  knuckle(c, -1.3, 1.7, 5.9, 9.5, -.34);
  knuckle(c, 6.1, 1.2, 5.5, 9.9, -.16);
  knuckle(c, 3.5, -6.8, 8.9, 4.8, .48);
}

export interface Hand {
  shoulder: Pt;
  at: Pt;
  side: number;
  open: boolean;
  back: boolean;
  angle: number | null;
  /** The off hand also uses this in two-handed poses, but never duplicates the blade. */
  weapon?: WeaponId;
  colour: string;
}

/** Draw the object between the two halves of the hand, at its original scale. */
function hold(c: Ctx, x: number, y: number, theta: number, angle: number, size: number, rings: boolean, back: boolean, object: () => void) {
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  wrist(c, 0, 0, theta);
  c.rotate(angle);
  knuckle(c, -1.6, -1, 11.6, 11.6, -.3);
  c.save();
  if (rings) c.translate(12.5, 0);
  c.scale(1 / size, 1 / size);
  object();
  c.restore();
  if (Math.sin(theta - angle) < -.12) c.scale(1, -1);
  fingers(c, back, rings);
  c.restore();
}

export function bossArm(c: Ctx, shoulder: Pt, at: Pt, side: number, cloth: string): number {
  c.save();
  c.translate(...at);
  c.scale(1.9, 1.9);
  const angle = reach(c, [(shoulder[0] - at[0]) / 1.9, (shoulder[1] - at[1]) / 1.9], [0, 0], side * .42, cloth);
  c.restore();
  return angle;
}

export function bossGrip(c: Ctx, at: Pt, theta: number, angle: number, rings: boolean, object: () => void): void {
  hold(c, ...at, theta, angle, 2.15, rings, false, object);
}

/** Anchor the palm on the grip, independent of the rotation of the forearm. */
export function drawHand(c: Ctx, h: Hand, r: () => number): void {
  const [x, y] = h.at;
  const theta = reach(c, h.shoulder, h.at, h.side);
  if (h.angle === null) {
    glove(c, x, y, h.open ? 11.7 : 11.1, theta, !h.open, r);
    return;
  }
  const rings = !!h.weapon && WEAPONS[h.weapon].type === 'snips' && h.weapon !== 'quill';
  hold(c, x, y, theta, h.angle, 1, rings, h.back, () => {
    if (!h.weapon) return;
    if (h.weapon === 'popgun') c.translate(10, -10);
    drawWeapon(c, h.weapon, h.colour, r);
  });
}
