import { disc, fill, ringOf, starAt } from '../brush.ts';
import { INK, line, type Ctx } from '../ink.ts';
import type { Rnd, Skin } from './look.ts';

/** What floors are made of. A floor in a place's chart asks for one of these by name. */
export const pickOf = <T>(r: Rnd, all: readonly T[]): T => all[Math.floor(r() * all.length)]!;
export const turned = (c: Ctx, x: number, y: number, a: number, draw: () => void) => {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  draw();
  c.restore();
};
export const specks = (c: Ctx, n: number, r: Rnd, many: number, size: number, color: string) => {
  for (let i = 0; i < many; i++) disc(c, r() * n, r() * n, size * (0.5 + r()), color);
};
export const fluff = (c: Ctx, n: number, r: Rnd, many: number, color: string, len = 15) => {
  for (let i = 0; i < many; i++) {
    const [x, y] = [r() * n, r() * n];
    line(c, [[x, y], [x + (r() - 0.5) * len * 2, y + (r() - 0.5) * len * 2]], 1.5, color);
  }
};

export const CLOTHS = ['#c9a878', '#a9604f', '#6f8f86', '#d6bd8a', '#8a6a7c', '#b98a4e'];
export const quilt = (colors: string[], tile = 128): Skin => ({
  tile,
  paint: (c, n, r) => {
    fill(c, pickOf(r, colors), 0, 0, n, n);
    c.fillStyle = c.strokeStyle = r() < 0.5 ? 'rgba(255,240,205,.28)' : 'rgba(60,25,30,.2)';
    const kind = Math.floor(r() * 4);
    if (kind === 0) for (let i = 0; i < 25; i++) disc(c, 14 + (i % 5) * 25, 14 + Math.floor(i / 5) * 25, 5.5, String(c.fillStyle));
    else if (kind === 1) {
      for (let i = 0; i < 4; i++) {
        c.fillRect(i * 32, 0, 16, n);
        c.fillRect(0, i * 32, n, 16);
      }
    } else if (kind === 2) {
      c.lineWidth = 7;
      for (let i = -5; i < 6; i++) {
        c.beginPath();
        c.moveTo(i * 26, 0);
        c.lineTo(i * 26 + n, n);
        c.stroke();
      }
    }
    c.setLineDash([11, 8]);
    c.lineWidth = 3;
    c.strokeStyle = 'rgba(255,244,214,.75)';
    c.strokeRect(7, 7, n - 14, n - 14);
    c.setLineDash([]);
  },
});
export const planks = (colors: string[], nail: string, tile = 180, seam = 'rgba(30,14,14,.55)'): Skin => ({
  tile,
  paint: (c, n, r, _ix, iy) => {
    for (let i = 0; i < 3; i++) {
      const y = (i * n) / 3;
      fill(c, colors[(i + iy * 3) % colors.length]!, 0, y, n, n / 3);
      line(c, [[0, y], [n, y]], 4, seam);
      c.globalAlpha = 0.25;
      for (let k = 0; k < 2; k++) line(c, [[0, y + 14 + r() * 24], [n / 2, y + 10 + r() * 34], [n, y + 14 + r() * 24]], 2.5, '#3a1c14');
      c.globalAlpha = 1;
      if (r() < 0.4) {
        const x = r() * n;
        line(c, [[x, y], [x, y + n / 3]], 4, seam);
        disc(c, x - 10, y + 12, 3.4, nail);
        disc(c, x + 10, y + n / 3 - 12, 3.4, nail);
      }
    }
  },
});
/** Woven checks: two colours and where they cross. */
export const checks = (light: string, mid: string, dark: string, tile = 120): Skin => ({
  tile,
  paint: (c, n) => {
    fill(c, light, 0, 0, n, n);
    fill(c, mid, 0, 0, n / 2, n);
    c.globalAlpha = 0.6;
    fill(c, mid, 0, 0, n, n / 2);
    c.globalAlpha = 1;
    fill(c, dark, 0, 0, n / 2, n / 2);
    c.globalAlpha = 0.16;
    for (let i = 0; i < n; i += 8) line(c, [[0, i], [n, i]], 1.4, '#3a1c24');
    c.globalAlpha = 1;
  },
});
const stripes = (a: string, b: string, thin: string, tile = 180): Skin => ({
  tile,
  paint: (c, n) => {
    fill(c, a, 0, 0, n, n);
    fill(c, b, 0, 0, n * 0.46, n);
    line(c, [[n * 0.6, 0], [n * 0.6, n]], 7, thin);
    line(c, [[n * 0.86, 0], [n * 0.86, n]], 7, thin);
  },
});
/** Plates bolted together. */
const plate = (a: string, b: string, more?: Skin['paint'], tile = 200): Skin => ({
  tile,
  paint: (c, n, r, ix, iy) => {
    fill(c, (ix + iy) % 2 ? a : b, 0, 0, n, n);
    c.lineWidth = 6;
    c.strokeStyle = 'rgba(20,14,24,.6)';
    c.strokeRect(0, 0, n, n);
    for (const [x, y] of [[16, 16], [n - 16, 16], [16, n - 16], [n - 16, n - 16]] as const) {
      disc(c, x, y, 7, 'rgba(20,14,24,.65)');
      disc(c, x - 1.5, y - 1.5, 4, '#c9c5d0');
    }
    more?.(c, n, r, ix, iy);
  },
});
const pile = (a: string, b: string, hair: string, tile = 150, many = 46): Skin => ({
  tile,
  paint: (c, n, r, ix, iy) => {
    fill(c, (ix + iy) % 2 ? a : b, 0, 0, n, n);
    c.save();
    c.lineWidth = 1.2;
    for (let i = 2; i < n; i += 7) {
      c.beginPath();
      c.moveTo(0, i);
      c.lineTo(n, i);
      c.strokeStyle = '#0f0c171b';
      c.stroke();
      c.beginPath();
      c.moveTo(i, 0);
      c.lineTo(i, n);
      c.strokeStyle = '#fff8dc16';
      c.stroke();
    }
    c.restore();
    fluff(c, n, r, many, hair);
  },
});
export const WATER: Skin = {
  tile: 260,
  paint: (c, n, r) => {
    fill(c, '#51a9bb', 0, 0, n, n);
    for (let i = 0; i < 4; i++) {
      const [x, y, w] = [r() * n * 0.7, 20 + r() * (n - 40), 34 + r() * 60];
      line(c, [[x, y], [x + w / 2, y - 9], [x + w, y]], 6, r() < 0.5 ? 'rgba(226,248,250,.5)' : 'rgba(28,92,116,.4)');
    }
    if (r() < 0.5) {
      const [x, y] = [40 + r() * (n - 80), 40 + r() * (n - 80)];
      for (let i = 0; i < 5; i++) {
        const [a, b, q] = [x + (r() - 0.5) * 60, y + (r() - 0.5) * 40, 8 + r() * 14];
        disc(c, a, b, q, 'rgba(255,255,255,.4)');
        ringOf(c, a, b, q, 2.5, 'rgba(255,255,255,.75)');
      }
    }
  },
};

export const SKINS: Record<string, Skin> = {
  // ---- the drawer
  felt: pile('#276760', '#31756b', 'rgba(14,55,56,.44)'),
  buttons: {
    tile: 130,
    paint: (c, n, r) => {
      fill(c, '#a23b46', 0, 0, n, n);
      fluff(c, n, r, 14, 'rgba(60,10,24,.35)');
      for (let i = 0; i < 3; i++) {
        const [x, y, q] = [28 + r() * (n - 56), 28 + r() * (n - 56), 15 + r() * 11];
        disc(c, x + 3, y + 5, q + 2, 'rgba(40,8,18,.45)');
        disc(c, x, y, q + 3, INK);
        disc(c, x, y, q, pickOf(r, ['#e9d8b0', '#e3a72f', '#5b8fb0', '#6f9a63', '#d99aa8']));
        for (const [a, b] of [[-4, -4], [4, -4], [-4, 4], [4, 4]] as const) disc(c, x + a, y + b, 2.4, INK);
      }
    },
  },
  tape: {
    tile: 150,
    paint: (c, n, _r, ix, iy) => {
      fill(c, iy % 2 ? '#e8b84a' : '#dfaa3a', 0, 0, n, n);
      line(c, [[0, 2], [n, 2]], 6, 'rgba(60,30,10,.6)');
      for (let i = 0; i < 10; i++) line(c, [[i * 15 + 7, 0], [i * 15 + 7, i % 5 ? 26 : 50]], 4);
      c.font = '40px Ranchers, sans-serif';
      c.fillStyle = INK;
      c.fillText(String(((ix % 60) + 60) % 60), 54, 104);
    },
  },
  ribbon: {
    tile: 170,
    paint: (c, n, _r, _ix, iy) => {
      const [a, b] = [['#3f7f8c', '#5b9fa8'], ['#d8694a', '#e58a63'], ['#e9d8b0', '#f4e9cb'], ['#4f6a9c', '#6c87b8']][((iy % 4) + 4) % 4]!;
      fill(c, a!, 0, 0, n, n);
      fill(c, b!, 0, 34, n, n - 68);
      for (const y of [16, n - 16]) {
        c.setLineDash([12, 10]);
        c.beginPath();
        c.moveTo(0, y);
        c.lineTo(n, y);
        c.lineWidth = 4;
        c.strokeStyle = 'rgba(255,248,226,.7)';
        c.stroke();
        c.setLineDash([]);
      }
      line(c, [[0, 0], [n, 0]], 7, 'rgba(30,14,20,.6)');
    },
  },
  cork: {
    tile: 160,
    paint: (c, n, r) => {
      fill(c, '#c79a62', 0, 0, n, n);
      specks(c, n, r, 40, 5, 'rgba(110,64,30,.4)');
      specks(c, n, r, 22, 4, 'rgba(255,232,186,.5)');
    },
  },
  beads: {
    tile: 120,
    paint: (c, n, r) => {
      fill(c, '#394a72', 0, 0, n, n);
      for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) {
        const [a, b] = [12 + x * 24 + (y % 2) * 8, 12 + y * 24];
        disc(c, a, b, 9, INK);
        disc(c, a, b, 7, pickOf(r, ['#5f7fc0', '#6d8fd0', '#8fb0e0', '#4a63a0', '#d9a95a']));
        disc(c, a - 2, b - 3, 2.2, 'rgba(255,255,255,.8)');
      }
    },
  },
  thread: {
    tile: 140,
    paint: (c, n, _r, ix, iy) => {
      fill(c, '#b9674a', 0, 0, n, n);
      const flip = (ix + iy) % 2;
      for (let i = 0; i < 14; i++) line(c, flip ? [[i * 10 + 5, 0], [i * 10 + 5, n]] : [[0, i * 10 + 5], [n, i * 10 + 5]], 5.5, i % 2 ? '#cf7d58' : '#a4553c');
    },
  },
  velvet: pile('#6d2b4e', '#762f55', 'rgba(230,150,190,.2)', 160, 60),

  // ---- the washing line
  stripes: stripes('#f4f0e2', '#6fa3c7', '#d8694a'),
  gingham: checks('#fbf6ea', '#f0a59a', '#d8604f'),
  floral: {
    tile: 190,
    paint: (c, n, r) => {
      fill(c, '#ecd2c4', 0, 0, n, n);
      for (const [x, y] of [[50, 54], [142, 138]] as const) {
        const col = pickOf(r, ['#e58aa0', '#e8a92f', '#8a7fc0']);
        line(c, [[x, y], [x + 16, y + 34]], 5, '#6f9a63');
        for (let k = 0; k < 6; k++) disc(c, x + Math.cos(k * 1.047) * 17, y + Math.sin(k * 1.047) * 17, 11, col);
        disc(c, x, y, 10, '#f2c230');
      }
      specks(c, n, r, 6, 5, 'rgba(111,154,99,.6)');
    },
  },
  towel: {
    tile: 130,
    paint: (c, n, _r, ix, iy) => {
      fill(c, '#f2d06a', 0, 0, n, n);
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) disc(c, x * 16 + 8, y * 16 + 8, 5, (x + y + ix + iy) % 2 ? '#f8dd8a' : '#e3b94a');
    },
  },
  knit: {
    tile: 110,
    paint: (c, n, _r, _ix, iy) => {
      fill(c, iy % 4 === 0 ? '#e9d8b0' : '#4c9088', 0, 0, n, n);
      for (let y = 0; y < 4; y++) for (let x = 0; x < 5; x++) line(c, [[x * 22 + 2, y * 27 + 6], [x * 22 + 11, y * 27 + 22], [x * 22 + 20, y * 27 + 6]], 7, iy % 4 === 0 ? '#d8bf8a' : y % 2 ? '#5fa79e' : '#58a096');
    },
  },
  dots: {
    tile: 120,
    paint: (c, n) => {
      fill(c, '#8d7fc4', 0, 0, n, n);
      for (const [x, y] of [[30, 30], [90, 90]] as const) disc(c, x, y, 19, '#f7f1e2');
    },
  },
  duckboard: planks(['#d9b985', '#cda972', '#e2c797'], '#7a5a34', 110),

  // ---- the pantry
  paper: {
    tile: 150,
    paint: (c, n, _r, ix, iy) => {
      fill(c, '#d9c795', 0, 0, n, n);
      turned(c, n / 2, n / 2, Math.PI / 4, () => fill(c, (ix + iy) % 2 ? '#cf5a44' : '#4f8f86', -30, -30, 60, 60));
      disc(c, n / 2, n / 2, 13, '#f6eed6');
      for (const [x, y] of [[0, 0], [n, 0], [0, n], [n, n]] as const) disc(c, x, y, 16, '#e3a72f');
    },
  },
  lace: {
    tile: 130,
    paint: (c, n) => {
      fill(c, '#b84c5c', 0, 0, n, n);
      ringOf(c, n / 2, n / 2, 48, 8, '#fbf3e2', [14, 7]);
      ringOf(c, n / 2, n / 2, 28, 6, '#fbf3e2');
      for (let k = 0; k < 8; k++) disc(c, n / 2 + Math.cos(k * 0.785) * 38, n / 2 + Math.sin(k * 0.785) * 38, 5, '#fbf3e2');
      for (const [x, y] of [[0, 0], [n, 0], [0, n], [n, n]] as const) ringOf(c, x, y, 22, 6, '#fbf3e2');
    },
  },
  bread: {
    tile: 170,
    paint: (c, n, r) => {
      fill(c, '#d8a868', 0, 0, n, n);
      for (let i = 0; i < 3; i++) line(c, [[0, 20 + i * 57 + r() * 10], [n / 2, 26 + i * 57 + r() * 14], [n, 20 + i * 57 + r() * 10]], 5, 'rgba(150,92,42,.4)');
      if (r() < 0.6) turned(c, r() * n, r() * n, r() * 3, () => line(c, [[-34, 0], [34, 0]], 4, 'rgba(110,62,28,.55)'));
      specks(c, n, r, 8, 4, '#f2dcae');
    },
  },
  comb: {
    tile: 156,
    paint: (c, n) => {
      fill(c, '#f0b232', 0, 0, n, n);
      const hex = (x: number, y: number) => {
        c.beginPath();
        for (let k = 0; k < 6; k++) c.lineTo(x + Math.cos(k * 1.047 + 0.524) * 28, y + Math.sin(k * 1.047 + 0.524) * 28);
        c.closePath();
        c.fillStyle = '#d98a1c';
        c.fill();
        c.lineWidth = 7;
        c.strokeStyle = '#fbd672';
        c.stroke();
      };
      for (let y = -1; y < 5; y++) for (let x = -1; x < 4; x++) hex(x * 52 + (y % 2 ? 26 : 0), y * 52);
    },
  },
  hob: {
    tile: 260,
    paint: (c, n, r) => {
      fill(c, '#33333c', 0, 0, n, n);
      line(c, [[0, 0], [n, 0], [n, n]], 5, 'rgba(255,255,255,.1)');
      line(c, [[30 + r() * 60, 40], [90 + r() * 60, 20]], 10, 'rgba(255,255,255,.13)');
      if (r() < 0.35) specks(c, n, r, 7, 9, 'rgba(180,70,30,.5)');
      specks(c, n, r, 10, 3, 'rgba(235,225,210,.35)');
    },
  },
  grill: {
    tile: 120,
    paint: (c, n) => {
      fill(c, '#7a2418', 0, 0, n, n);
      for (let i = 0; i < 3; i++) {
        fill(c, INK, 0, i * 40 + 2, n, 26);
        fill(c, '#5b5a64', 0, i * 40 + 4, n, 14);
      }
    },
  },
  ruler: planks(['#e3bd68', '#d8ae54'], '#6a4a1c', 120),

  // ---- the attic
  town: {
    tile: 200,
    paint: (c, n, r, ix, iy) => {
      fill(c, (ix + iy) % 2 ? '#5e955d' : '#6d9e69', 0, 0, n, n);
      for (const q of [16, 24, 138, 153]) {
        fill(c, '#1d43262b', q, 0, 5, n);
        fill(c, '#e6e89828', 0, q, n, 6);
      }
      fluff(c, n, r, 44, 'rgba(31,63,42,.43)', 14);
      if (r() < 0.24) for (let k = 0; k < 3; k++) {
        const x = 38 + r() * 124, y = 38 + r() * 124;
        const petal = pickOf(r, ['#ffffdc', '#f1bd62', '#ed8992']);
        for (let j = 0; j < 5; j++) disc(c, x + 9 * Math.cos(j * 1.257), y + 9 * Math.sin(j * 1.257), 6.5, petal);
        disc(c, x, y, 5, '#82422b');
      }
    },
  },
  board: planks(['#8a6f63', '#7d6459', '#94786a'], '#2c2030'),
  patchwork: quilt(['#8562b8', '#5b8fb0', '#c9879c', '#e3c07a', '#6f8f86']),
  books: {
    tile: 240,
    paint: (c, n, r) => {
      // The spines of a great many books, laid flat.
      let y = 0;
      while (y < n) {
        const h = Math.min(n - y, 44 + r() * 30);
        fill(c, pickOf(r, ['#7a3a3a', '#3f5f7a', '#4f6f4a', '#8a6a34', '#5a3f6a']), 0, y, n, h);
        line(c, [[0, y], [n, y]], 6, 'rgba(20,10,20,.7)');
        for (const x of [22, 34, n - 30]) line(c, [[x, y + 6], [x, y + h - 6]], 4, '#e3c07a');
        y += h;
      }
    },
  },
  parlour: {
    tile: 150,
    paint: (c, n) => {
      fill(c, '#f0d8d0', 0, 0, n, n);
      fill(c, '#b86a80', 0, 0, n / 2, n / 2);
      fill(c, '#b86a80', n / 2, n / 2, n / 2, n / 2);
      for (const [x, y] of [[n / 2, n / 2], [0, 0], [n, 0], [0, n], [n, n]] as const) disc(c, x, y, 9, '#e3c07a');
    },
  },
  hill: {
    tile: 220,
    paint: (c, n, r) => {
      // Somebody's knees, under a blanket.
      fill(c, '#c98a4a', 0, 0, n, n);
      for (let i = 0; i < 5; i++) fill(c, i % 2 ? '#a9603a' : '#d9a562', 0, i * 44 + 8, n, 16);
      fluff(c, n, r, 24, 'rgba(90,40,20,.35)');
    },
  },

  // ---- the machine
  steel: plate('#6d7382', '#767c8b', (c, n, r) => {
    if (r() < 0.4) line(c, [[30, n - 40], [n - 60, 40]], 5, 'rgba(255,255,255,.18)');
  }),
  hazard: plate('#5a5a66', '#60606d', (c, n, r, ix, iy) => {
    if ((ix * 3 + iy) % 5) return;
    c.save();
    c.beginPath();
    c.rect(10, n * 0.36, n - 20, n * 0.28);
    c.clip();
    fill(c, '#e3a72f', 0, 0, n, n);
    for (let i = -2; i < 6; i++) line(c, [[i * 48, n], [i * 48 + n * 0.6, 0]], 21);
    c.restore();
    void r;
  }),
  grate: {
    tile: 120,
    paint: (c, n) => {
      fill(c, '#1f1a24', 0, 0, n, n);
      for (let i = 0; i < 4; i++) {
        line(c, [[0, i * 30 + 15], [n, i * 30 + 15]], 13, '#8a6a4a');
        line(c, [[i * 30 + 15, 0], [i * 30 + 15, n]], 9, '#a07c56');
      }
    },
  },
  oily: plate('#3f4a4c', '#465254', (c, n, r) => {
    if (r() > 0.45) return;
    const [x, y, q] = [n * 0.3 + r() * n * 0.4, n * 0.3 + r() * n * 0.4, 26 + r() * 26];
    for (const [k, col] of [[1, '#15161c'], [0.74, '#3a3560'], [0.5, '#4f7a78'], [0.28, '#15161c']] as const) disc(c, x, y, q * k, col);
  }),
  rubber: {
    tile: 60,
    paint: (c, n) => {
      fill(c, '#2c2a33', 0, 0, n, n);
      line(c, [[0, 6], [n, 6]], 4, 'rgba(255,255,255,.08)');
      disc(c, n / 2, n * 0.6, 3, 'rgba(255,255,255,.1)');
    },
  },

  // ---- under the floor
  damp: {
    tile: 200,
    paint: (c, n, r) => {
      fill(c, '#3f5a52', 0, 0, n, n);
      for (let i = 0; i < 4; i++) disc(c, r() * n, r() * n, 20 + r() * 34, r() < 0.5 ? 'rgba(96,140,92,.45)' : 'rgba(28,52,58,.5)');
      specks(c, n, r, 9, 4, '#9fd08a');
    },
  },
  web: {
    tile: 260,
    paint: (c, n, r) => {
      fill(c, '#5a5266', 0, 0, n, n);
      specks(c, n, r, 12, 5, 'rgba(30,22,40,.5)');
      if (r() < 0.6) {
        const [x, y] = [n * 0.5, n * 0.5];
        for (let k = 0; k < 7; k++) line(c, [[x, y], [x + Math.cos(k * 0.898) * 118, y + Math.sin(k * 0.898) * 118]], 3, 'rgba(236,232,244,.6)');
        for (const q of [36, 66, 98]) {
          c.beginPath();
          for (let k = 0; k <= 7; k++) c.lineTo(x + Math.cos(k * 0.898) * q, y + Math.sin(k * 0.898) * q);
          c.lineWidth = 2.5;
          c.strokeStyle = 'rgba(236,232,244,.55)';
          c.stroke();
        }
      }
    },
  },
  wool: {
    tile: 150,
    paint: (c, n, r) => {
      fill(c, '#a08a94', 0, 0, n, n);
      for (let i = 0; i < 7; i++) {
        const [x, y, q] = [r() * n, r() * n, 14 + r() * 16];
        ringOf(c, x, y, q, 5, 'rgba(226,206,214,.55)');
        ringOf(c, x, y, q * 0.5, 4, 'rgba(90,66,84,.4)');
      }
    },
  },
  nest: {
    tile: 170,
    paint: (c, n, r) => {
      // Newspaper, chewed.
      fill(c, '#b9a98a', 0, 0, n, n);
      turned(c, n / 2, n / 2, (r() - 0.5) * 0.7, () => {
        fill(c, '#d6c8a6', -64, -58, 128, 116);
        for (let i = 0; i < 7; i++) line(c, [[-52, -42 + i * 14], [30 + r() * 24, -42 + i * 14]], 4, 'rgba(50,40,40,.45)');
      });
    },
  },
  dust: pile('#7a6a6e', '#73646a', 'rgba(220,205,205,.25)', 190, 40),
  string: {
    tile: 60,
    paint: (c, n) => {
      fill(c, '#c9a05a', 0, 0, n, n);
      for (let i = -1; i < 4; i++) line(c, [[i * 20, n], [i * 20 + 34, 0]], 6, '#8f6a30');
    },
  },
  beam: planks(['#8a6844', '#7a5a3a'], '#2a1a14', 160),

  // ---- the music box
  satin: {
    tile: 170,
    paint: (c, n, r, ix, iy) => {
      fill(c, (ix + iy) % 2 ? '#d98a9e' : '#e09aac', 0, 0, n, n);
      for (const [a, b] of [[0, 1], [1, 0]] as const) {
        line(c, [[0, a * n], [n, b * n]], 7, 'rgba(120,36,70,.36)');
        line(c, [[0, a * n - 5], [n, b * n - 5]], 3, 'rgba(255,236,228,.5)');
      }
      disc(c, n / 2, n / 2, 11, 'rgba(90,30,56,.6)');
      disc(c, n / 2 - 2, n / 2 - 3, 7, '#f2cc74');
      if (r() < 0.2) starAt(c, r() * n, r() * n, 9, 'rgba(255,246,220,.7)');
    },
  },
  enamel: {
    tile: 190,
    paint: (c, n, r) => {
      fill(c, '#27497f', 0, 0, n, n);
      starAt(c, 40 + r() * 100, 40 + r() * 100, 17, '#f2cc74');
      specks(c, n, r, 7, 3.4, '#f7e9c0');
      ringOf(c, r() * n, r() * n, 26, 3, 'rgba(242,204,116,.4)');
    },
  },
  brass: {
    tile: 160,
    paint: (c, n, r) => {
      fill(c, '#c9983f', 0, 0, n, n);
      for (let i = 0; i < 9; i++) line(c, [[0, i * 18 + 6], [n, i * 18 + 6]], 3, i % 2 ? 'rgba(255,240,180,.4)' : 'rgba(110,66,14,.3)');
      if (r() < 0.4) disc(c, r() * n, r() * n, 10, '#6e4a14');
    },
  },

  // ---- the windowsill
  snow: {
    tile: 230,
    paint: (c, n, r) => {
      fill(c, '#d9e6f0', 0, 0, n, n);
      for (let i = 0; i < 3; i++) {
        const [x, y] = [r() * n, r() * n];
        line(c, [[x, y], [x + 40, y - 12], [x + 84, y]], 9, 'rgba(160,196,220,.38)');
      }
      specks(c, n, r, 7, 3, 'rgba(120,160,196,.5)');
    },
  },
  slate: {
    tile: 150,
    paint: (c, _n, r) => {
      for (let y = 0; y < 3; y++) for (let x = -1; x < 2; x++) {
        const [a, b] = [x * 75 + (y % 2) * 37, y * 50];
        fill(c, pickOf(r, ['#5f7389', '#687d94', '#566a80']), a, b, 75, 50);
        line(c, [[a, b], [a, b + 50], [a + 75, b + 50]], 5, 'rgba(24,34,50,.6)');
        if (r() < 0.45) line(c, [[a + 6, b + 7], [a + 40, b + 4], [a + 68, b + 8]], 12, '#f4f8fb');
      }
    },
  },
  ice: {
    tile: 260,
    paint: (c, n, r) => {
      fill(c, '#aedcec', 0, 0, n, n);
      for (let i = 0; i < 3; i++) turned(c, r() * n, r() * n, -0.6, () => line(c, [[-50, 0], [50, 0]], 8 + r() * 9, 'rgba(255,255,255,.5)'));
      if (r() < 0.45) {
        const [x, y] = [60 + r() * 140, 60 + r() * 140];
        for (let k = 0; k < 4; k++) line(c, [[x, y], [x + Math.cos(k * 1.6 + r()) * 40, y + Math.sin(k * 1.6) * 40], [x + Math.cos(k * 1.6 + 0.4) * 76, y + Math.sin(k * 1.6 + 0.4) * 76]], 3, 'rgba(70,120,160,.5)');
      }
    },
  },
};
