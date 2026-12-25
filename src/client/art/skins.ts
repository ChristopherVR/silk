import { TAU } from '../../sim/math.ts';
import type { Theme } from '../../sim/zone.ts';
import { INK, line, type Ctx } from './ink.ts';

/**
 * What places are made of. A Look is a whole biome: what is under it, what its edges are like, how the
 * light falls. A Skin is one material, painted a square at a time, that a floor can ask for by name.
 */
type Rnd = () => number;
export interface Skin {
  /** Paints one square of this size at 0,0. `ix`, `iy` say which. */
  tile: number;
  paint: (c: Ctx, n: number, r: Rnd, ix: number, iy: number) => void;
}
export interface Look {
  /** Beyond the edge of the floor, and the folds in it. */
  void: string;
  drape?: [string, string];
  /** A proper floor to the void, if it has one: water, or boards a long way down. */
  under?: Skin;
  trim: string;
  /** Bands round the edge of the floor, widest first: how far out, and what colour. */
  rims?: [number, string][];
  /** The side of the slab you can see below the edge, and how thick. */
  side?: [number, string];
  /** What the floor is when nobody says. */
  skin: Skin;
  /** Where feet have worn it, and the stitches along that. */
  worn?: [string, string];
  /** Loose things out in the void. */
  beyond: (c: Ctx, r: Rnd) => void;
  /** Now and then, something on the floor bigger than a tile. */
  mark?: (c: Ctx, r: Rnd, q: number) => void;
  /** Multiplies every colour: the light in here. */
  light?: [number, number, number];
  /** What hangs in the air. */
  air?: 'motes' | 'bubbles' | 'crumbs' | 'sparks' | 'embers' | 'glitter' | 'snow';
}

export const fill = (c: Ctx, color: string, x: number, y: number, w: number, h: number) => {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
};
export const disc = (c: Ctx, x: number, y: number, r: number, color: string) => {
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fillStyle = color;
  c.fill();
};
export const ringOf = (c: Ctx, x: number, y: number, r: number, w: number, color: string, dash: number[] = []) => {
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.setLineDash(dash);
  c.lineWidth = w;
  c.strokeStyle = color;
  c.stroke();
  c.setLineDash([]);
};
export function starAt(c: Ctx, x: number, y: number, r: number, color: string): void {
  c.beginPath();
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + (k / 10) * TAU;
    c.lineTo(x + Math.cos(a) * (k % 2 ? r * 0.45 : r), y + Math.sin(a) * (k % 2 ? r * 0.45 : r));
  }
  c.closePath();
  c.fillStyle = color;
  c.fill();
}
const pickOf = <T>(r: Rnd, all: readonly T[]): T => all[Math.floor(r() * all.length)]!;
const turned = (c: Ctx, x: number, y: number, a: number, draw: () => void) => {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  draw();
  c.restore();
};
const specks = (c: Ctx, n: number, r: Rnd, many: number, size: number, color: string) => {
  for (let i = 0; i < many; i++) disc(c, r() * n, r() * n, size * (0.5 + r()), color);
};
const fluff = (c: Ctx, n: number, r: Rnd, many: number, color: string, len = 15) => {
  for (let i = 0; i < many; i++) {
    const [x, y] = [r() * n, r() * n];
    line(c, [[x, y], [x + (r() - 0.5) * len * 2, y + (r() - 0.5) * len * 2]], 1.5, color);
  }
};

const CLOTHS = ['#c9a878', '#a9604f', '#6f8f86', '#d6bd8a', '#8a6a7c', '#b98a4e'];
const quilt = (colors: string[], tile = 128): Skin => ({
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
const planks = (colors: string[], nail: string, tile = 180, seam = 'rgba(30,14,14,.55)'): Skin => ({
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
const checks = (light: string, mid: string, dark: string, tile = 120): Skin => ({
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
    fluff(c, n, r, many, hair);
  },
});
const WATER: Skin = {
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
  felt: pile('#5f8a55', '#69955d', 'rgba(34,70,38,.4)'),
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
      fill(c, (ix + iy) % 2 ? '#79b06a' : '#82b972', 0, 0, n, n);
      fluff(c, n, r, 16, 'rgba(40,90,50,.35)', 9);
      if (r() < 0.2) for (let k = 0; k < 5; k++) disc(c, 60 + r() * 80, 60 + r() * 80, 5, pickOf(r, ['#fff6da', '#f2c230', '#e58aa0']));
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

export const LOOKS: Record<Theme, Look> = {
  box: {
    void: '#2a1c26', drape: ['#4a2c3a', '#17101a'], trim: '#b8433a', skin: quilt(CLOTHS), air: 'motes',
    beyond: (c, r) => {
      ringOf(c, 0, 0, 40 + r() * 60, 12, 'rgba(200,120,90,.14)');
      ringOf(c, 0, 0, 24, 8, 'rgba(200,120,90,.12)');
    },
  },
  // Honey-coloured wood, and daylight from the gap at the top.
  drawer: {
    void: '#c08a4e', trim: '#8a5426', skin: SKINS.felt!, light: [1.04, 1.01, 0.94], air: 'motes',
    under: planks(['#c9945a', '#c28a4f', '#cf9d63'], '#8a5a2a', 330, 'rgba(110,62,24,.45)'),
    // Sunk into the wood, not laid on top of it.
    rims: [[30, '#7a4720'], [22, '#a86c36'], [7, INK]], side: [0, ''],
    beyond: (c, r) => {
      if (r() < 0.4) return;
      line(c, [[-60, 0], [60, r() * 20 - 10]], 9, 'rgba(90,50,20,.35)');
      disc(c, -62, 0, 12, pickOf(r, ['#d8432f', '#f2c230', '#2f7f8c']));
    },
  },
  // All water, all morning.
  laundry: {
    void: '#50a8ba', trim: '#ffffff', skin: SKINS.stripes!, under: WATER, light: [0.98, 1.03, 1.05], air: 'bubbles',
    rims: [[64, 'rgba(232,250,252,.35)'], [44, 'rgba(255,255,255,.75)'], [16, '#d5eef2'], [6, INK]], side: [14, 'rgba(24,82,104,.55)'],
    worn: ['rgba(255,255,255,.2)', 'rgba(60,40,70,.35)'],
    beyond: (c, r) => {
      if (r() < 0.6) return;
      for (let i = 0; i < 7; i++) disc(c, (r() - 0.5) * 130, (r() - 0.5) * 60, 14 + r() * 20, 'rgba(255,255,255,.65)');
    },
    mark: (c, r, q) => {
      c.globalAlpha = 0.35;
      line(c, [[-q, 0], [-q * 0.3, -18], [q * 0.4, 8], [q, -6]], 6, '#7a6a80');
      line(c, [[-q * 0.8, 30], [0, 16], [q * 0.7, 36]], 5, '#7a6a80');
      c.globalAlpha = 1;
      void r;
    },
  },
  // The back of the cupboard, in wallpaper.
  pantry: {
    void: '#5a2a1e', trim: '#e8dcb8', skin: SKINS.paper!, light: [1.08, 0.98, 0.86], air: 'crumbs',
    under: {
      tile: 240,
      paint: (c, n, _r, ix, iy) => {
        fill(c, '#5f2d20', 0, 0, n, n);
        fill(c, '#55281c', 0, 0, n / 2, n);
        if ((ix + iy) % 2) return;
        line(c, [[n / 2, 170], [n / 2 - 12, 120], [n / 2, 80]], 7, 'rgba(214,150,90,.35)');
        for (const [x, y] of [[-24, 0], [24, 0], [0, -26], [0, 18]] as const) disc(c, n / 2 + x, 74 + y, 15, 'rgba(214,120,80,.35)');
      },
    },
    rims: [[18, INK], [13, '#e8dcb8'], [4, INK]], side: [86, '#a8683a'], worn: ['rgba(255,246,220,.16)', 'rgba(255,250,232,.65)'],
    beyond: () => undefined,
    mark: (c, r, q) => {
      // Flour, and whoever walked through it.
      for (let i = 0; i < 9; i++) disc(c, (r() - 0.5) * q * 1.3, (r() - 0.5) * q * 0.8, 10 + r() * 24, 'rgba(255,250,236,.28)');
      for (let i = 0; i < 5; i++) disc(c, -q + i * 40, (i % 2) * 22, 7, 'rgba(90,50,30,.3)');
    },
  },
  // Night. The moon comes in at the skylight and lies on the boards a long way down.
  attic: {
    void: '#1b1a34', trim: '#e3c07a', skin: SKINS.board!, light: [0.9, 0.93, 1.16], air: 'motes',
    under: planks(['#24223f', '#1f1e39', '#282645'], '#100f20', 420, 'rgba(8,8,20,.6)'),
    rims: [[34, '#6a4a7c'], [26, '#e3c07a'], [16, '#6a4a7c'], [5, INK]], side: [26, 'rgba(6,5,18,.65)'], worn: ['rgba(255,240,210,.0)', 'rgba(255,240,210,.0)'],
    beyond: (c, r) => {
      if (r() < 0.25) turned(c, 0, 0, -0.5, () => fill(c, 'rgba(190,205,255,.11)', -110, -260, 220, 520));
      disc(c, 0, 0, 3 + r() * 4, 'rgba(255,236,190,.5)');
    },
  },
  // Red heat below, and girders.
  machine: {
    void: '#1c1014', trim: '#d9b252', skin: SKINS.steel!, light: [1.08, 0.97, 0.9], air: 'sparks',
    under: {
      tile: 480,
      paint: (c, n, r) => {
        fill(c, '#1c1014', 0, 0, n, n);
        const g = c.createRadialGradient(n / 2, n / 2, 10, n / 2, n / 2, n * 0.5);
        g.addColorStop(0, `rgba(214,74,26,${0.25 + r() * 0.25})`);
        g.addColorStop(1, 'rgba(120,30,16,0)');
        c.fillStyle = g;
        c.fillRect(0, 0, n, n);
        for (const [a, b] of [[[0, 60], [n, 60]], [[60, 0], [60, n]]] as const) {
          line(c, [a!, b!], 40, '#0c070a');
          line(c, [a!, b!], 22, '#4a2a24');
        }
      },
    },
    rims: [[24, INK], [18, '#e3a72f'], [10, INK]], side: [60, '#2f2a35'], worn: ['rgba(255,220,150,.07)', 'rgba(242,194,48,.6)'],
    beyond: (c, r) => {
      const q = 60 + r() * 80;
      ringOf(c, 0, 0, q, 26, 'rgba(150,84,40,.5)', [30, 18]);
      ringOf(c, 0, 0, q * 0.55, 14, 'rgba(150,84,40,.45)');
    },
    mark: (c, r, q) => {
      c.globalAlpha = 0.5;
      c.font = `${Math.round(q * 0.8)}px Ranchers, sans-serif`;
      c.textAlign = 'center';
      c.fillStyle = '#e3a72f';
      c.fillText(String(1 + Math.floor(r() * 9)), 0, q * 0.3);
      ringOf(c, 0, 0, q * 0.62, 8, '#e3a72f', [40, 16]);
      c.globalAlpha = 1;
      c.textAlign = 'start';
    },
  },
  jar: {
    void: '#173630', drape: ['#2a5a4c', '#0d2420'], trim: '#a9d3c2', light: [0.94, 1.06, 0.98], air: 'motes',
    skin: {
      tile: 74,
      paint: (c, n, r) => {
        fill(c, '#3f7466', 0, 0, n, n);
        for (let i = 0; i < 3; i++) {
          const [x, y, q] = [r() * n, r() * n, 20 + r() * 14];
          disc(c, x, y, q + 4, 'rgba(29,20,16,.8)');
          disc(c, x, y, q, pickOf(r, ['#d8694a', '#e3a72f', '#5b8fb0', '#efe3c6', '#8562b8', '#c9879c']));
          ringOf(c, x, y, q * 0.7, 2, 'rgba(29,20,16,.35)');
          for (const [a, b] of [[-5, -5], [5, -5], [-5, 5], [5, 5]] as const) disc(c, x + a, y + b, 2.6, INK);
        }
      },
    },
    beyond: (c, r) => line(c, [[0, -80], [r() * 14, 0], [0, 80]], 14, 'rgba(210,245,230,.12)'),
  },
  // Earth and rubble, and nothing to see it by.
  floor: {
    void: '#17121c', trim: '#4a3c46', skin: SKINS.dust!, light: [0.96, 0.98, 1.1], air: 'embers',
    under: {
      tile: 200,
      paint: (c, n, r) => {
        fill(c, '#17121c', 0, 0, n, n);
        for (let i = 0; i < 5; i++) disc(c, r() * n, r() * n, 8 + r() * 22, 'rgba(60,46,58,.4)');
      },
    },
    rims: [[40, '#231b28'], [24, '#3a2e3a'], [8, '#1a1218']], side: [70, '#0a070d'], worn: ['rgba(255,225,170,.09)', 'rgba(216,67,47,.75)'],
    beyond: () => undefined,
    mark: (c, r, q) => {
      if (r() < 0.5) for (let i = 0; i < 3; i++) line(c, [[-q + i * 24, -q * 0.4], [i * 24, 0], [q * 0.8 + i * 24, q * 0.5]], 5, 'rgba(20,12,20,.4)');
      else for (let i = 0; i < 9; i++) disc(c, (r() - 0.5) * q * 1.6, (r() - 0.5) * q, 5 + r() * 10, 'rgba(216,200,170,.4)');
    },
  },
  musicbox: {
    void: '#3a0f2a', trim: '#f2cc74', skin: SKINS.satin!, light: [1.08, 0.97, 1.04], air: 'glitter',
    under: {
      tile: 300,
      paint: (c, n, r) => {
        fill(c, '#3a0f2a', 0, 0, n, n);
        fluff(c, n, r, 70, 'rgba(210,90,150,.16)');
        starAt(c, r() * n, r() * n, 8, 'rgba(242,204,116,.45)');
      },
    },
    rims: [[34, INK], [28, '#f2cc74'], [18, '#a8762a'], [12, '#f2cc74'], [4, INK]], side: [44, '#7a4a1c'], worn: ['rgba(255,250,230,.14)', 'rgba(255,248,220,.75)'],
    beyond: (c, r) => {
      if (r() < 0.6) return;
      for (let i = 0; i < 7; i++) line(c, [[-60 + i * 20, 60], [-60 + i * 20, -20 - i * 9 - r() * 12]], 9, 'rgba(242,204,116,.3)');
    },
    mark: (c, _r, q) => {
      ringOf(c, 0, 0, q * 0.8, 7, 'rgba(255,240,200,.45)', [4, 14]);
      starAt(c, 0, 0, q * 0.6, 'rgba(255,240,200,.28)');
    },
  },
  // January, about four in the afternoon.
  sill: {
    void: '#a9c4dc', trim: '#ffffff', skin: SKINS.snow!, light: [0.95, 1, 1.09], air: 'snow',
    under: {
      tile: 520,
      paint: (c, n, r, _ix, iy) => {
        // Rooftops, a very long way below, going blue.
        fill(c, iy % 2 ? '#a9c4dc' : '#b1cae0', 0, 0, n, n);
        for (let i = 0; i < 3; i++) {
          const [x, y, w] = [r() * n * 0.8, 120 + r() * 340, 70 + r() * 80];
          c.beginPath();
          c.moveTo(x, y);
          c.lineTo(x + w / 2, y - 50);
          c.lineTo(x + w, y);
          c.closePath();
          c.fillStyle = 'rgba(240,247,252,.65)';
          c.fill();
          fill(c, 'rgba(120,150,184,.5)', x + 8, y, w - 16, 36);
          fill(c, 'rgba(255,214,120,.75)', x + w / 2 - 7, y + 10, 14, 14);
        }
      },
    },
    rims: [[40, 'rgba(120,160,196,.6)'], [30, '#ffffff'], [6, '#c4dbea']], side: [64, '#7f9fbe'], worn: ['rgba(130,170,205,.24)', 'rgba(90,130,170,.55)'],
    beyond: (c, r) => {
      if (r() < 0.6) return;
      for (let i = 0; i < 5; i++) disc(c, -64 + i * 32, r() * 18, 26 + r() * 24, 'rgba(255,255,255,.4)');
    },
    mark: (c, r, q) => {
      if (r() < 0.5) for (let i = 0; i < 8; i++) turned(c, -q + i * q * 0.27, i % 2 ? 16 : -16, 0.1, () => {
        // Bird feet.
        for (const a of [-0.6, 0, 0.6]) line(c, [[0, 0], [Math.cos(a) * 20, Math.sin(a) * 20]], 4, 'rgba(96,136,174,.6)');
      });
      else for (const k of [1, 0.7]) line(c, [[-q * k, 20 * k], [0, -24 * k], [q * k, 20 * k]], 13, 'rgba(150,190,218,.32)');
    },
  },
};
