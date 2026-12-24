import { TAU } from '../../../sim/math.ts';
import type { BossKind } from '../../../sim/types.ts';
import type { Place } from '../../../sim/voyage.ts';
import { disc, fill, ringOf, starAt } from '../brush.ts';
import type { Look, Rnd } from '../ground.ts';
import { INK, blob, blobPath, gouache, line, round, star, type Ctx, type Pt } from '../ink.ts';
import { curtain, type WallPaint } from '../walls.ts';

/** A soft-edged closed shape with no ink round it, for things painted on a floor. */
const daub = (c: Ctx, pts: Pt[], color: string) => {
  blobPath(c, pts);
  c.fillStyle = color;
  c.fill();
};
const ringPts = (x: number, y: number, rx: number, ry: number, n: number, at: (i: number) => number): Pt[] =>
  Array.from({ length: n }, (_, i): Pt => [x + Math.cos((i / n) * TAU) * rx * at(i), y + Math.sin((i / n) * TAU) * ry * at(i)]);
const flake = (c: Ctx, x: number, y: number, q: number, color: string, w = 4) => {
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * TAU;
    const [ux, uy] = [Math.cos(a), Math.sin(a)];
    line(c, [[x, y], [x + ux * q, y + uy * q]], w, color);
    for (const s of [-1, 1]) line(c, [[x + ux * q * 0.6, y + uy * q * 0.6], [x + Math.cos(a + s * 0.5) * q * 0.86, y + Math.sin(a + s * 0.5) * q * 0.86]], w * 0.8, color);
  }
};
const leaf = (c: Ctx, x: number, y: number, a: number, q: number, color: string) => {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  daub(c, [[0, 0], [q * 0.4, -q * 0.3], [q, 0], [q * 0.4, q * 0.3]], color);
  line(c, [[2, 0], [q * 0.8, 0]], Math.max(1.5, q * 0.04), 'rgba(20,40,20,.35)');
  c.restore();
};
/** The scalloped edge of a doily. */
const lace = (c: Ctx, R: number, color: string) => {
  const n = Math.round(R / 13);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    ringOf(c, Math.cos(a) * (R - 34), Math.sin(a) * (R - 34), 30, 6, color);
    disc(c, Math.cos(a) * (R - 34), Math.sin(a) * (R - 34), 9, color);
  }
};

const slab = (c: Ctx, color: string, x: number, y: number, w: number, h: number) => fill(c, color, x, y, w, h);

/** Back walls. The foot is y = 0 and up is negative. */
const WALLS: Record<Place, WallPaint> = {
  // Curved glass, snow heaped against it, a town painted on the far side.
  globe: (c, w, h, r, i) => {
    slab(c, 'rgba(150,200,232,.5)', 0, -h, w + 0.5, h);
    const roof = 34 + r() * 40;
    if (h > 110) {
      slab(c, 'rgba(38,70,112,.6)', w * 0.14, -40 - roof, w * 0.6, roof + 40);
      c.beginPath();
      c.moveTo(w * 0.06, -40 - roof);
      c.lineTo(w * 0.44, -72 - roof);
      c.lineTo(w * 0.82, -40 - roof);
      c.closePath();
      c.fillStyle = 'rgba(240,248,253,.9)';
      c.fill();
      if (i % 3) slab(c, '#ffd98a', w * 0.36, -24 - roof, 13, 16);
    }
    if (i % 3 === 0) slab(c, 'rgba(255,255,255,.4)', w * 0.2, -h, 12, h);
    if (i % 3 === 1) slab(c, 'rgba(255,255,255,.22)', w * 0.55, -h, 26, h);
    blob(c, round(w * 0.3, -4, w * 0.5, 26 + r() * 14, r, 0.04), '#f3f9fc', { line: 5, shade: 0.12 });
    blob(c, round(w * 0.85, -2, w * 0.34, 18 + r() * 10, r, 0.04), '#fbfdff', { line: 5, shade: 0.12 });
    slab(c, INK, 0, -2, w + 0.5, 4);
  },
  // Mud brick with a painted band, and arched windows onto the evening.
  spice: (c, w, h, r, i) => {
    slab(c, '#c4713a', 0, -h, w + 0.5, h);
    for (let y = 0, k = 0; y < h; y += 26, k++) for (let x = k % 2 ? -w / 4 : 0; x < w; x += w / 2) {
      const [a, b] = [Math.max(0, x + 2), Math.min(w, x + w / 2 - 2)];
      if (r() < 0.6) slab(c, ['#cf8046', '#b9652f', '#d68c50'][Math.floor(r() * 3)]!, a, -y - 24, b - a, 22);
    }
    slab(c, INK, 0, -62, w + 0.5, 36);
    slab(c, '#2f7f7a', 0, -58, w + 0.5, 28);
    for (const x of [w * 0.25, w * 0.75]) starAt(c, x, -44, 11, '#f0b23c');
    if (i % 4 !== 1 || h < 170) return;
    const arch = (q: number, color: string) => {
      c.beginPath();
      c.moveTo(w / 2 - q, -84);
      c.lineTo(w / 2 - q, -h * 0.62);
      c.quadraticCurveTo(w / 2 - q, -h * 0.62 - q, w / 2, -h * 0.62 - q * 1.7);
      c.quadraticCurveTo(w / 2 + q, -h * 0.62 - q, w / 2 + q, -h * 0.62);
      c.lineTo(w / 2 + q, -84);
      c.closePath();
      c.fillStyle = color;
      c.fill();
    };
    arch(35, INK);
    arch(29, '#f0b23c');
    arch(21, '#7a2a4a');
    disc(c, w / 2 + 3, -h * 0.6, 9, '#ffe0a0');
  },
  // The side of the tank: water, weed, and a waterline.
  reef: (c, w, h, r, i) => {
    slab(c, '#1f7f90', 0, -h, w + 0.5, h);
    slab(c, 'rgba(120,220,220,.25)', 0, -h, w + 0.5, h * 0.4);
    slab(c, 'rgba(235,255,250,.75)', 0, -h + 6, w + 0.5, 6);
    for (let k = 0; k < 3; k++) {
      const [x, t, s] = [10 + r() * (w - 20), Math.min(h - 40, 60 + r() * 90), r() < 0.5 ? 9 : -9];
      for (const [q, color] of [[17, INK], [10, ['#4fae7a', '#2f8f6c', '#d8694a'][Math.floor(r() * 3)]!]] as const) line(c, [[x, 0], [x + s, -t * 0.35], [x - s, -t * 0.7], [x + s * 0.6, -t]], q, color);
    }
    for (let k = 0; k < 3; k++) ringOf(c, r() * w, -40 - r() * (h - 50), 4 + r() * 6, 3, 'rgba(235,255,250,.7)');
    if (i % 4 === 2 && h > 130) {
      // Somebody swimming by outside.
      const y = -h * 0.66;
      blob(c, [[w * 0.2, y], [w * 0.02, y - 16], [w * 0.05, y], [w * 0.02, y + 16]], '#f0902c', { line: 4 });
      gouache(c, () => blobPath(c, round(w * 0.5, y, 28, 18, r, 0.01)), '#f7b23c', { line: 5, dx: -4, dy: -4 });
      disc(c, w * 0.66, y - 4, 4, INK);
    }
    if (i % 3 === 0) slab(c, 'rgba(255,255,255,.2)', w * 0.3, -h, 15, h);
  },
  // Greenhouse panes on white iron, and the jungle pressing to get in.
  jungle: (c, w, h, r, i) => {
    slab(c, '#a9d8c0', 0, -h, w + 0.5, h);
    for (let k = 0; k < 6; k++) leaf(c, r() * w, -r() * h * 0.7, -0.4 - r() * 2.3, 46 + r() * 40, ['rgba(60,130,80,.75)', 'rgba(90,160,90,.7)', 'rgba(40,100,66,.8)'][k % 3]!);
    for (const x of [0, w / 2]) line(c, [[x, -h], [x, 0]], 11), line(c, [[x, -h], [x, 0]], 5, '#eef3e6');
    for (let y = 78; y < h; y += 74) line(c, [[0, -y], [w, -y]], 10), line(c, [[0, -y], [w, -y]], 4.5, '#eef3e6');
    slab(c, INK, 0, -46, w + 0.5, 46);
    for (let x = 0, k = 0; x < w - 1; x += w / 3, k++) for (const y of [0, 21]) slab(c, (k + i + y) % 2 ? '#a5523c' : '#b8664a', x + 2, -y - 21, w / 3 - 4, 18);
    if (i % 3 === 1) {
      const t = Math.min(h - 10, 130);
      for (const [q, color] of [[12, INK], [6, '#4d8240']] as const) line(c, [[w * 0.3, -h], [w * 0.42, -h + t * 0.5], [w * 0.3, -h + t]], q, color);
      star(c, w * 0.3, -h + t, 14, '#ea7f9e', 5);
      disc(c, w * 0.3, -h + t, 5, '#f2c230');
    }
  },
  // Painted flats: paper clouds on wires in front of the night.
  moon: (c, w, h, r, i) => {
    slab(c, '#23285e', 0, -h, w + 0.5, h);
    for (let k = 0; k < 6; k++) disc(c, r() * w, -30 - r() * (h - 34), 1.6 + r() * 2.4, '#dfe4ff');
    if (i % 2 === 0 && h > 120) {
      const y = -h * (0.42 + r() * 0.25);
      line(c, [[w / 2, -h], [w / 2, y]], 2.5, 'rgba(246,227,161,.8)');
      star(c, w / 2, y, 16 + r() * 7, '#f6d25a');
    }
    for (const [y, color] of [[54, '#5a62b4'], [28, '#8890dc']] as const) {
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(0, -y);
      for (let k = 0; k < 2; k++) c.quadraticCurveTo(((k + 0.5) * w) / 2, -y - 40, ((k + 1) * w) / 2, -y);
      c.lineTo(w, 0);
      c.closePath();
      c.fillStyle = color;
      c.fill();
      c.beginPath();
      c.moveTo(0, -y);
      for (let k = 0; k < 2; k++) c.quadraticCurveTo(((k + 0.5) * w) / 2, -y - 40, ((k + 1) * w) / 2, -y);
      c.lineWidth = 5;
      c.strokeStyle = INK;
      c.stroke();
    }
  },
};

export const PLACE_LOOKS: Record<Place, Look> = {
  // Ice over deep blue water, under a dome of glass.
  globe: {
    wall: WALLS.globe,
    light: { ambient: 0xc4d4ee, glow: 0xffe2a8, motes: { color: 0xffffff, size: 4.4, vx: 26, vy: 34 } },
    void: '#16304e', drape: ['#2f5d8a', '#0f2138'], trim: '#e8f4fa', tile: 170,
    paint: (c, n, r, ix, iy) => {
      fill(c, (ix + iy) % 2 ? '#a9d2e6' : '#b5dbec', 0, 0, n, n);
      for (let i = 0; i < 3; i++) line(c, [[r() * n, r() * n], [r() * n, r() * n]], 5 + r() * 9, 'rgba(255,255,255,.32)');
      if (r() < 0.4) {
        // A crack, with the dark showing through.
        const [x, y] = [r() * n, r() * n];
        line(c, [[x, y], [x + 26, y + 18]], 4, 'rgba(38,84,128,.55)');
        line(c, [[x + 26, y + 18], [x + 34, y + 52]], 3, 'rgba(38,84,128,.5)');
        line(c, [[x + 26, y + 18], [x + 62, y + 12]], 2.5, 'rgba(38,84,128,.45)');
      }
      if (r() < 0.5) {
        const [x, y, q] = [r() * n, r() * n, 26 + r() * 34];
        daub(c, ringPts(x, y, q * 1.4, q * 0.8, 9, () => 0.8 + r() * 0.35), 'rgba(250,253,255,.85)');
      }
      if (r() < 0.12) flake(c, n / 2, n / 2, 40, 'rgba(255,255,255,.75)');
    },
    beyond: (c, r) => {
      const q = 60 + r() * 90;
      daub(c, ringPts(0, 0, q * 1.7, q * 0.8, 10, () => 0.8 + r() * 0.3), 'rgba(214,236,248,.14)');
      disc(c, q, -q, 7 + r() * 6, 'rgba(255,255,255,.4)');
    },
  },
  // Cinnamon dunes and a caravan rug or two.
  spice: {
    wall: WALLS.spice,
    light: { ambient: 0xf0d0b0, glow: 0xffc070, motes: { color: 0xffd08a, size: 2.8, vx: 44, vy: 6 } },
    void: '#6d2415', drape: ['#a8421f', '#4a160f'], trim: '#f0b23c', tile: 180,
    paint: (c, n, r, ix, iy) => {
      fill(c, (ix + iy) % 2 ? '#dc8f42' : '#e2994a', 0, 0, n, n);
      for (let k = 0; k < 4; k++) {
        const y = 22 + k * 45 + r() * 10;
        line(c, [[-6, y], [n / 2, y - 26 + r() * 14], [n + 6, y]], 5, 'rgba(150,66,26,.3)');
        line(c, [[-6, y + 7], [n / 2, y - 19], [n + 6, y + 7]], 3, 'rgba(255,226,160,.35)');
      }
      const kind = r();
      const [x, y] = [30 + r() * (n - 60), 30 + r() * (n - 60)];
      if (kind < 0.1) starAt(c, x, y, 20, '#7a3a1c');
      else if (kind < 0.24) for (let i = 0; i < 7; i++) disc(c, x + r() * 60 - 30, y + r() * 60 - 30, 4 + r() * 3, i % 2 ? '#3a1a14' : '#c8321f');
      else if (kind < 0.32) {
        c.save();
        c.translate(x, y);
        c.rotate(r() * TAU);
        for (const [q, color] of [[17, INK], [12, '#a5562a']] as const) line(c, [[-34, 0], [34, 0]], q, color);
        line(c, [[-34, -2], [34, -2]], 3, '#d98a4e');
        c.restore();
      } else if (kind < 0.42) daub(c, ringPts(x, y, 44, 26, 8, () => 0.8 + r() * 0.3), 'rgba(196,62,26,.45)');
    },
    beyond: (c, r) => {
      const q = 120 + r() * 160;
      daub(c, [[-q, 30], [-q * 0.3, -50 - r() * 40], [q * 0.4, -20], [q, 30], [0, 50]], 'rgba(240,170,90,.16)');
    },
  },
  // Aquarium gravel, painted shells, light wobbling down from above.
  reef: {
    wall: WALLS.reef,
    light: { ambient: 0xa8d4dc, glow: 0xd8fff0, motes: { color: 0xd8fff8, size: 3.6, vx: 4, vy: -26 } },
    void: '#0d3d4d', drape: ['#1c6f80', '#082733'], trim: '#ff9d7a', tile: 150,
    paint: (c, n, r) => {
      fill(c, '#d9c795', 0, 0, n, n);
      for (let i = 0; i < 26; i++) disc(c, r() * n, r() * n, 5 + r() * 6, ['#e8dbb0', '#c9b27c', '#8fc9c2', '#f0a98c', '#b7a1cf'][Math.floor(r() * 5)]!);
      fill(c, 'rgba(30,130,150,.34)', 0, 0, n, n);
      // Caustics.
      for (let i = 0; i < 3; i++) {
        const [x, y] = [r() * n, r() * n];
        line(c, [[x - 40, y], [x, y - 24 + r() * 12], [x + 40, y + 4]], 5, 'rgba(225,255,245,.3)');
      }
      const kind = r();
      const [x, y] = [n / 2, n / 2];
      if (kind < 0.12) {
        disc(c, x, y, 26, INK);
        for (let i = -3; i <= 3; i++) line(c, [[x, y + 18], [x + i * 6.5, y - 18 + Math.abs(i) * 4]], 6, i % 2 ? '#ffd9c2' : '#ff9d7a');
      } else if (kind < 0.22) starAt(c, x, y, 26, '#e8604f');
    },
    beyond: (c, r) => {
      for (let i = 0; i < 5; i++) ringOf(c, r() * 120 - 60, -i * 40, 9 + r() * 20, 5, 'rgba(200,245,245,.2)');
      line(c, [[-60, 120], [-20 + r() * 40, 0], [-60, -120]], 26, 'rgba(80,190,150,.13)');
    },
  },
  // Terracotta tiles that the garden has nearly taken back.
  jungle: {
    wall: WALLS.jungle,
    light: { ambient: 0xccdcb8, glow: 0xffe8a0, motes: { color: 0xe8ff9a, size: 3, vx: 8, vy: -8 } },
    void: '#123322', drape: ['#2c6a3c', '#0a2016'], trim: '#c4683c', tile: 140,
    paint: (c, n, r, ix, iy) => {
      fill(c, (ix + iy) % 2 ? '#a9654a' : '#b57052', 0, 0, n, n);
      c.lineWidth = 9;
      c.strokeStyle = '#4f7a3c';
      c.strokeRect(0, 0, n, n);
      const [x, y] = [r() * n, r() * n];
      if (r() < 0.62) daub(c, ringPts(x, y, 48, 38, 9, () => 0.7 + r() * 0.5), ['#5f9447', '#6fa650', '#4d8240'][Math.floor(r() * 3)]!);
      if (r() < 0.4) for (let i = 0; i < 4; i++) leaf(c, x, y, r() * TAU, 34 + r() * 24, r() < 0.5 ? '#7fbb57' : '#3f7a3e');
      if (r() < 0.14) for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU;
        disc(c, n / 2 + Math.cos(a) * 11, n / 2 + Math.sin(a) * 11, 9, '#f6d9ec');
      }
      if (r() < 0.14) disc(c, n / 2, n / 2, 7, '#f2c230');
    },
    beyond: (c, r) => {
      for (let i = 0; i < 6; i++) leaf(c, 0, 0, (i / 6) * TAU + r(), 110 + r() * 90, 'rgba(90,170,90,.13)');
    },
  },
  // Midnight-blue sugar paper with a pencilled star chart.
  moon: {
    wall: WALLS.moon,
    light: { ambient: 0xa8acdc, glow: 0xfff0b0, motes: { color: 0xfff0b0, size: 3.2, vx: -6, vy: 12 } },
    void: '#0f1230', drape: ['#2b2f66', '#090a1f'], trim: '#f6e3a1', tile: 190,
    paint: (c, n, r, ix, iy) => {
      fill(c, (ix + iy) % 2 ? '#3f4690' : '#454c98', 0, 0, n, n);
      line(c, [[0, 0], [n, 0]], 2.5, 'rgba(190,200,255,.22)');
      line(c, [[0, 0], [0, n]], 2.5, 'rgba(190,200,255,.22)');
      const pts = Array.from({ length: 3 }, (): Pt => [20 + r() * (n - 40), 20 + r() * (n - 40)]);
      if (r() < 0.45) for (let i = 0; i < 2; i++) {
        c.setLineDash([9, 8]);
        line(c, [pts[i]!, pts[i + 1]!], 2.5, 'rgba(246,227,161,.6)');
        c.setLineDash([]);
      }
      pts.forEach(([x, y], i) => (r() < 0.5 ? starAt(c, x, y, i ? 9 : 15, '#f6e3a1') : disc(c, x, y, 3.5, '#dfe4ff')));
      if (r() < 0.1) {
        ringOf(c, n / 2, n / 2, 40, 6, 'rgba(246,227,161,.45)');
        ringOf(c, n / 2, n / 2, 24, 4, 'rgba(246,227,161,.45)', [8, 7]);
      }
    },
    beyond: (c, r) => {
      if (r() < 0.5) daub(c, [[-110, 20], [-60, -34], [0, -14], [50, -44], [120, 18], [0, 34]], 'rgba(150,160,230,.14)');
      else starAt(c, 0, 0, 12 + r() * 18, 'rgba(246,227,161,.45)');
    },
  },
};

type Arena = (c: Ctx, R: number, r: Rnd) => void;
export type Away = Extract<BossKind, 'tusk' | 'cayenne' | 'octavo' | 'flora' | 'lune' | 'slump' | 'humps' | 'pinch' | 'stag' | 'comet'>;

export const PLACE_ARENAS: Record<Away, Arena> = {
  // A frozen harbour with the ship's compass caught in it.
  tusk: (c, R, r) => {
    disc(c, 0, 0, R, '#8fc3de');
    for (let i = 0; i < 26; i++) {
      const [a, d] = [r() * TAU, Math.sqrt(r()) * R];
      line(c, [[Math.cos(a) * d - 60, Math.sin(a) * d], [Math.cos(a) * d + 60, Math.sin(a) * d - 26]], 6 + r() * 12, 'rgba(255,255,255,.35)');
    }
    ringOf(c, 0, 0, R - 70, 26, '#e8f4fa');
    ringOf(c, 0, 0, R - 116, 8, '#2f5d8a', [34, 18]);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU;
      const q = i % 4 === 0 ? 430 : i % 2 ? 190 : 300;
      for (const s of [-1, 1]) {
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(Math.cos(a + s * 0.2) * q * 0.28, Math.sin(a + s * 0.2) * q * 0.28);
        c.lineTo(Math.cos(a) * q, Math.sin(a) * q);
        c.closePath();
        c.fillStyle = s > 0 ? '#2f5d8a' : '#e8f4fa';
        c.fill();
      }
    }
    disc(c, 0, 0, 58, INK);
    disc(c, 0, 0, 49, '#c8412f');
    flake(c, 0, 0, 38, '#fff', 6);
    for (let i = 0; i < 9; i++) {
      const a = r() * TAU;
      let [x, y] = [Math.cos(a) * (R - 40), Math.sin(a) * (R - 40)];
      for (let k = 0; k < 4; k++) {
        const [nx, ny] = [x * 0.86 + (r() - 0.5) * 80, y * 0.86 + (r() - 0.5) * 80];
        line(c, [[x, y], [nx, ny]], 8 - k * 1.6, 'rgba(38,84,128,.6)');
        [x, y] = [nx, ny];
      }
    }
  },
  // A round carpet laid over hot sand, tassels and all.
  cayenne: (c, R) => {
    disc(c, 0, 0, R, '#8f2a1c');
    for (const [q, w, color, dash] of [[R - 36, 40, '#f0b23c', []], [R - 78, 10, '#2f7f7a', [26, 16]], [R - 190, 60, '#c8412f', []], [R - 190, 10, '#ffe0a0', [10, 18]], [330, 30, '#2f7f7a', []], [240, 9, '#f0b23c', [18, 12]]] as const) ringOf(c, 0, 0, q, w, color, [...dash]);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      c.save();
      c.rotate(a);
      // Chillies chasing each other round the border.
      daub(c, [[R - 236, -34], [R - 212, -10], [R - 206, 34], [R - 226, 60], [R - 234, 20]], '#f0702c');
      line(c, [[R - 228, -36], [R - 240, -58]], 9, '#5f8f3a');
      daub(c, [[150, 0], [190, -26], [240, 0], [190, 26]], i % 2 ? '#f0b23c' : '#d8572c');
      c.restore();
    }
    disc(c, 0, 0, 128, INK);
    disc(c, 0, 0, 118, '#f0b23c');
    starAt(c, 0, 0, 108, '#c8321f');
    disc(c, 0, 0, 34, '#ffe0a0');
  },
  // The lecture theatre: chalk diagrams on slate, a porthole in the middle.
  octavo: (c, R, r) => {
    disc(c, 0, 0, R, '#1f5a66');
    for (let q = R - 50; q > 200; q -= 110) ringOf(c, 0, 0, q, 34, q % 220 > 110 ? '#2a7080' : '#256673');
    const chalk = 'rgba(235,250,240,.72)';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      // Eight arms, reaching.
      c.save();
      c.rotate(a);
      line(c, [[170, 0], [330, 96], [430, 0]], 26, 'rgba(255,157,122,.5)');
      line(c, [[430, 0], [500, -64], [580, -10]], 17, 'rgba(255,157,122,.5)');
      for (let k = 0; k < 6; k++) disc(c, 210 + k * 38, 26 + Math.sin(k * 0.62) * 34, 7, 'rgba(255,225,205,.7)');
      c.restore();
    }
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU + 0.4;
      const [x, y] = [Math.cos(a) * (R - 110), Math.sin(a) * (R - 110)];
      if (i % 3 === 0) ringOf(c, x, y, 40, 5, chalk, [14, 9]);
      else if (i % 3 === 1) line(c, [[x - 40, y + 26], [x, y - 40], [x + 40, y + 26], [x - 40, y + 26]], 5, chalk);
      else for (let k = 0; k < 3; k++) line(c, [[x - 44, y - 20 + k * 20], [x - 44 + 50 + r() * 40, y - 20 + k * 20]], 5, chalk);
    }
    disc(c, 0, 0, 150, INK);
    disc(c, 0, 0, 140, '#d9a13a');
    disc(c, 0, 0, 104, INK);
    disc(c, 0, 0, 97, '#7cc9d0');
    for (let i = 0; i < 8; i++) disc(c, Math.cos((i / 8) * TAU) * 122, Math.sin((i / 8) * TAU) * 122, 10, '#7a5420');
    line(c, [[-50, -20], [-10, -56], [40, -50]], 14, 'rgba(255,255,255,.6)');
  },
  // A stage of petals.
  flora: (c, R, r) => {
    disc(c, 0, 0, R, '#2f6a3c');
    for (let i = 0; i < 44; i++) leaf(c, 0, 0, (i / 44) * TAU + r() * 0.1, R - 20 - (i % 3) * 40, ['#3f8248', '#357340', '#4c9150'][i % 3]!);
    for (const [n, q, w, color] of [[12, 470, 128, '#a82f56'], [10, 360, 118, '#cf4a72'], [8, 240, 100, '#ea7f9e']] as const) {
      for (let i = 0; i < n; i++) {
        c.save();
        c.rotate(((i + (n % 4) * 0.25) / n) * TAU);
        daub(c, [[40, 0], [q * 0.6, -w], [q, -w * 0.4], [q + 14, 0], [q, w * 0.4], [q * 0.6, w]], INK);
        daub(c, [[46, 0], [q * 0.6, -w + 9], [q - 9, -w * 0.38], [q + 3, 0], [q - 9, w * 0.38], [q * 0.6, w - 9]], color);
        line(c, [[90, 0], [q * 0.8, 0]], 6, 'rgba(255,220,230,.4)');
        c.restore();
      }
    }
    disc(c, 0, 0, 104, INK);
    disc(c, 0, 0, 95, '#f2c230');
    for (let i = 0; i < 34; i++) {
      const [a, d] = [i * 2.4, Math.sqrt(i / 34) * 82];
      disc(c, Math.cos(a) * d, Math.sin(a) * d, 7, '#b9771e');
    }
  },
  // The dark side, and the bright side, cut from the same sheet.
  lune: (c, R, r) => {
    disc(c, 0, 0, R, '#252a63');
    for (let i = 0; i < 90; i++) {
      const [a, d] = [r() * TAU, Math.sqrt(r()) * R];
      disc(c, Math.cos(a) * d, Math.sin(a) * d, 2 + r() * 4, 'rgba(223,228,255,.8)');
    }
    for (const q of [R - 60, R - 190]) ringOf(c, 0, 0, q, 5, 'rgba(246,227,161,.6)', [16, 13]);
    // Its phases, all the way round.
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      const [x, y] = [Math.cos(a) * (R - 125), Math.sin(a) * (R - 125)];
      disc(c, x, y, 46, INK);
      disc(c, x, y, 40, '#f6e3a1');
      c.save();
      c.beginPath();
      c.arc(x, y, 40, 0, TAU);
      c.clip();
      disc(c, x + (i - 6) * 14, y, i === 6 ? 0.1 : 42, '#3a4088');
      c.restore();
    }
    disc(c, 0, 0, 330, INK);
    disc(c, 0, 0, 320, '#f6e3a1');
    for (const [x, y, q] of [[-130, -90, 56], [70, 130, 70], [150, -110, 40], [-60, 160, 32], [-190, 60, 30], [10, -190, 28]] as const) {
      disc(c, x, y, q, '#dcc27a');
      disc(c, x + 6, y + 6, q - 9, '#e8d08c');
    }
    line(c, [[-20, -30], [10, 0], [-20, 30]], 9, '#b8963f');
    line(c, [[-90, -20], [-60, -40], [-30, -24]], 9, '#b8963f');
    line(c, [[40, -24], [70, -40], [100, -20]], 9, '#b8963f');
    line(c, [[-60, 70], [0, 104], [64, 66]], 9, '#b8963f');
  },

  slump: (c, R, r) => {
    disc(c, 0, 0, R, '#dcebf4');
    for (let i = 0; i < 26; i++) {
      const [a, d] = [r() * TAU, Math.sqrt(r()) * R];
      daub(c, ringPts(Math.cos(a) * d, Math.sin(a) * d, 70, 40, 8, () => 0.8 + r() * 0.3), 'rgba(160,200,226,.35)');
    }
    for (let i = 0; i < 8; i++) flake(c, Math.cos((i / 8) * TAU) * R * 0.68, Math.sin((i / 8) * TAU) * R * 0.68, 44, '#8fc3de', 6);
    flake(c, 0, 0, R * 0.4, '#8fc3de', 14);
  },
  humps: (c, R) => {
    disc(c, 0, 0, R, '#2f7f7a');
    ringOf(c, 0, 0, R - 34, 34, '#c8412f');
    ringOf(c, 0, 0, R - 34, 7, '#ffe0a0', [12, 12]);
    for (let i = 0; i < 8; i++) {
      c.save();
      c.rotate((i / 8) * TAU);
      daub(c, [[110, 0], [190, -52], [280, 0], [190, 52]], '#f0b23c');
      daub(c, [[150, 0], [192, -26], [238, 0], [192, 26]], '#8f2a1c');
      c.restore();
    }
    disc(c, 0, 0, 84, '#f0b23c');
    disc(c, 0, 0, 58, '#8f2a1c');
  },
  pinch: (c, R) => {
    // The saucer the teacup came with.
    disc(c, 0, 0, R, '#f4efe2');
    lace(c, R, '#5b7fc4');
    ringOf(c, 0, 0, R * 0.6, 16, '#5b7fc4');
    ringOf(c, 0, 0, R * 0.36, 8, 'rgba(60,70,100,.35)');
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      leaf(c, Math.cos(a) * R * 0.66, Math.sin(a) * R * 0.66, a + 1.2, 60, '#5b7fc4');
      starAt(c, Math.cos(a + 0.3) * R * 0.47, Math.sin(a + 0.3) * R * 0.47, 20, '#e8604f');
    }
  },
  stag: (c, R, r) => {
    disc(c, 0, 0, R, '#5a3d26');
    for (let i = 0; i < 60; i++) {
      const [a, d] = [r() * TAU, Math.sqrt(r()) * R];
      if (i % 3) disc(c, Math.cos(a) * d, Math.sin(a) * d, 8 + r() * 14, i % 2 ? '#6b4a2e' : '#4a3020');
      else leaf(c, Math.cos(a) * d, Math.sin(a) * d, r() * TAU, 50, ['#8a9a3c', '#b5702c', '#6f8a3c'][Math.floor(r() * 3)]!);
    }
    // Lists, for jousting.
    ringOf(c, 0, 0, R - 40, 22, '#f4e7c5', [60, 40]);
    line(c, [[-R * 0.7, 0], [R * 0.7, 0]], 18, '#f4e7c5');
    for (const s of [-1, 1]) starAt(c, s * R * 0.74, 0, 38, '#c8412f');
  },
  comet: (c, R) => {
    disc(c, 0, 0, R, '#33397c');
    // Running tracks, scuffed gold.
    for (let q = R - 40; q > 60; q -= 62) ringOf(c, 0, 0, q, 12, 'rgba(246,227,161,.5)', [90, 26]);
    starAt(c, 0, 0, 92, '#f6e3a1');
    starAt(c, 0, 0, 50, '#ff9d5c');
  },
};


/** Bosses who hang curtains of their own. */
export const PLACE_STAGES: Partial<Record<Away, WallPaint>> = {
  cayenne: curtain(['#a8261a', '#d8572c'], '#f0b23c'),
  flora: curtain(['#2f6a3c', '#a82f56'], '#f6d9ec'),
  lune: curtain(['#2b2f66', '#3a4088'], '#f6e3a1'),
};
