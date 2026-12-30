import type { ShotKind } from '../../sim/types.ts';
import { FOUND } from './found.ts';
import { drawPicture } from './pictures.ts';
import { detail, paint, picture } from './paint.ts';
import { drawFriend, drawNeighbour } from './performance.ts';
import { neighbourPose, principal, type Delivery } from '../stage/plan.ts';
import { settings } from '../settings.ts';
import { drawPrize } from './prize.ts';
import { oval, sheen } from './brass.ts';
import { SCENES } from './scenery.ts';
import { INK, PINK, blob, blobPath, glove, gouache, grin, hose, line, pen, pieEye, round, shoe, star, type Ctx, type Pt } from './ink.ts';
import { ALLY_ART, QUILT_PROPS } from './allies.ts';
import { STRAY_SHOTS } from './curios.ts';
import { PLACE_PROPS, PLACE_SHOTS } from './souvenirs/things.ts';

const box = (c: Ctx, x: number, y: number, w: number, h: number, q = 10) => () => {
  c.beginPath();
  c.roundRect(x, y, w, h, q);
};
const poly = (c: Ctx, pts: Pt[]) => () => {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
};
type Draw = (c: Ctx, i: number, r: () => number) => void;
const label = (c: Ctx, text: string, x: number, y: number, size: number, fill = INK) => {
  c.font = `${size}px Ranchers, sans-serif`;
  c.textAlign = 'center';
  c.fillStyle = fill;
  c.fillText(text, x, y);
};

/** Standing scenery, about 60 units in radius. Origin at the base centre. */
const PROPS: Record<string, Draw> = {
  ...PLACE_PROPS,
  ...QUILT_PROPS,
  cocoon: ALLY_ART.cocoon!,
  spool: (c, _i, r) => {
    blob(c, round(0, -8, 66, 24, r, 0.01), '#b97a3d', { line: 6 });
    gouache(c, () => blobPath(c, [[-46, -112], [0, -104], [46, -112], [52, -64], [46, -18], [0, -8], [-46, -18], [-52, -64]]), '#3f7f8c', { line: 6, dx: -12, dy: -6 });
    c.globalAlpha = 0.4;
    for (let y = -98; y < -18; y += 9) line(c, [[-48, y], [0, y + 11], [48, y]], 2.5);
    c.globalAlpha = 1;
    blob(c, round(0, -120, 64, 23, r, 0.01), '#d79c57', { line: 6, dx: -4, dy: -4 });
    blob(c, round(0, -122, 17, 6, r, 0.01), INK, { line: 2, shade: 0 });
  },
  button: (c, _i, r) => {
    blob(c, round(0, -14, 68, 46, r, 0.01), '#8d2c3f', { line: 6 });
    blob(c, round(0, -26, 66, 44, r, 0.01), '#cf4f5f', { line: 6, dx: -6, dy: -6 });
    c.beginPath();
    c.ellipse(0, -26, 47, 30, 0, 0, Math.PI * 2);
    c.lineWidth = 4;
    c.stroke();
    for (const [x, y] of [[-15, -35], [15, -35], [-15, -17], [15, -17]] as const) blob(c, round(x, y, 7, 5, r), INK, { line: 1, shade: 0 });
  },
  cushion: (c, _i, r) => {
    blob(c, [[-70, -10], [-62, -62], [0, -84], [62, -62], [70, -10], [0, 6]], '#8a6a9c', { line: 6, dx: -9, dy: -9 });
    for (const [x, y] of [[-34, -58], [-6, -72], [30, -62], [10, -44]] as const) {
      line(c, [[x, y], [x + x * 0.3, y - 42]], 5);
      blob(c, round(x + x * 0.3, y - 46, 8, 8, r), ['#f2c230', '#d8432f', '#2f9c95', '#fff3cf'][(x + 40) % 4]!, { line: 3.5, shade: 0.15, dx: -2, dy: -2 });
    }
    line(c, [[-60, -20], [0, 0], [60, -20]], 4, '#d9b252');
  },
  soap: (c, _i, r) => {
    gouache(c, box(c, -62, -58, 124, 60, 22), '#a9d3c2', { line: 6, dx: -8, dy: -10 });
    blob(c, round(0, -54, 58, 16, r, 0.01), '#d3efe2', { line: 0, shade: 0 });
    label(c, 'SUDS', 0, -18, 30, '#4f8a7c');
    for (const [x, y, q] of [[-40, -70, 15], [-14, -80, 20], [22, -74, 13], [50, -66, 10]] as const) blob(c, round(x, y, q, q, r), 'rgba(255,255,255,.9)', { line: 4, shade: 0.05 });
  },
  basket: (c, _i, r) => {
    for (const [x, y, f] of [[-26, -84, '#f1ead6'], [18, -90, '#8fb6c8'], [34, -74, '#d8694a']] as const) blob(c, round(x, y, 30, 20, r, 0.06), f, { line: 5 });
    gouache(c, () => blobPath(c, [[-66, -74], [66, -74], [54, -4], [0, 4], [-54, -4]]), '#c08a4a', { line: 6, dx: -9, dy: -6 });
    c.globalAlpha = 0.5;
    for (let y = -60; y < -4; y += 14) line(c, [[-60, y], [0, y + 8], [60, y]], 3.5);
    for (let x = -44; x < 60; x += 22) line(c, [[x, -70], [x * 0.88, 0]], 3.5);
    c.globalAlpha = 1;
    blob(c, round(0, -74, 70, 12, r, 0.02), '#d9a560', { line: 5 });
  },
  tin: (c, _i, r) => {
    gouache(c, box(c, -52, -120, 104, 118, 10), '#c8412f', { line: 6, dx: -10, dy: -4 });
    gouache(c, box(c, -52, -84, 104, 46, 0), '#f4e7c5', { line: 4, dx: -8, dy: 0 });
    label(c, 'BEANS', 0, -52, 30, '#a32718');
    blob(c, round(0, -120, 54, 16, r, 0.01), '#cfd5d8', { line: 6, dx: -3, dy: -3 });
    c.globalAlpha = 0.5;
    line(c, [[-34, -118], [0, -112], [34, -118]], 3);
    c.globalAlpha = 1;
  },
  bottle: (c, _i, r) => {
    gouache(c, () => blobPath(c, [[-14, -150], [14, -150], [16, -112], [44, -82], [44, -6], [0, 4], [-44, -6], [-44, -82], [-16, -112]]), '#5f8f5a', { line: 6, dx: -10, dy: -5 });
    line(c, [[-28, -76], [-28, -26]], 8, 'rgba(255,255,255,.5)');
    gouache(c, box(c, -30, -70, 64, 40, 4), '#f4e7c5', { line: 4 });
    label(c, 'OIL', 2, -41, 28);
    gouache(c, box(c, -13, -172, 26, 26, 5), '#d9a560', { line: 5 });
    void r;
  },
  cup: (c, _i, r) => {
    c.beginPath();
    c.ellipse(56, -50, 22, 26, 0, 0, Math.PI * 2);
    c.lineWidth = 20;
    c.strokeStyle = INK;
    c.stroke();
    c.lineWidth = 9;
    c.strokeStyle = '#f4efe2';
    c.stroke();
    gouache(c, () => blobPath(c, [[-58, -92], [58, -92], [50, -26], [24, 2], [-24, 2], [-50, -26]]), '#f4efe2', { line: 6, dx: -9, dy: -6 });
    for (const x of [-30, 0, 30]) star(c, x, -46, 11, '#5b7fc4', 5);
    blob(c, round(0, -92, 60, 16, r, 0.01), '#7a4a2c', { line: 6 });
  },
  blocks: (c) => {
    for (const [x, y, s, f, t] of [[-34, 0, 62, '#d8694a', 'A'], [32, -2, 60, '#5b8fb0', 'B'], [-2, -58, 58, '#e3a72f', 'C']] as const) {
      gouache(c, box(c, x - s / 2, y - s, s, s, 6), f, { line: 6, dx: -7, dy: -7 });
      gouache(c, box(c, x - s / 2 + 9, y - s + 9, s - 18, s - 18, 4), '#f7e9c8', { line: 3, shade: 0 });
      label(c, t, x, y - s / 2 + 14, 40);
    }
  },
  drum: (c, _i, r) => {
    gouache(c, box(c, -62, -80, 124, 78, 14), '#c8412f', { line: 6, dx: -9, dy: -6 });
    for (let i = 0; i < 5; i++) line(c, [[-60 + i * 24, i % 2 ? -72 : -10], [-36 + i * 24, i % 2 ? -10 : -72]], 5, '#f2c230');
    blob(c, round(0, -80, 64, 20, r, 0.01), '#f7eeda', { line: 6 });
    line(c, [[-20, -92], [38, -128]], 9);
    line(c, [[-20, -92], [38, -128]], 4, '#d9a560');
  },
  gear: (c, _i, r) => {
    const teeth: Pt[] = [];
    for (let k = 0; k < 48; k++) {
      const a = (k / 48) * Math.PI * 2;
      const q = k % 4 < 2 ? 72 : 56;
      teeth.push([Math.cos(a) * q, -20 + Math.sin(a) * q * 0.66]);
    }
    c.save();
    c.translate(0, 14);
    gouache(c, poly(c, teeth), '#6d5226', { line: 6 });
    c.restore();
    gouache(c, poly(c, teeth), '#c29a45', { line: 6, dx: -6, dy: -6 });
    blob(c, round(0, -20, 22, 15, r, 0.01), '#3b3340', { line: 5 });
  },
  spring: (c, _i, r) => {
    for (const [w, color] of [[17, INK], [9, '#c8ccd0']] as const) {
      c.beginPath();
      for (let k = 0; k <= 60; k++) c.lineTo(Math.sin((k / 60) * Math.PI * 12) * 34, -8 - (k / 60) * 112);
      c.lineWidth = w;
      c.lineCap = 'round';
      c.strokeStyle = color;
      c.stroke();
    }
    blob(c, round(0, -4, 48, 14, r, 0.01), '#6b6470', { line: 5 });
    blob(c, round(0, -122, 42, 13, r, 0.01), '#8d8794', { line: 5 });
  },
  candle: (c, i, r) => {
    blob(c, round(0, -4, 44, 14, r), '#efe3c6', { line: 5 });
    gouache(c, box(c, -22, -96, 44, 94, 10), '#f7eeda', { line: 6, dx: -6, dy: -3 });
    blob(c, [[-22, -88], [-10, -94], [-8, -62], [-16, -56], [-23, -66]], '#fffaf0', { line: 4, shade: 0 });
    const f = Math.sin(i * 1.6) * 5;
    c.fillStyle = 'rgba(255,214,110,.28)';
    c.beginPath();
    c.arc(0, -122, 56 + f, 0, Math.PI * 2);
    c.fill();
    blob(c, [[0, -160 + f], [14, -126], [0, -104], [-14, -126]], '#f7a52c', { line: 5, shade: 0 });
    blob(c, [[0, -138 + f], [6, -120], [0, -108], [-6, -120]], '#fff3cf', { line: 0, shade: 0 });
  },

  // ---------------------------------------------------------------- things you use
  lamp: (c, i, r) => {
    blob(c, round(0, -6, 46, 16, r, 0.01), '#3b4a5a', { line: 6 });
    hose(c, [-4, -10], [6, -128], 30, 11, '#3b4a5a');
    blobPath(c, round(26, -112, 40 + (i % 2) * 3, 34 + (i % 2) * 3, r));
    c.fillStyle = 'rgba(255,226,130,.55)';
    c.fill();
    blob(c, round(26, -114, 17, 20, r), '#ffe9a0', { line: 4.5, shade: 0.06 });
    gouache(c, () => blobPath(c, [[-6, -158], [36, -160], [66, -122], [44, -118], [-2, -118], [-20, -126]]), '#2f9c95', { line: 6 });
    for (const x of [21, 33]) pieEye(c, x, -108, 4, 6, i % 8 === 7 ? 'shut' : 'open');
  },
  unlit: (c, _i, r) => {
    blob(c, round(0, -6, 46, 16, r, 0.01), '#3b4a5a', { line: 6 });
    hose(c, [-4, -10], [6, -118], 42, 11, '#3b4a5a');
    blob(c, round(30, -96, 16, 18, r), '#6f6470', { line: 4.5, shade: 0.1 });
    gouache(c, () => blobPath(c, [[-2, -146], [38, -146], [70, -104], [48, -98], [2, -104], [-14, -114]]), '#4f6a70', { line: 6 });
    for (const x of [25, 37]) pieEye(c, x, -92, 4, 5, 'shut');
  },
  grave: (c, i, r) => {
    if (detail(c, 'satchel', -46, -67, 92, 83)) {
      const t = i / 6;
      star(c, -31 + t * 18, -29 - 31 * t, 5 + Math.sin(t * Math.PI) * 8, '#fff5ad', 4, t * 0.55);
      return;
    }
    for (const [x, y, f] of [[-14, -8, '#d8432f'], [12, -8, '#e3a72f'], [0, -20, '#2f9c95']] as const) {
      blob(c, round(x, y + Math.sin(i) * 2, 15, 11, r), f, { line: 4, dx: -2, dy: -3 });
      for (const k of [-4, 4]) blob(c, round(x + k, y + Math.sin(i) * 2, 1.6, 1.6, r), INK, { line: 0.5, shade: 0 });
    }
  },
  /** i: 0 = off, 1 = pulled. */
  lever: (c, i, r) => {
    gouache(c, box(c, -36, -26, 72, 26, 8), '#8a5a34', { line: 6, dx: -5, dy: -5 });
    const a = i ? 0.75 : -0.75;
    line(c, [[0, -20], [Math.sin(a) * 74, -20 - Math.cos(a) * 74]], 14);
    line(c, [[0, -20], [Math.sin(a) * 74, -20 - Math.cos(a) * 74]], 6.5, '#c8ccd0');
    blob(c, round(Math.sin(a) * 78, -20 - Math.cos(a) * 78, 16, 16, r), i ? '#5f9e5a' : '#d8432f', { line: 5, dx: -4, dy: -4 });
  },
  /** i: 0 = shut, 1 = open, 2 = guarded. */
  chest: (c, i, r) => {
    if (i === 1) gouache(c, () => blobPath(c, [[-50, -52], [-44, -104], [0, -118], [44, -104], [50, -52]]), '#7a3d52', { line: 6 });
    gouache(c, box(c, -52, -54, 104, 54, 8), '#a9604f', { line: 6, dx: -7, dy: -6 });
    if (i !== 1) {
      gouache(c, () => blobPath(c, [[-56, -46], [-52, -84], [0, -96], [52, -84], [56, -46], [0, -40]]), '#c47a5c', { line: 6, dx: -7, dy: -7 });
      blob(c, round(0, -48, 13, 15, r), i === 2 ? '#8d8794' : '#f2c230', { line: 5, dx: -3, dy: -3 });
      if (i === 2) {
        line(c, [[-50, -86], [50, -8]], 7, '#8d8794');
        line(c, [[50, -86], [-50, -8]], 7, '#8d8794');
      }
    } else {
      c.beginPath();
      c.ellipse(0, -54, 46, 11, 0, 0, Math.PI * 2);
      c.fillStyle = INK;
      c.fill();
    }
    for (const x of [-34, 34]) line(c, [[x, -48], [x, -6]], 5, '#7a3d30');
  },
  crack: (c) => {
    line(c, [[-10, 24], [6, -8], [-8, -34], [14, -66], [2, -96]], 9);
    for (const [a, b] of [[[6, -8], [34, -22]], [[-8, -34], [-38, -44]], [[14, -66], [38, -84]], [[-8, -34], [-26, -8]]] as [Pt, Pt][]) line(c, [a, b], 6);
    line(c, [[0, -30], [6, -46]], 3, '#f2c230');
  },
  /** A wall with nothing wrong with it, except that somebody left a thread hanging. */
  slack: (c) => {
    line(c, [[-6, -34], [-2, -20], [-9, -6], [-1, 6]], 4.5, 'rgba(29,20,16,.55)');
    line(c, [[-6, -34], [-2, -20], [-9, -6], [-1, 6]], 2, '#e9d8b0');
    line(c, [[7, -30], [4, -18], [9, -12]], 3, 'rgba(29,20,16,.4)');
  },
  /** A seam in the world. i: 0 = shut with stitches, 1.. = open and breathing. */
  exit: (c, i, r) => {
    const open = i > 0;
    gouache(c, () => blobPath(c, [[-62, 6], [-66, -96], [-34, -162], [0, -176], [34, -162], [66, -96], [62, 6], [0, 12]]), '#b8433a', { line: 7, dx: -7, dy: -7 });
    const w = open ? 40 + Math.sin(i * 1.05) * 3 : 34;
    gouache(c, () => blobPath(c, [[-w, 2], [-w - 4, -90], [-18, -138], [0, -146], [18, -138], [w + 4, -90], [w, 2], [0, 6]]), open ? '#20131c' : '#7a5a48', { line: 5, shade: 0 });
    if (open) {
      const g = c.createRadialGradient(0, -50, 4, 0, -50, 66);
      g.addColorStop(0, 'rgba(255,226,140,.85)');
      g.addColorStop(1, 'rgba(255,200,110,0)');
      c.fillStyle = g;
      c.fillRect(-40, -120, 80, 120);
    } else {
      for (let k = 0; k < 6; k++) {
        const y = -14 - k * 22;
        line(c, [[-20, y], [20, y - 12]], 6, '#fff3cf');
        line(c, [[20, y], [-20, y - 12]], 6, '#fff3cf');
      }
    }
    for (let k = 0; k < 9; k++) {
      const a = Math.PI + (k / 8) * Math.PI;
      blob(c, round(Math.cos(a) * 53, -92 + Math.sin(a) * 68, 5, 5, r), '#f2c230', { line: 2.5, shade: 0 });
    }
  },

  // ---------------------------------------------------------------- people
  specs: (c, i, r) => {
    const s = Math.sin((i / 8) * Math.PI * 2);
    if (picture(c, 'auntie', 0, -81, 172)) {
      if (i === 2 || i === 3) star(c, 32, -113, i === 2 ? 6 : 3, '#fffdea', 4);
      return;
    }
    for (const k of [-1, 1]) {
      hose(c, [k * 22, -34], [k * 20, -4], k * 6, 7);
      shoe(c, k * 20, -4, 10, 0, '#7a3d52', r);
      line(c, [[k * 64, -78 + s * 3], [k * 86, -96], [k * 82, -58]], 6);
    }
    hose(c, [-50, -56], [-74, -34 + s * 4], -8, 6);
    hose(c, [50, -56], [80, -88 - s * 6], 8, 6);
    glove(c, 80, -90 - s * 6, 10, -1.2, false, r);
    glove(c, -74, -32 + s * 4, 10, 2, true, r);
    gouache(c, () => blobPath(c, [[-34, -52], [34, -52], [30, -18], [0, -12], [-30, -18]]), '#aa3459', { line: 5 });
    for (let x = -26; x <= 26; x += 6) oval(c, x, -17 - Math.abs(x) * 0.15, 3.5, 3.4, '#ffeec3', 1);
    detail(c, 'bonnet', -59, -162 + s * 3, 114, 76);
    const brass = sheen(c, -39, -121, 69, 87);
    for (const k of [-1, 1]) {
      const x = k * 34, y = -78 + s * 3;
      oval(c, x, y, 35, 35, brass, 4.5);
      const glass = c.createRadialGradient(x - 10, y - 7, 0, x, y, 31);
      glass.addColorStop(0, '#fffbe8');
      glass.addColorStop(0.8, '#dce7e5');
      glass.addColorStop(1, '#789d9e');
      oval(c, x, y, 29, 29, glass, 2);
      pieEye(c, x + 3, y, 12, 17, i === 6 ? 'shut' : 'open', [0.4, 0.2]);
      for (let a = 0; a < 3; a++) line(c, [[x + k * 8, y - 9], [x + k * (10 + a * 4), y - 22 + a * 4]], 2.4);
      const shine = i === 6 ? 0 : 3 * Math.sin(i * Math.PI / 4 + k);
      line(c, [[x - 21 + shine, y - 10 - shine], [x - 17 + shine, y - 16 - shine], [x - 11 + shine, y - 20 - shine]], 3.5, '#fff');
      oval(c, x + k * 33, y, 4, 5, '#ffd16b', 1.4);
      oval(c, x + k * 27, y + 26, 5, 7, '#ffdc89', 1.6);
      oval(c, x + k * 27, y + 29, 4, 4, '#b61e34');
    }
    line(c, [[-6, -80], [0, -86], [6, -80]], 9);
    line(c, [[-6, -80], [0, -86], [6, -80]], 4, '#f2bf55');
    grin(c, 2, -43 + s * 2, 14, 8, 4);
  },
  iron: (c, i, r) => {
    const s = Math.sin((i / 8) * Math.PI * 2);
    for (const k of [-1, 1]) shoe(c, k * 34, -4, 13, 0, '#3b2219', r);
    c.translate(0, s * 2);
    if (!detail(c, 'pressiron', -86, -149, 185, 147)) {
      line(c, [[-44, -86], [-40, -128], [44, -128], [50, -92]], 24);
      line(c, [[-44, -86], [-40, -128], [44, -128], [50, -92]], 12, '#8a5a34');
      gouache(c, () => blobPath(c, [[-78, -8], [-72, -62], [-20, -92], [48, -86], [92, -10], [0, -2]]), '#5b6472', { line: 7, shade: 0.28, dx: -9, dy: -9 });
      gouache(c, () => blobPath(c, [[-80, -20], [94, -20], [98, -2], [-80, 2]]), '#aab4ba', { line: 5, dx: 0, dy: -5 });
    }
    pieEye(c, 2, -58, 10, 13, i === 5 ? 'shut' : 'angry', [0.3, 0.2], -0.3);
    pieEye(c, 34, -58, 10, 13, i === 5 ? 'shut' : 'angry', [0.3, 0.2], 0.3);
    gouache(c, () => blobPath(c, [[18, -44], [44, -48], [66, -36], [40, -26], [18, -32], [-6, -26], [-30, -36], [-8, -48]]), '#efe3c6', { line: 4, shade: 0.08 });
    if (i % 4 < 2) blob(c, round(-54, -104 - i * 5, 9, 8, r), '#fbf3e0', { line: 3, shade: 0 });
  },
  penny: (c, i, r) => {
    const s = Math.sin((i / 8) * Math.PI * 2);
    for (const k of [-1, 1]) {
      hose(c, [k * 18, -20], [k * 18, -4], 0, 7);
      shoe(c, k * 18, -4, 10, 0, '#d8432f', r);
    }
    hose(c, [48, -44], [78, -70 + s * 7], 10, 6);
    glove(c, 78, -72 + s * 7, 10, -0.6, false, r);
    hose(c, [-48, -44], [-60, -18], -8, 6);
    glove(c, -60, -18, 10, 2.4, true, r);
    if (detail(c, 'clasp', -62, -122 + 2 * s, 124, 116)) c.translate(0, -8 + 2 * s);
    else {
      gouache(c, () => blobPath(c, [[-46, -78], [46, -78], [60, -36], [36, -8], [-36, -8], [-60, -36]]), '#5f9e5a', { line: 6, dx: -8, dy: -8 });
      line(c, [[-50, -80], [0, -94], [50, -80]], 15);
      line(c, [[-50, -80], [0, -94], [50, -80]], 7, '#f2c230');
      for (const k of [-1, 1]) blob(c, round(k * 9, -104 + s * 2, 9, 9, r), '#f2c230', { line: 4 });
    }
    pieEye(c, -10, -58, 10, 14, i === 7 ? 'shut' : 'open', [0.4, 0]);
    pieEye(c, 18, -58, 10, 14, i === 7 ? 'shut' : 'open', [0.4, 0]);
    for (const x of [-10, 18]) line(c, [[x - 11, -72], [x - 16, -78]], 3.5);
    grin(c, 4, -34, 18, 10, 6);
    blob(c, round(-36, -40, 7, 5, r), '#e88f8f', { line: 0, shade: 0 });
    blob(c, round(39, -40, 7, 5, r), '#e88f8f', { line: 0, shade: 0 });
  },
};
/** `pic:<pack>/<name>` is a picture from a pack. */
export function drawProp(c: Ctx, kind: string, i: number): void {
  if (kind === 'prize') return drawPrize(c, i);
  if (paint(c, kind, i)) return;
  if (kind.startsWith('friend:')) {
    // Keep Wick and Crumb distinct from a light switch and a scrap of food.
    const id = kind.slice(7);
    return (ALLY_ART[id] ?? PROPS[id] ?? FOUND[id] ?? PROPS.button)!(c, i, pen(i + 3));
  }
  if (kind === 'return') kind = 'exit';
  if (kind === 'snagpin') kind = 'pin';
  if (kind.startsWith('pic:')) drawPicture(c, kind.slice(4), 0, 4, 150, 170);
  else (PROPS[kind] ?? FOUND[kind] ?? SCENES[kind] ?? PROPS.button)!(c, i, pen(i + 3));
}

/** The call, conversation panel and character on the ground use the same pose. */
export function likeness(id: string, line = ''): HTMLCanvasElement {
  const image = document.createElement('canvas');
  image.width = image.height = 344;
  image.setAttribute('aria-hidden', 'true');
  if (principal(id) && line.startsWith('wake')) image.className = 'locket';
  posePortrait(image, id);
  return image;
}

const lastPose = new WeakMap<HTMLCanvasElement, string>();
export function posePortrait(image: HTMLCanvasElement, id: string, speech?: Delivery): void {
  const a = speech?.who === id ? speech.acting : undefined;
  const key = id + (a ? JSON.stringify(a) : '');
  if (lastPose.get(image) === key) return;
  lastPose.set(image, key);
  const c = image.getContext('2d')!;
  c.clearRect(0, 0, 344, 344);
  c.save();
  c.imageSmoothingQuality = 'high';
  if (image.className === 'locket') {
    const lens = c.createRadialGradient(148, 177, 4, 168, 164, 202);
    lens.addColorStop(0, '#f6ba5a');
    lens.addColorStop(.66, '#9b4920');
    lens.addColorStop(1, '#200e1b');
    c.fillStyle = lens;
    c.fillRect(0, 0, 344, 344);
    c.translate(169, 435);
    c.scale(2.46, 2.46);
  } else {
    c.translate(172, 334);
    c.scale(1.78, 1.78);
  }
  if (principal(id)) drawFriend(c, id, a ?? { gesture: 'wave', frame: 1, face: 0, mouth: 0 });
  else {
    const { hand, mouth, lean, stretch } = neighbourPose(a, true, settings.calm);
    c.rotate(lean);
    c.scale(1, stretch);
    if (!drawNeighbour(c, id, hand, mouth)) drawProp(c, 'friend:' + id, hand);
  }
  c.restore();
}

/** Polished enamel. The parry star stays white, with a broad pink rim around it. */
function enamel(c: Ctx, x: number, y: number, r: number, pink: boolean, gloss: string, shade: string, phase: number) {
  const light = c.createRadialGradient(x - r * 0.33, y - r * 0.42, 0, x, y, r);
  light.addColorStop(0, pink ? '#ffc5e1' : '#fff9c2');
  light.addColorStop(0.35, pink ? PINK : gloss);
  light.addColorStop(0.84, pink ? '#ea317c' : shade);
  light.addColorStop(1, pink ? '#ff9dcc' : gloss);
  oval(c, x, y, r, r, light, 4.5);
  if (pink) star(c, x, y, r * (0.58 + (phase % 2) * 0.09), '#fff', 4, phase * 0.4);
  else {
    oval(c, x - r * 0.36, y - r * 0.44, r * 0.24, r * 0.18, '#fffbe6');
    oval(c, x + r * 0.22, y - r * 0.58, r * 0.1, r * 0.1, '#fff');
  }
}

/** Everything that flies, pointing right. */
const SHOTS: Record<ShotKind, (c: Ctx, pink: boolean, i: number, r: () => number) => void> = {
  ...PLACE_SHOTS,
  ...STRAY_SHOTS,
  pin: (c, pink, i) => {
    // Keep a dark edge around the point even over the Baron's linen.
    line(c, [[-25, 0], [22, 0], [29, 0]], 9);
    line(c, [[-21, 0], [25, 0]], 4.5, '#abc8db');
    line(c, [[-9, -1], [21, -1]], 2, '#fff');
    oval(c, -10, 0, 4, 7, sheen(c, -11, -6, 2, 13), 2);
    enamel(c, -24, 0, 14, pink, '#ffdb30', '#c66308', i);
  },
  needle: (c, _pink, i) => {
    line(c, [[-90, 0], [-120, i % 2 ? 14 : -14], [-150, 0]], 5, '#fff3cf');
    gouache(c, () => blobPath(c, [[-70, -7], [-54, -11], [40, -8], [104, 0], [40, 8], [-54, 11], [-70, 7]]), '#eef3f0', { line: 6, dx: 0, dy: -4 });
    line(c, [[-60, 0], [-40, 0]], 6);
  },
  button: (c, pink, i) => {
    c.rotate(i * 0.7);
    oval(c, 0, 0, 15, 14, sheen(c, -14, -10, 27, 21), 4);
    oval(c, 0, 0, 11, 10, pink ? PINK : '#38b6a3', 2.3);
    for (const [x, y] of [[-4, -4], [4, -4], [-4, 4], [4, 4]] as const) {
      oval(c, x, y + 1, 2.3, 2.3, '#fff4bb');
      oval(c, x, y, 2.2, 2.2, INK);
    }
  },
  bubble: (c, pink, i, r) => {
    const q = 25 + (i % 2) * 2;
    blob(c, round(0, 0, q, q, r, 0.03), pink ? 'rgba(255,127,176,.75)' : 'rgba(190,232,240,.72)', { line: 4.5, shade: 0 });
    const foam = c.createRadialGradient(-6, -7, q * 0.25, 0, 0, q);
    foam.addColorStop(0, 'rgba(250,255,255,0)');
    foam.addColorStop(0.73, pink ? '#e9286a90' : '#226fb389');
    foam.addColorStop(0.91, pink ? '#ffa1d9' : '#acfff7');
    foam.addColorStop(1, '#fff6d6');
    oval(c, 0, 0, q - 2.1, q - 2.1, foam);
    line(c, [[-13, -9], [-8, -16], [1, -18]], 5, '#fff');
    oval(c, 7, -17, 2.6, 2.3, '#fff');
    line(c, [[7, 18], [13, 15], [17, 10]], 2.7, '#fffbb7');
  },
  lid: (c, pink, i) => {
    c.rotate(i * 0.8);
    const alloy = sheen(c, -16, -31, 33, 61, ['#415362', '#eaf6e6', '#778a98', '#bfcbd8', '#4d6471']);
    oval(c, 0, 0, 38, 36, pink ? PINK : alloy, 5.5);
    oval(c, 0, 0, 29, 27, pink ? '#ff9fcd' : alloy, 2.5);
    for (const angle of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      oval(c, Math.cos(angle) * 33, Math.sin(angle) * 31, 2.7, 2.7, '#ffde7d', 1);
    }
    enamel(c, 0, 0, 10, pink, '#ffbe48', '#853804', i);
  },
  ball: (c, pink, i) => {
    c.rotate(i * 0.6);
    enamel(c, 0, 0, 23, pink, '#fd6833', '#9c1215', i);
    if (pink) return;
    line(c, [[-20, 0], [0, 8], [20, 0]], 7, '#fff3cf');
    star(c, 0, -8, 7, '#f2c230');
  },
  card: (c, pink, i, r) => {
    c.rotate(i * 0.5);
    gouache(c, box(c, -17, -12, 34, 24, 4), pink ? PINK : '#fffaf0', { line: 4, dx: -3, dy: -2 });
    blob(c, [[0, -6], [6, 0], [0, 7], [-6, 0]], pink ? '#fff' : '#d8432f', { line: 1, shade: 0 });
    void r;
  },
  shot: (c, pink, i, r) => {
    line(c, [[-30 - i * 2, 0], [-14, 0]], 5, 'rgba(255,243,207,.8)');
    blob(c, round(0, 0, 11, 10, r), pink ? PINK : '#d9a560', { line: 4, dx: -2, dy: -3 });
  },
  dust: (c, pink, i, r) => {
    for (const [x, y, q] of [[-10, 4, 11], [7, 6, 12], [0, -7, 13]] as const) blob(c, round(x, y, q + (i % 2), q, r, 0.06), pink ? PINK : '#b9a8bd', { line: 4, dx: -3, dy: -3 });
  },
  note: (c, pink, i, r) => {
    // Kept the right way up as far as it can be: the renderer turns it to face where it is going.
    c.rotate(Math.sin(i * 1.57) * 0.3);
    line(c, [[9, 8], [9, -26]], 9);
    line(c, [[9, -26], [24, -20], [26, -8]], 9);
    if (pink) line(c, [[9, 6], [9, -24]], 3.5, '#fff');
    blob(c, round(0, 10, 14, 11, r), pink ? PINK : '#3a4a7a', { line: 5, dx: -3, dy: -3 });
  },
  feather: (c, pink, i, r) => {
    c.rotate((i % 2) * 0.24 - 0.12);
    gouache(c, () => blobPath(c, [[-30, -3], [-10, -13], [22, -9], [36, 0], [22, 9], [-10, 13], [-30, 3]]), pink ? PINK : '#2f6f7a', { line: 4.5, dx: -2, dy: -4 });
    line(c, [[-44, 0], [22, 0]], 4, pink ? '#fff' : '#dfe6e4');
    for (const x of [-8, 6]) line(c, [[x, 0], [x - 7, -8]], 2.5);
    void r;
  },
  snow: (c, pink, i, r) => {
    line(c, [[-34 - i * 2, -4], [-16, -3]], 6, 'rgba(255,255,255,.8)');
    blob(c, round(0, 0, 15, 14, r, 0.04), pink ? PINK : '#ffffff', { line: 4.5, dx: -3, dy: -3 });
  },
  spark: (c, _pink, i) => {
    star(c, 0, 0, 20, '#ffd36a', 6, i * 0.5);
    star(c, 0, 0, 10, '#fff', 5, -i * 0.4);
  },
  bomb: (c, _pink, i, r) => {
    c.rotate(i * 0.8);
    gouache(c, box(c, -11, -17, 22, 34, 8), '#3b3340', { line: 4.5, dx: -3, dy: -3 });
    line(c, [[-10, -4], [10, -4]], 6, '#f4e7c5');
    blob(c, round(0, -19, 10, 6, r), '#c8ccd0', { line: 4 });
  },
};
export const drawShot = (c: Ctx, kind: ShotKind, pink: boolean, i: number): void => SHOTS[kind](c, pink, i, pen(i + 1));

export type FxKind = 'pow' | 'star' | 'puff' | 'spark' | 'flame' | 'drop';
export const FX_FRAMES: Record<FxKind, number> = { pow: 6, star: 5, puff: 6, spark: 5, flame: 5, drop: 5 };

export function drawFx(c: Ctx, kind: FxKind, i: number): void {
  const t = i / (FX_FRAMES[kind] - 1);
  const r = pen(i * 7 + kind.length);
  if (kind === 'puff') {
    if (detail(c, 'dust_' + i, -77, -102, 154, 137)) return;
    // Ink the outside of the whole billow. Its lobes part as the dust settles.
    const lobes = Array.from({ length: 6 }, (_, k) => {
      const a = k * Math.PI / 3 + 0.45 + t * 0.4;
      const d = 12 + 38 * t;
      return { x: Math.cos(a) * d, y: Math.sin(a) * d * 0.6 - t * 24, q: (k % 2 ? 19 : 23) * (1 - 0.86 * t) };
    });
    c.save();
    c.globalAlpha = 0.9 - 0.65 * t * t;
    for (const [expand, dy, tint] of [[2.6, 0, '#492336'], [0, 0, '#d4ad86'], [-1.2, -1.8, '#ffe6bb']] as const) {
      for (const { x, y, q } of lobes) oval(c, x, y + dy, q + expand, q * 0.9 + expand, tint);
    }
    for (const { x, y, q } of lobes) oval(c, x - q * 0.24, y - q * 0.48, q * 0.4, q * 0.19, '#fffbe5');
    c.restore();
  } else if (kind === 'pow' || kind === 'spark') {
    if (kind === 'pow' && detail(c, 'hit_' + i, -75, -75, 150, 150)) return;
    const size = (kind === 'pow' ? 62 : 48) * [0.6, 1, 0.9, 0.6, 0.3, 0.15][i]!;
    star(c, 0, 0, size, kind === 'pow' ? '#ff7424' : '#ce2768', 8, i * 0.3);
    star(c, 0, 0, size * 0.77, kind === 'pow' ? '#ffdd4d' : '#ffb6df', 6, -i * 0.3);
    star(c, 0, 0, size * 0.48, '#fffdf0', 5, i * -0.4);
    for (let j = 0; j < 6; j++) {
      const a = j * Math.PI / 3 + 0.5;
      const d = 42 + t * 30;
      const len = d - 14 * (1 - t);
      line(c, [[len * Math.cos(a), len * Math.sin(a)], [d * Math.cos(a), d * Math.sin(a)]], 4 - 3 * t, '#fffbe3');
    }
  } else if (kind === 'flame') {
    const h = 58 * (1 - t * 0.55);
    blob(c, [[0, -h], [17 - t * 8, -h * 0.4], [10, 4], [-10, 4], [-17 + t * 8, -h * 0.4]], '#f08a2c', { line: 4, shade: 0 });
    blob(c, [[0, -h * 0.6], [8, -h * 0.2], [0, 2], [-8, -h * 0.2]], '#fff0b0', { line: 0, shade: 0 });
  } else if (kind === 'drop') {
    for (let k = 0; k < 5; k++) blob(c, round((k - 2) * (8 + t * 12), -Math.sin((t * 0.8 + 0.1) * Math.PI) * (24 + (k % 2) * 16), 7 * (1 - t * 0.6), 9 * (1 - t * 0.6), r), '#bfe6f5', { line: 3, shade: 0 });
  } else {
    star(c, 0, 0, 24 * (1 - t * 0.7), '#fff3cf', 5, i * 0.5);
  }
}
