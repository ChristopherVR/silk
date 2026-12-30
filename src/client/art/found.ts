import { CURIO_ART } from './curios.ts';
import { detail } from './paint.ts';
import { sheen } from './brass.ts';
import { INK, blob, blobPath, gouache, hose, line, pen, pieEye, round, star, type Ctx, type Pt } from './ink.ts';

/** Puzzle parts and curios. Same rules as props.ts: origin at the base centre, `i` picks the state. */
type Draw = (c: Ctx, i: number, r: () => number) => void;

const box = (c: Ctx, x: number, y: number, w: number, h: number, q = 8) => () => {
  c.beginPath();
  c.roundRect(x, y, w, h, q);
};
const poly = (c: Ctx, pts: Pt[]) => () => {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
};
const glow = (c: Ctx, x: number, y: number, r: number, color = '255,214,110') => {
  const g = c.createRadialGradient(x, y, 2, x, y, r);
  g.addColorStop(0, `rgba(${color},.75)`);
  g.addColorStop(1, `rgba(${color},0)`);
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
};

export const FOUND: Record<string, Draw> = {
  ...CURIO_ART,
  // ---------------------------------------------------------------- puzzle parts
  /** i = which bell it is, times two, plus one when it is ringing. */
  bell: (c, i, r) => {
    const lit = i % 2 === 1;
    const holes = Math.floor(i / 2) + 1;
    if (lit) glow(c, 0, -46, 88);
    blob(c, round(0, -4, 36, 11, r, 0.01), '#5b3a24', { line: 5 });
    gouache(c, () => blobPath(c, [[-40, -10], [-34, -64], [0, -96], [34, -64], [40, -10], [0, -4]]), lit ? '#ffd95e' : '#c2953c', { line: 6, dx: -8, dy: -6 });
    line(c, [[-38, -18], [0, -10], [38, -18]], 4, 'rgba(80,40,10,.55)');
    blob(c, round(0, -96, 9, 9, r), '#8a5a34', { line: 4.5 });
    const at = ([[[0, -44]], [[-12, -44], [12, -44]], [[0, -58], [-13, -36], [13, -36]], [[-12, -56], [12, -56], [-12, -34], [12, -34]]] as Pt[][])[holes - 1]!;
    for (const [x, y] of at) blob(c, round(x, y, 7, 8, r), INK, { line: 1, shade: 0 });
  },
  /** i: 0 = running, 1 = off. */
  tap: (c, i, r) => {
    line(c, [[0, 0], [0, -74]], 21);
    line(c, [[0, 0], [0, -74]], 10, '#9fa8ad');
    line(c, [[0, -72], [32, -72], [34, -46]], 21);
    line(c, [[0, -72], [32, -72], [34, -46]], 10, '#9fa8ad');
    c.save();
    c.translate(0, -88);
    c.rotate(i ? Math.PI / 2 : 0);
    for (const s of [-1, 1]) blob(c, round(s * 17, 0, 13, 8, r), i ? '#5f9e5a' : '#d8432f', { line: 4.5, dx: -2, dy: -2 });
    c.restore();
    blob(c, round(0, -88, 8, 8, r), '#f2c230', { line: 4 });
    if (i) return;
    for (const k of [0, 1, 2]) blob(c, round(34, -30 + k * 12, 5 - k, 8 - k, r), '#bfe6f5', { line: 3, shade: 0 });
    blob(c, round(34, 4, 26, 9, r, 0.05), '#9fd3e6', { line: 4, shade: 0.05 });
  },
  /** i = the letter, as a character code. Lower case means it is right and the block knows it. */
  letter: (c, i, r) => {
    const colors = ['#d8694a', '#5b8fb0', '#e3a72f', '#6f9a63'];
    gouache(c, poly(c, [[-40, -74], [-26, -92], [54, -92], [40, -74]]), '#f7e9c8', { line: 5, shade: 0 });
    gouache(c, poly(c, [[40, -74], [54, -92], [54, -16], [40, 0]]), '#b98a4e', { line: 5, shade: 0 });
    gouache(c, box(c, -40, -74, 80, 74, 6), colors[i % 4]!, { line: 6, dx: -7, dy: -7 });
    gouache(c, box(c, -30, -64, 60, 54, 4), '#fbf3dc', { line: 3, shade: 0 });
    c.font = '50px Ranchers, sans-serif';
    c.textAlign = 'center';
    c.fillStyle = INK;
    c.fillText(String.fromCharCode(i), 0, -20);
    void r;
  },
  /** i: 0 = up, 1 = down and glowing. */
  treadle: (c, i, r) => {
    if (i) glow(c, 0, -8, 96, '140,220,150');
    blob(c, round(0, -2, 62, 32, r, 0.01), '#3b3340', { line: 6 });
    const y = i ? -5 : -15;
    gouache(c, () => blobPath(c, round(0, y, 54, 26, pen(2), 0.01)), i ? '#7fc48a' : '#c8412f', { line: 6, dx: -5, dy: -4 });
    for (const x of [-26, 0, 26]) line(c, [[x, y - 14], [x, y + 14]], 4, 'rgba(29,20,16,.45)');
  },
  /** i = how many have popped in it. */
  pan: (c, i, r) => {
    line(c, [[70, -18], [150, -34]], 24);
    line(c, [[70, -18], [150, -34]], 12, '#8a5a34');
    blob(c, round(0, -10, 96, 44, r, 0.01), '#2c2430', { line: 7 });
    blob(c, round(0, -18, 94, 42, r, 0.01), '#5b5361', { line: 6, dx: -5, dy: -5 });
    blob(c, round(0, -14, 76, 31, r, 0.01), '#3b3340', { line: 4, shade: 0.1 });
    for (let k = 0; k < i * 5; k++) {
      const a = k * 2.4;
      const q = 12 + ((k * 17) % 46);
      const [x, y] = [Math.cos(a) * q, -20 + Math.sin(a) * q * 0.4 - (k % 3) * 5];
      blob(c, [[x - 11, y], [x - 5, y - 11], [x + 6, y - 9], [x + 12, y + 1], [x + 2, y + 8], [x - 8, y + 7]], k % 4 ? '#fff6dd' : '#ffe08a', { line: 3.5, shade: 0.06, dx: -2, dy: -2 });
    }
  },
  /** Where a way has been sewn up, by somebody who did not want it noticed. */
  patch: (c) => {
    line(c, [[-52, -4], [-20, -9], [18, -5], [54, -10]], 3, 'rgba(29,20,16,.35)');
    for (let k = 0; k < 8; k++) line(c, [[-46 + k * 13, -14], [-41 + k * 13, 2]], 3.5, 'rgba(244,231,197,.5)');
  },

  // ---------------------------------------------------------------- curios
  /** A felt block, every edge exactly as long as every other. */
  cube: (c) => {
    gouache(c, poly(c, [[-38, -58], [0, -76], [38, -58], [0, -40]]), '#8fb96a', { line: 5, shade: 0 });
    gouache(c, poly(c, [[-38, -58], [0, -40], [0, 4], [-38, -14]]), '#c2853f', { line: 5, shade: 0 });
    gouache(c, poly(c, [[38, -58], [0, -40], [0, 4], [38, -14]]), '#9a6433', { line: 5, shade: 0 });
    c.setLineDash([6, 6]);
    line(c, [[-29, -58], [0, -71], [29, -58], [0, -46], [-29, -58]], 3, '#f4e7c5');
    line(c, [[-31, -48], [-6, -36], [-6, -7], [-31, -19], [-31, -48]], 3, '#f4e7c5');
    line(c, [[31, -48], [6, -36], [6, -7], [31, -19], [31, -48]], 3, '#f4e7c5');
    c.setLineDash([]);
  },
  /** A brass button with a slice gone, a row of pinheads, and four bits of fluff behind. */
  beads: (c, _i, r) => {
    c.beginPath();
    c.moveTo(-34, -32);
    c.arc(-34, -32, 32, 0.45, Math.PI * 2 - 0.45);
    c.closePath();
    c.fillStyle = '#c99a3a';
    c.fill();
    c.lineWidth = 6;
    c.lineJoin = 'round';
    c.strokeStyle = INK;
    c.stroke();
    c.beginPath();
    c.arc(-34, -32, 22, 0.75, Math.PI * 2 - 0.75);
    c.lineWidth = 3;
    c.stroke();
    for (const [x, y] of [[-46, -40], [-36, -44], [-46, -26], [-36, -22]] as const) blob(c, round(x, y, 3.2, 3.2, r), INK, { line: 0, shade: 0 });
    for (const x of [14, 40, 66, 92]) {
      line(c, [[x, -28], [x, -14]], 4);
      blob(c, round(x, -32, 7, 7, r), '#dfe6e4', { line: 4, shade: 0 });
    }
    for (const [k, f] of ['#a89a90', '#c2b3a0', '#8f8a94', '#b5a58c'].entries()) {
      blob(c, round(-84 + k * 24, 4 + (k % 2) * 4, 11, 8, r, 0.2), f, { line: 3.5, dx: -2, dy: -2 });
    }
  },
  pipe: (c, _i, r) => {
    gouache(c, box(c, -32, -82, 64, 84, 4), '#5d9a57', { line: 6, dx: -12, dy: 0 });
    gouache(c, box(c, -42, -106, 84, 32, 8), '#6dac64', { line: 6, dx: -12, dy: -2 });
    blob(c, round(0, -104, 34, 9, r, 0.01), '#1d2a1c', { line: 4, shade: 0 });
    line(c, [[-26, -96], [-26, -84]], 7, 'rgba(255,255,255,.5)');
    line(c, [[-18, -66], [-18, -12]], 7, 'rgba(255,255,255,.35)');
    gouache(c, () => blobPath(c, [[30, -118], [44, -136], [66, -132], [72, -112], [90, -106], [70, -100], [34, -104]]), '#d8432f', { line: 5, dx: -4, dy: -4 });
  },
  sponge: (c, _i, r) => {
    gouache(c, box(c, -40, -18, 80, 18, 5), '#8d8794', { line: 5, dx: -5, dy: -4 });
    gouache(c, poly(c, [[-28, -20], [30, -20], [30, -48], [-28, -40]]), '#e8b84a', { line: 5, shade: 0.14 });
    for (const [x, y] of [[-18, -30], [-4, -34], [8, -28], [20, -38], [0, -25]] as const) blob(c, round(x, y, 3, 2.6, r), '#b98a2e', { line: 0, shade: 0 });
    gouache(c, () => blobPath(c, [[-30, -40], [30, -50], [34, -42], [-28, -33]]), '#f7eeda', { line: 4, shade: 0 });
    blob(c, round(12, -54, 7, 7, r), '#d8432f', { line: 4, dx: -2, dy: -2 });
    c.beginPath();
    c.moveTo(-46, -18);
    c.bezierCurveTo(-50, -110, 50, -110, 46, -18);
    c.closePath();
    c.fillStyle = 'rgba(200,230,240,.3)';
    c.fill();
    c.lineWidth = 5;
    c.strokeStyle = INK;
    c.stroke();
    blob(c, round(0, -92, 8, 8, r), '#cfd5d8', { line: 4.5 });
    line(c, [[-28, -62], [-22, -76]], 5, 'rgba(255,255,255,.85)');
  },
  stick: (c, _i, r) => {
    for (const s of [-1, 1]) {
      glow(c, s * 58, -26, 44);
      blob(c, [[s * 58, -48], [s * 58 + 11, -22], [s * 58, -4], [s * 58 - 11, -22]], '#f08a2c', { line: 4.5, shade: 0 });
      blob(c, round(s * 58, -14, 4.5, 8, r), '#fff0b0', { line: 0, shade: 0 });
    }
    gouache(c, poly(c, [[-34, -8], [0, -30], [36, -10], [2, 10]]), '#fbf3e0', { line: 4.5, shade: 0.08 });
    line(c, [[0, 2], [2, -56]], 9);
    line(c, [[0, 2], [2, -56]], 4, '#d9a560');
    line(c, [[-12, -14], [14, -12]], 9);
    line(c, [[-12, -14], [14, -12]], 4, '#d9a560');
  },
  gap: (c) => {
    // Tidy rows with one column missing.
    const [w, x0] = [15, -54];
    const rows = ['#d8694a#5b8fb0#5b8fb0#e3a72f#e3a72f#6f9a63', '#d8694a#d8694a#5b8fb0#e3a72f#8a6bb0#6f9a63', '#e3a72f#d8694a#5b8fb0#8a6bb0#8a6bb0#6f9a63', '#e3a72f#e3a72f#e3a72f#8a6bb0#6f9a63#6f9a63'];
    gouache(c, box(c, x0 - 8, -104, w * 7 + 16, 106, 4), '#3b2a34', { line: 6, shade: 0 });
    rows.forEach((row, j) => row.match(/#\w{6}/g)!.forEach((f, k) => {
      c.fillStyle = f;
      c.fillRect(x0 + k * w, -64 + j * w, w, w);
      c.lineWidth = 2.5;
      c.strokeStyle = INK;
      c.strokeRect(x0 + k * w, -64 + j * w, w, w);
    }));
  },
  carton: (c, i, r) => {
    gouache(c, poly(c, [[-52, -58], [-34, -78], [58, -78], [48, -58]]), '#d9b07a', { line: 5, shade: 0 });
    gouache(c, box(c, -52, -58, 100, 60, 3), '#c4935a', { line: 6, dx: -8, dy: -6 });
    gouache(c, poly(c, [[48, -58], [58, -78], [62, -14], [48, 2]]), '#a3743f', { line: 5, shade: 0 });
    gouache(c, box(c, -22, -44, 42, 15, 3), INK, { line: 3, shade: 0 });
    if (i % 8 !== 7) for (const x of [-9, 9]) blob(c, round(x, -37, 4.5, 4, r), '#fffdf4', { line: 0, shade: 0 });
    line(c, [[-2, -68], [6, -68]], 12, 'rgba(255,240,205,.6)');
  },
  hat: (c, _i, r) => {
    blob(c, round(0, -8, 66, 20, r, 0.01), '#3b3340', { line: 6, dx: -6, dy: -5 });
    gouache(c, () => blobPath(c, [[-40, -12], [-46, -92], [46, -92], [40, -12], [0, -2]]), '#3b3340', { line: 6, shade: 0.24, dx: -9, dy: -4 });
    line(c, [[-41, -26], [0, -16], [41, -26]], 15, '#c8412f');
    blob(c, round(0, -92, 46, 14, r, 0.01), '#14101a', { line: 6, shade: 0 });
    // Something at home.
    for (const x of [-8, 10]) blob(c, round(x, -91, 4.5, 4, r), '#fffdf4', { line: 0, shade: 0 });
  },
  ember: (c, i, r) => {
    glow(c, 0, -26, 92 + (i % 2) * 6);
    blob(c, round(0, -2, 48, 17, r, 0.06), '#6b6470', { line: 5 });
    for (let k = 0; k < 7; k++) blob(c, round(Math.cos(k * 0.9) * 42, Math.sin(k * 0.9) * 13 - 2, 9, 7, r), '#8d8794', { line: 4 });
    const f = Math.sin(i * 1.6) * 4;
    blob(c, [[0, -48 + f], [17, -22], [10, -4], [-10, -4], [-17, -22]], '#f08a2c', { line: 4.5, shade: 0 });
    blob(c, [[0, -32 + f], [7, -16], [0, -6], [-7, -16]], '#fff0b0', { line: 0, shade: 0 });
    // The needle, bent the way old ones go.
    line(c, [[-4, -6], [6, -44], [0, -84]], 9);
    line(c, [[-4, -6], [6, -44], [0, -84]], 3.5, '#dfe6e4');
    c.beginPath();
    c.ellipse(-1, -92, 5, 10, 0.1, 0, Math.PI * 2);
    c.lineWidth = 5;
    c.strokeStyle = INK;
    c.stroke();
  },
  rows: (c, i, r) => {
    const s = [0, 4, 8, 4][i % 4]! - 4;
    gouache(c, box(c, -60, -112, 120, 114, 8), '#26232e', { line: 6, shade: 0 });
    for (let j = 0; j < 4; j++) {
      line(c, [[-52, -96 + j * 17], [52, -96 + j * 17]], 2.5, '#6b6470');
      for (let k = 0; k < 5; k++) {
        const [x, y] = [-38 + k * 18 + s, -96 + j * 17];
        blob(c, round(x, y, 6.5, 5, r), ['#7fc48a', '#f2c230', '#e86f9c', '#5b9fc4'][j]!, { line: 2.5, shade: 0 });
        for (const q of [-4, 4]) line(c, [[x + q, y + 4], [x + q * 1.4, y + 8]], 2.5);
      }
    }
    blob(c, [[-9, -8], [0, -20], [9, -8]], '#f4e7c5', { line: 3.5, shade: 0 });
  },
  pea: (c, _i, r) => {
    gouache(c, box(c, -66, -50, 132, 52, 6), '#2c2430', { line: 6, shade: 0 });
    c.setLineDash([7, 7]);
    line(c, [[0, -44], [0, -4]], 4, '#f4e7c5');
    c.setLineDash([]);
    for (const [x, y] of [[-52, -38], [52, -26]] as const) {
      line(c, [[x, y], [x, y + 20]], 9);
      line(c, [[x, y], [x, y + 20]], 5, '#d9a560');
      blob(c, round(x, y - 2, 4.5, 5, r), '#d8432f', { line: 2.5, shade: 0 });
    }
    gouache(c, box(c, 18, -30, 11, 11, 1), '#7fae5a', { line: 3, shade: 0 });
  },
  bench: (c, _i, r) => {
    for (const x of [-44, 44]) {
      line(c, [[x, 0], [x, -34]], 9);
      hose(c, [x, -34], [x * 1.08, -84], x > 0 ? 8 : -8, 9);
      blob(c, round(x * 1.08, -88, 7, 7, r), '#5b6472', { line: 4 });
    }
    for (const x of [-26, -9, 9, 26]) line(c, [[x, -38], [x, -70]], 5);
    line(c, [[-46, -70], [0, -86], [46, -70]], 8);
    gouache(c, box(c, -54, -40, 108, 13, 6), '#8d98a4', { line: 5, dx: -3, dy: -4 });
    gouache(c, poly(c, [[-14, -74], [12, -76], [14, -50], [-12, -48]]), '#f4e7c5', { line: 3.5, shade: 0 });
    for (const y of [-68, -62, -56]) line(c, [[-8, y], [8, y - 1]], 2);
  },
  hairpin: (c, _i, r) => {
    line(c, [[-46, -6], [26, -34], [48, -40], [52, -24]], 17);
    line(c, [[-46, -6], [26, -34], [48, -40], [52, -24]], 9, '#e8762c');
    line(c, [[-46, -6], [-58, -14]], 16);
    line(c, [[-46, -6], [-58, -14]], 8, '#e8762c');
    for (const x of [-16, 16]) {
      c.beginPath();
      c.ellipse(x, 2, 14, 11, 0, 0, Math.PI * 2);
      c.fillStyle = 'rgba(220,240,240,.7)';
      c.fill();
      c.lineWidth = 6;
      c.strokeStyle = INK;
      c.stroke();
    }
    line(c, [[-3, 0], [3, 0]], 6);
    void r;
  },
  // ---------------------------------------------------------------- the musical box and the windowsill
  /** A tooth of the comb. i = which one, times two, plus one while it sings. */
  tine: (c, i, r) => {
    const lit = i % 2 === 1;
    const n = Math.floor(i / 2);
    const h = 74 + n * 17;
    if (lit) glow(c, 0, -h * 0.6, 96);
    gouache(c, box(c, -34, -16, 68, 24, 6), '#7a4226', { line: 5, dx: -4, dy: -4 });
    const lean = lit ? 6 : 0;
    gouache(c, poly(c, [[-17, -12], [17, -12], [13 + lean, -h], [-13 + lean, -h]]), lit ? '#fff0b8' : ['#d8694a', '#e3a72f', '#7fae5a', '#5b8fb0'][n % 4]!, { line: 5.5, dx: -5, dy: -4 });
    for (let k = 0; k <= n; k++) blob(c, round((k - n / 2) * 13, -3, 4.5, 4.5, r), '#fbf0d0', { line: 2.5, shade: 0 });
    if (lit) for (const s of [-1, 1]) line(c, [[s * 24 + lean, -h + 4], [s * 34 + lean, -h - 8]], 5, '#fff3cf');
  },
  /** A scrap of chalked paper on the floor. i = which way it points in sixteenths, +16 when trodden, +32 for the first. */
  arrow: (c, i, r) => {
    const done = Math.floor(i / 16) % 2 === 1;
    const first = i >= 32;
    blob(c, round(0, 0, 40, 28, r, 0.04), done ? '#f2c230' : '#e9dcc0', { line: 4.5, dx: -4, dy: -3 });
    c.save();
    c.scale(1, 0.7);
    c.rotate((i % 16) * Math.PI / 8);
    line(c, [[-18, 0], [18, 0]], 7, '#5b3a6a');
    line(c, [[6, -12], [19, 0], [6, 12]], 7, '#5b3a6a');
    c.restore();
    if (first) star(c, -28, -16, 13, '#d8432f');
  },
  /** i = 1 when somebody is looking out of it. */
  pot: (c, i, r) => {
    if (i) {
      for (const [x, a] of [[-14, -0.35], [0, 0], [14, 0.35]] as const) hose(c, [x, -62], [x + a * 50, -112 + Math.abs(a) * 30], a * 10, 8, '#6fa35a');
      gouache(c, () => blobPath(c, round(0, -74, 34, 31, pen(3), 0.015)), '#d58a5a', { line: 5.5, dx: -5, dy: -5 });
      pieEye(c, -11, -80, 7, 10, 'angry', [0, 0.2], -0.35);
      pieEye(c, 11, -80, 7, 10, 'angry', [0, 0.2], 0.35);
      line(c, [[-10, -60], [0, -64], [10, -60]], 4.5);
    }
    gouache(c, poly(c, [[-44, -58], [44, -58], [32, 4], [-32, 4]]), '#c2623d', { line: 6, dx: -7, dy: -5 });
    gouache(c, box(c, -50, -70, 100, 20, 6), '#d8794f', { line: 5.5, dx: -4, dy: -4 });
    if (!i) blob(c, round(0, -70, 42, 8, r), '#4a2c20', { line: 4, shade: 0 });
  },
  /** A button on a steel spring. Each drawing changes the pitch of the coil. */
  boinger: (c, i, r) => {
    const h = [26, 70, 62, 47, 31, 19, 17, 22, 28, 30, 28][i] ?? 26;
    if (!detail(c, 'plinth', -51, -23, 102, 42)) blob(c, round(0, 0, 46, 20, r, 0.01), '#5b3a24', { line: 5.5 });
    const steel = sheen(c, -34, 0, 68, 9, ['#242639', '#fcf7da', '#77899a', '#b7d9db', '#fff8d9', '#364256']);
    for (let k = 0; k < 4; k++) {
      c.beginPath();
      c.ellipse(0, -4 - (k / 4) * h, 30, 11, -0.09, 0, Math.PI * 2);
      c.lineWidth = 11;
      c.strokeStyle = INK;
      c.stroke();
      c.lineWidth = 5;
      c.strokeStyle = steel;
      c.stroke();
    }
    if (detail(c, 'plunger', -48, -h - 28, 96, 44)) return;
    blob(c, round(0, -h - 6, 42, 18, r, 0.01), '#d8432f', { line: 6, dx: -4, dy: -4 });
    for (const [x, y] of [[-9, -3], [9, -3], [-9, 3], [9, 3]] as const) blob(c, round(x, y - h - 6, 3.4, 2.4, r), INK, { line: 0, shade: 0 });
  },

  // ---------------------------------------------------------------- curios
  desk: (c) => {
    gouache(c, box(c, -62, -46, 124, 46, 5), '#a9764a', { line: 6, dx: -6, dy: -5 });
    line(c, [[-20, -46], [-20, 0]], 4);
    blob(c, round(-40, -24, 4, 4, pen(1)), '#e8bd4a', { line: 3, shade: 0 });
    gouache(c, poly(c, [[-14, -62], [30, -66], [34, -48], [-10, -44]]), '#fbf3dc', { line: 4, shade: 0 });
    for (const y of [-60, -55]) line(c, [[-4, y], [20, y - 2]], 2.4);
    for (const [x, color] of [[44, '#d8432f'], [-44, '#5f9a52']] as const) {
      line(c, [[x, -48], [x, -70]], 12, '#5b3a24');
      gouache(c, box(c, x - 13, -56, 26, 11, 3), color, { line: 4, shade: 0 });
      blob(c, round(x, -74, 9, 9, pen(2)), '#5b3a24', { line: 4 });
    }
    // The queue.
    for (const [k, x] of [-96, 84, 104].entries()) {
      line(c, [[x, 6], [x, -26 - k * 4]], 15);
      line(c, [[x, 6], [x, -26 - k * 4]], 8, '#e2bd86');
      blob(c, round(x, -32 - k * 4, 9, 9, pen(k)), '#e2bd86', { line: 4 });
    }
  },
  goose: (c, _i, r) => {
    for (const [x, y] of [[62, 4], [84, -4], [98, 6]] as const) blob(c, round(x, y, 8, 5, r), 'rgba(110,170,190,.6)', { line: 0, shade: 0 });
    blob(c, round(-34, 2, 22, 7, r), '#d8794f', { line: 4 });
    line(c, [[26, 2], [46, 2], [46, 8]], 6, '#c9ccd0');
    blob(c, round(20, 2, 8, 6, r), '#c9ccd0', { line: 3.5, shade: 0 });
    // Flat planks for wings: it is a decoy, and looks it.
    gouache(c, () => blobPath(c, [[-62, -34], [-40, -8], [20, -6], [46, -26], [40, -50], [-10, -56]]), '#e9dcc0', { line: 6, dx: -7, dy: -6 });
    line(c, [[-36, -36], [10, -28]], 4, 'rgba(90,60,40,.6)');
    line(c, [[-30, -24], [4, -18]], 4, 'rgba(90,60,40,.6)');
    line(c, [[36, -38], [42, -92]], 24);
    line(c, [[36, -38], [42, -92]], 14, '#4f6f5a');
    blob(c, round(46, -102, 19, 16, r), '#4f6f5a', { line: 5.5, dx: -3, dy: -3 });
    gouache(c, poly(c, [[60, -110], [90, -100], [60, -94]]), '#d9a13a', { line: 4.5, dx: -2, dy: -2 });
    blob(c, round(50, -105, 4, 5, r), INK, { line: 0, shade: 0 });
    gouache(c, () => blobPath(c, [[18, -114], [32, -136], [58, -134], [70, -112], [44, -118]]), '#d9b25a', { line: 5, dx: -3, dy: -3 });
  },
  toaster: (c, i) => {
    glow(c, 0, -76, 60, '255,96,60');
    gouache(c, box(c, -60, -70, 120, 72, 22), '#b9c4cc', { line: 6.5, dx: -8, dy: -7 });
    gouache(c, box(c, -44, -78, 88, 18, 8), '#3a1210', { line: 5, shade: 0 });
    // In the slot: two lights at the far end of something long.
    const x = [-10, 6, 14, -2][i % 4]!;
    for (const s of [-1, 1]) {
      star(c, x + s * 8, -69, 4.5, '#ffb03a', 4);
      line(c, [[x + s * 13, -73], [x + s * 18, -79]], 4, '#d8432f');
    }
    line(c, [[60, -50], [76, -50]], 9);
    blob(c, round(76, -46, 8, 10, pen(1)), '#2c2430', { line: 4 });
    for (const y of [-40, -30, -20]) line(c, [[-34, y], [30, y]], 3, 'rgba(29,20,16,.35)');
  },
  beans: (c, _i, r) => {
    blob(c, round(0, -20, 92, 34, r, 0.01), '#8d98a4', { line: 6, dx: -5, dy: -5 });
    blob(c, round(0, -26, 17, 9, r), '#d8432f', { line: 5 });
    ['#d8432f', '#3f7fc4', '#f2c230', '#e8762c', '#8562b8', '#fffaf0', '#8a5a34', '#5fb8c0', '#e88fb8', '#5f9a52'].forEach((color, k) => {
      const a = (k / 10) * Math.PI * 2 + 0.3;
      const [x, y] = [Math.cos(a) * 82, -20 + Math.sin(a) * 34];
      gouache(c, () => blobPath(c, [[x - 8, y + 6], [x - 10, y - 12], [x, y - 24], [x + 11, y - 13], [x + 7, y - 2], [x + 9, y + 7]]), color, { line: 4, dx: -2, dy: -3 });
    });
  },
  clump: (c, _i, r) => {
    for (const [x, y, a] of [[-52, -60, -2.6], [50, -76, -0.6], [-10, -112, -1.7], [58, -28, 0.1], [-46, -16, 2.7]] as const) {
      line(c, [[x, y], [x + Math.cos(a) * 26, y + Math.sin(a) * 26]], 7);
      blob(c, round(x + Math.cos(a) * 28, y + Math.sin(a) * 28, 8, 8, r), '#f2c230', { line: 3.5 });
    }
    gouache(c, () => blobPath(c, round(0, -56, 58, 55, pen(5), 0.05, 16)), '#a06a8a', { line: 6.5, dx: -9, dy: -9 });
    gouache(c, box(c, -42, -84, 30, 26, 4), '#d8432f', { line: 4.5, dx: -3, dy: -3 });
    for (const y of [-78, -71, -64]) line(c, [[-42, y], [-12, y]], 2.5);
    blob(c, [[8, -40], [12, -66], [34, -66], [40, -40]], '#c9ccd0', { line: 4.5, dx: -3, dy: -3 });
    for (const [x, y, color] of [[-18, -34, '#5fb8c0'], [18, -88, '#7fae5a']] as const) {
      gouache(c, poly(c, [[x - 26, y - 9], [x - 12, y], [x + 12, y], [x + 26, y - 9], [x + 24, y + 9], [x + 12, y + 2], [x - 12, y + 2], [x - 24, y + 9]]), color, { line: 3.5, shade: 0 });
      blob(c, round(x, y, 13, 10, r), color, { line: 4 });
    }
    blob(c, round(28, -20, 11, 11, r), '#2f9c95', { line: 4 });
  },
  queue: (c, i) => {
    gouache(c, box(c, -104, -10, 196, 16, 4), '#8a6f63', { line: 5.5, dx: 0, dy: -4 });
    for (let k = 0; k < 5; k++) {
      const front = k === 4;
      const x = -84 + k * 36 + (front ? 0 : [0, 2, 4, 2][i % 4]!);
      const back = i >= 4 && !front ? -1 : 1;
      line(c, [[x - 4, -10], [x, -22], [x + 5 * back, -10]], 4.5);
      gouache(c, box(c, x - 8, -44, 16, 24, 6), '#e2bd86', { line: 4, dx: -2, dy: -2 });
      blob(c, round(x, -51, 8.5, 8.5, pen(k)), '#e2bd86', { line: 4 });
      blob(c, round(x + 3 * back, -52, 1.8, 2.6, pen(k)), INK, { line: 0, shade: 0 });
      if (front) line(c, [[x - 20, -36], [x + 20, -36]], 5);
      if (k === 1) {
        line(c, [[x + 8, -36], [x + 8, -76]], 4);
        gouache(c, () => blobPath(c, [[x - 18, -70], [x + 8, -92], [x + 34, -70], [x + 8, -76]]), '#5b8fb0', { line: 4, dx: -2, dy: -2 });
      }
    }
  },
  orb: (c, i) => {
    c.rotate([0, 0.14, 0, -0.14][i % 4]! * (i < 8 ? 1 : 0));
    // Half of a walnut on top of the other half.
    gouache(c, () => blobPath(c, [[-38, -30], [-30, -62], [0, -74], [30, -62], [38, -30]]), '#c99058', { line: 6, dx: -5, dy: -5 });
    gouache(c, () => blobPath(c, [[-38, -30], [38, -30], [28, -4], [0, 2], [-28, -4]]), '#a56c3c', { line: 6, dx: -5, dy: -3 });
    for (const pts of [[[-22, -36], [-16, -54], [-4, -64]], [[8, -38], [14, -52], [8, -66]], [[-20, -22], [-10, -12], [-14, -4]], [[14, -24], [10, -12], [18, -8]]] as Pt[][]) line(c, pts, 3, 'rgba(60,30,16,.6)');
    gouache(c, box(c, -7, -40, 14, 20, 4), '#e8bd4a', { line: 4.5, dx: -2, dy: -2 });
  },
  dance: (c, i) => {
    gouache(c, () => blobPath(c, [[-80, 14], [-64, -46], [64, -46], [80, 14]]), '#6a4a78', { line: 6, dx: -5, dy: -4 });
    ([[-40, -16, Math.PI], [0, -34, -Math.PI / 2], [0, 2, Math.PI / 2], [40, -16, 0]] as const).forEach(([x, y, a], k) => {
      const lit = i % 4 === k;
      if (lit) glow(c, x, y, 34);
      c.save();
      c.translate(x, y);
      c.scale(1, 0.7);
      c.rotate(a);
      gouache(c, poly(c, [[-14, -6], [2, -6], [2, -15], [18, 0], [2, 15], [2, 6], [-14, 6]]), lit ? '#fff0b8' : ['#d8694a', '#5b8fb0', '#7fae5a', '#e3a72f'][k]!, { line: 4, shade: 0 });
      c.restore();
    });
  },
  cartridge: (c, _i, r) => {
    c.rotate(-0.12);
    gouache(c, box(c, -44, -84, 88, 84, 7), '#a7a49d', { line: 6.5, dx: -7, dy: -6 });
    for (const x of [-34, 34]) for (const y of [-70, -58, -46]) line(c, [[x - 5, y], [x + 5, y]], 4, 'rgba(29,20,16,.55)');
    gouache(c, box(c, -24, -76, 48, 44, 3), '#7fae9a', { line: 4.5, shade: 0 });
    star(c, 0, -55, 14, '#f2c230');
    gouache(c, box(c, -28, -14, 56, 14, 2), '#3b3340', { line: 4, shade: 0 });
    for (let x = -22; x < 26; x += 9) line(c, [[x, -10], [x, -3]], 3.5, '#e8bd4a');
    blob(c, round(58, 0, 11, 6, r), '#2f9c95', { line: 4 });
    blob(c, round(72, -7, 11, 6, r), '#d8432f', { line: 4 });
  },
  parsnips: (c, _i, r) => {
    gouache(c, box(c, -86, -30, 172, 34, 5), '#9a6a44', { line: 6, dx: -5, dy: -5 });
    blob(c, round(0, -30, 80, 12, r, 0.01), '#4a2c20', { line: 4.5, shade: 0 });
    for (let k = 0; k < 15; k++) {
      const [x, y] = [-64 + (k % 5) * 32, -38 + Math.floor(k / 5) * 7];
      for (const a of [-7, 0, 7]) line(c, [[x, y], [x + a, y - 18 + Math.abs(a)]], 4.5, '#5f9a52');
      blob(c, round(x, y, 5, 4, r), '#f4e7c5', { line: 2.5, shade: 0 });
    }
    gouache(c, box(c, 66, -66, 34, 30, 6), '#5b8fb0', { line: 5, dx: -3, dy: -3 });
    line(c, [[66, -46], [46, -66]], 9);
    line(c, [[66, -46], [46, -66]], 4, '#5b8fb0');
    hose(c, [70, -66], [96, -66], -16, 5);
  },
  berry: (c, i, r) => {
    const y = -58 - [0, 5, 9, 5][i % 4]!;
    c.fillStyle = 'rgba(42,16,24,.25)';
    c.beginPath();
    c.ellipse(0, 0, 26, 9, 0, 0, Math.PI * 2);
    c.fill();
    for (const s of [-1, 1]) {
      c.save();
      c.translate(s * 22, y - 6);
      c.rotate(s * [0.5, 0.1, -0.3, 0.1][i % 4]!);
      gouache(c, () => blobPath(c, [[0, 0], [s * 24, -30], [s * 52, -22], [s * 44, -6], [s * 34, 2], [s * 14, 8]]), '#fffaf0', { line: 4.5, dx: -2, dy: -3 });
      c.restore();
    }
    gouache(c, () => blobPath(c, [[-27, y - 16], [0, y - 24], [27, y - 16], [20, y + 14], [0, y + 34], [-20, y + 14]]), '#d8432f', { line: 5.5, dx: -5, dy: -5 });
    for (const [a, b] of [[-11, -5], [9, -7], [0, 8], [-7, 18], [10, 10]] as const) line(c, [[a, y + b], [a, y + b + 4]], 3, '#ffe7a0');
    for (const a of [-16, -5, 6, 17]) blob(c, [[a - 6, y - 18], [a, y - 32], [a + 7, y - 18], [a, y - 13]], '#5f9a52', { line: 3, shade: 0 });
    void r;
  },
  sparrow: (c, i, r) => {
    // Two lengths of garden hose, striped, held up with string.
    for (const [y0, y1] of [[-150, -108], [-40, 2]] as const) {
      line(c, [[62, y0], [62, y1]], 32, INK);
      line(c, [[62, y0], [62, y1]], 21, '#5f9a52');
      for (let y = y0 + 8; y < y1; y += 14) line(c, [[53, y], [71, y - 4]], 4, '#a9cf8a');
    }
    const y = -72 + [0, -9, -4, 7][i % 4]!;
    c.save();
    c.translate(-24, y);
    c.rotate([0.1, -0.3, -0.1, 0.35][i % 4]!);
    blob(c, [[-18, 2], [-46, -8], [-44, 6], [-20, 12]], '#6b4a34', { line: 4.5 });
    blob(c, round(0, 0, 25, 20, r), '#a9764a', { line: 5.5, dx: -4, dy: -4 });
    blob(c, round(5, 8, 15, 9, r), '#ead9bc', { line: 0, shade: 0 });
    gouache(c, poly(c, [[20, -7], [38, 0], [20, 6]]), '#e8a03a', { line: 4, shade: 0 });
    blob(c, round(11, -7, 3.6, 4.6, r), INK, { line: 0, shade: 0 });
    blob(c, i % 2 ? [[-14, 2], [-22, -22], [6, -2]] : [[-14, -2], [-20, 20], [6, 4]], '#6b4a34', { line: 4.5, dx: -2, dy: -2 });
    c.restore();
  },
  kerb: (c, i, r) => {
    gouache(c, poly(c, [[-70, 8], [-54, -70], [96, -70], [112, 8]]), '#6b6470', { line: 5.5, shade: 0 });
    for (const y of [-54, -38, -22, -6]) for (let x = -44; x < 90; x += 30) line(c, [[x, y], [x + 12, y]], 3, 'rgba(244,231,197,.6)');
    ['#d8694a', '#5b8fb0', '#e3a72f', '#7fae5a', '#b06a8a'].forEach((color, k) => {
      const x = -30 + ((k * 47 + i * (k % 2 ? 9 : 31)) % 112);
      gouache(c, box(c, x - 11, -68 + k * 15, 22, 10, 4), color, { line: 3.5, shade: 0 });
    });
    // It is thinking about it.
    blob(c, round(-84, -14, 22, 17, r), '#6fa35a', { line: 5.5, dx: -3, dy: -4 });
    for (const x of [-94, -76]) {
      blob(c, round(x, -32, 8, 8, r), '#6fa35a', { line: 4.5 });
      blob(c, round(x + 2, -32, 3, 4, r), INK, { line: 0, shade: 0 });
    }
    line(c, [[-94, -12], [-84, -9], [-74, -12]], 3.5);
    line(c, [[-70, -4], [-60, 4]], 7);
    for (const x of [-100, -66]) line(c, [[x, 0], [x + 8, 3]], 6);
  },
};
/** Curios with a little life in them: how many drawings, and ticks for each. */
export const LIVELY: Record<string, [number, number]> = { ember: [4, 6], rows: [4, 16], carton: [8, 14], candle: [4, 6], toaster: [4, 18], queue: [8, 9], orb: [16, 7], dance: [4, 24], berry: [4, 6], sparrow: [4, 9], kerb: [8, 12], rightsock: [8, 7], pair: [8, 7] };
