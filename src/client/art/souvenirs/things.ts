import type { ShotKind } from '../../../sim/types.ts';
import { INK, PINK, blob, blobPath, gouache, hose, line, pieEye, round, star, type Ctx, type Pt } from '../ink.ts';

type Draw = (c: Ctx, i: number, r: () => number) => void;
const box = (c: Ctx, x: number, y: number, w: number, h: number, q = 10) => () => {
  c.beginPath();
  c.roundRect(x, y, w, h, q);
};

/** Scenery for the places in the trunk, and the trunk. Origin at the base centre. */
export const PLACE_PROPS: Record<string, Draw> = {
  /** i: 0 = strapped shut, 1.. = open, with somewhere else shining out of it. */
  trunk: (c, i, r) => {
    const open = i > 0;
    const glow = Math.sin(i * 1.05) * 5;
    if (open) {
      gouache(c, () => blobPath(c, [[-84, -66], [-80, -138], [0, -154], [80, -138], [84, -66]]), '#7a4a2c', { line: 7, dx: -7, dy: -7 });
      gouache(c, () => blobPath(c, [[-68, -68], [-64, -124], [0, -136], [64, -124], [68, -68]]), '#c9879c', { line: 4, shade: 0.1 });
      const g = c.createRadialGradient(0, -74, 6, 0, -84, 110 + glow);
      g.addColorStop(0, 'rgba(255,240,170,.95)');
      g.addColorStop(0.6, 'rgba(150,220,230,.35)');
      g.addColorStop(1, 'rgba(150,220,230,0)');
      c.fillStyle = g;
      c.fillRect(-110, -200, 220, 140);
      // Everywhere it has been, trying to get out.
      star(c, -40, -112 - glow, 13, '#f6e3a1');
      blob(c, round(2, -104 + glow, 18, 18, r), '#a9d2e6', { line: 4, dx: -3, dy: -3 });
      blob(c, [[34, -84], [40, -122 - glow], [62, -128 - glow], [56, -92]], '#5f9447', { line: 4 });
    }
    gouache(c, box(c, -90, -70, 180, 70, 9), '#8a5a34', { line: 7, dx: -8, dy: -7 });
    if (!open) gouache(c, () => blobPath(c, [[-94, -62], [-90, -112], [0, -124], [90, -112], [94, -62], [0, -56]]), '#9b6a3e', { line: 7, dx: -8, dy: -8 });
    for (const x of [-52, 52]) {
      line(c, [[x, open ? -68 : -116], [x, -4]], 15);
      line(c, [[x, open ? -68 : -116], [x, -4]], 8, '#d9a13a');
    }
    // Luggage labels.
    for (const [x, y, a, f] of [[-24, -38, -0.2, '#d8694a'], [20, -28, 0.15, '#2f9c95'], [2, -52, 0.05, '#f4e7c5']] as const) {
      c.save();
      c.translate(x, y);
      c.rotate(a);
      gouache(c, box(c, -17, -10, 34, 20, 3), f, { line: 3, shade: 0.08 });
      line(c, [[-10, 0], [10, 0]], 2.5, INK);
      c.restore();
    }
    if (!open) blob(c, round(0, -64, 14, 16, r), '#d9a13a', { line: 5, dx: -3, dy: -3 });
    for (const x of [-88, 88]) for (const y of [-64, -6]) blob(c, round(x, y, 9, 9, r), '#d9a13a', { line: 4 });
  },

  fir: (c, _i, r) => {
    gouache(c, box(c, -12, -30, 24, 30, 4), '#7a4a2c', { line: 5 });
    for (const [y, w, h] of [[-22, 66, 62], [-66, 52, 54], [-106, 36, 50]] as const) {
      gouache(c, () => blobPath(c, [[-w, y], [-w * 0.4, y - h * 0.6], [0, y - h], [w * 0.4, y - h * 0.6], [w, y], [w * 0.4, y + 8], [0, y - 2], [-w * 0.4, y + 8]]), '#3f7f6c', { line: 6, dx: -7, dy: -6 });
      blob(c, [[-w * 0.5, y - h * 0.46], [0, y - h * 0.98], [w * 0.5, y - h * 0.46], [w * 0.2, y - h * 0.34], [0, y - h * 0.5], [-w * 0.2, y - h * 0.34]], '#fbfdff', { line: 4, shade: 0.06 });
    }
    star(c, 0, -164, 15, '#f2c230');
    for (const [x, y, f] of [[-30, -30, '#d8432f'], [28, -36, '#f2c230'], [-14, -74, '#5b8fb0'], [18, -80, '#d8432f']] as const) blob(c, round(x, y, 7, 7, r), f, { line: 3 });
  },
  icicles: (c, _i, r) => {
    blob(c, round(0, -6, 62, 20, r, 0.03), '#fbfdff', { line: 6 });
    for (const [x, h, w, a] of [[-32, 86, 17, -0.22], [30, 100, 19, 0.18], [0, 142, 25, 0]] as const) {
      c.save();
      c.translate(x, -8);
      c.rotate(a);
      gouache(c, () => {
        c.beginPath();
        c.moveTo(-w, 0);
        c.lineTo(-w * 0.8, -h * 0.72);
        c.lineTo(0, -h);
        c.lineTo(w * 0.9, -h * 0.66);
        c.lineTo(w, 0);
        c.closePath();
      }, '#a9d8ee', { line: 6, dx: -8, dy: -2 });
      line(c, [[-w * 0.3, -h * 0.2], [-w * 0.3, -h * 0.66]], 5, 'rgba(255,255,255,.8)');
      c.restore();
    }
  },
  jar: (c, _i, r) => {
    gouache(c, () => blobPath(c, [[-50, -108], [50, -108], [60, -84], [58, -10], [36, 4], [-36, 4], [-58, -10], [-60, -84]]), 'rgba(236,240,226,.92)', { line: 6, dx: -9, dy: -4 });
    gouache(c, () => blobPath(c, [[-50, -72], [-10, -80], [50, -68], [50, -12], [32, -2], [-32, -2], [-50, -12]]), '#c8412f', { line: 3, dx: -8, dy: -5 });
    gouache(c, box(c, -48, -134, 96, 28, 8), '#d9a13a', { line: 6, dx: -5, dy: -5 });
    gouache(c, box(c, -34, -56, 68, 34, 4), '#f4e7c5', { line: 4, shade: 0 });
    c.font = '22px Ranchers, sans-serif';
    c.textAlign = 'center';
    c.fillStyle = INK;
    c.fillText('SPICE', 0, -31);
    line(c, [[-40, -98], [-44, -60]], 6, 'rgba(255,255,255,.75)');
    void r;
  },
  cactus: (c, _i, r) => {
    blob(c, round(0, -4, 52, 14, r), '#c98a44', { line: 5 });
    for (const s of [-1, 1]) for (const [w, color] of [[37, INK], [27, '#5f9447']] as const) line(c, [[s * 8, -48 - s * 8], [s * 52, -50 - s * 8], [s * 48, -98 - s * 10]], w, color);
    gouache(c, () => blobPath(c, [[-25, 0], [-29, -80], [-20, -142], [0, -152], [20, -142], [29, -80], [25, 0]]), '#6fa650', { line: 6, dx: -8, dy: -3 });
    for (const x of [-9, 9]) line(c, [[x, -10], [x * 1.1, -132]], 3, 'rgba(30,70,30,.45)');
    for (const [x, y] of [[-20, -40], [20, -64], [-18, -96], [14, -118], [0, -72]] as const) line(c, [[x - 6, y - 3], [x + 6, y + 3]], 3, '#fff3cf');
    for (let k = 0; k < 5; k++) blob(c, round(Math.cos(k * 1.26) * 10, -156 + Math.sin(k * 1.26) * 8, 9, 8, r), '#ff7f9c', { line: 3, shade: 0.1 });
    blob(c, round(0, -156, 6, 5, r), '#f2c230', { line: 2.5, shade: 0 });
  },
  coral: (c, _i, r) => {
    blob(c, round(0, -5, 58, 17, r, 0.04), '#c9b27c', { line: 5 });
    const arm = (x: number, y: number, x2: number, y2: number, bend: number, w: number) => {
      hose(c, [x, y], [x2, y2], bend, w, '#ff7a62');
      blob(c, round(x2, y2, w * 0.72, w * 0.66, r), '#ffb59a', { line: 4, shade: 0.08 });
    };
    arm(-10, -8, -50, -88, -18, 17);
    arm(-34, -52, -72, -56, 8, 12);
    arm(10, -8, 48, -98, 18, 17);
    arm(36, -58, 74, -76, -8, 12);
    arm(0, -8, 2, -140, 10, 22);
    arm(4, -78, 28, -124, -6, 12);
    for (const [x, y] of [[-32, -40], [0, -48], [30, -44], [2, -100]] as const) blob(c, round(x, y, 4, 4, r), '#ffd9c2', { line: 1.5, shade: 0 });
  },
  castle: (c, _i, r) => {
    // The one every fish tank has.
    for (const [x, w, h] of [[-36, 38, 108], [36, 38, 92], [0, 50, 74]] as const) {
      gouache(c, box(c, x - w / 2, -h, w, h, 3), '#b7a1cf', { line: 6, dx: -7, dy: -4 });
      for (const k of [-1, 0, 1]) gouache(c, box(c, x + k * w * 0.36 - 7, -h - 13, 14, 16, 2), '#cbb9de', { line: 4, shade: 0.08 });
    }
    gouache(c, () => { c.beginPath(); c.moveTo(-15, 0); c.lineTo(-15, -28); c.arc(0, -28, 15, Math.PI, 0); c.lineTo(15, 0); c.closePath(); }, '#2a2436', { line: 5, shade: 0 });
    for (const [x, y] of [[-36, -78], [36, -64]] as const) blob(c, round(x, y, 7, 10, r), '#2a2436', { line: 3.5, shade: 0 });
    line(c, [[-36, -120], [-36, -154]], 5);
    gouache(c, () => { c.beginPath(); c.moveTo(-34, -154); c.lineTo(-4, -144); c.lineTo(-34, -132); c.closePath(); }, '#f2c230', { line: 4 });
    blob(c, [[-62, -4], [-50, -26], [-40, -8], [-48, 4]], '#6fa650', { line: 4 });
  },
  pot: (c, _i, r) => {
    const frond = (x: number, y: number, bend: number, q: number) => {
      hose(c, [0, -54], [x, y], bend, 6, '#3f7a3e');
      c.save();
      c.translate(x, y);
      c.rotate(Math.atan2(y + 60, x));
      gouache(c, () => blobPath(c, [[-q * 0.5, 0], [-q * 0.1, -q * 0.42], [q * 0.6, -q * 0.1], [q * 0.7, 0], [q * 0.6, q * 0.1], [-q * 0.1, q * 0.42]]), '#6fa650', { line: 5, dx: -4, dy: -5 });
      line(c, [[-q * 0.3, 0], [q * 0.5, 0]], 3, 'rgba(20,50,20,.5)');
      c.restore();
    };
    frond(-62, -96, -18, 46);
    frond(64, -92, 18, 46);
    frond(-30, -146, -12, 52);
    frond(34, -142, 12, 50);
    frond(0, -164, 0, 48);
    gouache(c, () => blobPath(c, [[-44, -60], [44, -60], [36, -6], [20, 4], [-20, 4], [-36, -6]]), '#c4683c', { line: 6, dx: -8, dy: -4 });
    gouache(c, box(c, -52, -72, 104, 22, 7), '#d98054', { line: 6, dx: -5, dy: -4 });
    void r;
  },
  mushroom: (c, _i, r) => {
    for (const [x, s] of [[-40, 0.55], [44, 0.62], [0, 1]] as const) {
      c.save();
      c.translate(x, x ? 2 : -2);
      c.scale(s, s);
      gouache(c, () => blobPath(c, [[-18, -80], [18, -80], [26, -8], [0, 4], [-26, -8]]), '#f4e7c5', { line: 6, dx: -6, dy: -2 });
      gouache(c, () => blobPath(c, [[-72, -72], [-56, -124], [0, -150], [56, -124], [72, -72], [30, -62], [0, -68], [-30, -62]]), '#cf3f5c', { line: 6, dx: -9, dy: -9 });
      for (const [px, py, q] of [[-36, -100, 12], [2, -122, 14], [38, -98, 10], [6, -88, 7]] as const) blob(c, round(px, py, q, q * 0.8, r), '#fff6e6', { line: 0, shade: 0 });
      c.restore();
    }
  },
  cloud: (c, _i, r) => {
    // Paper, on a stick, like a stage set.
    line(c, [[0, 0], [0, -70]], 12);
    line(c, [[0, 0], [0, -70]], 5, '#d9a560');
    blob(c, round(0, -3, 34, 10, r), '#6b6fae', { line: 5 });
    gouache(c, () => blobPath(c, [[-78, -62], [-70, -96], [-38, -100], [-22, -130], [22, -132], [38, -104], [72, -100], [80, -64], [40, -54], [0, -60], [-40, -54]]), '#e9ecff', { line: 6, dx: -8, dy: -9 });
    line(c, [[-40, -86], [-20, -96], [-4, -82]], 4, '#aab0e6');
    for (const x of [-14, 14]) pieEye(c, x + 6, -92, 6, 8, 'shut');
  },
  papertree: (c, _i, r) => {
    blob(c, round(0, -4, 40, 11, r), '#6b6fae', { line: 5 });
    line(c, [[0, -4], [0, -96]], 16);
    line(c, [[0, -4], [0, -96]], 7, '#f6e3a1');
    // Three folded crescents for branches.
    for (const [y, q, s] of [[-52, 46, 1], [-84, 42, -1], [-118, 38, 1]] as const) {
      gouache(c, () => {
        c.beginPath();
        c.arc(s * 6, y, q, s > 0 ? -1.9 : Math.PI + 1.9, s > 0 ? 1.4 : Math.PI - 1.4, s < 0);
        c.quadraticCurveTo(s * 34, y, s * 6 + Math.cos(s > 0 ? -1.9 : Math.PI + 1.9) * q, y + Math.sin(s > 0 ? -1.9 : Math.PI + 1.9) * q);
        c.closePath();
      }, '#f6e3a1', { line: 5, dx: -5, dy: -4 });
    }
    star(c, 0, -164, 20, '#fff3cf');
  },
};

export const PLACE_SHOTS: Record<Extract<ShotKind, 'ice' | 'seed' | 'ink' | 'star'>, (c: Ctx, pink: boolean, i: number, r: () => number) => void> = {
  ice: (c, pink, i, r) => {
    c.rotate(i * 0.4);
    blob(c, round(0, 0, 21, 20, r, 0.05, 9), pink ? PINK : '#eef8fd', { line: 5, dx: -5, dy: -5 });
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI;
      line(c, [[-Math.cos(a) * 11, -Math.sin(a) * 11], [Math.cos(a) * 11, Math.sin(a) * 11]], 3.5, pink ? '#fff' : '#7fb6d6');
    }
  },
  seed: (c, pink, i, r) => {
    line(c, [[-30 - (i % 2) * 5, 0], [-15, 0]], 4, 'rgba(255,243,207,.7)');
    gouache(c, () => blobPath(c, [[-15, 0], [-6, -11], [10, -8], [19, 0], [10, 8], [-6, 11]]), pink ? PINK : '#8a5a2c', { line: 4.5, dx: -2, dy: -4 });
    line(c, [[-6, -2], [9, -2]], 3, pink ? '#fff' : '#e0b070');
    void r;
  },
  ink: (c, pink, i, r) => {
    const pts: Pt[] = Array.from({ length: 12 }, (_, k): Pt => {
      const a = (k / 12) * Math.PI * 2;
      const q = (k % 2 ? 26 : 19) + r() * 4 + (i % 2);
      return [Math.cos(a) * q, Math.sin(a) * q];
    });
    blob(c, pts, pink ? PINK : '#2c2350', { line: 5, dx: -4, dy: -5 });
    blob(c, round(-7, -8, 5, 4, r), 'rgba(255,255,255,.75)', { line: 0, shade: 0 });
    for (const y of [-8, 10]) blob(c, round(-34, y, 5, 5, r), pink ? PINK : '#2c2350', { line: 2.5, shade: 0 });
  },
  star: (c, pink, i) => {
    line(c, [[-44, -5], [-20, 0]], 4, 'rgba(246,227,161,.8)');
    line(c, [[-40, 8], [-20, 3]], 4, 'rgba(246,227,161,.6)');
    star(c, 0, 0, 21, pink ? PINK : '#f6d25a', 5, i * 0.4);
    star(c, 0, 0, 9, '#fffdf0', 5, i * 0.4);
  },
};
