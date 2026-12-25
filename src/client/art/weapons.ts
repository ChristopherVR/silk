import { WEAPONS, type WeaponDef, type WeaponId, type WeaponType } from '../../sim/data.ts';
import { drawPicture } from './pictures.ts';
import { INK, blob, blobPath, gouache, line, pen, round, star, type Ctx } from './ink.ts';

/** Main colour of each weapon. Everything else about its look comes from its family. */
const TINT: Record<WeaponId, string> = {
  darning: '#dfe6e4', thorn: '#7fae5a', icicle: '#bfe6f5', mallet: '', poker: '#e8602c', snips: '#dfe6e4', pinking: '#f0a0b8',
  crochet: '#c9b8e8', crank: '#e0b64c', sling: '#a8713d', popgun: '#c8412f', silver: '#ffffff', quill: '#fbfdff', brolly: '#2f4769',
  ripper: '#7f95d8', baton: '#fffaf0', arrow: '#d9a13a',
};

const steel = (c: Ctx, path: () => void, fill: string) => {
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
    steel(c, () => blobPath(c, [[-16, -3], [-10, -6], [60, -4], [98, 0], [60, 4], [-10, 6], [-16, 3]]), tint);
    line(c, [[0, -1], [70, -1]], 2, '#ffffff');
    line(c, [[-13, 0], [-6, 0]], 3.5);
    line(c, [[-12, 0], [-30, 22], [-46, 6]], 4, color);
    if (id === 'thorn') for (const x of [16, 38, 58]) line(c, [[x, -4], [x + 5, -13]], 5);
    if (id === 'baton') blob(c, round(-14, 0, 14, 10, pen(2)), '#8a4a2c', { line: 4, dx: -2, dy: -3 });
    if (id === 'silver') star(c, 84, 0, 9, '#cfe0ff', 4);
  },
  mallet: (c, tint, color, r, id) => {
    line(c, [[-22, 0], [62, 0]], 13);
    line(c, [[-20, 0], [62, 0]], 6.5, id === 'poker' ? '#4b4350' : '#c58a4a');
    c.save();
    c.translate(70, 0);
    if (id === 'poker') {
      gouache(c, () => blobPath(c, [[-12, -9], [22, -12], [36, -26], [44, -8], [34, 12], [-12, 9]]), tint, { line: 5 });
      star(c, 26, -2, 10, '#ffd36a', 6);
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
      steel(c, () => {
        c.beginPath();
        c.moveTo(4, s * 2);
        c.lineTo(20, s * 13);
        if (id === 'pinking') for (let i = 0; i < 6; i++) c.lineTo(24 + i * 9, s * (i % 2 ? 8 : 13));
        c.lineTo(78, s * 5);
        c.lineTo(20, 0);
        c.closePath();
      }, tint);
      c.beginPath();
      c.ellipse(-13, s * 10, 12, 8, s * 0.4, 0, Math.PI * 2);
      c.lineWidth = 9;
      c.strokeStyle = INK;
      c.stroke();
      c.lineWidth = 4;
      c.strokeStyle = color;
      c.stroke();
    }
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
    line(c, [[-44, 0], [116, 0]], 5.5, tint);
    for (const [w, k] of [[13, INK], [6, tint]] as const) {
      c.beginPath();
      c.moveTo(114, 0);
      c.quadraticCurveTo(142, -4, 134, -22);
      c.quadraticCurveTo(124, -30, 116, -18);
      c.lineWidth = w;
      c.lineCap = 'round';
      c.strokeStyle = k;
      c.stroke();
    }
    line(c, [[-10, 0], [8, 0]], 11, color);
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
      blob(c, round(62, 0, 9, 8, r), '#d9a560', { line: 4, shade: 0 });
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
