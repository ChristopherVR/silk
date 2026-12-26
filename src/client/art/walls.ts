import { TAU } from '../../sim/math.ts';
import type { BossKind } from '../../sim/types.ts';
import type { Theme } from '../../sim/zone.ts';
import { INK, blob, blobPath, gouache, line, pen, round, star, type Ctx } from './ink.ts';
import type { Run, RimPoint } from './rim.ts';
import type { Place } from '../../sim/voyage.ts';

/**
 * One upright panel, `w` wide and `h` tall. The foot of the wall is y = 0 and up is negative.
 * `i` counts panels along the wall. `h` changes from place to place, so hang things from it.
 */
export type WallPaint = (c: Ctx, w: number, h: number, r: () => number, i: number) => void;

const rect = (c: Ctx, color: string, x: number, y: number, w: number, h: number) => {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
};
const disc = (c: Ctx, x: number, y: number, r: number, color: string) => {
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fillStyle = color;
  c.fill();
};

/** Heavy cloth in folds. Colours alternate fold by fold. */
export const curtain = (colors: string[], hem: string): WallPaint => (c, w, h, _r, i) => {
  const folds = 2;
  const f = w / folds;
  for (let k = 0; k < folds; k++) {
    const x = k * f;
    rect(c, colors[(i * folds + k) % colors.length]!, x, -h, f + 0.5, h);
    const g = c.createLinearGradient(x, 0, x + f, 0);
    g.addColorStop(0, 'rgba(25,5,20,.55)');
    g.addColorStop(0.35, 'rgba(255,235,200,.16)');
    g.addColorStop(0.7, 'rgba(25,5,20,.05)');
    g.addColorStop(1, 'rgba(25,5,20,.5)');
    c.fillStyle = g;
    c.fillRect(x, -h, f + 0.5, h);
    line(c, [[x, -h], [x + 3, -h * 0.5], [x, 0]], 3.5);
  }
  rect(c, INK, 0, -20, w + 0.5, 20);
  rect(c, hem, 0, -16, w + 0.5, 12);
  if (h < 110) return;
  // A swag along the top, with a tassel where two meet.
  c.beginPath();
  c.moveTo(0, -h);
  c.lineTo(w, -h);
  c.lineTo(w, -h + 26);
  c.quadraticCurveTo(w / 2, -h + 74, 0, -h + 26);
  c.closePath();
  c.fillStyle = colors[0]!;
  c.fill();
  c.lineWidth = 11;
  c.strokeStyle = INK;
  c.stroke();
  c.lineWidth = 5;
  c.strokeStyle = hem;
  c.stroke();
  line(c, [[0, -h + 20], [0, -h + 62]], 13);
  line(c, [[0, -h + 22], [0, -h + 60]], 6, hem);
};

/** Planks standing on end. */
const boards = (colors: string[], n: number): WallPaint => (c, w, h, r, i) => {
  for (let k = 0; k < n; k++) {
    const x = (k * w) / n;
    rect(c, colors[(i * n + k) % colors.length]!, x, -h, w / n + 0.5, h);
    c.globalAlpha = 0.22;
    line(c, [[x + 8 + r() * 12, -h], [x + 6 + r() * 16, -h * 0.5], [x + 8 + r() * 12, 0]], 2.5);
    c.globalAlpha = 1;
    line(c, [[x, -h], [x, 0]], 3.5, 'rgba(25,12,16,.75)');
    for (const y of [-h + 24, -18]) disc(c, x + w / n / 2, y, 3, 'rgba(25,12,16,.7)');
  }
};

/** Washing on a line between posts. The gaps show the sky. */
const washing: WallPaint = (c, w, h, r, i) => {
  for (const y of [-h * 0.3, -h * 0.62]) if (h < 120 || y > -h * 0.5) rect(c, INK, 0, y - 9, w + 0.5, 18), rect(c, '#c7b08a', 0, y - 5, w + 0.5, 10);
  for (let k = 0; k < 2; k++) {
    const x = (k * w) / 2 + 6;
    const t = Math.min(h - 8, 92);
    gouache(c, () => {
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x, -t + 14);
      c.lineTo(x + w / 5, -t);
      c.lineTo(x + (w * 2) / 5, -t + 14);
      c.lineTo(x + (w * 2) / 5, 0);
      c.closePath();
    }, k ? '#efe4c8' : '#e4d6b4', { line: 4.5, dx: -5, dy: -3 });
  }
  if (h < 130) return;
  line(c, [[0, -h + 12], [w / 2, -h + 20], [w, -h + 12]], 4.5);
  if (i % 4 === 0) line(c, [[2, 0], [2, -h]], 15), line(c, [[2, 0], [2, -h]], 7, '#b7a07c');
  const cloth = ['#f4efe2', '#8fb6c8', '#d8694a', '#f4efe2', '#e3a72f'][Math.floor(r() * 5)]!;
  const drop = Math.min(h - 40, 70 + r() * 80);
  gouache(c, () => blobPath(c, [[8, -h + 16], [w - 8, -h + 16], [w - 12, -h + 16 + drop], [w * 0.62, -h + 6 + drop], [w * 0.35, -h + 22 + drop], [12, -h + 14 + drop]]), cloth, { line: 5, dx: -8, dy: -4 });
  for (const x of [18, w - 18]) line(c, [[x, -h + 8], [x, -h + 28]], 8), line(c, [[x, -h + 9], [x, -h + 27]], 4, '#d9a560');
};

/** The walls of the house. The ones that only one place has are in its own file in looks/. */
export const WALLS: Record<Exclude<Theme, Place | 'musicbox' | 'sill' | 'theatre'>, WallPaint> = {
  // Buttoned satin, like the lid of a good box.
  box: (c, w, h, r) => {
    rect(c, '#8f4350', 0, -h, w + 0.5, h);
    for (let y = -20; y > -h; y -= 44) {
      for (const [x, dy] of [[0, 0], [w / 2, -22], [w, 0]] as const) {
        c.beginPath();
        c.ellipse(x, y + dy - 8, w * 0.22, 13, 0, 0, TAU);
        c.fillStyle = 'rgba(255,205,180,.13)';
        c.fill();
        disc(c, x, y + dy + 6, 5.5, INK);
        disc(c, x, y + dy + 5, 3.6, '#d9b252');
      }
      line(c, [[0, y + 6], [w / 2, y - 16]], 2.5, 'rgba(40,8,24,.5)');
      line(c, [[w / 2, y - 16], [w, y + 6]], 2.5, 'rgba(40,8,24,.5)');
      line(c, [[0, y + 6], [w / 2, y + 28]], 2.5, 'rgba(40,8,24,.5)');
      line(c, [[w / 2, y + 28], [w, y + 6]], 2.5, 'rgba(40,8,24,.5)');
    }
    // Lace.
    for (let k = 0; k < 4; k++) {
      disc(c, ((k + 0.5) * w) / 4, -h + 9, w / 8 + 4, INK);
      disc(c, ((k + 0.5) * w) / 4, -h + 8, w / 8, '#f4e7c5');
      disc(c, ((k + 0.5) * w) / 4, -h + 13, 3, '#8f4350');
    }
    void r;
  },
  // A picket fence of cotton buds and matchsticks, with daylight between.
  quilt: (c, w, h, _r, i) => {
    for (const y of [-h * 0.36, -h * 0.7]) rect(c, INK, 0, y - 5, w + 0.5, 10), rect(c, '#e9d8b0', 0, y - 2, w + 0.5, 4);
    for (let k = 0; k < 4; k++) {
      const x = ((k + 0.5) * w) / 4;
      line(c, [[x, 0], [x, -h + 9]], 12);
      line(c, [[x, 0], [x, -h + 9]], 6, '#f4e7c5');
      disc(c, x, -h + 9, 8, INK);
      disc(c, x, -h + 9, 5, ['#c8412f', '#2f9c95', '#e3a72f'][(i * 4 + k) % 3]!);
    }
  },
  drawer: (c, w, h, r, i) => {
    for (let y = 0, k = 0; y < h; y += 54, k++) {
      rect(c, ['#8c5a34', '#7d4e2c', '#966339'][(k + (i >> 2)) % 3]!, 0, -y - 54, w + 0.5, 54.5);
      c.globalAlpha = 0.28;
      line(c, [[0, -y - 16 - r() * 10], [w / 2, -y - 22 - r() * 12], [w, -y - 16 - r() * 10]], 2.5);
      c.globalAlpha = 1;
      line(c, [[0, -y], [w, -y]], 4, 'rgba(30,14,10,.75)');
    }
    // A tape measure pinned along the top, and a brass bracket now and then.
    if (h > 70) {
      rect(c, INK, 0, -h + 12, w + 0.5, 32);
      rect(c, '#e8b84a', 0, -h + 16, w + 0.5, 24);
      for (let k = 0; k < 6; k++) line(c, [[(k * w) / 6, -h + 17], [(k * w) / 6, -h + (k % 3 ? 26 : 34)]], 2.5);
    }
    if (i % 5 === 0 && h > 120) {
      blob(c, round(w / 2, -h * 0.45, 24, 24, r), '#d9b252', { line: 5 });
      disc(c, w / 2, -h * 0.45, 8, INK);
      line(c, [[w / 2, -h * 0.45], [w / 2, -h * 0.45 + 22]], 9);
    }
  },
  laundry: washing,
  pantry: (c, w, h, r, i) => {
    rect(c, '#c98e5a', 0, -h, w + 0.5, h);
    const n = 3;
    for (let y = 0; y < Math.min(h, 84); y += w / n) {
      for (let k = 0; k < n; k++) {
        rect(c, (k + i * n + Math.round(y / (w / n))) % 2 ? '#e9d8b0' : '#a5523c', (k * w) / n, -y - w / n, w / n + 0.5, w / n + 0.5);
      }
    }
    line(c, [[0, -84], [w, -84]], 7);
    if (h < 150) return;
    // A shelf, stocked by somebody careful.
    for (let y = 128; y < h - 50; y += 88) {
      for (let x = 14; x < w - 8; x += 30) {
        const t = 26 + r() * 26;
        const color = ['#c8412f', '#5f8f5a', '#e3a72f', '#efe3c6', '#7a5aa0'][Math.floor(r() * 5)]!;
        if (r() < 0.18) continue;
        gouache(c, () => {
          c.beginPath();
          c.roundRect(x - 11, -y - t, 22, t, 5);
        }, color, { line: 3.5, dx: -4, dy: -3 });
        rect(c, INK, x - 9, -y - t - 7, 18, 8);
        rect(c, '#f4e7c5', x - 8, -y - t * 0.62, 16, t * 0.32);
      }
      rect(c, INK, 0, -y - 1, w + 0.5, 16);
      rect(c, '#7a4a2c', 0, -y + 2, w + 0.5, 9);
    }
  },
  attic: (c, w, h, r, i) => {
    boards(['#6d5560', '#614a58', '#775f68'], 2)(c, w, h, r, i);
    if (i % 6 !== 3 || h < 150) return;
    // A round window, with the night in it.
    const y = -h * 0.58;
    disc(c, w / 2, y, 40, INK);
    disc(c, w / 2, y, 34, '#b58a5a');
    disc(c, w / 2, y, 27, INK);
    disc(c, w / 2, y, 24, '#5a6fb0');
    disc(c, w / 2 + 8, y - 6, 9, '#fff3cf');
    for (const [x, q] of [[-10, 8], [-4, -12], [3, 13]] as const) disc(c, w / 2 + x, y + q, 2, '#fff3cf');
    line(c, [[w / 2, y - 26], [w / 2, y + 26]], 5);
    line(c, [[w / 2 - 26, y], [w / 2 + 26, y]], 5);
  },
  machine: (c, w, h, r, i) => {
    rect(c, i % 2 ? '#4a4a58' : '#525262', 0, -h, w + 0.5, h);
    line(c, [[0, -h], [0, 0]], 5, 'rgba(15,10,18,.8)');
    for (let y = 16; y < h; y += 34) {
      disc(c, 10, -y, 5, 'rgba(15,10,18,.75)');
      disc(c, 9, -y - 1, 3, '#a7a3b0');
    }
    if (h < 90) return;
    for (const [y, q, color] of [[h * 0.36, 22, '#b07a3a'], [h * 0.36 + 34, 14, '#8d3a30']] as const) {
      rect(c, INK, 0, -y - q / 2 - 4, w + 0.5, q + 8);
      rect(c, color, 0, -y - q / 2, w + 0.5, q);
      rect(c, 'rgba(255,240,210,.35)', 0, -y - q / 2 + 3, w + 0.5, q * 0.22);
    }
    if (i % 3 === 0) {
      rect(c, INK, w * 0.4, -h * 0.36 - 20, 26, 40);
      rect(c, '#d9b252', w * 0.4 + 4, -h * 0.36 - 16, 18, 32);
    }
    if (i % 5 === 2 && h > 140) {
      blob(c, round(w / 2, -h * 0.76, 25, 25, r, 0.01), '#f4e7c5', { line: 7 });
      const a = -2.4 + r() * 1.8;
      line(c, [[w / 2, -h * 0.76], [w / 2 + Math.cos(a) * 17, -h * 0.76 + Math.sin(a) * 17]], 4.5, '#c8412f');
    }
  },
  jar: (c, w, h, r, i) => {
    rect(c, 'rgba(150,215,195,.34)', 0, -h, w + 0.5, h);
    if (i % 3 === 0) rect(c, 'rgba(240,255,248,.4)', w * 0.2, -h, 13, h);
    if (i % 3 === 1) rect(c, 'rgba(240,255,248,.22)', w * 0.6, -h, 28, h);
    for (let k = 0; k < 2; k++) disc(c, r() * w, -r() * 34, 13 + r() * 9, ['#d8694a', '#e3a72f', '#5b8fb0', '#c9879c'][Math.floor(r() * 4)]!);
    rect(c, 'rgba(240,255,248,.6)', 0, -h, w + 0.5, 12);
  },
  floor: (c, w, h, r, i) => {
    boards(['#40323f', '#382b38', '#483847'], 1)(c, w, h, r, i);
    if (h > 60) {
      rect(c, INK, 0, -h * 0.55 - 15, w + 0.5, 30);
      rect(c, '#594757', 0, -h * 0.55 - 10, w + 0.5, 20);
    }
    // Moonlight finds the gaps.
    if (i % 3 === 1) rect(c, 'rgba(180,200,255,.5)', w * 0.5, -h, 4, h);
    if (i % 5 !== 0 || h < 120) return;
    for (let k = 0; k <= 4; k++) line(c, [[0, -h], [Math.cos((k / 4) * 1.57) * 74, -h + Math.sin((k / 4) * 1.57) * 74]], 1.8, 'rgba(230,230,250,.6)');
    for (const q of [26, 48, 68]) {
      c.beginPath();
      c.arc(0, -h, q, 0, 1.57);
      c.lineWidth = 1.8;
      c.strokeStyle = 'rgba(230,230,250,.6)';
      c.stroke();
    }
  },
};

/** Bosses who have dressed their own stage. Anyone else gets the wall of the place they are in. */
export const STAGES: Partial<Record<BossKind, WallPaint>> = {
  baron: curtain(['#a32a30', '#8f2029'], '#e3b04a'),
  jack: curtain(['#c8524a', '#f0d9a0'], '#5a3a86'),
  stitcher: curtain(['#3a3546', '#2f2a3b'], '#c8412f'),
  mothking: (c, w, h, r, i) => {
    curtain(['#4a2f55', '#3b2446'], '#b99a62')(c, w, h, r, i);
    for (let k = 0; k < 3; k++) blob(c, round(r() * w, -20 - r() * (h - 30), 8 + r() * 13, 10 + r() * 15, r, 0.12), '#120d16', { line: 3, shade: 0 });
  },
  kettle: (c, w, h, r, i) => {
    // The inside of a range: brick, with the fire showing.
    rect(c, '#5a2f2a', 0, -h, w + 0.5, h);
    for (let y = 0, k = 0; y < h; y += 24, k++) {
      for (let x = k % 2 ? -w / 4 : 0; x < w; x += w / 2) {
        c.save();
        c.beginPath();
        c.rect(0, -h, w + 0.5, h);
        c.clip();
        rect(c, ['#99503c', '#8a4636', '#a65a42'][Math.floor(r() * 3)]!, x + 2, -y - 22, w / 2 - 4, 20);
        c.restore();
      }
    }
    if (i % 4 !== 1 || h < 150) return;
    const arch = (q: number, color: string) => {
      c.beginPath();
      c.moveTo(w / 2 - q, -24);
      c.lineTo(w / 2 - q, -92);
      c.arc(w / 2, -92, q, Math.PI, 0);
      c.lineTo(w / 2 + q, -24);
      c.closePath();
      c.fillStyle = color;
      c.fill();
    };
    arch(38, INK);
    arch(31, '#e0602a');
    arch(20, '#f7b13c');
    for (const x of [-16, 0, 16]) line(c, [[w / 2 + x, -26], [w / 2 + x, -116]], 5);
  },
  crackjaw: (c, w, h, r, i) => {
    rect(c, i % 2 ? '#31507c' : '#3b5d8c', 0, -h, w + 0.5, h);
    rect(c, INK, 0, -34, w + 0.5, 34);
    rect(c, '#c8412f', 0, -30, w + 0.5, 26);
    if (h > 90) star(c, w / 2, -h * 0.58, 21, '#f2c230');
    void r;
  },
};

/** How long one panel is, in floor units. */
const PANEL = 84;

/** The part of the page being painted. */
interface Seen { l: number; t: number; r: number; b: number }
/** The stretches of an edge that come anywhere near it. */
function stretches(pts: RimPoint[], seen: Seen | undefined, up: number, down: number): RimPoint[][] {
  if (!seen) return [pts];
  const out: RimPoint[][] = [];
  let from = -1;
  const near = (p: RimPoint) => p.x > seen.l - 130 && p.x < seen.r + 130 && p.y > seen.t - down && p.y - up < seen.b;
  for (let i = 0; i <= pts.length; i++) {
    const on = i < pts.length && near(pts[i]!);
    if (on && from < 0) from = i;
    if (!on && from >= 0) {
      out.push(pts.slice(Math.max(0, from - 1), i + 1));
      from = -1;
    }
  }
  return out.filter((q) => q.length > 1);
}

/** Raise a back wall along a run of floor edge. */
export function raise(c: Ctx, run: Run, paint: WallPaint, trim: string, seed: number, seen?: Seen): void {
  const { pts } = run;
  const total = pts.at(-1)!.s;
  const n = Math.max(1, Math.round(total / PANEL));
  const outline = (part: typeof pts) => {
    c.beginPath();
    part.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)));
    for (let i = part.length - 1; i >= 0; i--) c.lineTo(part[i]!.x, part[i]!.y - part[i]!.h);
    c.closePath();
  };
  const at = (s: number) => {
    let [lo, hi] = [0, pts.length - 1];
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (pts[mid]!.s < s) lo = mid;
      else hi = mid;
    }
    return s - pts[lo]!.s <= pts[hi]!.s - s ? lo : hi;
  };
  for (let i = 0; i < n; i++) {
    const part = pts.slice(at((i * total) / n), at(((i + 1) * total) / n) + 1);
    const [a, b] = [part[0]!, part.at(-1)!];
    const w = b.s - a.s;
    if (w < 1 || b.x - a.x < 1) continue;
    if (seen && (b.x < seen.l - 20 || a.x > seen.r + 20)) continue;
    const h = Math.max(...part.map((p) => p.h));
    if (h < 6 || (seen && (Math.min(a.y, b.y) - h > seen.b + 40 || Math.max(a.y, b.y) < seen.t - 20))) continue;
    const lap = i < n - 1 ? 1.5 : 0;
    c.save();
    outline(pts.slice(Math.max(0, at((i * total) / n) - 1), at(((i + 1) * total) / n) + 2));
    c.clip();
    c.transform((b.x - a.x) / w, (b.y - a.y) / w, 0, 1, a.x, a.y);
    // Panels lap over their neighbour by a hair, or the dark shows through the joins.
    c.save();
    c.beginPath();
    c.rect(-1, -h - 40, w + 1 + lap, h + 80);
    c.clip();
    c.scale((w + lap) / w, 1);
    paint(c, w, h, pen(seed * 31 + i + 7), i);
    c.restore();
    // The key light comes from the lower left, so walls that run down to the left sit in shade.
    const g = c.createLinearGradient(0, -h, 0, 0);
    const dim = b.y < a.y ? 0.24 : 0;
    g.addColorStop(0, `rgba(24,8,28,${0.34 + dim})`);
    g.addColorStop(0.45, `rgba(24,8,28,${0.04 + dim})`);
    g.addColorStop(0.8, `rgba(24,8,28,${0.06 + dim})`);
    g.addColorStop(1, `rgba(24,8,28,${0.42 + dim})`);
    c.fillStyle = g;
    c.fillRect(0, -h, w, h);
    c.restore();
  }
  c.lineCap = c.lineJoin = 'round';
  for (const part of stretches(pts, seen, 330, 40)) {
    // A stretch cut off at the edge of the piece is open there, so no ink is drawn down the cut.
    c.beginPath();
    part.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)));
    if (part.at(-1) === pts.at(-1)) c.lineTo(part.at(-1)!.x, part.at(-1)!.y - part.at(-1)!.h);
    if (part[0] === pts[0]) {
      c.moveTo(part[0]!.x, part[0]!.y);
      c.lineTo(part[0]!.x, part[0]!.y - part[0]!.h);
    }
    c.lineWidth = 6;
    c.strokeStyle = INK;
    c.stroke();
    for (const [width, color] of [[17, INK], [9, trim]] as const) {
      c.beginPath();
      part.forEach((p, i) => (i ? c.lineTo(p.x, p.y - p.h) : c.moveTo(p.x, p.y - p.h)));
      c.lineWidth = width;
      c.strokeStyle = color;
      c.stroke();
    }
  }
}

/** The side of the slab we can see, going down until the dark has it. */
export function hem(c: Ctx, run: Run, colors: [string, string], depth: number, seen?: Seen): void {
  for (const pts of stretches(run.pts, seen, 0, depth + 40)) hang(c, pts, colors, depth);
}
function hang(c: Ctx, pts: RimPoint[], colors: [string, string], depth: number): void {
  c.lineCap = 'butt';
  c.lineJoin = 'round';
  // One stretch in the light and one in the shade, wherever the edge turns.
  for (let from = 0; from < pts.length - 1;) {
    const falls = (i: number) => pts[i + 1]!.y > pts[i]!.y;
    let to = from + 1;
    while (to < pts.length - 1 && falls(to) === falls(from)) to++;
    const part = pts.slice(from, to + 1);
    const down = (d: number) => {
      c.beginPath();
      part.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)));
      for (let i = part.length - 1; i >= 0; i--) c.lineTo(part[i]!.x, part[i]!.y + d);
      c.closePath();
    };
    c.fillStyle = colors[falls(from) ? 0 : 1];
    // Washes one over another, each a little shorter: a fade with no seams in it.
    const washes = 22;
    c.globalAlpha = 0.15;
    for (let k = washes; k > 0; k--) {
      down(depth * (0.3 + (0.7 * k) / washes));
      c.fill();
    }
    c.globalAlpha = 1;
    down(depth * 0.3);
    c.fill();
    from = to;
  }
  c.strokeStyle = INK;
  c.lineWidth = 4;
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1]!, pts[i]!];
    if (Math.floor(a.s / 84) === Math.floor(b.s / 84)) continue;
    for (const k of [0.25, 0.5, 0.75]) {
      c.globalAlpha = 0.4;
      c.beginPath();
      c.moveTo(b.x, b.y);
      c.lineTo(b.x, b.y + depth * k);
      c.stroke();
    }
    c.globalAlpha = 1;
  }
  for (const [width, color] of [[12, INK], [5, colors[0]]] as const) {
    c.beginPath();
    pts.forEach((p, i) => (i ? c.lineTo(p.x, p.y + 30) : c.moveTo(p.x, p.y + 30)));
    c.lineWidth = width;
    c.strokeStyle = color;
    c.stroke();
  }
}
