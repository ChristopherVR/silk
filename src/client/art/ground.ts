import type { BossKind } from '../../sim/types.ts';
import { TAU } from '../../sim/math.ts';
import { ZONES, type Arena, type Floor, type Patch, type Theme, type Zone } from '../../sim/zone.ts';
import { ONTO_FLOOR, SQUASH, px, py } from '../iso.ts';
import { INK, line, pen, type Ctx } from './ink.ts';
import { disc, fill, ringOf, starAt } from './brush.ts';
import { STRAY_RINGS } from './rings.ts';
import { PLACE_ARENAS, PLACE_LOOKS, PLACE_STAGES } from './souvenirs/places.ts';
import { CORNER, rim, type Run } from './rim.ts';
import { STAGES, WALLS, hem, raise, type WallPaint } from './walls.ts';

/** How far down the side of the floor can be seen. */
const DEPTH = 170;

/** The painting's bounds on the page: the floor, its walls and its sides. */
export function groundBox(z: Zone): { l: number; t: number; r: number; b: number } {
  // A disc is as wide on the page as on the floor; a room is as wide as its corners.
  const pts = z.floor.flatMap((f) => (f.kind === 'rect'
    ? [[f.x0, f.y0], [f.x1, f.y0], [f.x0, f.y1], [f.x1, f.y1]].map(([x, y]) => [px(x!, y!), py(x!, y!)])
    : [[-1, 0], [1, 0], [0, -SQUASH], [0, SQUASH]].map(([x, y]) => [px(f.x, f.y) + x! * f.r, py(f.x, f.y) + y! * f.r])));
  const [xs, ys] = [pts.map((p) => p[0]!), pts.map((p) => p[1]!)];
  return { l: Math.floor(Math.min(...xs)) - 50, r: Math.ceil(Math.max(...xs)) + 50, t: Math.floor(Math.min(...ys)) - 330, b: Math.ceil(Math.max(...ys)) + DEPTH + 40 };
}

export type Rnd = () => number;
export interface Look {
  /** Beyond the edge of the floor. */
  void: string;
  drape: [string, string];
  /** What drifts about far below. Left out, it is the colours of the drape. */
  deep?: [string, string];
  trim: string;
  /** Paints a 1-tile square at 0,0..n,n. */
  tile: number;
  paint: (c: Ctx, n: number, r: Rnd, ix: number, iy: number) => void;
  /** One of the loose things far below, in the dark. Keep it big and simple. */
  beyond: (c: Ctx, r: Rnd) => void;
  /** The back wall. Left out, it is the one in `WALLS` for this theme. */
  wall?: WallPaint;
  light?: Mood;
}
/** The weather of a place. */
export interface Mood {
  /** What unlit things are multiplied by. Keep it above half, or telegraphs get lost. */
  ambient: number;
  /** Lamps, doors and the beams from above. */
  glow: number;
  /** Specks in the air: colour, size, and drift in units a second. */
  motes: { color: number; size: number; vx: number; vy: number };
}


const CLOTHS = ['#c9a878', '#a9604f', '#6f8f86', '#d6bd8a', '#8a6a7c', '#b98a4e'];
const quilt = (colors: string[]) => (c: Ctx, n: number, r: Rnd) => {
  fill(c, colors[Math.floor(r() * colors.length)]!, 0, 0, n, n);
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
};
const planks = (colors: string[], nail: string) => (c: Ctx, n: number, r: Rnd, _ix: number, iy: number) => {
  for (let i = 0; i < 3; i++) {
    const y = (i * n) / 3;
    fill(c, colors[(i + iy * 3) % colors.length]!, 0, y, n, n / 3);
    line(c, [[0, y], [n, y]], 4, 'rgba(30,14,14,.55)');
    c.globalAlpha = 0.25;
    for (let k = 0; k < 2; k++) line(c, [[0, y + 14 + r() * 24], [n / 2, y + 10 + r() * 34], [n, y + 14 + r() * 24]], 2.5, '#3a1c14');
    c.globalAlpha = 1;
    if (r() < 0.4) {
      const x = r() * n;
      line(c, [[x, y], [x, y + n / 3]], 4, 'rgba(30,14,14,.55)');
      disc(c, x - 10, y + 12, 3.4, nail);
      disc(c, x + 10, y + n / 3 - 12, 3.4, nail);
    }
  }
};

/** The cloth each island is cut from. */
const PATCHES: Record<Patch, string[]> = {
  middle: ['#c9a878', '#b8685a', '#6f8f86', '#d6bd8a', '#93708a', '#c08f4e'],
  baize: ['#6f9462', '#7ea36c', '#5f8558', '#93ad72'],
  wash: ['#cfe0e4', '#a9cbd6', '#e8e6d8', '#8fb8c8'],
  crumbs: ['#e2ad5c', '#d08a48', '#e9cd94', '#c06a48'],
  moonlit: ['#6d74a8', '#5c6396', '#7f86b8', '#8a72a4'],
  cove: ['#5fa8a0', '#e0c58a', '#78b8a8', '#d9a878'],
  rock: ['#a7a3b0', '#8d98a4', '#b9b4c0'],
  step: ['#a8946c', '#8f7f5c', '#7f8f62', '#b8a67c'],
};
/** What is sewn on here and there. */
const SPRIGS: Record<Patch, (c: Ctx, x: number, y: number, r: Rnd) => void> = {
  middle: (c, x, y) => starAt(c, x, y, 30, '#f4e7c5'),
  baize: (c, x, y, r) => {
    for (let k = 0; k < 5; k++) disc(c, x + Math.cos(k * 1.26) * 13, y + Math.sin(k * 1.26) * 13, 9, r() < 0.5 ? '#f4e7c5' : '#f7d9c0');
    disc(c, x, y, 7, '#e3a72f');
  },
  wash: (c, x, y, r) => { for (let k = 0; k < 4; k++) ringOf(c, x + r() * 60 - 30, y + r() * 60 - 30, 7 + r() * 12, 4, 'rgba(255,255,255,.85)'); },
  crumbs: (c, x, y, r) => { for (let k = 0; k < 7; k++) disc(c, x + r() * 80 - 40, y + r() * 80 - 40, 3 + r() * 6, '#8a4f2c'); },
  moonlit: (c, x, y) => {
    disc(c, x, y, 26, '#f7e9c8');
    disc(c, x + 11, y - 7, 22, '#5c6396');
  },
  cove: (c, x, y) => { for (const k of [-16, 0, 16]) line(c, [[x - 34, y + k], [x - 12, y + k - 10], [x + 10, y + k]], 5, '#f4efe2'); },
  rock: (c, x, y) => { for (let k = 0; k < 9; k++) disc(c, x - 24 + (k % 3) * 24, y - 24 + Math.floor(k / 3) * 24, 7, 'rgba(40,36,50,.45)'); },
  step: (c, x, y) => { for (const [a, b] of [[-14, -30], [0, -42], [14, -28]] as const) line(c, [[x, y + 18], [x + a * 0.4, y - 10], [x + a, y + b]], 6, '#5f8a48'); },
};

const LOOKS: Record<Theme, Look> = {
  ...PLACE_LOOKS,
  box: {
    void: '#2a1c26', drape: ['#4a2c3a', '#17101a'], trim: '#b8433a', tile: 128, paint: quilt(CLOTHS),
    beyond: (c, r) => {
      ringOf(c, 0, 0, 40 + r() * 60, 12, 'rgba(200,120,90,.14)');
      ringOf(c, 0, 0, 24, 8, 'rgba(200,120,90,.12)');
    },
  },
  // Every island is cut from something she had in the house, and the rest is the blue underneath.
  quilt: {
    void: '#7fb4c4', drape: ['#c98a5c', '#8a4f4a'], deep: ['#a8d6de', '#5c96b2'], trim: '#f4e7c5', tile: 128,
    paint: (c, n, r, ix, iy) => {
      const [x, y] = [(ix - 999.5) * n, (iy - 999.5) * n];
      const near = (ZONES.quilt!.isles ?? []).reduce((q, i) => (Math.hypot(i.x - x, i.y - y) - i.r < Math.hypot(q.x - x, q.y - y) - q.r ? i : q));
      // The bridges are strips of the binding.
      if (Math.hypot(near.x - x, near.y - y) > near.r + 90) return quilt(['#d9b98a', '#c98a5c', '#b9654f'])(c, n, r);
      quilt(PATCHES[near.id])(c, n, r);
      if (r() < 0.2) SPRIGS[near.id](c, n / 2, n / 2, r);
    },
    beyond: (c, r) => {
      // Clouds of wadding.
      const color = 'rgba(255,255,255,.16)';
      for (const [x, y, q] of [[-60, 0, 34], [-20, -18, 46], [34, -10, 40], [70, 4, 26]] as const) disc(c, x, y, q + r() * 8, color);
    },
  },
  drawer: {
    void: '#2b1a14', drape: ['#4d3022', '#1a0f0c'], trim: '#c9964a', tile: 150,
    paint: (c, n, r, ix, iy) => {
      // Green baize, ruled off with a tape measure here and there.
      fill(c, (ix + iy) % 2 ? '#5f7f5c' : '#668863', 0, 0, n, n);
      c.globalAlpha = 0.2;
      for (let i = 0; i < 30; i++) {
        const [x, y] = [r() * n, r() * n];
        line(c, [[x, y], [x + r() * 30 - 15, y + r() * 30 - 15]], 1.4, '#2c4a30');
      }
      c.globalAlpha = 1;
      if (r() < 0.16) {
        c.save();
        c.translate(n / 2, n / 2);
        c.rotate(r() * TAU);
        const col = ['#d8694a', '#e3a72f', '#5b8fb0', '#efe3c6'][Math.floor(r() * 4)]!;
        disc(c, 0, 0, 23, INK);
        disc(c, 0, 0, 19, col);
        for (const [x, y] of [[-6, -6], [6, -6], [-6, 6], [6, 6]] as const) disc(c, x, y, 3, INK);
        c.restore();
      } else if (r() < 0.12) {
        const y = 40 + r() * 60;
        fill(c, INK, 0, y - 4, n, 36);
        fill(c, '#e8b84a', 0, y, n, 28);
        for (let i = 0; i < n; i += 15) line(c, [[i, y], [i, y + (i % 75 ? 10 : 20)]], 3);
      }
    },
    beyond: (c, r) => {
      line(c, [[-60, 0], [60, r() * 20 - 10]], 10, 'rgba(180,130,80,.18)');
      disc(c, -62, 0, 13, 'rgba(180,130,80,.2)');
    },
  },
  laundry: {
    void: '#23465e', drape: ['#35657f', '#1a3548'], trim: '#e9e0c8', tile: 160, paint: planks(['#b7a07c', '#ab9470', '#c0aa86'], '#54422f'),
    beyond: (c, r) => {
      // Clouds, a long way down.
      for (let i = 0; i < 4; i++) disc(c, -50 + i * 34, r() * 14, 26 + r() * 20, 'rgba(230,240,240,.16)');
    },
  },
  pantry: {
    void: '#2a1712', drape: ['#4a2a1c', '#180c0a'], trim: '#d9a560', tile: 120,
    paint: (c, n, r, ix, iy) => {
      const odd = (ix + iy) % 2;
      fill(c, odd ? '#b9563f' : '#e9d8b0', 0, 0, n, n);
      c.lineWidth = 5;
      c.strokeStyle = 'rgba(60,25,20,.4)';
      c.strokeRect(0, 0, n, n);
      c.globalAlpha = 0.25;
      if (!odd) for (const [x, y] of [[30, 30], [90, 30], [30, 90], [90, 90]] as const) disc(c, x, y, 8, '#b9563f');
      if (r() < 0.12) line(c, [[10, r() * n], [n / 2, r() * n], [n - 8, r() * n]], 4, '#3a1c14');
      c.globalAlpha = 1;
      if (r() < 0.09) for (let i = 0; i < 6; i++) disc(c, r() * n, r() * n, 3 + r() * 4, '#8a5a34');
    },
    beyond: (c, r) => {
      c.globalAlpha = 0.2;
      line(c, [[-26, 50], [-30, -30], [-14, -50]], 9, '#d9a560');
      line(c, [[26, 50], [30, -30], [14, -50]], 9, '#d9a560');
      disc(c, 0, 10, 16 + r() * 8, '#c8412f');
      c.globalAlpha = 1;
    },
  },
  attic: {
    void: '#231b33', drape: ['#3a2d52', '#150f20'], trim: '#8562b8', tile: 170, paint: planks(['#8a6f63', '#7d6459', '#94786a'], '#2c2030'),
    beyond: (c, r) => {
      disc(c, 0, 0, 3 + r() * 4, 'rgba(255,236,190,.6)');
      disc(c, 60, 40, 2 + r() * 2, 'rgba(255,236,190,.4)');
    },
  },
  machine: {
    void: '#17121a', drape: ['#3a1c22', '#0d0a10'], trim: '#d9b252', tile: 150,
    paint: (c, n, r, ix, iy) => {
      fill(c, (ix + iy) % 2 ? '#575665' : '#5f5e6e', 0, 0, n, n);
      c.lineWidth = 6;
      c.strokeStyle = 'rgba(20,14,24,.6)';
      c.strokeRect(0, 0, n, n);
      for (const [x, y] of [[14, 14], [n - 14, 14], [14, n - 14], [n - 14, n - 14]] as const) {
        disc(c, x, y, 6, 'rgba(20,14,24,.65)');
        disc(c, x - 1.5, y - 1.5, 3.4, '#a7a3b0');
      }
      const kind = r();
      if (kind < 0.14) for (let i = 0; i < 5; i++) line(c, [[36, 40 + i * 18], [n - 36, 40 + i * 18]], 8, 'rgba(20,14,24,.6)');
      else if (kind < 0.24) {
        ringOf(c, n / 2, n / 2, 34, 6, 'rgba(217,178,82,.6)');
        line(c, [[n / 2 - 24, n / 2], [n / 2 + 24, n / 2]], 6, 'rgba(217,178,82,.6)');
      } else if (kind < 0.32) line(c, [[0, n * 0.7], [n / 2, n * 0.5], [n, n * 0.7]], 7, '#b8433a');
    },
    beyond: (c, r) => {
      const q = 40 + r() * 50;
      ringOf(c, 0, 0, q, 16, 'rgba(194,154,69,.16)', [22, 14]);
      ringOf(c, 0, 0, q * 0.5, 9, 'rgba(194,154,69,.14)');
    },
  },
  jar: {
    void: '#173630', drape: ['#2a5a4c', '#0d2420'], trim: '#a9d3c2', tile: 74,
    paint: (c, n, r) => {
      fill(c, '#3f7466', 0, 0, n, n);
      for (let i = 0; i < 3; i++) {
        const [x, y, q] = [r() * n, r() * n, 20 + r() * 14];
        disc(c, x, y, q + 4, 'rgba(29,20,16,.8)');
        disc(c, x, y, q, ['#d8694a', '#e3a72f', '#5b8fb0', '#efe3c6', '#8562b8', '#c9879c'][Math.floor(r() * 6)]!);
        ringOf(c, x, y, q * 0.7, 2, 'rgba(29,20,16,.35)');
        for (const [a, b] of [[-5, -5], [5, -5], [-5, 5], [5, 5]] as const) disc(c, x + a, y + b, 2.6, INK);
      }
    },
    beyond: (c, r) => line(c, [[0, -80], [r() * 14, 0], [0, 80]], 14, 'rgba(210,245,230,.12)'),
  },
  floor: {
    void: '#120d16', drape: ['#241a2a', '#08060b'], trim: '#6a5a72', tile: 180, paint: planks(['#5a4652', '#4f3d49', '#634e5b'], '#1a121c'),
    beyond: (c, r) => {
      // Moonlight coming down between the boards.
      c.save();
      c.rotate(0.3);
      fill(c, 'rgba(190,205,255,.09)', -6, -140 - r() * 60, 12 + r() * 14, 300);
      c.restore();
    },
  },
};
export const voidColor = (z: Zone) => LOOKS[z.theme].void;

const mood = (ambient: number, glow: number, color: number, size: number, vx: number, vy: number): Mood => ({ ambient, glow, motes: { color, size, vx, vy } });
const MOODS: Partial<Record<Theme, Mood>> = {
  box: mood(0xc8b5bf, 0xffd08a, 0xffe9c0, 2.6, 7, -9),
  quilt: mood(0xf0e6e0, 0xffe8b8, 0xffffff, 4.4, 16, -6),
  drawer: mood(0xbcb2ab, 0xffcf8a, 0xf4e0b0, 2.8, 9, -7),
  laundry: mood(0xe6edf4, 0xfff0c8, 0xffffff, 5, 34, -14),
  pantry: mood(0xc5b1aa, 0xffb868, 0xfff3dc, 2.6, 6, 11),
  attic: mood(0xada8c8, 0xffd890, 0xe6dcff, 2.8, 6, 6),
  machine: mood(0xb2a4af, 0xffa860, 0xffa050, 3, 10, -46),
  jar: mood(0xbdd4cb, 0xe8ffe0, 0xe8fff6, 3.4, 4, -12),
  floor: mood(0x9fa4c4, 0xc8d6ff, 0xc8d6ff, 2.8, 4, 8),
};
const wallOf = (t: Theme): WallPaint => LOOKS[t].wall ?? (WALLS as Partial<Record<Theme, WallPaint>>)[t] ?? WALLS.box;
export const moodOf = (z: Zone): Mood => LOOKS[z.theme].light ?? MOODS[z.theme] ?? MOODS.box!;

/** Loose washes of colour so flats never look like flats. */
function washes(c: Ctx, x: number, y: number, w: number, h: number, n: number, r: Rnd): void {
  for (let i = 0; i < n; i++) {
    const px = x + r() * w;
    const py = y + r() * h;
    const q = 60 + r() * 190;
    const g = c.createRadialGradient(px, py, 0, px, py, q);
    const tint = r() < 0.5 ? '255,236,190' : '52,20,36';
    g.addColorStop(0, `rgba(${tint},${0.05 + r() * 0.08})`);
    g.addColorStop(0.8, `rgba(${tint},.05)`);
    g.addColorStop(1, `rgba(${tint},0)`);
    c.fillStyle = g;
    c.fillRect(px - q, py - q, q * 2, q * 2);
  }
}

/** Add one floor shape, grown by `g`, to a path. */
function shape(p: Path2D, f: Floor, g: number): void {
  if (f.kind === 'rect') p.roundRect(f.x0 - g, f.y0 - g, f.x1 - f.x0 + g * 2, f.y1 - f.y0 + g * 2, CORNER + g);
  else {
    p.moveTo(f.x + f.r + g, f.y);
    p.arc(f.x, f.y, f.r + g, 0, TAU);
  }
}

const ROSE = ['#b9544a', '#cf7a5c', '#d99a5e'];
/** What is embroidered, painted or bolted onto each arena. Origin at its middle. */
const ARENAS: Record<BossKind, (c: Ctx, R: number, r: Rnd) => void> = {
  ...PLACE_ARENAS,
  ...STRAY_RINGS,
  baron: (c, R) => {
    linen(c, R, '#ead9ae');
    // A great rose, stitch by stitch.
    [[10, 420, 150], [8, 270, 120], [6, 135, 90]].forEach(([n, q, size], ring) => {
      for (let i = 0; i < n!; i++) {
        const a = (i / n!) * TAU + q!;
        for (const s of [size!, size! * 0.62]) stitched(c, Math.cos(a) * q!, Math.sin(a) * q!, s * 0.95, s * 0.62, a, ROSE[ring]!, 8);
      }
    });
    for (let i = 0; i < 10; i++) {
      const a = ((i + 0.5) / 10) * TAU + 0.8;
      stitched(c, Math.cos(a) * 610, Math.sin(a) * 610, 84, 30, a, '#5d8068', 9);
    }
  },
  mangle: (c, R, r) => {
    disc(c, 0, 0, R, '#a9c0c4');
    for (let q = R - 60; q > 120; q -= 74) ringOf(c, 0, 0, q, 7, 'rgba(60,90,104,.3)');
    for (let i = 0; i < 24; i++) line(c, [[Math.cos((i / 24) * TAU) * (R - 30), Math.sin((i / 24) * TAU) * (R - 30)], [Math.cos((i / 24) * TAU) * (R - 100), Math.sin((i / 24) * TAU) * (R - 100)]], 9, 'rgba(60,90,104,.35)');
    disc(c, 0, 0, 118, INK);
    disc(c, 0, 0, 108, '#8d98a4');
    for (let i = 0; i < 12; i++) disc(c, Math.cos((i / 12) * TAU) * 70, Math.sin((i / 12) * TAU) * 70, 13, INK);
    disc(c, 0, 0, 18, INK);
    for (let i = 0; i < 70; i++) {
      const [a, d, q] = [r() * TAU, Math.sqrt(r()) * R, 8 + r() * 26];
      ringOf(c, Math.cos(a) * d, Math.sin(a) * d, q, 4, 'rgba(255,255,255,.55)');
    }
  },
  kettle: (c, R) => {
    disc(c, 0, 0, R, '#4b4350');
    for (const [q, color] of [[R - 40, '#6b6470'], [560, '#c25a34'], [440, '#5b5361'], [330, '#e0803a'], [210, '#5b5361'], [120, '#f2b04a']] as const) {
      ringOf(c, 0, 0, q, 34, INK);
      ringOf(c, 0, 0, q, 23, color);
    }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      line(c, [[Math.cos(a) * 70, Math.sin(a) * 70], [Math.cos(a) * (R - 30), Math.sin(a) * (R - 30)]], 26);
      line(c, [[Math.cos(a) * 74, Math.sin(a) * 74], [Math.cos(a) * (R - 34), Math.sin(a) * (R - 34)]], 13, '#3b3340');
    }
  },
  jack: (c, R) => {
    disc(c, 0, 0, R, '#e9c179');
    for (let i = 0; i < 16; i += 2) {
      c.beginPath();
      c.moveTo(0, 0);
      c.arc(0, 0, R, (i / 16) * TAU, ((i + 1) / 16) * TAU);
      c.fillStyle = '#c8524a';
      c.fill();
    }
    ringOf(c, 0, 0, R - 40, 48, '#5a3a86');
    for (let i = 0; i < 28; i++) starAt(c, Math.cos((i / 28) * TAU) * (R - 40), Math.sin((i / 28) * TAU) * (R - 40), 17, '#f2c230');
    disc(c, 0, 0, 236, INK);
    disc(c, 0, 0, 226, '#5a3a86');
    starAt(c, 0, 0, 210, '#f2c230');
  },
  stitcher: (c, R, r) => {
    // The needle plate: brushed steel, seam guides, and a slot down the middle.
    disc(c, 0, 0, R, '#a5a7b2');
    c.globalAlpha = 0.16;
    for (let i = 0; i < 260; i++) {
      const y = (r() - 0.5) * 2 * R;
      const x = (r() - 0.5) * 2 * R;
      line(c, [[x, y], [x + 90 + r() * 200, y]], 3, r() < 0.5 ? '#ffffff' : '#3b3340');
    }
    c.globalAlpha = 1;
    for (let k = -5; k <= 5; k++) {
      if (!k) continue;
      line(c, [[k * 120, -R], [k * 120, R]], 6, 'rgba(38,35,46,.55)');
      c.font = '46px Ranchers, sans-serif';
      c.textAlign = 'center';
      c.fillStyle = 'rgba(38,35,46,.7)';
      c.fillText(String(Math.abs(k)), k * 120 + 26, 0);
    }
    fill(c, INK, -46, -330, 92, 660);
    fill(c, '#26232e', -34, -318, 68, 636);
    for (let i = 0; i < 11; i++) line(c, [[-26, -290 + i * 58], [26, -270 + i * 58]], 11, '#8d8794');
    stitched(c, 0, 0, R - 46, R - 46, 0, '#c8412f', 12);
  },
  mothking: (c, R, r) => {
    // A rug that has been dined on.
    disc(c, 0, 0, R, '#5b2f45');
    ringOf(c, 0, 0, R - 34, 40, '#8a6a4e');
    ringOf(c, 0, 0, R - 110, 14, '#c9a878', [40, 26]);
    disc(c, 0, 0, 330, '#3a2440');
    ringOf(c, 0, 0, 330, 16, '#c9a878');
    disc(c, 0, 0, 232, '#d9cfae');
    disc(c, 84, -46, 212, '#3a2440');
    for (let i = 0; i < 12; i++) starAt(c, Math.cos((i / 12) * TAU) * 490, Math.sin((i / 12) * TAU) * 490, 30, '#c9a878');
    for (let i = 0; i < 26; i++) {
      const [a, d, q] = [r() * TAU, 170 + Math.sqrt(r()) * (R - 200), 12 + r() * 30];
      disc(c, Math.cos(a) * d, Math.sin(a) * d, q + 6, 'rgba(29,20,16,.75)');
      disc(c, Math.cos(a) * d, Math.sin(a) * d, q, '#120d16');
    }
  },
  biglint: (c, R, r) => {
    linen(c, R, '#a99a86');
    for (let i = 0; i < 40; i++) {
      const [a, d] = [r() * TAU, Math.sqrt(r()) * R * 0.95];
      disc(c, Math.cos(a) * d, Math.sin(a) * d, 14 + r() * 26, 'rgba(176,166,180,.4)');
    }
    stitched(c, 0, 0, R * 0.7, R * 0.7, 0, '#7a6a72', 9);
  },
  snapper: (c, R) => {
    disc(c, 0, 0, R, '#c08a4a');
    for (let q = R - 24; q > 30; q -= 44) ringOf(c, 0, 0, q, 20, 'rgba(120,76,34,.5)', [34, 22]);
  },
  marshal: (c, R) => {
    disc(c, 0, 0, R, '#d3a05a');
    for (let i = -6; i <= 6; i++) line(c, [[-R, i * 62], [0, i * 62 + 22], [R, i * 62]], 5, 'rgba(110,60,20,.3)');
    ringOf(c, 0, 0, R * 0.66, 20, 'rgba(200,65,47,.65)');
    ringOf(c, 0, 0, R * 0.34, 20, 'rgba(200,65,47,.65)');
    line(c, [[-R * 0.8, 0], [R * 0.8, 0]], 14, 'rgba(200,65,47,.5)');
    line(c, [[0, -R * 0.8], [0, R * 0.8]], 14, 'rgba(200,65,47,.5)');
  },
  crackjaw: (c, R) => {
    disc(c, 0, 0, R, '#3d5a86');
    ringOf(c, 0, 0, R - 50, 26, '#c8412f');
    ringOf(c, 0, 0, R - 90, 12, '#f2c230');
    starAt(c, 0, 0, R * 0.5, '#f7e9c8');
  },
};
function linen(c: Ctx, R: number, color: string): void {
  disc(c, 0, 0, R, color);
  c.lineWidth = 1.5;
  c.strokeStyle = 'rgba(120,84,50,.13)';
  for (let i = -R; i < R; i += 9) {
    c.beginPath();
    c.moveTo(i, -R);
    c.lineTo(i, R);
    c.moveTo(-R, i);
    c.lineTo(R, i);
    c.stroke();
  }
}
function stitched(c: Ctx, x: number, y: number, rx: number, ry: number, a: number, color: string, w: number): void {
  c.beginPath();
  c.ellipse(x, y, rx, ry, a, 0, TAU);
  c.setLineDash([22, 9]);
  c.lineWidth = w;
  c.strokeStyle = color;
  c.stroke();
  c.setLineDash([]);
}

function paintArena(c: Ctx, a: Arena, trim: string, r: Rnd): void {
  c.save();
  c.translate(a.x, a.y);
  disc(c, 0, 0, a.r + 40, INK);
  disc(c, 0, 0, a.r + 34, '#8d5527');
  disc(c, 0, 0, a.r + 22, trim);
  disc(c, 0, 0, a.r + 5, INK);
  c.beginPath();
  c.arc(0, 0, a.r, 0, TAU);
  c.clip();
  c.save();
  // Turned back to face the camera, so pictures and lettering are the right way up.
  c.rotate(-Math.PI / 4);
  ARENAS[a.id](c, a.r, r);
  c.restore();
  washes(c, -a.r, -a.r, a.r * 2, a.r * 2, 40, r);
  const edge = c.createRadialGradient(0, 0, a.r * 0.72, 0, 0, a.r);
  edge.addColorStop(0, 'rgba(50,20,30,0)');
  edge.addColorStop(1, 'rgba(50,20,30,.38)');
  c.fillStyle = edge;
  c.fillRect(-a.r, -a.r, a.r * 2, a.r * 2);
  c.restore();
}

/** The dark a long way under the floor: a square that repeats. `near` is the clearer, closer layer. */
export const DEEP = 1024;
export function drawDeep(c: Ctx, zone: Zone, near: boolean): void {
  const look = LOOKS[zone.theme];
  const r = pen(near ? 91 : 17);
  /** Draw something near an edge again on the far side, so the seams never show. */
  const wrapped = (x: number, y: number, k: number, seed: number, draw: (r: Rnd) => void) => {
    for (const dx of [-DEEP, 0, DEEP]) {
      for (const dy of [-DEEP, 0, DEEP]) {
        c.save();
        c.translate(x + dx, y + dy);
        c.scale(k, k * SQUASH);
        draw(pen(seed));
        c.restore();
      }
    }
  };
  if (!near) {
    fill(c, look.void, 0, 0, DEEP, DEEP);
    for (let i = 0; i < 9; i++) {
      const q = 170 + r() * 190;
      const g = c.createRadialGradient(0, 0, 0, 0, 0, q);
      const color = (look.deep ?? look.drape)[i % 2]!;
      g.addColorStop(0, color);
      g.addColorStop(1, `${color}00`);
      wrapped(r() * DEEP, r() * DEEP, 1, 1, () => {
        c.fillStyle = g;
        c.fillRect(-q, -q, q * 2, q * 2);
      });
    }
  }
  for (let i = 0; i < (near ? 9 : 14); i++) wrapped(r() * DEEP, r() * DEEP, near ? 1.9 : 1.1, i + 40, (q) => look.beyond(c, q));
}

/** The edges of the floor as they stand with these doors open. */
export function edges(zone: Zone, open: number): { floors: Floor[]; runs: Run[] } {
  const floors = zone.floor.filter((_, i) => open & (1 << i));
  const tall = (f: Floor) => {
    // Out in the open a wall is only a fence, so you can see the next island from this one.
    if (zone.theme === 'quilt') return 46;
    if (f.kind === 'rect') return Math.min(f.x1 - f.x0, f.y1 - f.y0) < 240 ? 66 : 176;
    return f.r > 600 ? 280 : 200;
  };
  return { floors, runs: rim(floors, 20, (i) => tall(floors[i]!)) };
}

/** Paint a zone once per state of its doors, as the camera sees it. Outside the floor stays clear. */
export function drawGround(c: Ctx, zone: Zone, open: number): void {
  const look = LOOKS[zone.theme];
  const r = pen(zone.id.length * 37 + 42);
  const { floors, runs } = edges(zone, open);
  // Far things first: a side can hang in front of the room below it, never over its floor.
  const deep = [...runs].sort((a, b) => a.pts[0]!.y - b.pts[0]!.y);
  for (const run of deep) if (!run.wall) hem(c, run, look.drape, DEPTH);
  c.save();
  c.transform(...ONTO_FLOOR);
  const grown = (g: number) => {
    const p = new Path2D();
    for (const f of floors) shape(p, f, g);
    return p;
  };
  for (const [g, color] of [[20, INK], [14, look.trim], [5, INK]] as const) {
    c.fillStyle = color;
    c.fill(grown(g));
  }
  c.save();
  c.clip(grown(0));
  const n = look.tile;
  for (const f of floors) {
    const [x0, y0, x1, y1] = f.kind === 'rect' ? [f.x0, f.y0, f.x1, f.y1] : [f.x - f.r, f.y - f.r, f.x + f.r, f.y + f.r];
    if (f.kind === 'circle' && zone.arenas.some((a) => a.x === f.x && a.y === f.y)) continue;
    c.save();
    c.beginPath();
    c.rect(x0, y0, x1 - x0, y1 - y0);
    c.clip();
    for (let iy = Math.floor(y0 / n); iy * n < y1; iy++) {
      for (let ix = Math.floor(x0 / n); ix * n < x1; ix++) {
        c.save();
        c.translate(ix * n, iy * n);
        c.beginPath();
        c.rect(0, 0, n + 0.5, n + 0.5);
        c.clip();
        // Seeded by place, so overlapping floors agree about what is where.
        look.paint(c, n, pen(((ix + 500) * 7919 + (iy + 500) * 104_729) % 1_000_003), ix + 1000, iy + 1000);
        c.restore();
      }
    }
    c.restore();
  }
  for (const f of floors) {
    const [x0, y0, x1, y1] = f.kind === 'rect' ? [f.x0, f.y0, f.x1, f.y1] : [f.x - f.r, f.y - f.r, f.x + f.r, f.y + f.r];
    washes(c, x0, y0, x1 - x0, y1 - y0, Math.ceil(((x1 - x0) * (y1 - y0)) / 34_000), r);
  }
  for (const l of zone.lamps) {
    const glow = c.createRadialGradient(l.x, l.y, 10, l.x, l.y, 330);
    glow.addColorStop(0, 'rgba(255,232,150,.6)');
    glow.addColorStop(1, 'rgba(255,220,130,0)');
    c.fillStyle = glow;
    c.fillRect(l.x - 330, l.y - 330, 660, 660);
  }
  c.restore();
  // Nobody gets to see a room behind a wall until the wall is down.
  const rings = zone.arenas.filter((a) => floors.some((f) => f.kind === 'circle' && f.x === a.x && f.y === a.y));
  for (const a of rings) paintArena(c, a, look.trim, r);
  // Re-lay the ends of the paths that run into an arena, so the rim reads as a doorway.
  for (const a of rings) {
    for (const f of floors) {
      if (f.kind !== 'rect') continue;
      const cx = (f.x0 + f.x1) / 2;
      const cy = (f.y0 + f.y1) / 2;
      const vertical = f.y1 - f.y0 > f.x1 - f.x0;
      const ex = vertical ? cx : Math.abs(f.x0 - a.x) < Math.abs(f.x1 - a.x) ? f.x0 : f.x1;
      const ey = vertical ? (Math.abs(f.y0 - a.y) < Math.abs(f.y1 - a.y) ? f.y0 : f.y1) : cy;
      const d = Math.hypot(ex - a.x, ey - a.y);
      if (d > a.r + 60 || d < a.r - 330) continue;
      c.save();
      c.beginPath();
      if (vertical) c.rect(f.x0, Math.min(ey, a.y + Math.sign(cy - a.y) * (a.r - 26)) - 0, f.x1 - f.x0, 90);
      else c.rect(Math.min(ex, a.x + Math.sign(cx - a.x) * (a.r + 60)) - 20, f.y0, 110, f.y1 - f.y0);
      c.clip();
      c.globalAlpha = 0.92;
      fill(c, look.trim, f.x0 - 200, f.y0 - 200, f.x1 - f.x0 + 400, f.y1 - f.y0 + 400);
      c.globalAlpha = 1;
      for (let k = -40; k < 40; k++) {
        if (vertical) line(c, [[f.x0, ey + k * 18], [f.x1, ey + k * 18]], 4, 'rgba(40,18,20,.35)');
        else line(c, [[ex + k * 18, f.y0], [ex + k * 18, f.y1]], 4, 'rgba(40,18,20,.35)');
      }
      c.restore();
    }
  }
  c.restore();
  const walls = deep.filter((q) => q.wall);
  // The floor darkens where it meets a wall.
  c.save();
  const onPage = new Path2D();
  onPage.addPath(grown(4), new DOMMatrix([...ONTO_FLOOR]));
  c.clip(onPage);
  c.lineCap = c.lineJoin = 'round';
  c.strokeStyle = 'rgba(40,12,36,.055)';
  const feet = new Path2D();
  for (const run of walls) run.pts.forEach((p, i) => (i ? feet.lineTo(p.x, p.y) : feet.moveTo(p.x, p.y)));
  for (const width of [170, 145, 120, 96, 74, 54, 36, 20]) {
    c.lineWidth = width;
    c.stroke(feet);
  }
  c.restore();
  walls.forEach((run, i) => {
    const f = floors[run.floor]!;
    const arena = f.kind === 'circle' ? zone.arenas.find((a) => a.x === f.x && a.y === f.y) : undefined;
    raise(c, run, (arena && { ...STAGES, ...PLACE_STAGES }[arena.id]) ?? wallOf(zone.theme), look.trim, i + 1);
  });
}
