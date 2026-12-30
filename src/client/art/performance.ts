import type { AllyId } from '../../sim/allies.ts';
import type { Acting, Principal } from '../stage/plan.ts';
import { glove, hose, pen, type Ctx, type Pt } from './ink.ts';
import { detail, paint } from './paint.ts';

// The two body drawings have different hands AND smiles. Hold the first
// smile still beneath a waving hand, then ink the vowels from its corners.
// The larger windows include Salt's glasses, Cork and Nod's whiskers.
type Smile = readonly [x: number, y: number, width: number, height: number, tilt: number, patch: readonly [number, number, number, number]];
const smiles: Record<Exclude<AllyId, Principal>, Smile> = {
  lather: [16.7, -70.9, 16.6, 11.8, -.07, [-4, -106, 36, 48]],
  dolly: [12.4, -96.2, 12.3, 8.6, -.12, [4.1, -98.6, 16, 11.5]],
  crumb: [16.8, -73.6, 9.7, 6.5, .19, [10, -77.5, 14, 10.7]],
  cosy: [16.6, -77.9, 13.3, 9.1, -.11, [7.8, -82, 17, 13.5]],
  tuppence: [10.8, -96.9, 11.3, 7.9, -.04, [3.5, -99.6, 14.5, 11.5]],
  colette: [14.3, -96.9, 9.4, 7.2, -.09, [8, -98.5, 12.6, 10.2]],
  wick: [6.3, -75.7, 12, 9.9, -.09, [-1.6, -78.6, 16, 14.3]],
  flurry: [6.7, -77.4, 14, 11.9, -.11, [-2.4, -82, 19, 18.5]],
  salt: [12.4, -84.9, 11.8, 9.2, -.17, [-20, -115, 49, 40]],
  cork: [10.8, -81.2, 11.1, 8.4, -.14, [-26, -108, 64, 38]],
  bulb: [8, -50.7, 13.5, 10.6, -.1, [-1, -54.6, 18, 16]],
  nod: [9.3, -65.4, 11, 8.5, 0, [-16, -110, 48, 57]],
};

export function drawNeighbour(c: Ctx, id: string, hand: number, mouth: number): boolean {
  const name = 'friend:' + id;
  if (!paint(c, name, hand)) return false;
  if (!Object.hasOwn(smiles, id)) return true;
  const [x, y, width, height, tilt, [left, top, w, h]] = smiles[id as keyof typeof smiles];
  // Nod's nightcap also dips with the tip of his pointed chin. Exchange
  // the whole embroidered tip for this one, including its lower edge.
  const nod = id === 'nod';
  const face = Number(nod && mouth >= 2);
  if (hand !== face) {
    c.save();
    c.beginPath();
    c.roundRect(left, top, w, h, Math.min(w, h) * .24);
    c.clip();
    if (id === 'cork') c.clearRect(left, top, w, h);
    paint(c, name, face);
    c.restore();
  }
  if (!mouth || nod) return true;
  const r = width * .5;
  const gap = height * (mouth === 1 ? .52 : mouth === 2 ? .77 : 1);
  c.save();
  c.translate(x, y);
  c.rotate(tilt);
  c.beginPath();
  c.moveTo(-r, 0);
  c.quadraticCurveTo(0, r * .5, r, 0);
  c.bezierCurveTo(.74 * r, gap * 1.34, -.75 * r, gap * 1.34, -r, 0);
  c.fillStyle = '#3c0f19';
  c.fill();
  c.lineWidth = width * .087;
  c.strokeStyle = '#1e0c10';
  c.lineJoin = 'round';
  c.stroke();
  c.clip();
  c.beginPath();
  c.ellipse(-r * .13, gap, r * .63, gap * .42, .24, 0, Math.PI * 2);
  c.fillStyle = '#e75a5c';
  c.fill();
  c.beginPath();
  c.ellipse(-r * .34, gap * .76, r * .18, gap * .08, .19, 0, Math.PI * 2);
  c.fillStyle = '#ffb080';
  c.fill();
  c.restore();
  return true;
}

// Registration marks in the individual atlas cells. Only change the mouth
// between syllables. A frown, blink or eye-line can last a whole sentence.
const mouths: Record<string, readonly [number, number, number, number]> = {
  seamstress: [.714, .796, .139, .108],
  specs: [.63, .56, .078, .072],
  iron: [.70, .732, .125, .116],
  penny: [.62, .636, .115, .096],
  mangle: [.613, .737, .145, .114],
  kettle: [.62, .738, .167, .13],
  jack: [.643, .771, .214, .15],
  mothking: [.618, .748, .166, .136],
};

function baron(c: Ctx, face: number, mouth: number): void {
  const worried = face === 5;
  const cross = face === 1 || face === 2;
  const surprise = face === 4;
  // Origin is the centre of his nose in the original 258 x 230 drawing.
  // Whiskers sit in front of the upper lip, including on the broadest vowels.
  if (!mouth && !surprise) {
    c.beginPath();
    if (worried || cross) {
      c.moveTo(-25, 39);
      c.quadraticCurveTo(0, 10, 18, 28);
    } else {
      c.moveTo(-27, 29);
      c.quadraticCurveTo(-4, 45, 20, 14);
    }
    c.strokeStyle = '#210e15';
    c.lineWidth = 3.1;
    c.lineCap = 'round';
    c.stroke();
  } else if (mouth === 1 || (!mouth && surprise)) {
    detail(c, 'gasp', -12, 14, 22, 34);
  } else if (mouth === 3 && cross) {
    detail(c, 'fangs', -36, 6, 64, 69);
  } else if (mouth === 3 && !worried && !surprise) {
    detail(c, 'laugh', -41, 5, 72, 54);
  } else if (cross) {
    detail(c, 'clenched', -40, 3, 74, 39);
  } else {
    const width = worried ? 42 : 57;
    detail(c, 'calling', -width * .54, 10, width, mouth === 3 ? 43 : 29);
  }
  c.rotate(worried ? .091 : -.093);
  c.translate(0, 4 - mouth * 1.53 + (worried ? 4 : 0));
  detail(c, 'whiskers', -70, -15, 135, 44);
}

/** Painted eyes and cheeks always belong to the body. In speech, expose
 * another cel through a small window over the lips, in the body's space. */
export function expressionCel(c: Ctx, who: string, face: number, mouth: number, x: number, y: number, w: number, h: number, speaking = false): boolean {
  if (who === 'baron' && detail(c, 'brow_head_' + face, x, y, w, h)) {
    c.save();
    c.translate(x + w * .668, y + h * .501);
    baron(c, face, mouth);
    c.restore();
    return true;
  }
  const root = who + '_head_';
  if (who === 'iron' && face === 0 && mouth) return detail(c, root + [0, 4, 1, 2][mouth], x, y, w, h);
  if (!detail(c, root + face, x, y, w, h)) return false;
  const mark = mouths[who];
  if ((!mouth && !speaking) || !mark) return true;
  const [cx, cy, rx, ry] = mark;
  const frame = mouth === 0 ? 0 : mouth === 1 ? 4 : who === 'penny' ? (face === 2 || face === 4 ? 2 : 1) : mouth === 2 && face !== 5 ? 1 : 2;
  if (frame === face) return true;
  c.save();
  c.beginPath();
  c.ellipse(x + cx * w, y + cy * h, rx * w, ry * h, 0, 0, Math.PI * 2);
  c.clip();
  detail(c, root + frame, x, y, w, h);
  c.restore();
  return true;
}

function maker(c: Ctx, a: Acting): void {
  const { gesture, frame, face, mouth } = a;
  const phase = frame * Math.PI / 12;
  const walking = gesture === 'run';
  const swing = walking ? Math.sin(phase * 3) : 0;
  const nod = Math.sin(phase * 2);
  const lift = Math.sin(phase) * 2 + mouth * .68 - Math.abs(swing) * 6;
  const head = (gesture === 'sew' ? .116 : gesture === 'protest' ? -.14 : gesture === 'point' ? .06 : -.035) + .04 * nod;
  for (const side of [-1, 1]) {
    c.save();
    const dx = 28 * side + side * swing * 32, dy = -Math.max(side * swing * 15, 0);
    hose(c, [side * 26, -77], [dx, dy - 30], 3, 18, '#602431');
    c.translate(dx, dy);
    c.rotate(-.19 * Math.max(swing * side, 0));
    if (side < 0 && !walking) c.scale(-1, 1);
    detail(c, 'button_boot', -18, -48, 52, 52);
    c.restore();
  }
  c.save();
  c.translate(0, lift);
  const arm = (side: number) => {
    const right = side > 0;
    let angle = (right ? 1.18 : .91) + nod * .038;
    let palm = 'relaxed';
    switch (gesture) {
      case 'protest': angle = -.84 + nod * .13; palm = 'wave'; break;
      case 'sew': angle = right ? .18 + nod * .05 : .87; break;
      case 'point': if (right) { angle = .04 + .093 * nod; palm = 'finger'; } break;
      case 'welcome': angle = .27 - .09 * nod; palm = 'wave'; break;
      case 'wave': if (right) { angle = -1.09 + Math.sin(phase * 4) * .211; palm = 'wave'; } break;
      case 'chest': angle = .93 + .08 * nod; break;
      case 'run': angle += swing * .65 * side; break;
    }
    c.save();
    c.translate((right ? 38 : 47) * side, -175);
    c.scale(side, 1);
    c.rotate(angle);
    // Both parts share the same lace cuff, so the wrist cannot drift
    // when the elbow turns or the palm changes.
    detail(c, 'coat_sleeve', -21, -24, 98, 64);
    c.translate(67, 11);
    c.rotate(palm === 'wave' ? -.21 + .11 * nod : -.09);
    if (palm === 'wave') detail(c, palm, -10, -23, 56, 39);
    else if (palm === 'finger') detail(c, palm, -11, -16, 66, 31);
    else detail(c, palm, -9, -13, 56, 26);
    c.restore();
  };
  detail(c, 'frock', -89, -212, 180, 179);
  arm(-1);
  arm(1);
  c.translate(1, -198);
  c.rotate(head);
  expressionCel(c, 'seamstress', face, mouth, -98, -152, 182, 182, a.speaking);
  c.restore();
}

function bindings(c: Ctx, bound: number): void {
  for (let i = 0; i < bound; i++) {
    const y = -44 - i * 5.1;
    for (const [w, tint] of [[8, '#411e16'], [6, '#cc8946'], [3, '#fff0b8']] as const) {
      c.beginPath();
      c.moveTo(-55, y + (i % 2 ? 4 : -5));
      c.quadraticCurveTo(-6, y + 13, 55, y + (i % 2 ? -8 : 5));
      c.strokeStyle = tint;
      c.lineWidth = w;
      c.stroke();
    }
  }
}

export function drawFriend(c: Ctx, who: 'seamstress' | Principal, a: Acting, captive = 0): void {
  if (who === 'seamstress') return maker(c, a);
  const specs = who === 'specs';
  const phase = a.frame * Math.PI / 12;
  const wave = Math.sin(phase * 2);
  const stride = a.gesture === 'run' ? Math.sin(phase * 4) : 0;
  const dy = Math.sin(phase) * 2.2 - 4 * Math.abs(stride) - a.mouth * .82;
  const h = specs ? 154 : who === 'iron' ? 144 : 132;
  const feet = specs ? 31 : 26;
  const r = pen(332);
  for (const side of [-1, 1]) {
    const x = side * (feet + stride * 17);
    const y = -Math.max(0, side * stride * 17);
    hose(c, [side * 21, -57 + dy], [x, y - 19], 3 * side, 9, '#382230');
    c.save();
    c.translate(x, y);
    if (!stride && side < 0) c.scale(-1, 1);
    detail(c, 'slipper', -15, -30, 37, 32);
    c.restore();
  }
  c.save();
  c.translate(0, dy);
  const arms: { at: Pt; angle: number; closed: boolean }[] = [];
  for (const side of [-1, 1]) {
    let x = 61, y = -46 + 2 * wave, closed = true;
    if (a.gesture === 'wave' && side > 0) {
      x = 74 + wave * 8; y = -102 - 4 * Math.cos(phase * 2); closed = false;
    } else if (a.gesture === 'point' && side > 0) {
      x = 83; y = -93 - wave * 6; closed = false;
    } else if (a.gesture === 'offer' && side > 0) {
      x = 76 - wave * 5; y = -65 + wave * 7; closed = false;
    } else if (a.gesture === 'chest' && side < 0) {
      x = 31; y = -73 + wave * 3;
    } else if (a.gesture === 'sigh') {
      x = 55; y = -33 + wave * 3; closed = false;
    } else if (a.gesture === 'welcome' || a.gesture === 'protest') {
      x = 76; y = -70 - (a.gesture === 'protest' ? 25 : 3) - side * wave * 5; closed = false;
    } else if (stride) {
      x = 61; y -= 19 * stride * side;
    }
    if (captive) { x = 56; y = -43 + side * wave * 3; closed = true; }
    if (who === 'iron') x += 12;
    const at: Pt = [x * side, y];
    const shoulder: Pt = [side * (specs ? 33 : 43), specs ? -86 : -70];
    hose(c, shoulder, at, (captive ? -16 : -8) * side, 10, '#3f2733');
    arms.push({ at, angle: Math.atan2(y - shoulder[1], at[0] - shoulder[0]), closed });
  }
  c.save();
  c.translate(0, -24 - h / 2);
  c.rotate(.031 * wave + (a.gesture === 'sigh' ? .126 : a.gesture === 'wave' ? -.081 : 0));
  expressionCel(c, who, a.face, a.mouth, -h / 2, -h / 2, h, h, a.speaking);
  c.restore();
  if (captive) bindings(c, captive);
  for (const { at, angle, closed } of arms) glove(c, ...at, 12.4, angle, closed, r);
  c.restore();
}
