import { INK, blob, blobPath, glove, gouache, grin, hose, line, pieEye, round, shoe, star, type Ctx, type Pt } from './ink.ts';
import { detail } from './paint.ts';

type Rnd = () => number;
type Draw = (c: Ctx, i: number, r: Rnd) => void;
const box = (c: Ctx, x: number, y: number, w: number, h: number, q: number | number[] = 10) => () => {
  c.beginPath();
  c.roundRect(x, y, w, h, q);
};
const words = (c: Ctx, text: string, x: number, y: number, size: number, fill = INK) => {
  c.font = `${size}px Ranchers, sans-serif`;
  c.textAlign = 'center';
  c.fillStyle = fill;
  c.fillText(text, x, y);
};
const sway = (i: number) => Math.sin((i / 8) * Math.PI * 2);

/** Two hose legs in shoes. */
const legs = (c: Ctx, r: Rnd, top: number, gap: number, fill: string) => {
  for (const k of [-1, 1]) {
    hose(c, [k * gap, top], [k * gap, -4], k * 4, 7);
    shoe(c, k * gap, -4, 10, 0, fill, r);
  }
};
/** One arm waving, one on the hip or holding something. */
const arms = (c: Ctx, r: Rnd, x: number, y: number, s: number, reach = 26) => {
  hose(c, [x, y], [x + reach, y - 26 - s * 6], 9, 6);
  glove(c, x + reach + 2, y - 28 - s * 6, 10, -1, false, r);
  hose(c, [-x, y], [-x - reach * 0.6, y + 22], -10, 6);
  glove(c, -x - reach * 0.6, y + 24, 9.5, 2.2, true, r);
};
const eyes = (c: Ctx, x: number, y: number, gap: number, q: number, shut: boolean) => {
  for (const k of [-1, 1]) pieEye(c, x + k * gap, y, q, q * 1.4, shut ? 'shut' : 'open', [0.35, 0.1]);
};
const cheeks = (c: Ctx, r: Rnd, x: number, y: number, gap: number, color = 'rgba(224,110,110,.7)') => {
  for (const k of [-1, 1]) blob(c, round(x + k * gap, y, 6.5, 4.5, r), color, { line: 0, shade: 0 });
};

/** Everybody the Machine sewed up. Frames 0 to 7 are them standing about, pleased to be out. */
export const ALLY_ART: Record<string, Draw> = {
  // A bar of soap, worn round at the corners, in a headscarf.
  lather: (c, i, r) => {
    const s = sway(i);
    legs(c, r, -26, 20, '#2f7f7a');
    arms(c, r, 42, -62, s);
    gouache(c, box(c, -46, -112 + s, 92, 92, 26), '#f0b8bd', { line: 6, dx: -8, dy: -8 });
    gouache(c, () => blobPath(c, [[-44, -50], [0, -42], [44, -50], [40, -20], [0, -14], [-40, -20]]), '#f4efe2', { line: 5 });
    gouache(c, () => blobPath(c, [[-50, -92 + s], [-44, -122 + s], [0, -134 + s], [44, -122 + s], [50, -92 + s], [0, -104 + s]]), '#2f9c95', { line: 5.5 });
    for (const [x, y] of [[-26, -112], [2, -120], [28, -111]] as const) blob(c, round(x, y + s, 4, 4, r), '#f4e7c5', { line: 0, shade: 0 });
    blob(c, [[34, -124 + s], [58, -142 + s], [52, -118 + s], [66, -106 + s], [38, -112 + s]], '#2f9c95', { line: 4.5 });
    eyes(c, 2, -80 + s, 14, 9, i === 6);
    cheeks(c, r, 2, -62 + s, 28);
    grin(c, 2, -62 + s, 14, 8, 0);
    for (const [x, y, q] of [[-62, -124, 9], [-50, -142 - i * 2, 6], [74, -116 - i * 2, 7]] as const) blob(c, round(x, y, q, q, r), 'rgba(255,255,255,.85)', { line: 3, shade: 0 });
  },
  // An old wooden dolly peg: a round head, a painted dress, and legs that never quite meet.
  dolly: (c, i, r) => {
    const s = sway(i);
    c.rotate(s * 0.05);
    for (const k of [-1, 1]) {
      gouache(c, box(c, k * 13 - 9, -46, 18, 44, [0, 0, 8, 8]), '#d9a560', { line: 5, dx: -3, dy: -2 });
      line(c, [[k * 13 - 8, -10], [k * 13 + 8, -10]], 9, '#c8412f');
    }
    arms(c, r, 18, -84, s, 34);
    gouache(c, () => blobPath(c, [[-14, -98], [14, -98], [44, -36], [22, -30], [0, -36], [-22, -30], [-44, -36]]), '#5b8fb0', { line: 5.5, dx: -7, dy: -5 });
    for (const [x, y] of [[-22, -48], [0, -52], [22, -48], [-10, -70], [11, -70]] as const) blob(c, round(x, y, 4, 4, r), '#fff3cf', { line: 0, shade: 0 });
    blob(c, round(0, -122, 27, 28, r, 0.01), '#e6b677', { line: 5.5 });
    gouache(c, () => blobPath(c, [[-28, -122], [-26, -146], [0, -156], [26, -146], [28, -122], [12, -140], [-12, -140]]), '#7a3d30', { line: 4.5 });
    blob(c, round(0, -160, 12, 10, r), '#7a3d30', { line: 4.5 });
    eyes(c, 2, -124, 10, 6.5, i === 3);
    cheeks(c, r, 2, -112, 17);
    line(c, [[-5, -109], [3, -103], [11, -110]], 3.5, '#a32718');
  },
  // A mouse with an eye for a bargain.
  crumb: (c, i, r) => {
    const s = sway(i);
    hose(c, [-26, -20], [-78, -34 - s * 8], 22, 6, '#e0a0a0');
    legs(c, r, -20, 15, '#7a4a2c');
    gouache(c, () => blobPath(c, [[-30, -66], [30, -66], [40, -26], [0, -10], [-40, -26]]), '#8d8794', { line: 5.5 });
    gouache(c, () => blobPath(c, [[-32, -64], [-8, -60], [-10, -18], [-38, -22]]), '#c8743a', { line: 4 });
    gouache(c, () => blobPath(c, [[32, -64], [8, -60], [10, -18], [38, -22]]), '#c8743a', { line: 4 });
    for (const k of [-1, 1]) {
      blob(c, round(k * 34, -122 + s, 24, 25, r, 0.01), '#8d8794', { line: 5.5 });
      blob(c, round(k * 34, -120 + s, 14, 15, r, 0.01), '#e7b0ae', { line: 0, shade: 0 });
    }
    blob(c, [[-36, -92 + s], [-20, -116 + s], [18, -116 + s], [36, -94 + s], [54, -76 + s], [30, -64 + s], [-22, -64 + s]], '#9d97a4', { line: 5.5 });
    eyes(c, 8, -94 + s, 11, 7.5, i === 5);
    blob(c, round(53, -80 + s, 7, 6, r), INK, { line: 0, shade: 0 });
    line(c, [[14, -72 + s], [28, -66 + s], [42, -72 + s]], 3.5);
    for (const y of [-6, 4]) line(c, [[40, -76 + s], [66, -72 + y + s]], 2);
    gouache(c, () => blobPath(c, [[-26, -112 + s], [-16, -134 + s], [16, -136 + s], [26, -114 + s], [44, -110 + s], [0, -106 + s]]), '#5d7a55', { line: 5 });
    hose(c, [28, -50], [46, -34], 8, 6);
    gouache(c, () => { c.beginPath(); c.moveTo(34, -20); c.lineTo(74, -30); c.lineTo(74, -8); c.closePath(); }, '#f2c230', { line: 4.5, dx: -3, dy: -3 });
    glove(c, 44, -26, 9, 0.6, true, r);
  },
  // A teapot in a knitted cosy. Always hot, never cross.
  cosy: (c, i, r) => {
    const s = sway(i);
    legs(c, r, -18, 20, '#7a3d52');
    c.beginPath();
    c.ellipse(-56, -58, 18, 24, 0, 0, Math.PI * 2);
    for (const [w, f] of [[16, INK], [8, '#f4efe2']] as const) (c.lineWidth = w), (c.strokeStyle = f), c.stroke();
    hose(c, [44, -44], [80, -88 + s * 2], 8, 13, '#f4efe2');
    gouache(c, () => blobPath(c, [[-46, -96], [0, -112], [46, -96], [60, -52], [40, -14], [-40, -14], [-60, -52]]), '#d8694a', { line: 6, dx: -9, dy: -8 });
    c.save();
    blobPath(c, [[-46, -96], [0, -112], [46, -96], [60, -52], [40, -14], [-40, -14], [-60, -52]]);
    c.clip();
    for (const [y, f] of [[-34, '#f2c230'], [-94, '#2f9c95']] as const) for (let x = -60; x < 64; x += 16) line(c, [[x, y], [x + 8, y + 9], [x + 16, y]], 6, f);
    c.restore();
    blob(c, round(0, -108, 32, 11, r, 0.01), '#f4efe2', { line: 5 });
    blob(c, round(0, -128, 14, 14, r, 0.08), '#f4e7c5', { line: 4.5 });
    eyes(c, 4, -68, 15, 9.5, i === 4);
    cheeks(c, r, 4, -50, 30);
    grin(c, 4, -50, 14, 7, 0);
    for (const k of [0, 1]) line(c, [[84 + k * 8, -98 - i * 2 - k * 12], [92 + k * 6, -108 - i * 2 - k * 12], [84 + k * 8, -118 - i * 2 - k * 12]], 4, 'rgba(255,255,255,.75)');
    hose(c, [-46, -34], [-66, -14], -6, 6);
    glove(c, -67, -12, 9, 2.4, true, r);
  },
  // A tin soldier, about two pennies high, saluting with all of it.
  tuppence: (c, i, r) => {
    const s = sway(i);
    blob(c, round(0, -4, 34, 12, r, 0.01), '#5d7a55', { line: 5 });
    for (const k of [-1, 1]) line(c, [[k * 9, -44], [k * 9, -10]], 17), line(c, [[k * 9, -44], [k * 9, -12]], 9, '#3b5d8c');
    hose(c, [-24, -76], [-36, -42], -5, 6);
    glove(c, -36, -40, 9, 1.7, true, r);
    gouache(c, box(c, -26, -88, 52, 48, 10), '#c8412f', { line: 5.5, dx: -7, dy: -4 });
    line(c, [[-24, -86], [22, -46]], 7, '#fff3cf');
    line(c, [[22, -86], [-22, -46]], 7, '#fff3cf');
    blob(c, round(0, -66, 6, 6, r), '#f2c230', { line: 3 });
    blob(c, round(0, -104, 22, 21, r, 0.01), '#f0c9a4', { line: 5 });
    gouache(c, box(c, -22, -166 + s, 44, 52, [16, 16, 4, 4]), '#26232e', { line: 5, dx: -6, dy: -4 });
    line(c, [[-22, -116], [0, -111], [22, -116]], 6, '#f2c230');
    star(c, 0, -138 + s, 9, '#f2c230');
    blob(c, round(0, -172 + s, 7, 11, r), '#c8412f', { line: 4 });
    eyes(c, 2, -104, 8, 5.5, i === 7);
    cheeks(c, r, 2, -95, 13);
    line(c, [[-3, -91], [4, -89], [10, -92]], 3);
    hose(c, [24, -78], [28, -112 + s], 18, 6);
    glove(c, 27, -113 + s, 9, -2.5, false, r);
  },
  // The dancer out of a musical box.
  colette: (c, i, r) => {
    const s = sway(i);
    blob(c, round(0, -5, 36, 13, r, 0.01), '#d9b252', { line: 5 });
    line(c, [[0, -8], [0, -58]], 9, '#f4d9c8');
    line(c, [[0, -8], [0, -58]], 4, INK);
    hose(c, [2, -56], [38, -34], 20, 6);
    shoe(c, 38, -34, 7, 0.8, '#ff9cc4', r);
    shoe(c, -2, -10, 7, 0.2, '#ff9cc4', r);
    const spin = Math.cos((i / 8) * Math.PI * 2) * 6;
    gouache(c, () => blobPath(c, Array.from({ length: 18 }, (_, k): Pt => {
      const a = (k / 18) * Math.PI * 2;
      const q = k % 2 ? 0.86 : 1.04;
      return [Math.cos(a) * 58 * q + spin * 0.4, -64 + Math.sin(a) * 19 * q];
    })), '#f7c9d8', { line: 5, dx: -6, dy: -5 });
    blob(c, round(0, -70, 30, 9, r), '#fbe6ee', { line: 0, shade: 0 });
    gouache(c, () => blobPath(c, [[-15, -106], [15, -106], [11, -72], [-11, -72]]), '#c9577e', { line: 5 });
    hose(c, [-13, -102], [-20, -156 + s * 3], -22, 6);
    hose(c, [13, -102], [20, -156 - s * 3], 22, 6);
    glove(c, -18, -158 + s * 3, 8, -0.7, false, r);
    glove(c, 18, -158 - s * 3, 8, -2.4, false, r);
    blob(c, round(0, -124, 19, 20, r, 0.01), '#f4d9c8', { line: 5 });
    gouache(c, () => blobPath(c, [[-20, -122], [-18, -142], [0, -148], [18, -142], [20, -122], [6, -137]]), '#4a2c3a', { line: 4 });
    blob(c, round(0, -150, 9, 8, r), '#4a2c3a', { line: 4 });
    eyes(c, 1, -123, 7.5, 5, i % 8 > 5);
    cheeks(c, r, 1, -114, 12);
    line(c, [[-3, -111], [1, -108], [6, -111]], 3, '#a32718');
  },
  // A stub of candle, no taller than your knee, with a very large flame.
  wick: (c, i, r) => {
    const s = sway(i);
    const f = Math.sin(i * 1.57) * 5;
    legs(c, r, -14, 12, '#7a4a2c');
    c.fillStyle = 'rgba(255,214,110,.22)';
    c.beginPath();
    c.arc(0, -108, 50 + f, 0, Math.PI * 2);
    c.fill();
    arms(c, r, 24, -40, s, 22);
    gouache(c, box(c, -28, -76, 56, 64, 12), '#f7eeda', { line: 5.5, dx: -6, dy: -4 });
    blob(c, [[-29, -72], [0, -84], [29, -72], [25, -56], [16, -64], [6, -52], [-6, -66], [-16, -46], [-26, -58]], '#fffaf0', { line: 4, shade: 0 });
    line(c, [[0, -80], [2, -92]], 5);
    blob(c, [[2, -146 + f], [22, -106], [2, -84], [-18, -106]], '#f7a52c', { line: 5, shade: 0 });
    blob(c, [[2, -120 + f], [11, -102], [2, -88], [-7, -102]], '#fff3cf', { line: 0, shade: 0 });
    eyes(c, 2, -42, 10, 7.5, i === 2);
    cheeks(c, r, 2, -29, 18);
    grin(c, 2, -28, 8, 5, 0);
  },
  // One red mitten. There used to be two.
  flurry: (c, i, r) => {
    const s = sway(i);
    legs(c, r, -20, 17, '#f4efe2');
    hose(c, [-36, -48], [-60, -30], -6, 6);
    glove(c, -61, -28, 9, 2.4, true, r);
    gouache(c, () => blobPath(c, [[-36, -30], [-40, -92], [-20, -132 + s], [14, -132 + s], [32, -96], [34, -30]]), '#d8432f', { line: 6, dx: -8, dy: -6 });
    c.save();
    c.translate(32, -62);
    c.rotate(0.5 - s * 0.12);
    gouache(c, () => blobPath(c, [[-14, 6], [-10, -34], [6, -46], [18, -34], [14, 8]]), '#d8432f', { line: 5.5, dx: -5, dy: -4 });
    c.restore();
    gouache(c, box(c, -44, -44, 88, 28, 10), '#f4efe2', { line: 5.5 });
    for (let x = -32; x < 40; x += 14) line(c, [[x, -38], [x, -22]], 3, 'rgba(29,20,16,.35)');
    for (let k = 0; k < 3; k++) line(c, [[-3 + Math.cos(k * 1.05) * 13, -112 + s + Math.sin(k * 1.05) * 13], [-3 - Math.cos(k * 1.05) * 13, -112 + s - Math.sin(k * 1.05) * 13]], 4, '#fff');
    eyes(c, -2, -84, 13, 8.5, i === 6);
    cheeks(c, r, -2, -66, 24, 'rgba(120,20,30,.45)');
    grin(c, -2, -66, 11, 7, 0);
  },
  // A salt cellar who took vows.
  salt: (c, i, r) => {
    const s = sway(i);
    legs(c, r, -12, 15, '#26232e');
    hose(c, [32, -50], [54, -66 - s * 4], 8, 6);
    glove(c, 55, -68 - s * 4, 9, -1.2, false, r);
    hose(c, [-32, -50], [-14, -30], 14, 6);
    gouache(c, () => blobPath(c, [[-26, -96], [26, -96], [42, -18], [0, -8], [-42, -18]]), '#dfe9ea', { line: 6, dx: -8, dy: -5 });
    gouache(c, () => blobPath(c, [[-33, -44], [0, -38], [35, -44], [41, -20], [0, -10], [-41, -20]]), '#fdfdf8', { line: 3, shade: 0.06 });
    words(c, 'S', 0, -18, 24, '#5b6472');
    gouache(c, () => blobPath(c, [[-34, -84], [-38, -118 + s], [0, -146 + s], [38, -118 + s], [34, -84], [22, -98], [-22, -98]]), '#26232e', { line: 5 });
    gouache(c, () => blobPath(c, [[-28, -112 + s], [-18, -134 + s], [0, -140 + s], [18, -134 + s], [28, -112 + s]]), '#c8ccd0', { line: 4.5 });
    for (const [x, y] of [[-10, -122], [0, -130], [10, -122], [0, -118]] as const) blob(c, round(x, y + s, 2.6, 2.6, r), INK, { line: 0, shade: 0 });
    blob(c, round(0, -92 + s, 23, 18, r, 0.01), '#f0d3b4', { line: 4.5 });
    for (const k of [-1, 1]) {
      pieEye(c, k * 9 + 1, -92 + s, 6, 7.5, i === 5 ? 'shut' : 'open', [0.3, 0.3]);
      line(c, [[k * 9 - 6, -100 + s], [k * 9 + 8, -100 + s]], 4);
    }
    line(c, [[-6, -80 + s], [8, -80 + s]], 3);
    glove(c, -14, -30, 9, 0.2, true, r);
  },
  // The stopper out of a ship in a bottle, promoted in his absence.
  cork: (c, i, r) => {
    const s = sway(i);
    legs(c, r, -16, 18, '#26232e');
    arms(c, r, 38, -56, s);
    gouache(c, () => blobPath(c, [[-46, -98], [46, -98], [44, -60], [36, -14], [-36, -14], [-44, -60]]), '#cf9a5c', { line: 6, dx: -8, dy: -6 });
    for (const [x, y] of [[-26, -30], [16, -24], [30, -50], [-34, -76], [4, -36]] as const) blob(c, round(x, y, 4, 2.6, r), '#8a5a30', { line: 0, shade: 0 });
    gouache(c, () => blobPath(c, [[-38, -62], [-12, -56], [4, -64], [22, -56], [44, -62], [34, -34], [4, -22], [-26, -34]]), '#f4efe2', { line: 5 });
    line(c, [[-6, -48], [4, -43], [16, -48]], 3.5);
    eyes(c, 4, -78, 14, 8.5, i === 3);
    gouache(c, () => blobPath(c, [[-44, -98 + s], [-52, -126 + s], [0, -140 + s], [52, -126 + s], [44, -98 + s]]), '#f4efe2', { line: 5.5 });
    gouache(c, () => blobPath(c, [[-48, -94 + s], [0, -106 + s], [48, -94 + s], [44, -86 + s], [0, -94 + s], [-44, -86 + s]]), '#26426b', { line: 5 });
    star(c, 0, -118 + s, 10, '#f2c230');
  },
  // A tulip bulb who cannot wait.
  bulb: (c, i, r) => {
    const s = sway(i);
    for (const [x, b] of [[-26, -8], [-10, 5], [8, -5], [25, 8]] as const) hose(c, [x * 0.5, -14], [x, 0], b, 4, '#e6d3a0');
    arms(c, r, 36, -44, s);
    hose(c, [0, -92], [-3 + s * 4, -124], 5, 8, '#5f9447');
    for (const k of [-1, 1]) {
      c.save();
      c.translate(-2 + s * 3, -116);
      c.rotate(k * (0.75 + s * 0.08) - 0.1);
      gouache(c, () => blobPath(c, [[0, 4], [-13, -18], [0, -48], [13, -18]]), k < 0 ? '#5f9447' : '#77b05a', { line: 4.5, dx: -4, dy: -3 });
      c.restore();
    }
    gouache(c, () => blobPath(c, [[0, -106], [26, -84], [46, -46], [30, -12], [0, -4], [-30, -12], [-46, -46], [-26, -84]]), '#c47a4a', { line: 6, dx: -8, dy: -7 });
    for (const x of [-24, 0, 24]) line(c, [[x * 0.2, -98], [x * 1.3, -50], [x * 0.7, -12]], 2.5, 'rgba(80,30,16,.45)');
    eyes(c, 3, -54, 14, 10, false);
    cheeks(c, r, 3, -34, 26);
    grin(c, 3, -35, 14, 9, 0);
  },
  // Her nightcap. He has been asleep, on and off, for forty years.
  nod: (c, i, r) => {
    const s = sway(i);
    legs(c, r, -14, 18, '#5b6fa8');
    hose(c, [36, -36], [56, -22], 6, 6);
    glove(c, 57, -20, 9, 0.9, true, r);
    // A candlestick, unlit: he would only drop off.
    hose(c, [-36, -36], [-58, -44 + s * 2], -8, 6);
    line(c, [[-62, -44 + s * 2], [-62, -72 + s * 2]], 13);
    line(c, [[-62, -46 + s * 2], [-62, -72 + s * 2]], 7, '#f7eeda');
    glove(c, -60, -44 + s * 2, 9, 2.8, true, r);
    gouache(c, () => blobPath(c, [[-42, -44], [-34, -98], [0, -140 + s], [44, -146 + s], [76, -112 + s * 3], [58, -108 + s * 2], [36, -116], [44, -44]]), '#7d8fc4', { line: 6, dx: -8, dy: -7 });
    for (const [x, y] of [[-14, -106], [16, -124], [44, -128]] as const) star(c, x, y + s, 6, '#f7e9c8');
    blob(c, round(72, -102 + s * 4, 14, 14, r, 0.08), '#f4efe2', { line: 5 });
    gouache(c, box(c, -50, -46, 100, 30, 15), '#f4efe2', { line: 6 });
    for (const k of [-1, 1]) {
      pieEye(c, 2 + k * 14, -74, 9, 11, i < 4 ? 'shut' : 'open', [0.2, 0.7]);
      if (i >= 4) line(c, [[2 + k * 14 - 10, -80], [2 + k * 14 + 10, -80]], 9, '#7d8fc4');
    }
    blob(c, [[-22, -56], [2, -62], [26, -56], [12, -48], [2, -53], [-8, -48]], '#f4efe2', { line: 4 });
    if (i < 4) words(c, 'z', 34 + i * 3, -156 - i * 5, 20 + i * 2, '#f4e7c5');
  },
  /** Somebody, sewn up. */
  cocoon: (c, i) => {
    c.rotate(sway(i * 2) * 0.05);
    line(c, [[0, -132], [-6, -168], [4, -205]], 8);
    line(c, [[0, -132], [-6, -168], [4, -205]], 5, '#d9422c');
    if (detail(c, 'binding', -53, -147, 106, 150)) {
      eyes(c, 0, -61, 11, 6.7, i === 3);
      return;
    }
    gouache(c, () => blobPath(c, [[-16, -134], [16, -134], [44, -84], [40, -26], [0, -2], [-40, -26], [-44, -84]]), '#e4d6b4', { line: 6.5, dx: -9, dy: -7 });
    c.save();
    blobPath(c, [[-16, -134], [16, -134], [44, -84], [40, -26], [0, -2], [-40, -26], [-44, -84]]);
    c.clip();
    for (let y = -128; y < 0; y += 17) line(c, [[-48, y + 6], [0, y + 18], [48, y - 2]], 3, 'rgba(110,80,50,.5)');
    line(c, [[-46, -110], [0, -96], [46, -104]], 5, '#c8412f');
    line(c, [[-46, -40], [0, -46], [46, -30]], 5, '#c8412f');
    c.beginPath();
    c.ellipse(0, -72, 28, 14, 0, 0, Math.PI * 2);
    c.fillStyle = '#20131c';
    c.fill();
    c.restore();
    eyes(c, 0, -72, 11, 6.5, i === 3);
    for (const x of [-26, 26]) line(c, [[x - 4, -86], [x + 4, -58]], 4, '#c8412f');
  },
};

/** The way in: sewn shut, or open with a light on. */
const door = (c: Ctx, x: number, y: number, w: number, h: number, open: boolean, color = '#7a4a2c') => {
  gouache(c, box(c, x - w / 2, y - h, w, h, [w / 2, w / 2, 3, 3]), open ? '#ffd98a' : color, { line: 5, shade: open ? 0 : 0.2 });
  if (open) {
    c.fillStyle = 'rgba(216,110,50,.4)';
    c.fillRect(x - w / 2 + 3, y - h * 0.35, w - 6, h * 0.35 - 2);
  } else {
    for (let k = 0; k < 3; k++) {
      const q = y - 9 - (k * (h - 14)) / 3;
      line(c, [[x - w * 0.62, q], [x + w * 0.62, q - 12]], 4.5, '#c8412f');
      line(c, [[x + w * 0.62, q], [x - w * 0.62, q - 12]], 4.5, '#c8412f');
    }
  }
};
const pane = (c: Ctx, x: number, y: number, q: number, open: boolean, r: Rnd) => {
  blob(c, round(x, y, q, q, r, 0.01), open ? '#ffe9a0' : '#4a3a48', { line: 5, shade: 0 });
  line(c, [[x - q, y], [x + q, y]], 3);
  line(c, [[x, y - q], [x, y + q]], 3);
};
const smoke = (c: Ctx, x: number, y: number, r: Rnd) => {
  for (const [dx, dy, q] of [[0, 0, 9], [8, -16, 12], [2, -34, 9]] as const) blob(c, round(x + dx, y + dy, q, q * 0.85, r, 0.05), 'rgba(251,243,224,.9)', { line: 3, shade: 0 });
};

/** Where they live on the Patchwork. i: 0 = sewn shut, 1 = somebody is home. */
const HOMES: Record<string, Draw> = {
  penny: (c, i, r) => {
    for (const x of [-70, 70]) line(c, [[x, 0], [x, -120]], 13), line(c, [[x, -2], [x, -120]], 6, '#d9a560');
    if (i) for (const [x, f] of [[-40, '#d8432f'], [-14, '#2f9c95'], [12, '#f2c230'], [38, '#8562b8']] as const) blob(c, round(x, -66, 13, 13, r), f, { line: 4 }), blob(c, round(x, -66, 3, 3, r), INK, { line: 0, shade: 0 });
    gouache(c, box(c, -80, -54, 160, 54, 6), '#a9604f', { line: 6 });
    if (i) words(c, 'STALL', 0, -16, 32, '#f4e7c5');
    for (let k = 0; k < 6; k++) gouache(c, box(c, -90 + k * 30, i ? -156 : -126, 30, i ? 44 : 78, [0, 0, 14, 14]), k % 2 ? '#f4e7c5' : '#5f9e5a', { line: 5, dx: -4, dy: -4 });
    if (!i) for (const x of [-45, 15]) line(c, [[x, -100], [x + 30, -76]], 5, '#c8412f'), line(c, [[x + 30, -100], [x, -76]], 5, '#c8412f');
  },
  iron: (c, i, r) => {
    gouache(c, box(c, 34, -180, 36, 90, 4), '#8d3a30', { line: 6 });
    if (i) smoke(c, 52, -192, r);
    gouache(c, box(c, -72, -96, 144, 96, 6), '#8a8794', { line: 6 });
    for (const [x, y] of [[-54, -74], [-20, -84], [44, -70], [56, -24], [-58, -26]] as const) gouache(c, box(c, x - 12, y - 6, 24, 12, 4), '#9d9aa8', { line: 3, shade: 0 });
    gouache(c, () => blobPath(c, [[-104, -92], [-84, -122], [64, -130], [112, -106], [92, -86], [0, -82]]), '#e4d6b4', { line: 6.5 });
    line(c, [[-74, -108], [70, -112]], 4, 'rgba(110,80,50,.5)');
    door(c, -14, 0, 48, 66, i > 0, '#5b6472');
    if (i) blob(c, [[44, -4], [36, -26], [48, -52], [60, -24], [54, -4]], '#f08a2c', { line: 4.5, shade: 0 });
  },
  // A sentry box.
  tuppence: (c, i) => {
    gouache(c, box(c, -44, -132, 88, 132, 4), '#f4efe2', { line: 6 });
    c.save();
    box(c, -42, -130, 84, 128, 3)();
    c.clip();
    for (let y = -170; y < 40; y += 44) line(c, [[-50, y + 40], [50, y]], 18, '#c8412f');
    c.restore();
    gouache(c, () => { c.beginPath(); c.moveTo(-58, -128); c.lineTo(0, -188); c.lineTo(58, -128); c.closePath(); }, '#31507c', { line: 6 });
    star(c, 0, -190, 13, '#f2c230');
    door(c, 0, 0, 50, 98, i > 0, '#6b5040');
  },
  // A washtub, upside down.
  lather: (c, i, r) => {
    gouache(c, () => blobPath(c, [[-58, -112], [58, -112], [82, -6], [40, 4], [-40, 4], [-82, -6]]), '#9fb6bd', { line: 6.5, dx: -10, dy: -6 });
    for (const y of [-88, -30]) line(c, [[-66 - (y + 88) * 0.17, y], [0, y + 9], [66 + (y + 88) * 0.17, y]], 7, '#5b6f78');
    for (const [x, y, q] of [[-40, -120, 20], [-10, -128, 26], [26, -124, 22], [50, -114, 14]] as const) blob(c, round(x, y, q, q * 0.85, r, 0.03), i ? 'rgba(255,255,255,.95)' : '#b9b4ae', { line: 4.5, shade: 0.08 });
    door(c, -8, 2, 46, 62, i > 0, '#7d6a5a');
    pane(c, 42, -56, 13, i > 0, r);
  },
  // Pegs for poles and a clean sheet over them.
  dolly: (c, i, r) => {
    for (const k of [-1, 1]) line(c, [[k * 16, -172], [k * -76, 0]], 19), line(c, [[k * 16, -172], [k * -76, 0]], 10, '#d9a560');
    gouache(c, () => { c.beginPath(); c.moveTo(0, -148); c.lineTo(84, 0); c.lineTo(-84, 0); c.closePath(); }, i ? '#8fc0d6' : '#8b8f95', { line: 6.5, dx: -10, dy: -5 });
    for (const [x, y] of [[-44, -18], [42, -20], [-30, -60], [32, -58], [0, -104], [58, -10]] as const) blob(c, round(x, y, 6, 6, r), '#fff3cf', { line: 0, shade: 0 });
    door(c, 0, 0, 44, 74, i > 0, '#6b6470');
    if (i) for (const [x, f] of [[-34, '#d8432f'], [0, '#f2c230'], [34, '#5f9e5a']] as const) blob(c, [[x - 9, -158 + Math.abs(x) * 0.2], [x + 9, -158 + Math.abs(x) * 0.2], [x, -136 + Math.abs(x) * 0.2]], f, { line: 3.5 });
  },
  // A wedge of cheese with the rind left on.
  crumb: (c, i, r) => {
    gouache(c, () => { c.beginPath(); c.moveTo(-86, -48); c.lineTo(86, -140); c.lineTo(86, 0); c.lineTo(-86, 0); c.closePath(); }, i ? '#f2c230' : '#b8a26a', { line: 7, dx: -8, dy: -9 });
    line(c, [[-86, -50], [86, -142]], 14);
    line(c, [[-84, -50], [84, -140]], 7, '#c8743a');
    for (const [x, y, q] of [[-56, -24, 10], [70, -94, 13], [66, -24, 9], [-22, -60, 8]] as const) blob(c, round(x, y, q, q * 0.9, r), i ? '#c9912a' : '#8d7a4c', { line: 4, shade: 0 });
    door(c, 0, 0, 42, 56, i > 0);
    pane(c, 38, -66, 12, i > 0, r);
  },
  // A tea caddy with a chimney.
  cosy: (c, i, r) => {
    gouache(c, box(c, 32, -166, 24, 40, 3), '#8d3a30', { line: 5 });
    if (i) smoke(c, 44, -178, r);
    gouache(c, box(c, -66, -112, 132, 112, 8), i ? '#2f7f7a' : '#5b6a68', { line: 6.5, dx: -10, dy: -5 });
    gouache(c, () => blobPath(c, [[-72, -106], [-66, -134], [0, -148], [66, -134], [72, -106]]), '#d9b252', { line: 6 });
    gouache(c, box(c, 6, -92, 50, 24, 4), '#f4e7c5', { line: 4, shade: 0 });
    words(c, 'TEA', 31, -73, 21);
    door(c, -28, 0, 42, 70, i > 0, '#7a3d30');
    pane(c, 32, -38, 14, i > 0, r);
  },
  // A musical box with its lid up.
  colette: (c, i, r) => {
    gouache(c, box(c, -74, -172, 148, 116, [18, 18, 0, 0]), '#5a3a86', { line: 6.5 });
    gouache(c, box(c, -54, -154, 108, 84, 10), i ? '#cfe4ee' : '#6b6880', { line: 5, shade: 0.08 });
    if (i) {
      line(c, [[-36, -92], [-12, -140]], 6, 'rgba(255,255,255,.8)');
      star(c, 22, -116, 13, '#f2c230');
    }
    gouache(c, box(c, -84, -62, 168, 62, 8), '#7a4fae', { line: 6.5, dx: -8, dy: -7 });
    for (const x of [-60, 58]) star(c, x, -34, 11, '#f2c230');
    door(c, 0, 0, 40, 50, i > 0, '#4a2c5a');
    line(c, [[84, -30], [106, -30], [106, -44]], 8);
    blob(c, round(106, -48, 8, 8, r), '#d9b252', { line: 4 });
  },
  // A lantern.
  wick: (c, i, r) => {
    c.beginPath();
    c.arc(0, -168, 20, 0, Math.PI * 2);
    c.lineWidth = 8;
    c.strokeStyle = INK;
    c.stroke();
    gouache(c, box(c, -46, -124, 92, 108, 6), i ? '#ffd98a' : '#5d6a72', { line: 6.5, shade: i ? 0.05 : 0.16 });
    if (i) blob(c, round(0, -92, 26, 22, r), '#fff3cf', { line: 0, shade: 0 });
    for (const x of [-46, 46]) line(c, [[x, -122], [x, -14]], 10);
    gouache(c, () => blobPath(c, [[-62, -120], [-30, -152], [30, -152], [62, -120], [0, -114]]), '#3b4a5a', { line: 6 });
    gouache(c, box(c, -58, -20, 116, 20, 6), '#3b4a5a', { line: 6 });
    door(c, 0, -16, 38, 54, i > 0, '#3b4a5a');
  },
  // A woolly hat somebody dropped in the snow.
  flurry: (c, i, r) => {
    const wool = i ? '#4f8fb4' : '#7a8a94';
    gouache(c, () => blobPath(c, [[-72, -30], [-64, -104], [0, -150], [64, -104], [72, -30]]), wool, { line: 6.5, dx: -10, dy: -7 });
    for (let x = -54; x < 60; x += 18) line(c, [[x, -86], [x + 9, -76], [x + 18, -86]], 5, '#f4efe2');
    blob(c, round(0, -160, 24, 23, r, 0.08), '#f4efe2', { line: 5.5 });
    gouache(c, box(c, -82, -42, 164, 42, 18), '#f4efe2', { line: 6.5 });
    for (let x = -62; x < 80; x += 20) if (Math.abs(x) > 24) line(c, [[x, -34], [x, -10]], 3.5, 'rgba(29,20,16,.3)');
    door(c, 0, 0, 42, 62, i > 0, '#7a4a2c');
  },
  // A domed pot from the back of the spice rack.
  salt: (c, i, r) => {
    gouache(c, box(c, -64, -66, 128, 66, 8), i ? '#c4713a' : '#8a7568', { line: 6.5 });
    gouache(c, () => blobPath(c, [[-76, -58], [-58, -112], [-14, -146], [0, -172], [14, -146], [58, -112], [76, -58], [0, -52]]), i ? '#f4efe2' : '#b4aca0', { line: 6.5, dx: -9, dy: -7 });
    for (const x of [-44, -16, 14, 42]) star(c, x, -76, 9, '#2f7f7a', 4);
    blob(c, round(0, -176, 9, 9, r), '#d9b252', { line: 4.5 });
    door(c, 0, 0, 42, 52, i > 0, '#4a2a2a');
    for (const x of [-42, 42]) pane(c, x, -30, 10, i > 0, r);
  },
  // The bottle, on its side, with the ship still in it.
  cork: (c, i, r) => {
    for (const x of [-46, 40]) gouache(c, box(c, x - 14, -18, 28, 18, 3), '#7a4a2c', { line: 5 });
    gouache(c, () => blobPath(c, [[-90, -104], [40, -110], [68, -84], [104, -82], [104, -52], [68, -50], [40, -20], [-90, -22], [-100, -62]]), i ? '#a9dcd8' : '#7f9490', { line: 6.5, dx: -8, dy: -8 });
    blob(c, [[-88, -44], [-40, -52], [0, -42], [50, -48], [44, -26], [-86, -26]], '#2f7f90', { line: 0, shade: 0 });
    if (i) {
      gouache(c, () => blobPath(c, [[-58, -52], [22, -52], [8, -34], [-44, -34]]), '#8a5a34', { line: 4.5 });
      line(c, [[-18, -52], [-18, -98]], 5);
      gouache(c, () => { c.beginPath(); c.moveTo(-12, -96); c.lineTo(18, -60); c.lineTo(-12, -60); c.closePath(); }, '#f4efe2', { line: 4 });
      blob(c, [[-18, -98], [-36, -92], [-18, -86]], '#c8412f', { line: 3 });
    } else for (const x of [-60, -14]) line(c, [[x, -92], [x + 36, -44]], 5, '#c8412f'), line(c, [[x + 36, -92], [x, -44]], 5, '#c8412f');
    line(c, [[-74, -90], [10, -96]], 6, 'rgba(255,255,255,.7)');
    void r;
  },
  // A flowerpot, upside down, with the garden on top.
  bulb: (c, i, r) => {
    gouache(c, () => blobPath(c, [[-54, -108], [54, -108], [72, -34], [-72, -34]]), i ? '#cf6f42' : '#8f7264', { line: 6.5, dx: -9, dy: -6 });
    gouache(c, box(c, -84, -42, 168, 42, 8), i ? '#d98050' : '#9a7d6e', { line: 6.5, dx: -8, dy: -6 });
    blob(c, round(0, -110, 56, 14, r, 0.04), '#5a4232', { line: 5 });
    if (i) {
      for (const [x, h, f] of [[-34, 38, '#f2c230'], [-8, 58, '#ff7f9c'], [20, 46, '#f4efe2'], [42, 30, '#c8412f']] as const) {
        hose(c, [x, -112], [x + 3, -112 - h], 5, 4, '#5f9447');
        for (let k = 0; k < 5; k++) blob(c, round(x + 3 + Math.cos(k * 1.26) * 8, -112 - h + Math.sin(k * 1.26) * 8, 6.5, 6.5, r), f, { line: 2.5, shade: 0 });
        blob(c, round(x + 3, -112 - h, 4.5, 4.5, r), '#7a4a2c', { line: 0, shade: 0 });
      }
    }
    door(c, 0, 0, 42, 64, i > 0, '#5d4a3c');
  },
  // Four posts, a canopy, and no intention of getting up.
  nod: (c, i, r) => {
    for (const x of [-72, 72]) line(c, [[x, 0], [x, -146]], 14), line(c, [[x, -2], [x, -146]], 7, '#8a5a34');
    gouache(c, () => blobPath(c, [[-84, -132], [-70, -166], [0, -180], [70, -166], [84, -132], [56, -120], [28, -132], [0, -120], [-28, -132], [-56, -120]]), i ? '#5b6fa8' : '#6d6f80', { line: 6 });
    if (i) star(c, 0, -150, 14, '#f7e9c8');
    blob(c, round(-34, -70, 34, 18, r, 0.03), '#f4efe2', { line: 5 });
    gouache(c, box(c, -78, -62, 156, 46, 12), '#f4efe2', { line: 6 });
    gouache(c, () => blobPath(c, [[-30, -72], [80, -68], [82, -14], [-34, -12]]), i ? '#c9577e' : '#8b7580', { line: 6 });
    for (const [x, y, f] of [[-8, -52, '#f2c230'], [28, -52, '#5b8fb0'], [58, -34, '#f2c230'], [12, -28, '#5f9e5a']] as const) gouache(c, box(c, x - 11, y - 9, 22, 18, 3), i ? f : '#a8a0a0', { line: 3, shade: 0 });
    if (!i) for (const x of [-20, 24]) line(c, [[x, -118], [x + 30, -84]], 5, '#c8412f'), line(c, [[x + 30, -118], [x, -84]], 5, '#c8412f');
  },
};

/** The Patchwork's own scenery. */
export const QUILT_PROPS: Record<string, Draw> = {
  ...Object.fromEntries(Object.entries(HOMES).map(([id, draw]) => [`home_${id}`, draw])),
  // By the front door, where she left them.
  wellies: (c, _i, r) => {
    for (const [x, a] of [[-26, -0.06], [26, 0.09]] as const) {
      c.save();
      c.translate(x, 0);
      c.rotate(a);
      gouache(c, () => blobPath(c, [[-20, -112], [20, -112], [20, -40], [48, -26], [48, -2], [-20, 0]]), '#3f7f5c', { line: 6, dx: -7, dy: -4 });
      gouache(c, box(c, -24, -6, 74, 10, 5), '#26432f', { line: 4, shade: 0 });
      blob(c, round(0, -110, 20, 7, r, 0.01), '#1d2a22', { line: 5, shade: 0 });
      line(c, [[-10, -92], [-10, -44]], 6, 'rgba(255,255,255,.35)');
      c.restore();
    }
  },
  // Folded from the morning paper.
  boat: (c, i) => {
    const s = Math.sin(i * 1.05);
    c.translate(0, s * 3);
    c.rotate(s * 0.03);
    c.fillStyle = 'rgba(210,240,240,.55)';
    c.beginPath();
    c.ellipse(0, 0, 100, 22, 0, 0, Math.PI * 2);
    c.fill();
    gouache(c, () => { c.beginPath(); c.moveTo(-44, -40); c.lineTo(0, -128); c.lineTo(44, -40); c.closePath(); }, '#efe6d0', { line: 6, dx: -10, dy: 0 });
    line(c, [[0, -126], [0, -40]], 4);
    gouache(c, () => { c.beginPath(); c.moveTo(-104, -66); c.lineTo(-34, -40); c.lineTo(34, -40); c.lineTo(104, -66); c.lineTo(66, 0); c.lineTo(-66, 0); c.closePath(); }, '#f7f0de', { line: 6.5, dx: -8, dy: -8 });
    for (const y of [-26, -18, -10]) line(c, [[-54, y], [-8, y]], 2.5, 'rgba(29,20,16,.45)'), line(c, [[6, y], [52, y]], 2.5, 'rgba(29,20,16,.45)');
    line(c, [[0, -126], [0, -158]], 6);
    gouache(c, () => { c.beginPath(); c.moveTo(3, -158); c.lineTo(38 + s * 5, -146); c.lineTo(3, -134); c.closePath(); }, '#c8412f', { line: 4.5 });
  },
  // A toy theatre, about the size of a hatbox. The lights are on.
  theatre: (c, i) => {
    gouache(c, box(c, -104, -34, 208, 38, 5), '#7a3040', { line: 7, dx: -6, dy: -6 });
    gouache(c, box(c, -92, -186, 184, 156, 4), '#2a1420', { line: 7, shade: 0 });
    const g = c.createRadialGradient(0, -60, 8, 0, -80, 96);
    g.addColorStop(0, 'rgba(255,222,140,.95)');
    g.addColorStop(1, 'rgba(255,190,110,.12)');
    c.fillStyle = g;
    c.fillRect(-88, -182, 176, 148);
    gouache(c, () => { c.beginPath(); c.moveTo(-30, -34); c.lineTo(-30, -84); c.lineTo(-10, -84); c.lineTo(0, -108); c.lineTo(10, -84); c.lineTo(30, -84); c.lineTo(30, -34); c.closePath(); }, '#c9b3b8', { line: 5, dx: -4, dy: -4 });
    for (const s of [-1, 1]) {
      const w = Math.sin(i + s) * 3;
      gouache(c, () => { c.beginPath(); c.moveTo(s * 90, -184); c.lineTo(s * 30, -184); c.quadraticCurveTo(s * 40 + w, -110, s * 76, -92); c.quadraticCurveTo(s * 62 + w, -60, s * 58, -34); c.lineTo(s * 90, -34); c.closePath(); }, '#c23a34', { line: 5.5, dx: -5, dy: 0 });
      gouache(c, box(c, s * 98 - 14, -192, 28, 160, 4), '#d9b252', { line: 6, dx: -4, dy: -4 });
    }
    gouache(c, () => { c.beginPath(); c.moveTo(-118, -184); c.lineTo(-118, -204); c.quadraticCurveTo(-50, -208, 0, -250); c.quadraticCurveTo(50, -208, 118, -204); c.lineTo(118, -184); c.closePath(); }, '#d9b252', { line: 7, dx: -6, dy: -7 });
    star(c, 0, -212, 16, '#c8412f');
    for (const x of [-60, -20, 20, 60]) blob(c, round(x, -24, 9, 8, () => 0.5), i % 2 ? '#fff0b8' : '#ffd878', { line: 4, shade: 0 });
  },
  // Out. Not yet.
  frontdoor: (c, i, r) => {
    gouache(c, box(c, -78, -204, 156, 204, [30, 30, 0, 0]), '#efe3c6', { line: 7 });
    gouache(c, box(c, -60, -188, 120, 188, [22, 22, 0, 0]), i ? '#bfe6c0' : '#2f5a4c', { line: 6, dx: -7, dy: -7 });
    if (i) return;
    gouache(c, () => { c.beginPath(); c.arc(0, -146, 34, Math.PI, 0); c.closePath(); }, '#a9d0a0', { line: 5, shade: 0 });
    for (const a of [0.78, 1.57, 2.36]) line(c, [[0, -146], [-Math.cos(a) * 34, -146 - Math.sin(a) * 34]], 4);
    for (const x of [-26, 26]) gouache(c, box(c, x - 18, -72, 36, 54, 4), '#28503f', { line: 4, shade: 0.2, dx: -4, dy: -4 });
    gouache(c, box(c, -26, -102, 52, 14, 5), '#d9b252', { line: 4 });
    line(c, [[-19, -95], [19, -95]], 5);
    blob(c, round(44, -92, 8, 8, r), '#d9b252', { line: 4 });
    for (let k = 0; k < 9; k++) for (const x of [-60, 60]) line(c, [[x - 11, -10 - k * 19], [x + 11, -18 - k * 19]], 6, '#c8412f');
    for (let k = 0; k < 5; k++) line(c, [[-44 + k * 20, -182], [-36 + k * 20, -204]], 6, '#c8412f');
  },
};
