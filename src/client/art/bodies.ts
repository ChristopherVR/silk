import type { BossKind } from '../../sim/types.ts';
import { BOSSES } from '../../sim/enemies/bosses/index.ts';
import type { Look } from './boss.ts';
import { drawPicture, hasPicture } from './pictures.ts';
import { detail } from './paint.ts';
import { expressionCel } from './performance.ts';
import { bezel, needle, oval, sheen, spindle, wheel } from './brass.ts';
import { INK, blob, blobPath, gouache, grin, hose, line, pen, pieEye, round, star, type Ctx, type Pt } from './ink.ts';
import { CAST } from './souvenirs/cast.ts';
import { STRAY_RIGS } from './strays.ts';
import { TROUPE_RIGS } from './troupe.ts';

/** A boss is a body, something to hold, and a few proportions. The rig in boss.ts does the acting. */
export interface Rig {
  size: number;
  /** Origin at the middle of the body, roughly 200 units across, facing right. */
  body: (c: Ctx, p: Look, r: () => number) => void;
  /** Along +x from the grip. `tint` is set when the attack can be parried. */
  held?: (c: Ctx, tint: string | null, r: () => number, phase: number) => void;
  /** Drawn first: wings, springs, plinths. `cy` is the body's height. */
  behind?: (c: Ctx, p: Look, cy: number, r: () => number) => void;
  shoes?: string;
  limb?: string;
  shoulder?: number;
  /** Height of the socket on the body, measured down from its centre. */
  socket?: number;
  /** Additional distance from the ground to the pivot, for a spring. */
  rise?: number;
  reach?: number;
  hover?: number;
  armless?: true;
  /** Charges on its feet rather than rolling into a ball. */
  upright?: true;
}

// Eyes, mouths and brows are painted on the same curved surface as the material.
// Select the drawing from the pose so the anticipation always precedes the strike.
function expression(p: Look): number {
  return p.eye === 'cross' ? 5 : p.mouth === 'roar' ? 2 : p.mouth === 'teeth' ? 1
    : p.eye === 'shut' ? (p.mouth === 'daze' ? 5 : 3) : p.eye === 'wide' || p.mouth === 'puff' ? 4 : 0;
}
function acting(c: Ctx, p: Look, name: BossKind, x: number, y: number, w: number, h: number): boolean {
  if (p.speech) return expressionCel(c, name, p.speech.face, p.speech.mouth, x, y, w, h, p.speech.speaking);
  if (p.syllable !== undefined) return expressionCel(c, name, expression(p), p.syllable, x, y, w, h, true);
  return detail(c, name + '_head_' + expression(p), x, y, w, h);
}

export const poly = (c: Ctx, pts: Pt[]) => () => {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
};
export const box = (c: Ctx, x: number, y: number, w: number, h: number, q = 12) => () => {
  c.beginPath();
  c.roundRect(x, y, w, h, q);
};
export const dot = (c: Ctx, x: number, y: number, rx: number, ry: number, fill: string) => {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
};

/** Two pie eyes and whatever the mouth is up to. */
export function face(c: Ctx, p: Look, x: number, y: number, k: number, o: { gap?: number; teeth?: number; mouthY?: number } = {}): void {
  const { gap = 28, teeth = 8, mouthY = 50 } = o;
  pieEye(c, x - gap * k, y, 18 * k, 26 * k, p.eye, p.look, -0.32);
  pieEye(c, x + gap * k, y, 18 * k, 26 * k, p.eye, p.look, 0.32);
  const m = y + mouthY * k;
  if (p.mouth === 'smirk') grin(c, x, m, 38 * k, 14 * k, teeth, false);
  else if (p.mouth === 'teeth') grin(c, x, m - 2, 44 * k, 24 * k, teeth, false);
  else if (p.mouth === 'roar') grin(c, x, m - 6, 48 * k, 38 * k, teeth);
  else if (p.mouth === 'puff') blob(c, round(x, m + 4, 10 * k, 11 * k, pen(3)), '#4a0f1a', { line: 4, shade: 0 });
  else line(c, [[x - 30 * k, m + 10 * k], [x - 15 * k, m], [x, m + 10 * k], [x + 15 * k, m], [x + 30 * k, m + 10 * k]], 5.5 * k);
}
export function steam(c: Ctx, x: number, y: number, t: number, n: number, r: () => number): void {
  for (let i = 0; i < n; i++) {
    const k = (i / n + t) % 1;
    const u = x + Math.sin((k + i) * 6) * 14, v = y - k * 90;
    const q = 10 + k * 18;
    c.save();
    c.globalAlpha *= (1 - k) * .88;
    const haze = c.createRadialGradient(u - 3, v - 4, 2, u, v, q * 1.12);
    haze.addColorStop(0, '#fff8df');
    haze.addColorStop(.64, '#fee9c2ae');
    haze.addColorStop(1, '#e0d7b700');
    oval(c, u, v, q * 1.12, q * 1.12, haze);
    c.beginPath();
    c.arc(u - q * .15, v, q * (.52 + r() * .21), 3.27, 5.36);
    c.lineWidth = 2;
    c.strokeStyle = '#fffae680';
    c.stroke();
    c.restore();
  }
}
export const crossStitch = (c: Ctx, pts: Pt[], color: string) => {
  for (const [x, y] of pts) {
    line(c, [[x - 9, y - 9], [x + 9, y + 9]], 5, color);
    line(c, [[x + 9, y - 9], [x - 9, y + 9]], 5, color);
  }
};

const PIN_COLORS = ['#f2c230', '#2f9c95', '#fff3cf', '#e86f9c', '#5b7fc4'];

const RIGS: Record<BossKind, Rig> = {
  // ---------------------------------------------------------------- a china dancer on a spindle, wound too tight
  prima: {
    size: 0.98, limb: '#f0c9b8', shoulder: 46, reach: 1.02,
    behind: (c, p, cy, r) => {
      // The spindle, and one pointed toe on it.
      blob(c, round(0, -6, 62, 17, r, 0.01), '#b98a34', { line: 6 });
      blob(c, round(0, -14, 38, 10, r, 0.01), '#e8bd4a', { line: 5 });
      line(c, [[0, -16], [0, cy + 70]], 17);
      line(c, [[0, -16], [0, cy + 70]], 9, '#c9ccd0');
      const k = Math.sin(p.t * Math.PI * 2) * 8;
      hose(c, [16, cy + 58], [58 + k, cy + 112], 20, 14, '#f0c9b8');
      blob(c, [[48 + k, cy + 102], [70 + k, cy + 108], [84 + k, cy + 134], [58 + k, cy + 124]], '#e86f9c', { line: 5 });
    },
    body: (c, p, r) => {
      const hot = p.phase > 1;
      const lift = p.busy ? 14 : Math.sin(p.t * Math.PI * 2) * 4;
      c.save();
      if (hot) c.filter = 'hue-rotate(-22deg) brightness(.8) saturate(1.6)';
      const satin = detail(c, 'tutu', -121 - lift, -42, 242 + 2 * lift, 138 - lift);
      c.restore();
      if (!satin) {
        for (const [y, w, color] of [[56, 128, hot ? '#b8407a' : '#f0a0b8'], [42, 108, hot ? '#d8609a' : '#ffd3df']] as const) {
          const frill: Pt[] = [];
          for (let i = 0; i <= 16; i++) frill.push([-w + (i / 16) * w * 2, y + (i % 2 ? 26 : 6) - Math.abs(i - 8) * lift * 0.22]);
          frill.push([26, y - 30], [-26, y - 30]);
          gouache(c, poly(c, frill), color, { line: 7, shade: 0.16, dx: -10, dy: -8 });
        }
        gouache(c, () => blobPath(c, [[-34, -34], [0, -26], [34, -34], [44, -8], [26, 42], [-26, 42], [-44, -8]]), hot ? '#8a2450' : '#d8527f', { line: 7, dx: -9, dy: -8 });
        crossStitch(c, [[0, -4], [0, 20]], '#ffe7b0');
      }
      line(c, [[0, -34], [0, -52]], 24);
      line(c, [[0, -30], [0, -54]], 14, '#f4e7dc');
      gouache(c, () => blobPath(c, round(4, -94, 56, 52, pen(6), 0.012, 18)), '#f8efe6', { line: 7, shade: 0.13, dx: -9, dy: -9 });
      if (!detail(c, 'chignon', -65, -190, 133, 106)) {
        gouache(c, () => blobPath(c, [[-54, -84], [-58, -124], [-18, -152], [34, -148], [58, -116], [58, -92], [40, -118], [4, -126], [-30, -114]]), '#5b2f2a', { line: 6, dx: -5, dy: -5 });
        blob(c, round(-10, -162, 25, 21, r), '#5b2f2a', { line: 6, dx: -4, dy: -4 });
        for (const [x, y] of [[-24, -140], [4, -146], [32, -140]] as const) blob(c, [[x - 9, y + 8], [x, y - 17], [x + 9, y + 8]], '#f2c230', { line: 4, shade: 0 });
      }
      face(c, p, 12, -92, 0.62, { gap: 27, teeth: 6, mouthY: 42 });
      if (p.eye !== 'cross') for (const x of [-22, 46]) blob(c, round(x, -72, 9, 6, r), '#f0909c', { line: 0, shade: 0 });
      // The crack she would rather you did not mention.
      line(c, [[36, -138], [44, -122], [36, -110], [47, -96]], hot ? 5 : 3, '#6b4a44');
      if (hot) line(c, [[44, -122], [56, -116]], 4, '#6b4a44');
    },
    held: (c, tint, r) => {
      // A ribbon on a stick.
      line(c, [[-20, 0], [62, 0]], 11);
      line(c, [[-20, 0], [62, 0]], 5, '#e8bd4a');
      const w = r() * 8;
      for (const [q, color] of [[17, INK], [10, tint ?? '#e86f9c']] as const) {
        c.beginPath();
        c.moveTo(62, 0);
        c.bezierCurveTo(92, -46 - w, 118, 46 + w, 146, -4);
        c.bezierCurveTo(158, -30, 176, -20, 182, 6);
        c.lineWidth = q;
        c.lineCap = 'round';
        c.strokeStyle = color;
        c.stroke();
      }
    },
  },
  // ---------------------------------------------------------------- an iron cockerel who has never been wrong
  vane: {
    size: 0.98, armless: true, upright: true,
    behind: (c, _p, cy, r) => {
      line(c, [[0, 0], [0, cy + 60]], 20);
      line(c, [[0, 0], [0, cy + 60]], 11, '#5b6472');
      blob(c, round(0, -8, 54, 18, r, 0.01), '#3b4250', { line: 6 });
      blob(c, round(0, -58, 17, 17, r, 0.01), '#d9a13a', { line: 5.5 });
    },
    body: (c, p, r) => {
      const hot = p.phase > 1;
      const flap = p.busy ? Math.sin(p.t * Math.PI * 4) * 22 : Math.sin(p.t * Math.PI * 2) * 5;
      // The arrow he stands on. He goes where it points, or the other way about.
      line(c, [[-132, 74], [120, 74]], 17);
      line(c, [[-132, 74], [120, 74]], 8, '#d9a13a');
      gouache(c, poly(c, [[108, 48], [168, 74], [108, 100]]), '#d9a13a', { line: 7, dx: -6, dy: -5 });
      gouache(c, poly(c, [[-162, 50], [-124, 50], [-104, 74], [-124, 98], [-162, 98], [-142, 74]]), '#d9a13a', { line: 7, dx: -5, dy: -5 });
      // Tail plumes, cut from sheet iron.
      c.save();
      c.translate(-35, 14);
      c.rotate(flap * 0.007);
      const tail = detail(c, 'plumes', -146, -146, 154, 155);
      c.restore();
      if (!tail) {
        for (const [i, color] of ['#2f6f7a', '#c8412f', '#e3a72f', '#2f6f7a'].entries()) {
          const a = -2.7 + i * 0.32 + flap * 0.004;
          gouache(c, () => blobPath(c, [[-44, 20], [-60 + Math.cos(a) * 60, 4 + Math.sin(a) * 54], [-54 + Math.cos(a) * 118, 8 + Math.sin(a) * 118], [-34 + Math.cos(a + 0.2) * 128, 14 + Math.sin(a + 0.2) * 116], [-26 + Math.cos(a + 0.3) * 60, 14 + Math.sin(a + 0.3) * 60]]), color, { line: 6, dx: -5, dy: -5 });
        }
      }
      for (const x of [-18, 18]) {
        line(c, [[x, 46], [x, 72]], 11);
        line(c, [[x - 12, 74], [x + 16, 74]], 9);
      }
      gouache(c, () => blobPath(c, [[-70, -2], [-40, 46], [14, 58], [58, 36], [72, -12], [66, -66], [30, -92], [10, -50], [-30, -34]]), hot ? '#5b3a44' : '#46505f', { line: 8, shade: 0.26, dx: -11, dy: -10 });
      for (const [x, y] of [[-34, 6], [-8, 34], [34, 40], [52, -20]] as const) dot(c, x, y, 5, 5, '#c9ccd0');
      c.save();
      if (hot) c.filter = 'hue-rotate(130deg) saturate(1.6)';
      c.translate(22, -10);
      c.rotate(flap * 0.019);
      const feather = detail(c, 'cockerel', -96, -12, 108, 70);
      c.restore();
      if (!feather) gouache(c, () => blobPath(c, [[-34, -10], [18, -14], [28, 14], [-6, 32 - flap], [-58, 30 - flap * 1.4], [-46, 10]]), hot ? '#7a4a54' : '#5f6b7c', { line: 6, dx: -6, dy: -6 });
      c.save();
      if (hot) c.filter = 'hue-rotate(130deg) saturate(1.6)';
      const enamel = detail(c, 'medallion', -3, -141, 100, 99);
      c.restore();
      if (!enamel) gouache(c, () => blobPath(c, round(46, -92, 46, 42, r, 0.012, 16)), hot ? '#5b3a44' : '#46505f', { line: 7, shade: 0.22, dx: -8, dy: -8 });
      gouache(c, () => blobPath(c, [[10, -118], [12, -152], [30, -136], [40, -166], [56, -138], [76, -154], [76, -120], [46, -130]]), '#d8432f', { line: 6, dx: -4, dy: -5 });
      const gape = p.mouth === 'roar' ? 17 : p.mouth === 'teeth' ? 10 : 3;
      gouache(c, poly(c, [[82, -104 - gape * 0.4], [134, -88 - gape], [84, -84]]), '#f2c230', { line: 6, dx: -3, dy: -4 });
      gouache(c, poly(c, [[80, -84 + gape * 0.3], [122, -80 + gape], [78, -68 + gape * 0.4]]), '#d9962a', { line: 5, dx: -3, dy: -2 });
      blob(c, [[72, -66], [86, -58], [80, -32], [66, -40]], '#d8432f', { line: 5 });
      pieEye(c, 40, -98, 13, 18, p.eye, p.look, -0.32);
      pieEye(c, 68, -98, 11, 16, p.eye, p.look, 0.32);
      // A naval hat, folded from a chart.
      if (p.eye !== 'cross') {
        gouache(c, () => blobPath(c, [[2, -132], [42, -190], [92, -130], [46, -142]]), '#f4e7c5', { line: 6, dx: -5, dy: -5 });
        star(c, 46, -156, 9, '#c8412f', 4);
      }
    },
  },
  ...CAST,
  ...STRAY_RIGS,
  ...TROUPE_RIGS,
  // ---------------------------------------------------------------- a tomato pincushion with airs
  baron: {
    size: 1, shoes: '#2c2430', shoulder: 97, socket: 36,
    body: (c, p, r) => {
      const count = p.phase > 1 ? 4 : 7;
      const q = pen(99);
      for (let i = 0; i < count; i++) {
        const a = -Math.PI * (0.17 + i / (count - 1) * 0.66) + Math.sin(p.t * 6.28 + i) * .027;
        const len = (p.rolling ? 22 : 58) + q() * 16;
        const [x, y] = [Math.cos(a) * 103, Math.sin(a) * 84];
        const tip: Pt = [x + Math.cos(a) * len, y + Math.sin(a) * len];
        line(c, [[x, y], tip], 6.5);
        line(c, [[x, y], tip], 3.4, '#ffdfa4');
        blob(c, round(tip[0], tip[1], 10, 10, q, 0.02), PIN_COLORS[i % 5]!, { line: 3.5, shade: 0.3, dx: -2, dy: -4 });
        oval(c, tip[0] - 3, tip[1] - 4, 4, 2.8, '#ffefbc');
      }
      if (acting(c, p, 'baron', -129, -132, 258, 230)) {
        if (p.phase > 1) {
          blob(c, [[-113, 16], [-103, 21], [-85, 19], [-72, 39], [-91, 51], [-104, 40], [-115, 35]], '#fff3d6', { line: 4, shade: .12 });
          for (const x of [-106, -95, -84]) line(c, [[x + 4, x + 104], [x - 7, x + 145]], 3.5);
        }
        return;
      }
      if (!detail(c, 'velvet', -129, -123, 258, 224)) {
        gouache(c, () => blobPath(c, round(0, 0, 122, 96, pen(3), 0.035, 18)), p.phase > 1 ? '#b8231f' : '#db4a30', { line: 8, shade: 0.24, dx: -16, dy: -16 });
        c.globalAlpha = 0.5;
        for (const [x, bend] of [[-74, -30], [-34, -14], [34, 14], [74, 30]] as const) line(c, [[x * 0.35, -88], [x + bend, 0], [x * 0.45, 88]], 3.5, '#6d130f');
        c.globalAlpha = 1;
        dot(c, -62, -48, 24, 12, 'rgba(255,240,215,.5)');
      }
      else {
        const velvet = c.createRadialGradient(14, 0, 23, 14, 0, 84);
        velvet.addColorStop(0, p.phase > 1 ? '#fe2416ee' : '#c81e15e8');
        velvet.addColorStop(1, '#b0141600');
        c.fillStyle = velvet;
        c.fillRect(-74, -88, 180, 176);
      }
      if (p.phase > 1) {
        // Burst seam, stuffing everywhere.
        blob(c, [[52, 28], [70, 16], [86, 30], [102, 22], [98, 50], [80, 58], [62, 50]], '#fff3d6', { line: 4.5, shade: 0.1, dx: -3, dy: -3 });
        for (const x of [58, 74, 90]) line(c, [[x - 5, 14], [x + 5, 64]], 3);
      }
      const leaf = Array.from({ length: 10 }, (_, i): Pt => {
        const a = (i / 10) * Math.PI * 2;
        const k = i % 2 ? 24 : 66;
        return [Math.cos(a) * k, -84 + Math.sin(a) * k * 0.36];
      });
      gouache(c, poly(c, leaf), '#4f8a45', { line: 6, dx: -4, dy: -5 });
      hose(c, [0, -88], [14, -118], 6, 11, '#4f8a45');
      if (p.mouth === 'puff') for (const x of [-34, 64]) blob(c, round(x, 34, 20, 18, r), '#f08a63', { line: 4, shade: 0.1 });
      face(c, p, 14, -16, 1, { teeth: 9 });
      if (p.eye !== 'cross') {
        c.beginPath();
        c.ellipse(42, -16, 29, 33, 0, 0, Math.PI * 2);
        c.lineWidth = 9;
        c.strokeStyle = INK;
        c.stroke();
        c.lineWidth = 4;
        c.strokeStyle = '#e8bd4a';
        c.stroke();
        line(c, [[70, -8], [96, 24], [98, 52]], 2.5, '#e8bd4a');
      }
      gouache(c, () => blobPath(c, [[16, 22], [36, 16], [62, 26], [88, 8], [82, 34], [54, 42], [26, 34], [16, 30], [6, 34], [-22, 42], [-50, 34], [-56, 8], [-30, 26], [-4, 16]]), '#3b2219', { line: 3, shade: 0 });
    },
    held: (c, tint) => {
      if (detail(c, 'tool_baron', -67, -33, 234, 75, tint)) return;
      c.fillStyle = sheen(c, 0, -11, 0, 22, tint
        ? ['#8c2452', tint, '#fff6cd', tint, '#bf3362']
        : ['#694559', '#b5a7a1', '#ffffe8', '#aec4cd', '#665b70']);
      c.strokeStyle = INK;
      c.lineWidth = 5;
      c.beginPath();
      c.moveTo(171, 0);
      c.lineTo(56, 10);
      c.lineTo(-44, 13);
      c.bezierCurveTo(-69, 13, -69, -13, -44, -13);
      c.lineTo(56, -10);
      c.closePath();
      c.fill();
      c.stroke();
      oval(c, -43, 0, 12, 5, '#372331', 3);
      line(c, [[-48, -1], [-39, 0], [-23, 11]], 4, '#ec5445');
      line(c, [[29, -3], [138, -1.4]], 2.5, '#fffdec');
      for (const x of [-28, 28]) oval(c, x, 0, 5, 16, sheen(c, 0, -15, 1, 30), 3);
      if (tint) star(c, 153, -2, 11, '#fff9e2', 4);
    },
  },

  // ---------------------------------------------------------------- a washtub with rollers for a hat
  mangle: {
    size: 1.04, shoes: '#7a3d52', shoulder: 90, socket: 26, upright: true,
    body: (c, p, r) => {
      const hot = p.phase > 1;
      if (hot) steam(c, -60, -90, p.t, 4, r);
      if (!detail(c, 'wringer', -102, -188 + (p.busy ? 3 * Math.sin(p.t * 12) : 0), 256, 155)) {
        // The wringer.
        for (const x of [-92, 92]) gouache(c, box(c, x - 13, -150, 26, 104, 8), '#8a5a34', { line: 6 });
        for (const [y, tilt] of [[-128, 0], [-92, 0.4]] as const) {
          gouache(c, box(c, -84, y - 17, 168, 34, 17), '#f1ead6', { line: 6, shade: 0.2, dx: 0, dy: -10 });
          for (let i = 0; i < 6; i++) {
            const x = -70 + ((i + (p.busy ? p.t * 4 : p.t) + tilt) % 6) * 26;
            line(c, [[x, y - 12], [x + 8, y + 12]], 3, '#b9ab8d');
          }
        }
        line(c, [[104, -110], [132, -110], [132, -140]], 9);
        blob(c, round(132, -146, 12, 12, r), '#d8432f', { line: 5 });
      }
      if (acting(c, p, 'mangle', -124, -119, 248, 221)) {
        if (hot) {
          for (let i = 0; i < 4; i++) {
            const k = (i / 4 + p.t) % 1;
            const x = (i % 2 ? 1 : -1) * (102 + 14 * Math.sin(k * 6)), y = -93 - 80 * k;
            oval(c, x, y, 5 + k * 5, 5 + k * 5, '#f1f8ff56', 1.5);
            oval(c, x - 2, y - 2, 2.8, 1.9, '#fffbea');
          }
        }
        return;
      }
      if (!detail(c, 'washtub', -126, -108, 252, 211)) {
        // The tub.
        gouache(c, () => blobPath(c, [[-116, -52], [0, -60], [116, -52], [112, 30], [84, 88], [0, 98], [-84, 88], [-112, 30]]), hot ? '#d98a7c' : '#9fb6bf', { line: 8, shade: 0.24, dx: -14, dy: -12 });
        c.globalAlpha = 0.45;
        for (const x of [-84, -56, 62, 90]) line(c, [[x, -44], [x * 0.96, 20], [x * 0.8, 82]], 4, '#42545c');
        c.globalAlpha = 1;
        blob(c, round(0, -54, 120, 15, r, 0.012), '#c5d5da', { line: 6, shade: 0.1 });
        for (const [x, q] of [[-70, 15], [-44, 20], [30, 17], [62, 22], [90, 13]] as const) blob(c, round(x, -58 - q * 0.4, q, q * 0.8, r), '#ffffff', { line: 4, shade: 0.06 });
      }
      if (hot) {
        const steam = c.createRadialGradient(8, 12, 25, 8, 12, 100);
        steam.addColorStop(0, '#ff5b39b8');
        steam.addColorStop(1, '#fd602b00');
        c.fillStyle = steam;
        c.fillRect(-98, -88, 212, 183);
      }
      face(c, p, 8, -10, 0.95, { teeth: 6 });
      for (const x of [-52, 68]) dot(c, x, 22, 15, 10, 'rgba(230,80,90,.45)');
      // Lashes, because she takes trouble over them.
      if (p.eye !== 'cross') for (const x of [-32, 48]) for (const k of [-1, 0, 1]) line(c, [[x + k * 10, -34], [x + k * 16, -46]], 4);
    },
    held: (c, tint, r) => {
      if (detail(c, 'tool_mangle', -49, -41, 216, 82, tint)) return;
      gouache(c, box(c, -40, -9, 100, 18, 8), '#a8713d', { line: 6 });
      gouache(c, () => blobPath(c, [[52, -20], [90, -32], [152, -28], [164, 0], [152, 28], [90, 32], [52, 20]]), tint ?? '#d9a560', { line: 6, dx: -5, dy: -8 });
      for (const [x, y] of [[92, -10], [118, -10], [92, 12], [118, 12], [142, 0]] as const) blob(c, round(x, y, 6, 6, r), INK, { line: 1, shade: 0 });
    },
  },

  // ---------------------------------------------------------------- an iron kettle, head chef, no patience
  kettle: {
    size: 1.06, shoes: '#22252c', shoulder: 100, socket: 39, upright: true,
    body: (c, p, r) => {
      const hot = p.phase > 1;
      if (!detail(c, 'bail', -115, -202, 230, 168)) {
        // Handle over the top.
        c.beginPath();
        c.ellipse(0, -84, 92, 74, 0, Math.PI, 0);
        c.lineWidth = 22;
        c.strokeStyle = INK;
        c.stroke();
        c.lineWidth = 11;
        c.strokeStyle = '#9b5d34';
        c.stroke();
      }
      // Spout.
      gouache(c, () => blobPath(c, [[84, 10], [130, -14], [150, -66], [176, -72], [172, -36], [150, 24], [92, 52]]), hot ? '#d54822' : '#be5617', { line: 7, dx: -5, dy: -6 });
      line(c, [[124, 4], [146, -31], [154, -62]], 5, '#ffb843');
      oval(c, 165, -66, 19, 9, '#ffba52', 4);
      oval(c, 166, -66, 12, 4.5, '#4a1a1c');
      if (p.busy || hot) steam(c, 170, -76, p.t, hot ? 4 : 2, r);
      const painted = acting(c, p, 'kettle', -125, -109, 250, 213);
      if (!painted && !detail(c, 'copper', -125, -96, 250, 207)) {
        gouache(c, () => blobPath(c, round(0, 8, 120, 98, pen(5), 0.02, 18)), hot ? '#8f3323' : '#454c58', { line: 8, shade: 0.3, dx: -14, dy: -14 });
      }
      const glow = c.createRadialGradient(0, 96, 10, 0, 96, 130);
      glow.addColorStop(0, hot ? 'rgba(255,190,60,.7)' : 'rgba(255,140,50,.2)');
      glow.addColorStop(1, 'rgba(255,120,40,0)');
      c.save();
      blobPath(c, round(0, 8, 116, 94, pen(5), 0.02, 18));
      c.clip();
      c.fillStyle = glow;
      c.fillRect(-130, -20, 260, 160);
      c.restore();
      if (!painted) dot(c, -60, -44, 26, 13, 'rgba(255,255,255,.35)');
      // The lid is his collar, the toque sits on top of that.
      const hop = p.busy ? Math.abs(Math.sin(p.t * 12)) * 12 : 0;
      if (!painted) blob(c, round(0, -78 - hop, 62, 15, r, 0.01), hot ? '#a8422d' : '#5b6472', { line: 6 });
      if (!detail(c, 'toque', -72, -193 - hop, 144, 112)) {
        gouache(c, () => blobPath(c, [[-34, -88 - hop], [-40, -124 - hop], [-62, -146 - hop], [-36, -178 - hop], [0, -172 - hop], [38, -180 - hop], [62, -146 - hop], [40, -124 - hop], [34, -88 - hop]]), '#fffaf0', { line: 6, dx: -8, dy: -8 });
        for (const x of [-14, 12]) line(c, [[x, -96 - hop], [x * 1.4, -130 - hop]], 3, '#c9bfa8');
      }
      if (painted) return;
      face(c, p, 10, -10, 1, { teeth: 7 });
      gouache(c, () => blobPath(c, [[10, 24], [34, 14], [66, 22], [84, -4], [96, 14], [78, 40], [40, 38], [10, 32], [-20, 38], [-58, 40], [-76, 14], [-64, -4], [-46, 22], [-14, 14]]), '#1f1a1c', { line: 2, shade: 0 });
    },
    held: (c, tint, r) => {
      if (detail(c, 'tool_kettle', -49, -27, 224, 66, tint)) return;
      line(c, [[-46, 0], [112, 0]], 16);
      line(c, [[-44, 0], [112, 0]], 8, '#aab4ba');
      gouache(c, () => blobPath(c, round(136, 8, 34, 28, r)), tint ?? '#aab4ba', { line: 6 });
      dot(c, 136, 0, 22, 11, tint ? '#fff' : '#d3541f');
    },
  },

  // ---------------------------------------------------------------- jack-in-the-box
  jack: {
    size: 1, limb: '#5a3a86', shoulder: 70, socket: 62, rise: 56, upright: true,
    behind: (c, p, cy, r) => {
      const loose = p.phase > 1;
      const base = loose ? -12 : -62;
      // The spring.
      const coils = loose ? 5 : 3;
      for (const [w, color] of [[16, INK], [10, sheen(c, -34, 0, 68, 0)]] as const) {
        c.beginPath();
        for (let i = 0; i <= coils * 8; i++) {
          const k = i / (coils * 8);
          const y = base + (cy + 40 - base) * k;
          c.lineTo(Math.sin(k * coils * Math.PI * 2) * 34, y);
        }
        c.lineWidth = w;
        c.lineCap = c.lineJoin = 'round';
        c.strokeStyle = color;
        c.stroke();
      }
      if (loose) {
        oval(c, 0, -9, 54, 12, sheen(c, -52, 0, 104, 0), 5);
        oval(c, 0, -13, 46, 6, '#6c2519', 2.5);
        return;
      }
      if (!detail(c, 'toybox', -90, -106, 180, 111)) {
        gouache(c, box(c, -84, -96, 168, 98, 8), '#d8432f', { line: 8, shade: 0.24, dx: -12, dy: -10 });
        star(c, 0, -46, 36, '#f2c230');
        for (const x of [-68, 68]) for (const y of [-80, -14]) blob(c, round(x, y, 6, 6, r), '#f2c230', { line: 3, shade: 0 });
        gouache(c, poly(c, [[-84, -96], [-112, -134], [-104, -142], [-70, -98]]), '#2f7f7a', { line: 6 });
      }
      if (!detail(c, 'winder', 78, -91, 66, 76)) {
        line(c, [[88, -50], [116, -50], [116, -80]], 9);
        blob(c, round(116, -84, 11, 11, r), '#f2c230', { line: 5 });
      }
    },
    body: (c, p, r) => {
      if (!detail(c, 'ruff', -109, 18, 218, 85)) {
        for (let i = 0; i < 9; i++) {
          const a = (i / 8) * Math.PI;
          blob(c, round(Math.cos(a) * 70, 48 + Math.sin(a) * 22, 24, 20, r), i % 2 ? '#f2c230' : '#fffaf0', { line: 5, dx: -3, dy: -4 });
        }
      }
      const painted = acting(c, p, 'jack', -89, -103, 178, 177);
      if (!painted) gouache(c, () => blobPath(c, round(0, -8, 84, 76, pen(8), 0.02, 16)), '#f7e3c0', { line: 8, dx: -12, dy: -12 });
      const sway = Math.sin(p.t * Math.PI * 2) * 12;
      c.save();
      c.translate(0, -62);
      c.rotate(sway * .006);
      const cap = detail(c, 'motley', -142, -122, 284, 141);
      c.restore();
      if (!cap) {
        for (const [s, fill] of [[-1, '#5a3a86'], [1, '#2f9c95']] as const) {
          gouache(c, () => blobPath(c, [[s * 8, -60], [s * 70, -96 + sway * 0.4], [s * 132 + sway, -52 + sway], [s * 122 + sway, -34 + sway], [s * 86, -52], [s * 72, -14]]), fill, { line: 7, dx: -6, dy: -6 });
          blob(c, round(s * 130 + sway, -36 + sway, 14, 14, r), '#f2c230', { line: 5, dx: -3, dy: -3 });
        }
      }
      if (painted) {
        if (p.phase > 1) crossStitch(c, [[-65, -19], [-61, 9]], '#5a3a86');
        return;
      }
      for (const x of [-46, 62]) blob(c, round(x, 18, 16, 14, r), '#e8604f', { line: 0, shade: 0 });
      face(c, p, 10, -20, 1, { teeth: 10, mouthY: 48 });
      blob(c, round(12, 6, 13, 12, r), '#d8432f', { line: 5, dx: -3, dy: -4 });
      if (p.phase > 1) crossStitch(c, [[-54, -40], [-60, -10]], '#5a3a86');
    },
    held: (c, tint) => {
      if (detail(c, 'tool_jack', -36, -32, 204, 64, tint)) return;
      gouache(c, box(c, -44, -9, 70, 18, 8), '#5a3a86', { line: 6 });
      gouache(c, poly(c, [[24, -18], [164, -26], [168, -8], [24, -2]]), tint ?? '#e9c179', { line: 6 });
      gouache(c, poly(c, [[24, 2], [168, 8], [164, 26], [24, 18]]), tint ?? '#d3a052', { line: 6 });
    },
  },

  // ---------------------------------------------------------------- the sewing machine herself
  stitcher: {
    size: 1.3, shoulder: 104, socket: 54, upright: true, limb: '#b99a4e',
    behind: (c, _p, cy, r) => {
      // Cast-iron treadle legs.
      for (const s of [-1, 1]) {
        if (detail(c, 'treadle', s * 80 - 42, cy + 10, 84, -cy - 8)) continue;
        for (const [w, color] of [[17, INK], [9, '#4b4350']] as const) {
          line(c, [[s * 80, cy + 76], [s * 116, -40], [s * 92, -4]], w, color);
          line(c, [[s * 80, cy + 76], [s * 30, -30], [s * 58, -4]], w, color);
        }
        blob(c, round(s * 76, -4, 42, 10, r), '#4b4350', { line: 5 });
      }
    },
    body: (c, p, r) => {
      const wild = p.phase > 2;
      const skin = wild ? '#3a1b2a' : '#26232e';
      const spin = p.t * Math.PI * 2 * (p.busy ? 1 : 0.25);
      if (acting(c, p, 'stitcher', -161, -126, 308, 211)) {
        const x = -116 + Math.cos(spin) * 31, y = -40 + Math.sin(spin) * 58;
        oval(c, x, y, 6, 8, '#ed9428', 2.5);
        oval(c, x - 1, y - 2, 3, 3, '#fffaad');
        spindle(c, -45, -117, .68, wild, p.t * Math.PI * 2);
        hose(c, [-34, -121], [103, -117], p.busy ? 8 : 19, 3.5, wild ? '#fff4d6' : '#cd3827');
        if (p.phase > 1) crossStitch(c, [[-67, 15], [-42, 64], [45, 64]], '#d8432f');
          const voice = p.speech?.mouth ?? p.syllable ?? 0;
          if (p.busy || voice) star(c, 107, 46, voice ? 4 + voice * 3 : 5 + 9 * Math.abs(Math.sin(spin)), '#ffeca1', 5, spin);
        if (wild) steam(c, -94, -96, p.t, 4, r);
        return;
      }
      wheel(c, -128, -18, 38, 54, spin);
      if (!detail(c, 'enamel', -132, -107, 271, 188)) {
        // Bed, pillar, arm and head in one familiar silhouette.
        gouache(c, () => {
          c.beginPath();
          c.moveTo(-124, 78);
          c.lineTo(-124, 48);
          c.quadraticCurveTo(-96, 40, -98, 0);
          c.quadraticCurveTo(-112, -92, -40, -96);
          c.lineTo(72, -98);
          c.quadraticCurveTo(128, -96, 128, -40);
          c.lineTo(126, 6);
          c.quadraticCurveTo(100, 18, 82, 4);
          c.lineTo(80, -18);
          c.quadraticCurveTo(76, -34, 48, -34);
          c.lineTo(6, -34);
          c.quadraticCurveTo(-26, -30, -20, 4);
          c.quadraticCurveTo(-18, 42, 6, 48);
          c.lineTo(134, 48);
          c.lineTo(134, 78);
          c.closePath();
        }, skin, { line: 8, shade: 0.4, dx: -8, dy: -10 });
        // Gilt scrollwork.
        for (const [a, b, d] of [[[-70, -72], [-10, -88], [40, -72]], [[-110, 62], [0, 56], [120, 62]], [[-80, -40], [-92, 0], [-62, 34]]] as const) line(c, [a, b, d], 4.5, '#d9b252');
        for (const x of [-58, 28]) star(c, x, -74, 8, '#d9b252', 4);
      }
      const drop = p.busy ? Math.abs(Math.sin(p.t * 9)) * 9 : 2;
      needle(c, 106, 31, drop);
      spindle(c, 12, -112, 0.64, wild, p.t * Math.PI * 2);
      hose(c, [14, -128], [104, -30], -34, 3.5, wild ? '#e8e6f4' : '#ef412d');
      bezel(c, 46, -66, 72, 40, wild);
      face(c, p, 48, -76, 0.72, { gap: 34, teeth: 9, mouthY: 40 });
      if (p.phase > 1) for (const [x, y] of [[-84, -70], [-104, 20], [-70, 62], [70, 62]] as const) crossStitch(c, [[x, y]], '#d8432f');
      if (wild) steam(c, -40, -96, p.t, 4, r);
    },
    held: (c, tint, r) => {
      // Dressmaking shears.
      if (detail(c, 'tool_stitcher', -63, -44, 209, 88, tint)) return;
      for (const s of [-1, 1]) {
        line(c, [[-19, s * 16], [22, 0]], 13, INK);
        line(c, [[-19, s * 16], [22, 0]], 7, '#b8433a');
        gouache(c, poly(c, [[10, s * 3], [60, s * 16], [172, s * 9], [60, s * 1]]), tint ?? '#dfe6e4', { line: 6, dx: 0, dy: -4 });
        c.beginPath();
        c.ellipse(-24, s * 17, 24, 14, s * 0.4, 0, Math.PI * 2);
        c.lineWidth = 14;
        c.strokeStyle = INK;
        c.stroke();
        c.lineWidth = 6;
        c.strokeStyle = '#b8433a';
        c.stroke();
      }
      blob(c, round(22, 0, 7, 7, r), '#d9b252', { line: 3 });
    },
  },

  // ---------------------------------------------------------------- moth-eaten royalty
  mothking: {
    size: 1, shoes: '#4a3a52', limb: '#6a5a72', hover: 34, reach: 0.95, shoulder: 67, socket: 36,
    behind: (c, p, cy, r) => {
      const flap = Math.sin(p.t * Math.PI * 2 * (p.busy ? 2 : 1));
      const burn = p.phase > 2;
      for (const s of [-1, 1]) {
        c.save();
        c.translate(s * 34, cy);
        c.scale(s * (0.86 + flap * 0.2), 1);
        c.save();
        if (burn) c.filter = 'sepia(.8) brightness(1.14) saturate(3)';
        const wing = detail(c, 'ermine', -10, -177, 225, 291);
        c.restore();
        if (!wing) {
          gouache(c, () => blobPath(c, [[0, -30], [70, -150], [190, -168], [212, -90], [150, -10], [60, 14]]), burn ? '#c25a34' : '#8d7a96', { line: 7, shade: 0.22, dx: -10, dy: -12 });
          gouache(c, () => blobPath(c, [[0, 0], [90, 12], [150, 50], [126, 112], [60, 108], [10, 50]]), burn ? '#93402c' : '#75647f', { line: 7, shade: 0.22, dx: -8, dy: -8 });
          blob(c, round(136, -92, 32, 30, r), '#f0d9a0', { line: 5 });
          blob(c, round(138, -92, 15, 15, r), INK, { line: 1, shade: 0 });
          for (const [x, y, q] of [[182, -128, 11], [80, -60, 8], [96, 66, 12], [124, 86, 7]] as const) dot(c, x, y, q, q * 0.9, '#1a1018');
          line(c, [[8, -26], [80, -90], [180, -150]], 3.5, 'rgba(30,16,30,.5)');
        }
        if (burn) for (const [x, y] of [[196, -150], [208, -96], [140, 92]] as const) star(c, x, y - Math.abs(flap) * 8, 17, '#f7a52c', 6, p.t * 6);
        c.restore();
      }
    },
    body: (c, p, r) => {
      if (!detail(c, 'mantle', -93, -22, 186, 138)) {
        gouache(c, () => blobPath(c, [[-46, 0], [46, 0], [52, 50], [26, 104], [0, 118], [-26, 104], [-52, 50]]), '#5c4a66', { line: 7 });
        for (const y of [44, 66, 86]) line(c, [[-42, y], [0, y + 12], [42, y]], 5, '#d9c08a');
        const fluff = Array.from({ length: 24 }, (_, i): Pt => {
          const a = (i / 24) * Math.PI * 2;
          const q = i % 2 ? 60 : 78;
          return [Math.cos(a) * q, 14 + Math.sin(a) * q * 0.56];
        });
        gouache(c, poly(c, fluff), '#efe3c6', { line: 6, dx: -7, dy: -7 });
      }
      for (const s of [-1, 1]) {
        hose(c, [s * 20, -72], [s * 74, -128], s * 22, 5);
        for (let i = 0; i < 5; i++) line(c, [[s * (34 + i * 9), -96 - i * 7], [s * (28 + i * 12), -114 - i * 7]], 4);
      }
      const painted = acting(c, p, 'mothking', -75, -109, 150, 142);
      if (!painted && !detail(c, 'dust', -71, -99, 142, 126)) {
        gouache(c, () => blobPath(c, round(0, -32, 62, 52, pen(4), 0.02, 14)), '#a48fae', { line: 7, dx: -9, dy: -9 });
      }
      if (!painted) face(c, p, 8, -40, 0.86, { teeth: 8 });
      if (!detail(c, 'crown', -50, -149, 100, 75)) {
        gouache(c, poly(c, [[-36, -76], [-42, -118], [-18, -98], [0, -126], [18, -98], [42, -118], [36, -76]]), p.phase > 1 ? '#f2c230' : '#d9b252', { line: 6, dx: -5, dy: -5 });
        for (const x of [-22, 0, 22]) blob(c, round(x, -86, 5, 5, r), '#d8432f', { line: 3, shade: 0 });
      }
    },
    held: (c, tint, r) => {
      // Candle snuffer for a sceptre.
      if (detail(c, 'tool_mothking', -79, -42, 249, 85, tint)) return;
      line(c, [[-60, 0], [120, 0]], 15);
      line(c, [[-58, 0], [120, 0]], 7, '#d9b252');
      gouache(c, poly(c, [[112, -8], [160, -30], [160, 30], [112, 8]]), tint ?? '#d9b252', { line: 6 });
      blob(c, round(-62, 0, 10, 10, r), '#d8432f', { line: 5 });
    },
  },

  // ---------------------------------------------------------------- mini-bosses
  biglint: {
    size: 0.74, shoes: '#6b3a22',
    body: (c, p, r) => {
      for (const s of [-1, 1]) blob(c, [[s * 24, -70], [s * 14, -150], [s * 44, -186], [s * 66, -150], [s * 58, -66]], '#968b9c', { line: 7, dx: -5, dy: -5 });
      const fuzz = Array.from({ length: 34 }, (_, i): Pt => {
        const a = (i / 34) * Math.PI * 2;
        const q = (i % 2 ? 92 : 122) + r() * 9;
        return [Math.cos(a) * q, Math.sin(a) * q * 0.86];
      });
      gouache(c, poly(c, fuzz), '#b0a6b4', { line: 8, shade: 0.24, dx: -16, dy: -16 });
      // Everything it has eaten.
      for (const [x, y, f] of [[-66, 34, '#d8432f'], [-78, -22, '#2f9c95'], [64, 52, '#e3a72f']] as const) {
        blob(c, round(x, y, 15, 14, r), f, { line: 4 });
        for (const k of [-4, 4]) dot(c, x + k, y, 2, 2.4, INK);
      }
      line(c, [[-30, 66], [0, 86], [38, 62]], 5, '#d8432f');
      face(c, p, 14, -20, 1.05, { teeth: 6 });
    },
  },
  snapper: {
    size: 0.76, armless: true, shoes: '#3f6b3a', upright: true,
    behind: (c, p, cy) => {
      const w = Math.sin(p.t * Math.PI * 2) * 22;
      hose(c, [-60, cy + 30], [-196, -40 + w], 40, 34, '#6f9a52');
      for (let i = 0; i < 4; i++) star(c, -84 - i * 30, cy + 44 + i * 14 + w * 0.2 * i, 13, '#d9a560', 3);
    },
    body: (c, p, r) => {
      gouache(c, () => blobPath(c, round(-20, 20, 100, 72, pen(6), 0.02, 16)), '#7ba85a', { line: 8, shade: 0.24, dx: -12, dy: -12 });
      blob(c, round(-6, 46, 66, 38, r), '#f0dfae', { line: 0, shade: 0.06 });
      // Two clothes-peg legs make the jaws.
      const gape = p.mouth === 'roar' ? 0.42 : p.mouth === 'teeth' ? 0.2 : p.busy ? 0.3 : 0.06;
      for (const s of [1, -1]) {
        c.save();
        c.translate(-10, -30);
        c.rotate(s * gape * 0.8 - 0.05);
        const teeth = Array.from({ length: 9 }, (_, i): Pt => [40 + i * 18, i % 2 ? s * 3 : s * 21]);
        gouache(c, poly(c, [[36, s * 2], ...teeth, [190, s * 2]]), '#fffaf0', { line: 4, shade: 0 });
        gouache(c, () => blobPath(c, [[-54, s * 16], [0, s * 4], [180, s * 8], [204, s * 20], [190, s * 42], [40, s * 50], [-50, s * 42]]), '#d9a560', { line: 7, dx: -4, dy: -7 });
        line(c, [[0, s * 28], [150, s * 26]], 3, 'rgba(110,60,20,.5)');
        c.restore();
      }
      // The spring.
      for (const q of [26, 17, 8]) {
        c.beginPath();
        c.ellipse(4, -30, q, q * 1.3, 0.3, 0, Math.PI * 2);
        c.lineWidth = 8;
        c.strokeStyle = INK;
        c.stroke();
        c.lineWidth = 3.5;
        c.strokeStyle = '#c8ccd0';
        c.stroke();
      }
      for (const x of [22, 62]) {
        blob(c, round(x, -88, 26, 26, r), '#7ba85a', { line: 6 });
        pieEye(c, x + 2, -90, 14, 19, p.eye, p.look, x < 40 ? -0.3 : 0.3);
      }
    },
  },
  marshal: {
    size: 0.78, shoes: '#26232e', limb: '#8a5a34',
    body: (c, p, r) => {
      gouache(c, box(c, -96, -92, 192, 184, 12), '#d3a05a', { line: 8, shade: 0.22, dx: -10, dy: -10 });
      c.globalAlpha = 0.35;
      for (const y of [-64, -20, 30, 66]) line(c, [[-88, y], [0, y + 10], [88, y]], 3, '#7a4a20');
      c.globalAlpha = 1;
      // The bar, half sprung.
      const snap = p.busy ? -70 : -26;
      line(c, [[-78, 60], [-78, snap], [78, snap], [78, 60]], 15);
      line(c, [[-78, 60], [-78, snap], [78, snap], [78, 60]], 7, '#c8ccd0');
      for (const x of [-52, 52]) for (const k of [0, 1, 2]) blob(c, round(x + (k - 1) * 13, 62, 8, 13, r), '#c8ccd0', { line: 4 });
      gouache(c, poly(c, [[-24, 86], [24, 86], [28, 56], [-14, 50]]), '#f2c230', { line: 5 });
      dot(c, 6, 72, 5, 5, '#b98a1e');
      face(c, p, 8, -30, 0.92, { teeth: 6 });
      gouache(c, () => blobPath(c, [[8, 6], [30, 0], [52, 10], [60, -4], [58, 18], [30, 20], [8, 14], [-14, 20], [-42, 18], [-44, -4], [-36, 10], [-14, 0]]), '#6b6470', { line: 2, shade: 0 });
      // Cocked hat.
      gouache(c, () => blobPath(c, [[-104, -84], [-70, -132], [0, -152], [70, -132], [104, -84], [40, -98], [-40, -98]]), '#2c3a5e', { line: 7, dx: -7, dy: -7 });
      line(c, [[-84, -98], [0, -118], [84, -98]], 6, '#d9b252');
      star(c, 0, -122, 14, '#f2c230');
    },
    held: (c, tint) => {
      line(c, [[-40, 0], [146, 0]], 17);
      line(c, [[-40, 0], [146, 0]], 8, tint ?? '#c8ccd0');
      line(c, [[140, -26], [140, 26]], 17);
      line(c, [[140, -26], [140, 26]], 8, tint ?? '#c8ccd0');
    },
  },
  crackjaw: {
    size: 0.84, shoes: '#1d1410', limb: '#c8412f', upright: true,
    body: (c, p, r) => {
      gouache(c, box(c, -70, 10, 140, 92, 18), '#c8412f', { line: 8, shade: 0.24, dx: -10, dy: -8 });
      for (const x of [-34, 34]) line(c, [[x, 18], [x, 96]], 7, '#fffaf0');
      for (const y of [36, 60, 84]) blob(c, round(0, y, 7, 7, r), '#f2c230', { line: 3.5, shade: 0 });
      for (const s of [-1, 1]) {
        gouache(c, box(c, s * 78 - 26, 4, 52, 20, 10), '#f2c230', { line: 6 });
        for (let i = -2; i < 3; i++) line(c, [[s * 78 + i * 9, 24], [s * 78 + i * 9, 38]], 5, '#d9a52c');
      }
      // Jaw drops on a hinge, as a nutcracker's should.
      const drop = p.mouth === 'roar' ? 34 : p.mouth === 'teeth' ? 14 : 2;
      gouache(c, box(c, -40, -26 + drop, 80, 42, 6), '#f0cfa0', { line: 6 });
      gouache(c, box(c, -62, -98, 124, 80, 14), '#f7dfb6', { line: 7, dx: -8, dy: -8 });
      if (drop > 5) {
        c.fillStyle = '#4a0f1a';
        c.fillRect(-34, -20, 68, drop + 2);
      }
      for (let i = 0; i < 6; i++) {
        gouache(c, box(c, -34 + i * 11.5, -24, 10.5, 13, 2), '#fffaf0', { line: 3, shade: 0 });
        gouache(c, box(c, -34 + i * 11.5, -14 + drop, 10.5, 12, 2), '#fffaf0', { line: 3, shade: 0 });
      }
      gouache(c, () => blobPath(c, [[0, -36], [24, -42], [54, -30], [40, -22], [0, -26], [-40, -22], [-54, -30], [-24, -42]]), '#fffaf0', { line: 4, shade: 0.08 });
      pieEye(c, -16, -68, 15, 20, p.eye, p.look, -0.3);
      pieEye(c, 24, -68, 15, 20, p.eye, p.look, 0.3);
      gouache(c, () => blobPath(c, [[-60, -96], [-68, -190], [0, -206], [68, -190], [60, -96]]), '#26232e', { line: 7, dx: -10, dy: -6 });
      line(c, [[-60, -106], [0, -96], [60, -106]], 9, '#f2c230');
      star(c, 0, -146, 22, '#f2c230');
      hose(c, [0, -200], [16, -236], 8, 15, '#d8432f');
    },
    held: (c, tint) => {
      gouache(c, () => blobPath(c, [[0, -8], [90, -18], [172, -40], [164, -14], [90, 6], [0, 8]]), tint ?? '#dfe6e4', { line: 6, dx: 0, dy: -5 });
      c.beginPath();
      c.ellipse(-4, 0, 14, 28, 0, 0, Math.PI * 2);
      c.lineWidth = 7;
      c.strokeStyle = INK;
      c.stroke();
      line(c, [[-36, 0], [0, 0]], 11, '#d9b252');
    },
  },
  // ---------------------------------------------------------------- behind the puzzles
  measure: {
    size: 0.78, shoes: '#7a3d52', limb: '#3b3340', shoulder: 92,
    behind: (c, p, cy) => {
      // Loose tape, never quite wound in.
      const w = Math.sin(p.t * Math.PI * 2) * 14;
      for (const [wide, color] of [[30, INK], [21, '#f2dc94']] as const) line(c, [[-60, cy + 40], [-150, cy + 96 + w], [-196, cy + 20 + w]], wide, color);
    },
    body: (c, p, r) => {
      gouache(c, () => blobPath(c, round(0, 0, 108, 102, pen(5), 0.012, 20)), '#c8412f', { line: 8, shade: 0.24, dx: -14, dy: -14 });
      blob(c, round(0, 0, 84, 79, r, 0.01), '#f4e7c5', { line: 5, shade: 0.1 });
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        const q = i % 6 ? 74 : 66;
        line(c, [[Math.cos(a) * q, Math.sin(a) * q * 0.94], [Math.cos(a) * 82, Math.sin(a) * 77]], i % 6 ? 3 : 5.5);
      }
      face(c, p, 10, -10, 0.92, { teeth: 7, mouthY: 48 });
      // Lashes, a beauty spot, and a bun with a pencil through it.
      if (p.eye !== 'cross' && p.eye !== 'shut') for (const [x, s] of [[-16, -1], [36, 1]] as const) for (const k of [0, 1]) line(c, [[x + s * (12 + k * 5), -30 + k * 8], [x + s * (24 + k * 6), -40 + k * 10]], 4);
      dot(c, 50, 26, 3.6, 3.6, INK);
      blob(c, round(-10, -118, 38, 28, pen(8), 0.04), '#5b3a24', { line: 6, dx: -6, dy: -6 });
      line(c, [[-62, -132], [44, -108]], 12);
      line(c, [[-62, -132], [40, -109]], 6, '#f2c230');
    },
    held: (c, tint, r) => {
      // A length of tape, held like a whip.
      gouache(c, () => blobPath(c, [[-10, -12], [60, -20], [130, -4], [176, -16], [176, 8], [128, 20], [60, 6], [-10, 12]]), tint ?? '#f2dc94', { line: 6, dx: 0, dy: -4 });
      for (let i = 0; i < 9; i++) line(c, [[10 + i * 18, -10], [10 + i * 18, i % 3 ? -2 : 5]], 3);
      blob(c, round(178, -4, 9, 14, r), '#c8ccd0', { line: 5 });
    },
  },
  oddsock: {
    size: 0.86, armless: true, upright: true,
    body: (c, p, r) => {
      const sway = Math.sin(p.t * Math.PI * 2) * 6;
      const gape = p.mouth === 'roar' ? 34 : p.mouth === 'teeth' ? 20 : p.busy ? 14 : 5;
      // The leg of it, up from the floor.
      const leg: Pt[] = [[-62, 122], [-58, 40], [-70 + sway, -40], [-34 + sway, -112], [30 + sway, -104], [28, -20], [44, 50], [50, 122]];
      gouache(c, () => blobPath(c, leg), '#5b8fb0', { line: 8, shade: 0.22, dx: -12, dy: -8 });
      c.save();
      blobPath(c, leg);
      c.clip();
      for (const [k, y] of [104, 62, 20, -22].entries()) line(c, [[-90, y], [-8, y + 14], [80, y]], 17, k % 2 ? '#f4e7c5' : '#d8694a');
      c.restore();
      line(c, [[-56, 118], [0, 130], [46, 118]], 13, '#f4e7c5');
      // Where a hand ought to go.
      c.save();
      c.translate(10 + sway, -72);
      gouache(c, () => blobPath(c, [[-30, 4 + gape * 0.4], [60, 2 + gape], [122, 10 + gape], [118, 34 + gape], [40, 42 + gape], [-30, 34]]), '#c2553d', { line: 7, dx: -5, dy: -5 });
      if (gape > 10) {
        gouache(c, () => blobPath(c, [[-16, 0], [104, 0], [110, 10 + gape], [30, 12 + gape], [-16, 10]]), '#4a0f1a', { line: 0, shade: 0 });
        blob(c, round(56, 6 + gape, 32, 9, r), '#e0566b', { line: 0, shade: 0 });
      }
      gouache(c, () => blobPath(c, [[-44, 6], [-52, -34], [0, -60], [80, -46], [134, -16], [130, 8], [60, 6]]), '#d8694a', { line: 8, dx: -10, dy: -9 });
      // One button eye, one pie eye. They were never a pair either.
      blob(c, round(8, -46, 23, 23, r, 0.01), '#f2c230', { line: 6 });
      if (p.eye === 'cross' || p.eye === 'shut') pieEye(c, 8, -46, 12, 15, p.eye, p.look);
      else for (const [x, y] of [[-6, -6], [6, -6], [-6, 6], [6, 6]] as const) dot(c, 8 + x, -46 + y, 3.2, 3.2, INK);
      pieEye(c, 58, -50, 17, 24, p.eye, p.look, 0.3);
      for (const x of [100, 112]) dot(c, x, -20, 3, 4, INK);
      c.restore();
      crossStitch(c, [[-34, 4], [-14, 84]], '#f2c230');
    },
  },
  crust: {
    size: 0.82, shoes: '#26232e', limb: '#26232e', shoulder: 98,
    body: (c, p, r) => {
      steam(c, 0, -112, p.t, p.busy ? 4 : 2, r);
      gouache(c, poly(c, [[-112, -6], [112, -6], [84, 92], [-84, 92]]), '#aab4ba', { line: 8, shade: 0.22, dx: -10, dy: -8 });
      for (let x = -88; x <= 88; x += 22) line(c, [[x, 6], [x * 0.78, 86]], 4, 'rgba(60,66,80,.45)');
      gouache(c, () => blobPath(c, [[-118, -10], [-104, -72], [-46, -112], [46, -112], [104, -72], [118, -10], [0, 6]]), '#dba254', { line: 8, shade: 0.24, dx: -14, dy: -12 });
      // Crimped all round.
      for (let i = 0; i < 11; i++) blob(c, round(-110 + i * 22, -6, 14, 12, r), '#eebd70', { line: 5, dx: -3, dy: -3 });
      for (const [x, a] of [[-26, -0.5], [0, 0], [26, 0.5]] as const) line(c, [[x - 4, -92], [x + a * 14, -74]], 6);
      face(c, p, 10, -44, 0.86, { teeth: 7, mouthY: 62 });
      if (p.eye !== 'cross') {
        c.beginPath();
        c.ellipse(34, -44, 24, 28, 0, 0, Math.PI * 2);
        c.lineWidth = 8;
        c.strokeStyle = INK;
        c.stroke();
        c.lineWidth = 3.5;
        c.strokeStyle = '#e8bd4a';
        c.stroke();
        line(c, [[57, -36], [82, -4], [78, 28]], 2.5, '#e8bd4a');
      }
      for (const s of [-1, 1]) gouache(c, poly(c, [[10, 58], [10 + s * 32, 44], [10 + s * 32, 74]]), '#c8412f', { line: 5, dx: -2, dy: -2 });
      blob(c, round(10, 58, 8, 8, r), '#c8412f', { line: 5 });
    },
    held: (c, tint) => {
      line(c, [[-44, 0], [104, 0]], 17);
      line(c, [[-44, 0], [104, 0]], 8, tint ?? '#dfe6e4');
      for (const y of [-18, 0, 18]) {
        line(c, [[104, y * 0.6], [122, y], [166, y]], 13);
        line(c, [[104, y * 0.6], [122, y], [166, y]], 5.5, tint ?? '#dfe6e4');
      }
    },
  },
  roly: {
    size: 0.84, limb: '#2f7f7a', shoulder: 86,
    body: (c, p, r) => {
      const egg: Pt[] = [[-54, -78], [0, -112], [54, -78], [92, -6], [98, 62], [58, 116], [0, 126], [-58, 116], [-98, 62], [-92, -6]];
      gouache(c, () => blobPath(c, egg), '#f4e7c5', { line: 8, shade: 0.2, dx: -14, dy: -12 });
      c.save();
      blobPath(c, egg);
      c.clip();
      c.fillStyle = '#2f9c95';
      c.fillRect(-120, 26, 240, 120);
      c.fillStyle = 'rgba(20,30,50,.22)';
      c.fillRect(-120, 94, 240, 50);
      line(c, [[-120, 26], [0, 40], [120, 26]], 13, '#f2c230');
      line(c, [[-120, 17], [0, 31], [120, 17]], 5);
      c.restore();
      blobPath(c, egg);
      c.lineWidth = 8;
      c.strokeStyle = INK;
      c.stroke();
      for (const y of [58, 86]) blob(c, round(0, y, 9, 9, r), '#f2c230', { line: 4.5 });
      for (const x of [-46, 62]) blob(c, round(x, 2, 15, 12, r), '#f0a08a', { line: 0, shade: 0 });
      face(c, p, 8, -34, 0.86, { teeth: 6, mouthY: 44 });
      gouache(c, poly(c, [[-42, -88], [2, -186], [46, -88]]), '#c8412f', { line: 7, dx: -8, dy: -4 });
      line(c, [[-30, -112], [0, -104], [34, -112]], 7, '#f2c230');
      blob(c, round(2, -188, 15, 15, r, 0.08), '#fffaf0', { line: 5, dx: -3, dy: -3 });
    },
  },
  metronome: {
    size: 0.86, shoes: '#2c2430', limb: '#2c2430', shoulder: 84,
    body: (c, p, r) => {
      const swing = Math.sin(p.t * Math.PI * 2) * (p.eye === 'cross' ? 0.15 : 0.62);
      gouache(c, poly(c, [[-44, -122], [44, -122], [96, 98], [-96, 98]]), '#9a5a34', { line: 8, shade: 0.24, dx: -13, dy: -9 });
      gouache(c, poly(c, [[-28, -104], [28, -104], [58, 40], [-58, 40]]), '#f4e7c5', { line: 5, shade: 0.12, dx: -6, dy: -5 });
      for (let i = 0; i < 8; i++) line(c, [[-10 - (i % 2) * 6, -92 + i * 15], [10 + (i % 2) * 6, -92 + i * 15]], 3, '#8a6a4e');
      gouache(c, box(c, -104, 84, 208, 30, 8), '#7a4226', { line: 7, dx: -6, dy: -6 });
      gouache(c, poly(c, [[-52, -120], [0, -150], [52, -120]]), '#7a4226', { line: 7, dx: -5, dy: -5 });
      face(c, p, 8, -26, 0.8, { gap: 27, teeth: 8, mouthY: 48 });
      // The arm keeps time over the whole of him, face and all.
      c.save();
      c.translate(0, 56);
      c.rotate(swing);
      line(c, [[0, 0], [0, -214]], 11);
      line(c, [[0, 0], [0, -214]], 5, '#dfe6e4');
      gouache(c, poly(c, [[-19, -172], [19, -172], [13, -138], [-13, -138]]), '#e8bd4a', { line: 6, dx: -3, dy: -4 });
      c.restore();
      blob(c, round(0, 58, 12, 12, r), '#e8bd4a', { line: 5 });
      for (const s of [-1, 1]) gouache(c, poly(c, [[0, 78], [s * 30, 64], [s * 30, 92]]), '#2c2430', { line: 4, shade: 0 });
    },
    held: (c, tint) => {
      line(c, [[-34, 0], [150, 0]], 12);
      line(c, [[-34, 0], [150, 0]], 5.5, tint ?? '#fffaf0');
      gouache(c, () => blobPath(c, [[-46, -10], [-20, -13], [-10, 0], [-20, 13], [-46, 10]]), '#c58a4a', { line: 5 });
    },
  },
  cactus: {
    size: 0.86, limb: '#4f8a45', shoulder: 72,
    body: (c, p, r) => {
      const green = '#6fa35a';
      gouache(c, () => blobPath(c, [[-62, 62], [-76, -10], [-62, -78], [0, -116], [62, -78], [76, -10], [62, 62]]), green, { line: 8, shade: 0.24, dx: -13, dy: -10 });
      for (const x of [-46, -20, 20, 46]) line(c, [[x * 0.5, -108], [x * 1.3, -20], [x, 56]], 4, 'rgba(30,60,30,.45)');
      const q = pen(17);
      for (let i = 0; i < 26; i++) {
        const [x, y] = [(q() - 0.5) * 124, -94 + q() * 140];
        if (Math.hypot((x - 10) / 46, (y + 20) / 46) < 1) continue;
        for (const a of [-0.7, 0, 0.7]) line(c, [[x, y], [x + Math.sin(a) * 11, y - Math.cos(a) * 11]], 2.6, '#fff6dd');
      }
      gouache(c, poly(c, [[-82, 46], [82, 46], [62, 122], [-62, 122]]), '#c2623d', { line: 8, shade: 0.22, dx: -10, dy: -7 });
      gouache(c, box(c, -92, 34, 184, 28, 8), '#d8794f', { line: 7, dx: -6, dy: -6 });
      face(c, p, 10, -34, 0.84, { teeth: 8, mouthY: 46 });
      // One flower. It is the only nice thing anybody has ever said about it.
      for (let i = 0; i < 6; i++) blob(c, round(-22 + Math.cos(i * 1.05 + 0.3) * 17, -122 + Math.sin(i * 1.05 + 0.3) * 14, 11, 10, r), '#f0a0b8', { line: 4, shade: 0 });
      blob(c, round(-22, -122, 9, 8, r), '#f2c230', { line: 3.5, shade: 0 });
    },
  },
  unpicker: {
    size: 0.86, shoes: '#1d1410', limb: '#1d1410', shoulder: 48, upright: true,
    body: (c, p, r) => {
      // The blade is most of the head: one long prong, one short with a red bead on it.
      gouache(c, () => blobPath(c, [[-22, -78], [-26, -128], [-54, -164], [-58, -190], [-36, -178], [-4, -146], [22, -186], [52, -248], [60, -240], [42, -160], [24, -120], [22, -78]]), '#dfe6e4', { line: 7, shade: 0.22, dx: -6, dy: -5 });
      blob(c, round(-58, -192, 14, 14, r), '#d8432f', { line: 5.5, dx: -3, dy: -3 });
      line(c, [[34, -160], [50, -214]], 4, '#fff');
      gouache(c, () => blobPath(c, [[-34, -82], [34, -82], [50, -20], [40, 60], [22, 112], [-22, 112], [-40, 60], [-50, -20]]), '#3a4a7a', { line: 8, shade: 0.28, dx: -10, dy: -8 });
      line(c, [[-26, -58], [-32, 0], [-24, 60]], 8, 'rgba(190,210,255,.4)');
      for (const y of [-78, 84]) line(c, [[-34 + (y > 0 ? 8 : 0), y], [0, y + 8], [34 - (y > 0 ? 8 : 0), y]], 12, '#d9b252');
      face(c, p, 6, -34, 0.72, { gap: 25, teeth: 9, mouthY: 52 });
      // Loose ends from everything it has undone.
      for (const [x, color, k] of [[-30, '#d8432f', 1], [-14, '#3f7fc4', -1], [6, '#e8b03a', 1], [24, '#4f9a4a', -1]] as const) {
        const w = Math.sin(p.t * Math.PI * 2 + x) * 9;
        line(c, [[x, 92], [x + k * 14 + w, 116], [x + w, 140]], 7);
        line(c, [[x, 92], [x + k * 14 + w, 116], [x + w, 140]], 3.5, color);
      }
    },
    held: (c, tint) => {
      line(c, [[-40, 0], [84, 0]], 18);
      line(c, [[-40, 0], [84, 0]], 9, '#3a4a7a');
      gouache(c, () => blobPath(c, [[80, -9], [120, -8], [168, -28], [174, -20], [138, 6], [148, 20], [134, 24], [112, 9], [80, 9]]), tint ?? '#dfe6e4', { line: 6, dx: 0, dy: -4 });
    },
  },
};
/** A pack's boss borrows a body. */
export function rigOf(kind: BossKind): Rig {
  const own = RIGS[kind] as Rig | undefined;
  if (own) return own;
  const { art, whole, looks, expressions } = BOSSES[kind];
  if (!hasPicture(art)) return RIGS[looks ?? 'baron'];
  // A picture for a body, and the rig does the acting. A whole figure is squashed and tilted instead.
  return whole
    ? { size: 1, armless: true, upright: true, body: (c, p) => drawPicture(c, art, 0, 122, 320, 330, expressions ? expression(p) : undefined) }
    : { size: 1, shoes: '#2c2430', shoulder: expressions ? 44 : 92, socket: expressions ? 43 : 10,
      body: (c, p) => drawPicture(c, art, 0, expressions ? 89 : 104, 250, expressions ? 250 : 230, expressions ? expression(p) : undefined) };
}
