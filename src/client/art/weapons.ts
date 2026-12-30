import { WEAPONS, type WeaponDef, type WeaponId, type WeaponType } from '../../sim/data.ts';
import { drawPicture } from './pictures.ts';
import { detail } from './paint.ts';
import { oval, sheen } from './brass.ts';
import { INK, blob, blobPath, gouache, line, pen, round, star, type Ctx } from './ink.ts';

/** Main colour of each weapon. Everything else about its look comes from its family. */
const TINT: Record<WeaponId, string> = {
  darning: '#dfe6e4', thorn: '#7fae5a', icicle: '#bfe6f5', mallet: '', poker: '#e8602c', snips: '#dfe6e4', pinking: '#f0a0b8',
  crochet: '#c9b8e8', crank: '#e0b64c', sling: '#a8713d', popgun: '#c8412f', silver: '#ffffff', quill: '#fbfdff', brolly: '#2f4769',
  ripper: '#7f95d8', baton: '#fffaf0', arrow: '#d9a13a',
};

const steel = (c: Ctx, path: () => void, fill: string | CanvasGradient) => {
  path();
  c.fillStyle = fill;
  c.fill();
  c.lineWidth = 4;
  c.lineJoin = 'round';
  c.strokeStyle = INK;
  c.stroke();
};

const DRAW: Record<WeaponType, (c: Ctx, tint: string, color: string, r: () => number, id: WeaponId) => void> = {
  needle: (c, tint, color, _r, id) => {
    const metal = sheen(c, 24, -9, 2, 14, ['#703818', '#ffffda', tint, '#79829a', '#303844']);
    steel(c, () => blobPath(c, [[-16, -3], [-10, -6], [60, -4], [98, 0], [60, 4], [-10, 6], [-16, 3]]), metal);
    line(c, [[0, -1], [70, -1]], 2, '#ffffff');
    line(c, [[0, 2], [50, 2], [74, 0]], 1.7, '#38555a');
    if (id === 'darning' || id === 'silver') {
      oval(c, 14, 0, 4.2, 12, sheen(c, 10, -11, 6, 22), 2.3);
      oval(c, 16, 0, 3.8, 4.5, color, 1.3);
      star(c, 65, -2, 6, '#fff5c0', 4);
    }
    line(c, [[-13, 0], [-6, 0]], 3.5);
    line(c, [[-12, 0], [-30, 22], [-46, 6]], 4, color);
    if (id === 'thorn') for (const x of [16, 38, 58]) line(c, [[x, -4], [x + 5, -13]], 5);
    if (id === 'baton') blob(c, round(-14, 0, 14, 10, pen(2)), '#8a4a2c', { line: 4, dx: -2, dy: -3 });
    if (id === 'silver') star(c, 84, 0, 9, '#cfe0ff', 4);
  },
  mallet: (c, tint, color, r, id) => {
    // Leave a full second grip below the leading hand.
    const metal = id === 'poker';
    line(c, [[-42, 0], [62, 0]], 14);
    line(c, [[-42, 0], [62, 0]], 8.4, sheen(c, 0, -4, 0, 8, metal
      ? ['#7a5a61', '#efd19f', '#81667a', '#423044'] : ['#91532d', '#ffd680', '#bf692d', '#5e231a']));
    line(c, [[-39, 0], [13, 0]], 9.5, '#743330');
    for (let x = -38; x < 11; x += 6) {
      line(c, [[x, -4], [x + 4, 4]], 2.1, '#381620');
      line(c, [[x + 1.3, -3], [x + 3.4, 1]], 1.35, '#d79050');
    }
    for (const x of [-42, 14, 42]) oval(c, x, 0, 3.8, 7.5, sheen(c, x, -7, 0, 14), 1.9);
    c.save();
    c.translate(70, 0);
    if (id === 'poker') {
      gouache(c, () => blobPath(c, [[-12, -9], [22, -12], [36, -26], [44, -8], [34, 12], [-12, 9]]), tint, { line: 5 });
      star(c, 26, -2, 10, '#ffd36a', 6);
    } else if (detail(c, 'buckle', -28, -36, 56, 72)) {
      oval(c, -1, 0, 4.2, 4.2, sheen(c, -4, -4, 0, 8), 1.35);
      line(c, [[-2, -1], [1, 1.5]], 1, '#532315');
    } else {
      blob(c, round(0, 0, 25, 34, r, 0.01), color, { line: 5 });
      c.beginPath();
      c.ellipse(0, 0, 16, 24, 0, 0, Math.PI * 2);
      c.lineWidth = 2.5;
      c.stroke();
      c.fillStyle = INK;
      for (const [x, y] of [[-5, -8], [5, -8], [-5, 8], [5, 8]] as const) {
        c.beginPath();
        c.ellipse(x, y, 2.8, 3.6, 0, 0, Math.PI * 2);
        c.fill();
      }
    }
    c.restore();
  },
  snips: (c, tint, color, _r, id) => {
    if (id === 'quill') {
      // Two feathers off the same goose.
      for (const s of [-1, 1]) {
        c.save();
        c.rotate(s * 0.13);
        gouache(c, () => blobPath(c, [[4, 0], [24, s * 17], [62, s * 20], [96, s * 3], [70, s * -3], [24, s * -4]]), tint, { line: 4.5, dx: 0, dy: -4 });
        line(c, [[-22, 0], [84, s * 4]], 3.5, '#aebac2');
        for (const x of [34, 52]) line(c, [[x, s * 6], [x - 8, s * 16]], 3);
        line(c, [[-26, 0], [2, 0]], 8);
        line(c, [[-26, 0], [2, 0]], 3.5, color);
        c.restore();
      }
      return;
    }
    for (const s of [-1, 1]) {
      // Extend each forged shank continuously through the rivet to its finger ring.
      const shank = [[-10, s * 11], [1, s * 8], [15, -s * 1]] as const;
      line(c, [...shank], 10);
      line(c, [...shank], 5, sheen(c, -11, -5, 22, 9));
      steel(c, () => {
        c.beginPath();
        c.moveTo(5, s * 2);
        c.lineTo(20, s * 13);
        if (id === 'pinking') for (let i = 0; i < 6; i++) c.lineTo(24 + i * 9, s * (i % 2 ? 8 : 13));
        c.lineTo(78, s * 5);
        c.lineTo(20, 0);
        c.closePath();
      }, sheen(c, 32, -10, 9, 25, ['#6d5051', '#fffce5', tint, '#8da5ac', '#ffdd8d']));
      line(c, [[18, s * 2.7], [61, s * 4.9]], 1.8, '#fffdeb');
      line(c, [[24, s * 5.1], [41, s * 5.6]], 1.6, '#60778b');
      c.beginPath();
      c.ellipse(-13, s * 10, 12, 8, s * 0.4, 0, Math.PI * 2);
      c.lineWidth = 9;
      c.strokeStyle = INK;
      c.stroke();
      c.lineWidth = 4;
      c.strokeStyle = sheen(c, -21, -16, 18, 30);
      c.stroke();
    }
    oval(c, 12, 0, 4, 4, '#fabd50', 1.7);
    oval(c, 11, -1, 1.5, 1.5, '#fff8db');
  },
  hook: (c, tint, color, _r, id) => {
    if (id === 'brolly') {
      line(c, [[-44, 0], [132, 0]], 11);
      line(c, [[-44, 0], [132, 0]], 5, '#c8ccd0');
      gouache(c, () => blobPath(c, [[14, -6], [50, -17], [98, -10], [120, 0], [98, 10], [50, 17], [14, 6]]), tint, { line: 5, dx: 0, dy: -5 });
      line(c, [[24, 0], [110, 0]], 2.5);
      line(c, [[40, -13], [44, 13]], 5, color);
      for (const [w, k] of [[13, INK], [6, '#8a5a34']] as const) {
        c.beginPath();
        c.arc(-44, 14, 14, -Math.PI / 2, Math.PI * 0.6, true);
        c.lineWidth = w;
        c.lineCap = 'round';
        c.strokeStyle = k;
        c.stroke();
      }
      return;
    }
    line(c, [[-44, 0], [116, 0]], 12);
    line(c, [[-44, 0], [116, 0]], 7.5, sheen(c, 0, -4, 0, 8, ['#7a482b', '#fff0a6', tint, '#874332']));
    if (id !== 'arrow') for (const [w, k] of [[13, INK], [7, sheen(c, 118, -31, 18, 31, ['#fedca5', tint, '#775475', '#ffe2ac'])]] as const) {
      c.beginPath();
      c.moveTo(114, 0);
      c.quadraticCurveTo(142, -4, 134, -22);
      c.quadraticCurveTo(124, -30, 116, -18);
      c.lineWidth = w;
      c.lineCap = 'round';
      c.strokeStyle = k;
      c.stroke();
    }
    line(c, [[-42, -1], [114, -1]], 2.1, '#fff7da');
    if (id !== 'arrow') {
      line(c, [[118, -20], [124, -27], [132, -24]], 1.9, '#fffde3');
      oval(c, 130, -23, 2.1, 1.6, '#fffde3');
    }
    line(c, [[-38, 0], [13, 0]], 10, color);
    for (let x = -37; x < 13; x += 6) line(c, [[x, -4], [x + 4, 4]], 1.65, '#382030a3');
    for (const x of [-42, 16, 23, 104]) oval(c, x, 0, 3, 6, sheen(c, x, -6, 2, 12), 1.6);
    if (id === 'arrow') gouache(c, () => blobPath(c, [[104, -16], [156, 0], [104, 16], [114, 0]]), tint, { line: 5, dx: -3, dy: -4 });
    if (id === 'ripper') blob(c, round(118, -26, 8, 8, pen(4)), '#d8432f', { line: 4, shade: 0 });
    if (id === 'crank') {
      line(c, [[-44, 0], [-44, 22]], 10);
      line(c, [[-44, 0], [-44, 22]], 4.5, tint);
    }
  },
  sling: (c, tint, color, r, id) => {
    if (id === 'popgun') {
      line(c, [[-6, 4], [-14, 18]], 13);
      line(c, [[-6, 4], [-14, 18]], 6, '#8a5a34');
      gouache(c, () => { c.beginPath(); c.roundRect(-12, -9, 68, 17, 6); }, tint, { line: 4.5, dx: 0, dy: -4 });
      line(c, [[-7, -5], [50, -5]], 2.2, '#ffcb75');
      for (const x of [6, 11, 49]) oval(c, x, 0, 3.7, 10.7, sheen(c, x, -11, 1, 22), 1.8);
      star(c, 30, 0, 6.3, '#ffda73', 5);
      blob(c, round(62, 0, 9, 8, r), '#d9a560', { line: 4, shade: 0 });
      oval(c, 60, -2, 2.7, 2.4, '#f8dca0');
      return;
    }
    line(c, [[-14, 0], [22, 0]], 12);
    line(c, [[-14, 0], [22, 0]], 5.5, tint);
    for (const s of [-1, 1]) {
      line(c, [[22, 0], [46, s * 19]], 12);
      line(c, [[22, 0], [46, s * 19]], 5.5, tint);
    }
    line(c, [[46, -19], [10, -2], [46, 19]], 4, color);
    blob(c, round(20, 0, 7, 7, r), '#f2c230', { line: 3, shade: 0 });
  },
};

/** Grip at the origin, business end along +x. `color` is the owner's thread. */
export function drawWeapon(c: Ctx, id: WeaponId, color: string, r: () => number): void {
  const { looks } = WEAPONS[id] as WeaponDef;
  if (looks?.startsWith('pic:')) return drawPicture(c, looks.slice(4), 44, 40, 130, 80);
  const as = (looks as WeaponId | undefined) ?? id;
  DRAW[WEAPONS[id].type](c, TINT[as], color, r, as);
}
