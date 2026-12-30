import { INK, blob, blobPath, gouache, grin, hose, line, pieEye, round, star, type Ctx, type Pt } from './ink.ts';

/** What stands about in each biome, what you ride on and what falls on you. Same rules as props.ts. */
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
const flat = { shade: 0 };
const say = (c: Ctx, text: string, x: number, y: number, size: number, fill = INK) => {
  c.font = `${size}px Ranchers, sans-serif`;
  c.textAlign = 'center';
  c.fillStyle = fill;
  c.fillText(text, x, y);
};
/** Seen from above, squashed by hand: the floor's own angle. */
const oval = (c: Ctx, y: number, rx: number, fill: string, w = 6) => {
  c.beginPath();
  c.ellipse(0, y, rx, rx * 0.72, 0, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
  c.lineWidth = w;
  c.strokeStyle = INK;
  if (w) c.stroke();
};

/** How wide each is drawn, if it is not the usual 62. */
export const WIDTH: Record<string, number> = { pin: 34, nail: 34, bigpeg: 40, bead: 52, stack: 54, chime: 56, mushroom: 50, tree: 58, house: 62, tower: 62, post: 62, book: 70, saucepan: 70, wool: 66, trunkcase: 74, chimney: 70, bottle: 48, spring: 48, candle: 40 };
/** How many sorts of it there are. */
export const SORTS: Record<string, number> = { spool: 2, house: 4, book: 3, bead: 4, reel: 4, linen: 3, jamjar: 3, wool: 3, tree: 2, bigpeg: 3, stack: 3, mushroom: 2, fir: 2 };

export const SCENES: Record<string, Draw> = {
  // ---------------------------------------------------------------- the drawer
  stack: (c, i, r) => {
    const cols = [['#d8694a', '#e9d8b0', '#5b8fb0', '#e3a72f'], ['#6f9a63', '#f4e7c5', '#a23b46', '#5b8fb0'], ['#8562b8', '#e3a72f', '#e9d8b0', '#2f9c95']][i % 3]!;
    cols.forEach((col, k) => {
      const [x, y] = [[0, 7, -6, 4][k]!, -10 - k * 24];
      blob(c, round(x, y, 54, 26, r, 0.01), '#5b3a24', { line: 5, ...flat });
      blob(c, round(x, y - 9, 53, 25, r, 0.01), col, { line: 5, dx: -4, dy: -4 });
    });
    for (const [x, y] of [[-8, -99], [16, -99], [-8, -87], [16, -87]] as const) blob(c, round(x, y, 5, 4, r), INK, { line: 1, ...flat });
  },
  reel: (c, i, r) => {
    const col = ['#d8694a', '#3f7f8c', '#e3a72f', '#a23b6a'][i % 4]!;
    blob(c, round(0, -62, 62, 62, r, 0.01), '#d79c57', { line: 6, dx: -7, dy: -5 });
    blob(c, round(4, -62, 48, 48, r, 0.01), col, { line: 5, dx: -5, dy: -5 });
    for (const q of [38, 28]) {
      c.beginPath();
      c.ellipse(4, -62, q, q, 0, 0, Math.PI * 2);
      c.lineWidth = 3;
      c.strokeStyle = 'rgba(29,20,16,.45)';
      c.stroke();
    }
    blob(c, round(4, -62, 16, 16, r, 0.01), INK, { line: 2, ...flat });
    line(c, [[44, -36], [74, -14], [92, -20], [108, -6]], 20);
    line(c, [[44, -36], [74, -14], [92, -20], [108, -6]], 11, col);
  },
  pin: (c, _i, r) => {
    line(c, [[0, 0], [10, -140]], 15);
    line(c, [[0, 0], [10, -140]], 7, '#dfe6e4');
    blob(c, round(0, 0, 20, 7, r), 'rgba(29,20,16,.5)', { line: 0, ...flat });
    blob(c, round(11, -160, 32, 32, r, 0.01), '#d8432f', { line: 6, dx: -7, dy: -7 });
    blob(c, round(0, -172, 9, 7, r), 'rgba(255,255,255,.85)', { line: 0, ...flat });
  },
  bead: (c, i, r) => {
    const col = ['#5f8fd0', '#d8694a', '#e3b04a', '#6fae8a'][i % 4]!;
    blob(c, round(0, -46, 52, 48, r, 0.01), col, { line: 6, dx: -9, dy: -9 });
    blob(c, round(0, -88, 18, 7, r, 0.01), INK, { line: 2, ...flat });
    blob(c, round(-20, -64, 12, 8, r), 'rgba(255,255,255,.8)', { line: 0, ...flat });
  },

  // ---------------------------------------------------------------- the washing line
  linen: (c, i, r) => {
    const cols = [['#f4f0e2', '#6fa3c7', '#f0a59a', '#f4f0e2'], ['#8d7fc4', '#f4f0e2', '#f2d06a', '#f4f0e2'], ['#f4f0e2', '#6f9a63', '#f4f0e2', '#d8694a']][i % 3]!;
    cols.forEach((col, k) => gouache(c, () => blobPath(c, [[-60 + k * 3, -4 - k * 25], [-62 + k * 4, -26 - k * 25], [0, -32 - k * 25], [60 - k * 4, -26 - k * 25], [60 - k * 3, -4 - k * 25], [0, 2 - k * 25]]), col, { line: 5, dx: -6, dy: -4 }));
    for (const k of [0, 1, 2, 3]) line(c, [[20, -8 - k * 25], [56 - k * 3, -14 - k * 25]], 3, 'rgba(29,20,16,.4)');
    void r;
  },
  bigpeg: (c, i, r) => {
    const col = ['#e3bd68', '#d8694a', '#5b9fa8'][i % 3]!;
    for (const k of [-1, 1]) gouache(c, poly(c, [[k * 4, -170], [k * 30, -164], [k * 34, -80], [k * 22, 0], [k * 5, 0], [k * 5, -80]]), col, { line: 6, dx: -4, dy: -4 });
    line(c, [[-34, -104], [34, -104]], 17);
    line(c, [[-34, -104], [34, -104]], 8, '#c9ccd0');
    blob(c, round(0, -104, 13, 13, r), '#c9ccd0', { line: 5 });
  },
  /** A bar of soap, seen from on top of it. */
  soapraft: (c, _i, r) => {
    oval(c, 16, 104, 'rgba(255,255,255,.6)', 0);
    oval(c, 9, 98, '#c98aa0');
    oval(c, -4, 97, '#f0b4c4');
    c.beginPath();
    c.ellipse(0, -5, 74, 52, 0, 0, Math.PI * 2);
    c.lineWidth = 6;
    c.strokeStyle = 'rgba(180,90,120,.6)';
    c.stroke();
    say(c, 'FLOAT', 0, 8, 36, 'rgba(160,70,104,.75)');
    for (const [x, y, q] of [[-88, 22, 15], [-70, 44, 11], [92, 18, 13], [66, 48, 16], [10, 66, 12]] as const) blob(c, round(x, y, q, q * 0.9, r), 'rgba(255,255,255,.9)', { line: 3, ...flat });
  },
  /** An enamel basin with a towel in the bottom. */
  basin: (c, _i, r) => {
    oval(c, 16, 104, 'rgba(255,255,255,.55)', 0);
    oval(c, 8, 99, '#2f5f8a');
    oval(c, 0, 98, '#f4f7f8');
    oval(c, 2, 82, '#d8e4ea', 4);
    c.save();
    c.beginPath();
    c.ellipse(0, 2, 78, 56, 0, 0, Math.PI * 2);
    c.clip();
    for (let k = -4; k < 5; k++) line(c, [[k * 22, -70], [k * 22, 70]], 10, k % 2 ? '#f0a59a' : '#fbf6ea');
    c.restore();
    for (const x of [-98, 98]) line(c, [[x, -10], [x * 1.12, 0], [x, 12]], 9, '#2f5f8a');
    void r;
  },

  // ---------------------------------------------------------------- the pantry
  jamjar: (c, i, r) => {
    const col = ['#b02a48', '#e39a1c', '#5a3a78'][i % 3]!;
    gouache(c, () => blobPath(c, [[-50, -8], [-54, -80], [-38, -112], [38, -112], [54, -80], [50, -8], [0, 2]]), col, { line: 6, dx: -10, dy: -5 });
    gouache(c, box(c, -36, -76, 72, 42, 4), '#fbf3dc', { line: 4, ...flat });
    say(c, ['PLUM', 'MARM.', 'SLOE'][i % 3]!, 0, -46, 25);
    gouache(c, () => blobPath(c, [[-54, -110], [-46, -134], [46, -134], [54, -110], [30, -102], [0, -108], [-30, -102]]), '#f4f0e2', { line: 5, dx: -4, dy: -4 });
    for (let k = -2; k < 3; k++) for (const y of [-128, -116]) blob(c, round(k * 19 + (y < -120 ? 0 : 8), y, 4, 4, r), '#d8432f', { line: 0, ...flat });
    line(c, [[-46, -110], [46, -110]], 7, '#d8a24a');
  },
  cheese: (c, _i, r) => {
    gouache(c, poly(c, [[-68, 0], [-68, -56], [70, -30], [70, 0]]), '#f2c230', { line: 6, dx: -7, dy: -5 });
    gouache(c, poly(c, [[-68, -56], [-10, -92], [70, -30]]), '#fbdc72', { line: 6, ...flat });
    for (const [x, y, q] of [[-40, -28, 12], [-6, -20, 8], [26, -14, 7], [-14, -66, 9]] as const) blob(c, round(x, y, q, q * 0.8, r), '#c98f1c', { line: 4, ...flat });
  },
  saucepan: (c, _i, r) => {
    line(c, [[54, -62], [112, -78]], 22);
    line(c, [[54, -62], [112, -78]], 12, '#5b3a24');
    gouache(c, () => blobPath(c, [[-66, -84], [66, -84], [62, -14], [0, 2], [-62, -14]]), '#4f7a9c', { line: 6, dx: -10, dy: -6 });
    blob(c, round(0, -86, 68, 19, r, 0.01), '#6f9cc0', { line: 6, ...flat });
    blob(c, round(0, -92, 60, 14, r, 0.01), '#dfe6e4', { line: 5, ...flat });
    blob(c, round(0, -108, 11, 10, r), '#d8432f', { line: 5 });
    for (const x of [-22, 18]) line(c, [[x, -122], [x + 9, -140], [x - 3, -158]], 6, 'rgba(255,255,255,.6)');
  },

  // ---------------------------------------------------------------- the attic
  house: (c, i, r) => {
    const [wall, roof, door] = [['#f0dcb4', '#c8523e', '#3f7f8c'], ['#c4dce0', '#4f6a9c', '#d8694a'], ['#f2c9b0', '#5f8a55', '#8562b8'], ['#f7ecd0', '#8562b8', '#c8523e']][i % 4]!;
    gouache(c, poly(c, [[-56, 0], [-56, -84], [56, -84], [56, 0]]), wall!, { line: 5, dx: -8, dy: -3 });
    gouache(c, box(c, 22, -154, 20, 44, 2), '#a8603a', { line: 4.5, ...flat });
    gouache(c, poly(c, [[-70, -80], [-36, -140], [36, -140], [70, -80]]), roof!, { line: 5, dx: -7, dy: -5 });
    for (let y = -126; y < -84; y += 14) line(c, [[-46 - (y + 126) * 0.4, y], [46 + (y + 126) * 0.4, y]], 2.5, 'rgba(29,20,16,.35)');
    gouache(c, box(c, -14, -48, 28, 48, 10), door!, { line: 4.5, dx: -3, dy: -3 });
    blob(c, round(8, -22, 3, 3, r), '#f2c230', { line: 1.5, ...flat });
    for (const x of [-42, 24]) {
      gouache(c, box(c, x, -66, 20, 24, 3), '#ffe28a', { line: 4, ...flat });
      line(c, [[x + 10, -66], [x + 10, -42]], 2.5);
      line(c, [[x, -54], [x + 20, -54]], 2.5);
    }
  },
  tower: (c, _i, r) => {
    gouache(c, poly(c, [[-36, 0], [-32, -132], [32, -132], [36, 0]]), '#e9d0a4', { line: 4.5, dx: -7, dy: -3 });
    gouache(c, poly(c, [[-42, -128], [0, -196], [42, -128]]), '#4f6a9c', { line: 4.5, dx: -6, dy: -5 });
    blob(c, round(0, -100, 22, 22, r, 0.01), '#fffaf0', { line: 4.5, ...flat });
    line(c, [[0, -100], [0, -115]], 3.5);
    line(c, [[0, -100], [10, -94]], 3.5);
    gouache(c, box(c, -13, -44, 26, 44, 12), '#a23b46', { line: 4, dx: -3, dy: -3 });
    for (const x of [-22, 14]) gouache(c, box(c, x, -72, 9, 15, 3), '#ffe28a', { line: 3, ...flat });
  },
  tree: (c, i, r) => {
    line(c, [[0, 0], [0, -44]], 18);
    line(c, [[0, 0], [0, -44]], 9, '#8a5a34');
    if (i % 2) for (const [y, w] of [[-40, 54], [-78, 42], [-114, 29]] as const) gouache(c, poly(c, [[-w, y], [0, y - 56], [w, y]]), '#3f8a5a', { line: 5, dx: -5, dy: -5 });
    else {
      blob(c, round(0, -88, 55, 52, r, 0.05), '#5fa35a', { line: 5.5, dx: -8, dy: -8 });
      for (const [x, y] of [[-20, -96], [18, -76], [6, -114]] as const) blob(c, round(x, y, 7, 7, r), '#d8432f', { line: 3, ...flat });
    }
    blob(c, round(0, 0, 32, 10, r, 0.02), '#4f8f54', { line: 4.5, ...flat });
  },
  book: (c, i, r) => {
    const cols = [['#7a3a3a', '#3f5f7a', '#c49a3a'], ['#4f6f4a', '#a8603a', '#5a3f6a'], ['#2f6f7a', '#a23b46', '#5b5a64']][i % 3]!;
    cols.forEach((col, k) => {
      const [x, y] = [[0, 8, -7][k]!, -k * 34];
      gouache(c, box(c, -72 + x, y - 34, 144, 32, 5), col, { line: 5.5, dx: -6, dy: -4 });
      gouache(c, box(c, 40 + x, y - 29, 34, 22, 2), '#f4e7c5', { line: 3.5, ...flat });
      for (const q of [-54, -40]) line(c, [[q + x, y - 32], [q + x, y - 4]], 3.5, '#e3c07a');
    });
    void r;
  },
  trunkcase: (c, _i, r) => {
    gouache(c, box(c, -76, -74, 152, 74, 6), '#8a5a3a', { line: 6, dx: -9, dy: -5 });
    gouache(c, () => blobPath(c, [[-80, -72], [-72, -112], [72, -112], [80, -72], [0, -68]]), '#a06a44', { line: 6, dx: -7, dy: -5 });
    for (const x of [-46, 46]) {
      line(c, [[x, -112], [x, 0]], 13);
      line(c, [[x, -112], [x, 0]], 6, '#d9b252');
    }
    gouache(c, box(c, -13, -84, 26, 28, 4), '#d9b252', { line: 5, dx: -3, dy: -3 });
    blob(c, round(0, -70, 4, 5, r), INK, { line: 1, ...flat });
  },
  /** i: 0 to 3, wheels going round. */
  engine: (c, i, r) => {
    const puff = i % 4;
    for (const x of [-52, -14, 30, 62]) {
      blob(c, round(x, -14, 19, 19, r, 0.01), '#3b3340', { line: 5 });
      const a = (i / 4) * Math.PI * 2;
      line(c, [[x - Math.cos(a) * 12, -14 - Math.sin(a) * 12], [x + Math.cos(a) * 12, -14 + Math.sin(a) * 12]], 4, '#e3c07a');
    }
    gouache(c, box(c, -34, -80, 108, 56, 24), '#c8402f', { line: 6, dx: -8, dy: -8 });
    gouache(c, box(c, -78, -118, 56, 96, 6), '#2f7f8c', { line: 6, dx: -7, dy: -5 });
    gouache(c, box(c, -86, -130, 72, 16, 5), '#e3a72f', { line: 5, ...flat });
    gouache(c, box(c, -66, -104, 32, 30, 4), '#ffe28a', { line: 4.5, ...flat });
    gouache(c, poly(c, [[34, -78], [28, -116], [60, -116], [54, -78]]), '#3b3340', { line: 5, dx: -4, dy: -4 });
    blob(c, round(4, -84, 12, 13, r), '#e3c07a', { line: 5 });
    blob(c, round(74, -52, 23, 26, r, 0.01), '#f4e7c5', { line: 5, dx: -4, dy: -4 });
    pieEye(c, 68, -60, 7, 10, 'angry', [0.6, 0], -0.3);
    pieEye(c, 84, -60, 6, 9, 'angry', [0.6, 0], 0.3);
    grin(c, 76, -40, 16, 8, 4, false);
    line(c, [[58, -8], [98, -6]], 13, '#e3a72f');
    for (const [x, y, q] of [[44, -132 - puff * 6, 14 + puff * 2], [30, -156 - puff * 7, 11 + puff * 2]] as const) blob(c, round(x, y, q, q * 0.9, r), 'rgba(244,240,234,.9)', { line: 4, ...flat });
  },
  truck: (c, _i, r) => {
    for (const x of [-62, 62]) for (const y of [-46, 54]) blob(c, round(x, y, 20, 11, r), '#3b3340', { line: 5, ...flat });
    oval(c, 11, 97, '#7a4a24');
    oval(c, 0, 96, '#c98a4a');
    for (const y of [-34, -10, 14, 38]) line(c, [[-Math.sqrt(1 - (y / 70) ** 2) * 90, y], [Math.sqrt(1 - (y / 70) ** 2) * 90, y]], 4, 'rgba(80,40,16,.55)');
    c.beginPath();
    c.ellipse(0, 0, 88, 62, 0, 0, Math.PI * 2);
    c.lineWidth = 9;
    c.strokeStyle = '#d8432f';
    c.stroke();
  },

  // ---------------------------------------------------------------- the machine
  piston: (c, _i, r) => {
    gouache(c, box(c, -62, -34, 124, 36, 5), '#5b5a68', { line: 6, dx: -8, dy: -5 });
    line(c, [[0, -34], [0, -110]], 42);
    line(c, [[0, -34], [0, -110]], 30, '#c9ccd4');
    line(c, [[-6, -40], [-6, -106]], 6, '#ffffff');
    gouache(c, box(c, -52, -164, 104, 62, 8), '#e3a72f', { line: 6, dx: -8, dy: -6 });
    for (const x of [-30, 0, 30]) line(c, [[x - 12, -106], [x + 12, -160]], 11, '#3b3340');
    for (const x of [-46, 46]) blob(c, round(x, -18, 7, 7, r), '#dfe6e4', { line: 3.5 });
  },
  bobbin: (c, _i, r) => {
    blob(c, round(0, -6, 66, 25, r, 0.01), '#8a92a0', { line: 6 });
    gouache(c, box(c, -48, -132, 96, 124, 10), '#c8402f', { line: 6, dx: -10, dy: -4 });
    c.globalAlpha = 0.45;
    for (let y = -124; y < -14; y += 8) line(c, [[-46, y], [0, y + 8], [46, y]], 2.6);
    c.globalAlpha = 1;
    blob(c, round(0, -136, 66, 25, r, 0.01), '#c9ccd4', { line: 6, dx: -5, dy: -4 });
    for (let k = 0; k < 5; k++) blob(c, round(Math.cos(k * 1.257) * 40, -137 + Math.sin(k * 1.257) * 14, 9, 5, r), INK, { line: 1, ...flat });
    blob(c, round(0, -138, 13, 6, r), INK, { line: 1, ...flat });
  },
  oildrum: (c, _i, r) => {
    gouache(c, box(c, -50, -112, 100, 110, 10), '#3f6a6a', { line: 6, dx: -10, dy: -4 });
    for (const y of [-78, -38]) line(c, [[-52, y], [0, y + 9], [52, y]], 7);
    blob(c, round(0, -112, 52, 18, r, 0.01), '#5a8a88', { line: 6, dx: -3, dy: -3 });
    blob(c, round(20, -114, 9, 4, r), INK, { line: 1, ...flat });
    blob(c, [[0, -66], [12, -44], [0, -34], [-12, -44]], '#e3a72f', { line: 4, ...flat });
    blob(c, round(40, 2, 38, 13, r, 0.06), '#15161c', { line: 0, ...flat });
  },
  /** The foot of a press, on its way down. */
  stamp: (c, _i, r) => {
    line(c, [[0, -52], [0, -400]], 74);
    line(c, [[0, -52], [0, -400]], 58, '#c9ccd4');
    line(c, [[-14, -52], [-14, -400]], 9, '#ffffff');
    gouache(c, box(c, -100, -58, 200, 58, 8), '#6d7382', { line: 7, dx: -9, dy: -8 });
    for (let x = -84; x < 90; x += 34) line(c, [[x, -8], [x + 17, -36]], 13, '#f2c230');
    for (const x of [-84, 84]) blob(c, round(x, -46, 7, 7, r), '#dfe6e4', { line: 3.5 });
  },

  // ---------------------------------------------------------------- under the floor
  matchbox: (c, _i, r) => {
    gouache(c, poly(c, [[-70, -4], [-70, -44], [70, -44], [70, -4]]), '#d8a24a', { line: 6, dx: -8, dy: -4 });
    gouache(c, poly(c, [[-70, -44], [-52, -84], [88, -84], [70, -44]]), '#c8402f', { line: 6, ...flat });
    say(c, 'SPARKY', 8, -56, 27, '#f7e9c0');
    line(c, [[-60, -14], [60, -14]], 9, 'rgba(70,30,20,.6)');
    line(c, [[74, -20], [112, -30]], 13);
    line(c, [[74, -20], [112, -30]], 6, '#e9d0a4');
    blob(c, round(114, -31, 10, 8, r), '#d8432f', { line: 4 });
  },
  nail: (c, _i, r) => {
    line(c, [[0, 0], [-8, -150]], 24);
    line(c, [[0, 0], [-8, -150]], 13, '#9a9aa8');
    line(c, [[-4, -10], [-11, -140]], 4, '#dfe6e4');
    blob(c, round(-8, -156, 34, 14, r, 0.02), '#b0633a', { line: 6, dx: -4, dy: -4 });
    blob(c, round(2, -2, 24, 8, r), '#3a2a30', { line: 0, ...flat });
  },
  mushroom: (c, i, r) => {
    const col = i % 2 ? '#7fd0c0' : '#c8a0e8';
    for (const [x, y, k] of [[-22, 0, 0.7], [18, 4, 1]] as const) {
      line(c, [[x, y], [x + 4, y - 62 * k]], 22 * k);
      line(c, [[x, y], [x + 4, y - 62 * k]], 13 * k, '#e9e2d2');
      gouache(c, () => blobPath(c, [[x - 44 * k, y - 58 * k], [x - 26 * k, y - 100 * k], [x + 32 * k, y - 100 * k], [x + 52 * k, y - 58 * k], [x + 4, y - 48 * k]]), col, { line: 5, dx: -5, dy: -5 });
      for (const [a, b] of [[-14, -80], [18, -86], [28, -66]] as const) blob(c, round(x + a * k, y + b * k, 6 * k, 5 * k, r), '#fffbe6', { line: 0, ...flat });
    }
  },
  cocoon: (c, _i, r) => {
    line(c, [[0, -120], [6, -205]], 4, '#ece8f4');
    blob(c, [[0, -4], [-40, -36], [-36, -92], [0, -126], [36, -92], [40, -36]], '#e2dcea', { line: 6, dx: -8, dy: -6 });
    for (let k = 0; k < 6; k++) line(c, [[-38, -30 - k * 15], [0, -18 - k * 17], [38, -34 - k * 14]], 3.5, 'rgba(90,76,110,.5)');
    // Somebody is still in there, and is cross about it.
    pieEye(c, -9, -76, 7, 9, 'angry', [0, 0.3], -0.3);
    pieEye(c, 11, -76, 7, 9, 'angry', [0, 0.3], 0.3);
    void r;
  },
  wool: (c, i, r) => {
    const col = ['#b8697e', '#7a8fb8', '#c49a5a'][i % 3]!;
    blob(c, round(0, -56, 64, 58, r, 0.02), col, { line: 6, dx: -9, dy: -9 });
    for (const [a, b, q] of [[-10, -60, 44], [12, -52, 40], [0, -70, 30]] as const) {
      c.beginPath();
      c.ellipse(a, b, q, q * 0.5, a * 0.08, 0, Math.PI * 2);
      c.lineWidth = 4;
      c.strokeStyle = 'rgba(29,20,16,.4)';
      c.stroke();
    }
    line(c, [[50, -20], [78, 0], [60, 12], [104, 14]], 9);
    line(c, [[50, -20], [78, 0], [60, 12], [104, 14]], 4.5, col);
  },
  crumb: (c, _i, r) => {
    blob(c, [[-58, -2], [-60, -40], [-22, -78], [30, -68], [62, -34], [54, -2], [0, 6]], '#d8a868', { line: 6, dx: -9, dy: -8 });
    for (const [x, y] of [[-26, -40], [8, -52], [28, -24], [-8, -16]] as const) blob(c, round(x, y, 7, 5, r), '#8a5a2c', { line: 0, ...flat });
  },
  /** What holds the floor up. It goes on past where you can see. */
  post: (c, _i, r) => {
    gouache(c, box(c, -50, -206, 100, 206, 4), '#6a4f3e', { line: 5, dx: -9, dy: 0 });
    for (const x of [-28, -4, 22]) line(c, [[x, -200], [x + 6, -110], [x - 3, -6]], 3.5, 'rgba(29,16,16,.5)');
    blob(c, round(10, -120, 11, 15, r), '#3a2822', { line: 3.5, ...flat });
    gouache(c, box(c, -60, -16, 120, 20, 4), '#54402f', { line: 5, ...flat });
  },
  /** i: 0 = out, 1 to 4 = burning. */
  wick: (c, i, r) => {
    blob(c, round(0, -2, 44, 15, r, 0.02), '#8a7a6a', { line: 5 });
    gouache(c, () => blobPath(c, [[-26, -6], [-24, -66], [0, -74], [24, -66], [28, -6], [0, 2]]), '#f4e7c5', { line: 5.5, dx: -7, dy: -4 });
    blob(c, [[-24, -62], [-16, -40], [-9, -58], [2, -30], [10, -60], [24, -64], [0, -78]], '#fffaf0', { line: 3.5, ...flat });
    line(c, [[0, -74], [2, -90]], 6);
    if (!i) {
      line(c, [[4, -96], [12, -112], [2, -126]], 4, 'rgba(230,225,240,.5)');
      return;
    }
    const w = [0, 5, -4, 3][i % 4]!;
    blob(c, [[2, -82], [-17, -98], [-6 + w, -124], [4 + w, -150], [15 + w, -120], [20, -98]], '#e8602c', { line: 5, ...flat });
    blob(c, [[2, -86], [-8, -100], [2 + w, -128], [12, -100]], '#ffd95e', { line: 0, ...flat });
  },

  // ---------------------------------------------------------------- the music box
  chime: (c, _i, r) => {
    for (const x of [-44, 44]) line(c, [[x, 0], [x, -150]], 13, '#6e4a14');
    line(c, [[-56, -152], [56, -152]], 19);
    line(c, [[-56, -152], [56, -152]], 9, '#d9a95a');
    [-28, -9, 10, 29].forEach((x, k) => {
      const len = 104 - k * 17;
      line(c, [[x, -146], [x, -146 + len]], 16);
      line(c, [[x, -146], [x, -146 + len]], 8, '#e9eef2');
    });
    blob(c, round(0, 0, 58, 13, r, 0.01), '#a8762a', { line: 5 });
  },
  key: (c, _i, r) => {
    line(c, [[0, 0], [0, -92]], 27);
    line(c, [[0, 0], [0, -92]], 15, '#d9a95a');
    for (const k of [-1, 1]) {
      c.beginPath();
      c.ellipse(k * 33, -128, 31, 36, 0, 0, Math.PI * 2);
      c.lineWidth = 27;
      c.strokeStyle = INK;
      c.stroke();
      c.lineWidth = 15;
      c.strokeStyle = '#f2cc74';
      c.stroke();
    }
    blob(c, round(0, -98, 17, 15, r), '#d9a95a', { line: 5 });
    blob(c, round(0, 0, 40, 13, r, 0.01), '#7a4a1c', { line: 5 });
  },
  jewelbox: (c, _i, r) => {
    gouache(c, box(c, -60, -52, 120, 52, 8), '#a23b6a', { line: 6, dx: -8, dy: -5 });
    gouache(c, () => blobPath(c, [[-64, -54], [-58, -112], [58, -112], [64, -54], [0, -46]]), '#f0c4d0', { line: 6, dx: -5, dy: -5 });
    for (const [x, y, col] of [[-28, -64, '#7fd0c0'], [2, -70, '#f2cc74'], [30, -62, '#8fb0e0']] as const) blob(c, [[x, y - 16], [x + 14, y], [x, y + 13], [x - 14, y]], col, { line: 4, ...flat });
    star(c, 0, -24, 13, '#f2cc74');
    void r;
  },
  /** A bit of floor that is not always there. */
  petal: (c, _i, r) => {
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      blob(c, round(Math.cos(a) * 70, Math.sin(a) * 50, 34, 25, r, 0.01), '#f7d6de', { line: 5, ...flat });
    }
    oval(c, 0, 78, '#fbe6ea', 4);
    c.beginPath();
    c.ellipse(0, 0, 56, 40, 0, 0, Math.PI * 2);
    c.lineWidth = 6;
    c.strokeStyle = '#d9a95a';
    c.stroke();
    star(c, 0, 0, 26, '#f2cc74');
  },
  inlay: (c) => star(c, 0, 0, 34, '#fbe6b0'),

  // ---------------------------------------------------------------- the windowsill
  fir: (c, i, r) => {
    line(c, [[0, 0], [0, -30]], 20);
    line(c, [[0, 0], [0, -30]], 10, '#6a4a34');
    for (const [y, w] of [[-22, 62], [-68, 48], [-112, 33]] as const) {
      gouache(c, poly(c, [[-w, y], [0, y - 74], [w, y]]), '#2f6a5a', { line: 5.5, dx: -6, dy: -5 });
      blob(c, [[0, y - 74], [-w * 0.52, y - 34], [-w * 0.2, y - 42], [0, y - 28], [w * 0.24, y - 42], [w * 0.52, y - 34]], '#ffffff', { line: 3.5, ...flat });
    }
    if (i % 2) star(c, 0, -186, 16, '#f2c230');
    blob(c, round(0, 2, 40, 12, r, 0.03), '#ffffff', { line: 4, ...flat });
  },
  snowball: (c, _i, r) => {
    blob(c, round(0, -50, 62, 56, r, 0.02), '#f7fbfe', { line: 6, dx: -9, dy: -9 });
    line(c, [[-34, -34], [-6, -22], [24, -30]], 6, 'rgba(130,170,205,.6)');
    line(c, [[-20, -72], [4, -64]], 6, 'rgba(130,170,205,.5)');
  },
  chimney: (c, _i, r) => {
    gouache(c, box(c, -56, -110, 112, 110, 3), '#a8583e', { line: 6, dx: -9, dy: -4 });
    for (let k = 0; k < 5; k++) {
      line(c, [[-54, -88 + k * 22], [54, -88 + k * 22]], 3.5, 'rgba(60,20,16,.5)');
      for (const x of k % 2 ? [-28, 18] : [-6, 36]) line(c, [[x, -110 + k * 22], [x, -88 + k * 22]], 3.5, 'rgba(60,20,16,.5)');
    }
    for (const x of [-26, 24]) gouache(c, box(c, x - 15, -152, 30, 42, 4), '#c97a52', { line: 5, dx: -4, dy: -3 });
    blob(c, [[-64, -104], [-54, -122], [0, -116], [54, -124], [64, -104], [30, -96], [0, -104], [-34, -94]], '#ffffff', { line: 5, ...flat });
    void r;
  },
  frostpot: (c, _i, r) => {
    gouache(c, poly(c, [[-44, 0], [-56, -64], [56, -64], [44, 0]]), '#b8694a', { line: 6, dx: -8, dy: -4 });
    gouache(c, box(c, -63, -82, 126, 24, 6), '#cf7d58', { line: 6, dx: -5, dy: -4 });
    for (const [x, y] of [[-26, -128], [4, -150], [30, -122]] as const) {
      line(c, [[x * 0.4, -80], [x, y]], 8);
      blob(c, round(x, y, 12, 10, r), '#bfe0ee', { line: 4 });
    }
    blob(c, round(0, -84, 58, 14, r, 0.03), '#ffffff', { line: 5, ...flat });
  },
  icicle: (c) => {
    gouache(c, () => blobPath(c, [[-36, -190], [36, -190], [22, -100], [0, 0], [-22, -100]]), '#bfe6f5', { line: 6, dx: -7, dy: -3 });
    line(c, [[-14, -170], [-6, -70]], 8, '#ffffff');
  },

  /** What a ribbon is tied to. */
  bollard: (c, _i, r) => {
    line(c, [[0, 0], [0, -150]], 27);
    line(c, [[0, 0], [0, -150]], 15, '#d79c57');
    blob(c, round(0, 0, 32, 11, r, 0.01), '#8a5426', { line: 5 });
    blob(c, round(0, -160, 25, 22, r, 0.01), '#d8432f', { line: 6, dx: -5, dy: -5 });
    hose(c, [0, -128], [30, -104], 6, 7, '#d8432f');
  },
};
