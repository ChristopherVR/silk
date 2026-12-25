import type { BossKind } from '../../sim/types.ts';
import { BOSSES } from '../../sim/enemies/bosses.ts';
import { TAU } from '../../sim/math.ts';
import { boundsOf } from '../../sim/shape.ts';
import type { Spill } from '../../sim/terrain.ts';
import type { Shape } from '../../sim/shape.ts';
import { floorsOf, type Arena, type Floor, type Zone } from '../../sim/zone.ts';
import { INK, line, pen, type Ctx } from './ink.ts';
import { LOOKS, SKINS, disc, fill, ringOf, starAt, type Skin } from './skins.ts';

/** Floor squash that fakes the three-quarter camera. */
export const SQUASH = 0.72;
const MARGIN = 420;

/** Part of the painting, in squashed floor space. */
export interface Box { l: number; t: number; r: number; b: number }
/** The whole painting. Far too big to paint at once: see tiles.ts. */
export function groundBox(z: Zone): Box {
  const all = z.floor.map(boundsOf);
  const edge = (i: 0 | 1 | 2 | 3) => all.map((o) => o[i]);
  return {
    l: Math.min(...edge(0)) - MARGIN, r: Math.max(...edge(2)) + MARGIN,
    t: Math.floor((Math.min(...edge(1)) - MARGIN) * SQUASH), b: Math.ceil((Math.max(...edge(3)) + MARGIN) * SQUASH),
  };
}

type Rnd = () => number;

export const voidColor = (z: Zone) => LOOKS[z.theme].void;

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
function shape(p: Path2D, f: Shape, g: number): void {
  if (f.kind === 'rect') p.roundRect(f.x0 - g, f.y0 - g, f.x1 - f.x0 + g * 2, f.y1 - f.y0 + g * 2, 26 + g);
  else if (f.kind === 'circle') {
    p.moveTo(f.x + f.r + g, f.y);
    p.arc(f.x, f.y, f.r + g, 0, TAU);
  } else if (f.kind === 'ring') {
    p.moveTo(f.x + f.r + g, f.y);
    p.arc(f.x, f.y, f.r + g, 0, TAU);
    // The hole goes round the other way, so that anything lying across it still shows.
    p.moveTo(f.x + f.r0 - g, f.y);
    p.arc(f.x, f.y, f.r0 - g, TAU, 0, true);
  } else {
    // Clockwise, like the others: where two overlap they must agree about which side is in.
    const a = Math.atan2(f.y2 - f.y, f.x2 - f.x);
    p.moveTo(f.x + Math.cos(a + Math.PI / 2) * (f.r + g), f.y + Math.sin(a + Math.PI / 2) * (f.r + g));
    p.arc(f.x, f.y, f.r + g, a + Math.PI / 2, a - Math.PI / 2);
    p.arc(f.x2, f.y2, f.r + g, a - Math.PI / 2, a + Math.PI / 2);
    p.closePath();
  }
}

const ROSE = ['#b9544a', '#cf7a5c', '#d99a5e'];
/** What is embroidered, painted or bolted onto each arena. Origin at its middle. */
const ARENAS: Record<BossKind, (c: Ctx, R: number, r: Rnd) => void> = {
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
  measure: (c, R) => {
    // Tape, wound in.
    disc(c, 0, 0, R, '#7a3d32');
    for (let q = R - 26; q > 40; q -= 52) {
      ringOf(c, 0, 0, q, 38, INK);
      ringOf(c, 0, 0, q, 31, '#ecd48c');
      const n = Math.round(q / 5);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU;
        const deep = i % 5 ? 10 : 20;
        line(c, [[Math.cos(a) * (q + 15), Math.sin(a) * (q + 15)], [Math.cos(a) * (q + 15 - deep), Math.sin(a) * (q + 15 - deep)]], i % 5 ? 2 : 3.5, 'rgba(60,30,20,.6)');
      }
    }
  },
  oddsock: (c, R, r) => {
    disc(c, 0, 0, R, '#54707e');
    // Everybody else's socks, in pairs.
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * TAU;
      const q = R * (i % 2 ? 0.78 : 0.5);
      const color = ['#d8694a', '#e3a72f', '#7fae5a', '#b06a8a'][i % 4]!;
      for (const k of [0, 1]) {
        c.save();
        c.translate(Math.cos(a) * q + k * 26, Math.sin(a) * q);
        c.rotate(r() * 0.5 - 0.25);
        line(c, [[0, -26], [0, 12], [20, 16]], 22, INK);
        line(c, [[0, -26], [0, 12], [20, 16]], 15, color);
        line(c, [[-6, -28], [6, -28]], 7, '#f4e7c5');
        c.restore();
      }
    }
    ringOf(c, 0, 0, R - 26, 9, 'rgba(244,231,197,.6)', [26, 16]);
  },
  crust: (c, R) => {
    // Gingham, and a very large plate.
    disc(c, 0, 0, R, '#f1e4c8');
    for (let i = -R; i < R; i += 80) {
      fill(c, 'rgba(200,65,47,.42)', i, -R, 40, R * 2);
      fill(c, 'rgba(200,65,47,.42)', -R, i, R * 2, 40);
    }
    disc(c, 0, 0, R * 0.62, INK);
    disc(c, 0, 0, R * 0.6, '#f7f1e2');
    ringOf(c, 0, 0, R * 0.52, 8, '#5b7fc4');
    ringOf(c, 0, 0, R * 0.38, 5, 'rgba(60,40,40,.25)');
  },
  roly: (c, R) => {
    disc(c, 0, 0, R, '#7fae9a');
    for (const [q, color] of [[R * 0.86, '#f2c230'], [R * 0.66, '#d8694a'], [R * 0.46, '#5b8fb0'], [R * 0.26, '#f4e7c5']] as const) {
      disc(c, 0, 0, q, 'rgba(29,20,16,.7)');
      disc(c, 0, 0, q - 6, color);
    }
    for (let i = 0; i < 10; i++) starAt(c, Math.cos((i / 10) * TAU) * R * 0.76, Math.sin((i / 10) * TAU) * R * 0.76, 18, '#f7e9c8');
  },
  prima: (c, R) => {
    disc(c, 0, 0, R, '#7a2f4c');
    // The lid's mirror, silvered, with the gilt coming off its edge.
    disc(c, 0, 0, R - 34, '#d9a95a');
    disc(c, 0, 0, R - 58, '#a9c3cc');
    for (let i = 0; i < 5; i++) line(c, [[-R * 0.62 + i * 90, R * 0.5 - i * 40], [R * 0.1 + i * 90, -R * 0.62 + i * 26]], 26 - i * 3, 'rgba(255,255,255,.2)');
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      stitched(c, Math.cos(a) * R * 0.66, Math.sin(a) * R * 0.66, 88, 38, a, 'rgba(122,47,76,.6)', 8);
      disc(c, Math.cos(a) * (R - 46), Math.sin(a) * (R - 46), 15, INK);
      disc(c, Math.cos(a) * (R - 46), Math.sin(a) * (R - 46), 10, '#fbf0d0');
    }
    // Where she has worn it through, going round.
    for (const q of [150, 178, 300]) ringOf(c, 0, 0, q, 6, 'rgba(60,70,90,.35)', [70, 24]);
    disc(c, 0, 0, 70, INK);
    disc(c, 0, 0, 61, '#d9a95a');
    disc(c, 0, 0, 20, INK);
  },
  vane: (c, R) => {
    // Slates, and a compass rose in lead.
    disc(c, 0, 0, R, '#6f8794');
    c.save();
    c.beginPath();
    c.arc(0, 0, R, 0, TAU);
    c.clip();
    for (let y = -R, row = 0; y < R; y += 74, row++) for (let x = -R - (row % 2) * 55; x < R; x += 110) {
      fill(c, ['#6f8794', '#677e8c', '#78909c'][Math.abs(Math.round(x / 110) + row * 2) % 3]!, x, y, 110, 74);
      line(c, [[x, y], [x, y + 60], [x + 55, y + 74], [x + 110, y + 60]], 5, 'rgba(34,46,58,.5)');
    }
    c.restore();
    ringOf(c, 0, 0, R * 0.62, 20, INK);
    ringOf(c, 0, 0, R * 0.62, 11, '#e8bd4a');
    for (let i = 0; i < 8; i++) {
      const long = i % 2 === 0;
      c.save();
      c.rotate((i / 8) * TAU);
      const [q, w] = [R * (long ? 0.8 : 0.48), long ? 66 : 44];
      for (const s of [-1, 1]) {
        c.beginPath();
        c.moveTo(0, -q);
        c.lineTo(s * w, -w);
        c.lineTo(0, 0);
        c.closePath();
        c.fillStyle = s < 0 ? '#f4e7c5' : i === 0 ? '#c8412f' : '#3b4a5a';
        c.fill();
        c.lineWidth = 6;
        c.strokeStyle = INK;
        c.stroke();
      }
      c.restore();
    }
  },
  metronome: (c, R) => {
    disc(c, 0, 0, R, '#5b2f3a');
    // A stave bent into a ring, with the beats marked on it.
    for (let i = 0; i < 5; i++) ringOf(c, 0, 0, R * 0.84 - i * 22, 4, '#f4e7c5');
    for (let i = 0; i < 16; i++) {
      const [a, q] = [(i / 16) * TAU, R * 0.84 - ((i * 7) % 5) * 22];
      const [x, y] = [Math.cos(a) * q, Math.sin(a) * q];
      disc(c, x, y, 13, i % 4 ? '#f4e7c5' : '#e8bd4a');
      line(c, [[x + 10, y], [x + 10, y - 48]], 5, i % 4 ? '#f4e7c5' : '#e8bd4a');
    }
    for (const a of [-0.55, 0, 0.55]) line(c, [[0, 60], [Math.sin(a) * 170, 60 - Math.cos(a) * 170]], 10, 'rgba(244,231,197,.35)');
    disc(c, 0, 60, 16, '#e8bd4a');
  },
  cactus: (c, R, r) => {
    // A saucer, some sand, and a rake that somebody took trouble over.
    disc(c, 0, 0, R, '#c2623d');
    ringOf(c, 0, 0, R - 26, 12, '#e08a5e');
    disc(c, 0, 0, R - 48, '#e8cf98');
    for (let q = R - 74; q > 60; q -= 30) ringOf(c, 0, 0, q, 5, 'rgba(150,110,60,.32)');
    for (let i = 0; i < 16; i++) {
      const [a, d, q] = [r() * TAU, (0.3 + r() * 0.5) * R, 9 + r() * 15];
      disc(c, Math.cos(a) * d, Math.sin(a) * d, q + 4, INK);
      disc(c, Math.cos(a) * d, Math.sin(a) * d, q, ['#a9b4b8', '#c9b9a4', '#8d98a4'][i % 3]!);
    }
  },
  unpicker: (c, R, r) => {
    linen(c, R, '#4a4456');
    // Seams, every one of them undone.
    for (let i = 0; i < 9; i++) {
      const a = r() * TAU;
      c.save();
      c.rotate(a);
      const y = (r() - 0.5) * R * 1.3;
      const color = ['#d8432f', '#3f7fc4', '#e8b03a', '#4f9a4a'][i % 4]!;
      for (let x = -R; x < R; x += 44) line(c, [[x, y], [x + 16, y + (r() - 0.5) * 34], [x + 26, y + (r() - 0.5) * 22]], 5, color);
      line(c, [[-R, y + 9], [R, y + 9]], 3, 'rgba(0,0,0,.35)');
      c.restore();
    }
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
  (ARENAS[a.id] ?? ARENAS[BOSSES[a.id].looks ?? 'baron'])(c, a.r, r);
  washes(c, -a.r, -a.r, a.r * 2, a.r * 2, 40, r);
  const edge = c.createRadialGradient(0, 0, a.r * 0.72, 0, 0, a.r);
  edge.addColorStop(0, 'rgba(50,20,30,0)');
  edge.addColorStop(1, 'rgba(50,20,30,.38)');
  c.fillStyle = edge;
  c.fillRect(-a.r, -a.r, a.r * 2, a.r * 2);
  c.restore();
}

/** The same dice for the same place, whichever piece of the painting it turns up in. */
const diceAt = (x: number, y: number, salt: number) => pen((((x + 900) * 7919 + (y + 900) * 104_729 + salt * 1_299_709) % 2_147_483_647) + 1);
/** Every cell of a grid that something in the box could reach into. */
function* cells(l: number, t: number, r: number, b: number, n: number, reach: number): Generator<[number, number]> {
  for (let y = Math.floor((t - reach) / n); y * n < b + reach; y++) for (let x = Math.floor((l - reach) / n); x * n < r + reach; x++) yield [x, y];
}

/** Now and then, something on the floor bigger than a tile: open ground needs things to steer by. */
function mark(c: Ctx, r: Rnd, trim: string): void {
  const kind = Math.floor(r() * 5);
  const q = 90 + r() * 150;
  c.rotate((r() - 0.5) * 1.2);
  if (kind === 0) for (const k of [1, 0.72, 0.42]) stitched(c, 0, 0, q * k, q * k, 0, 'rgba(255,240,205,.3)', 7);
  else if (kind === 1) {
    // A patch, let in by somebody in a hurry.
    fill(c, r() < 0.5 ? 'rgba(255,236,190,.16)' : 'rgba(40,16,30,.16)', -q, -q * 0.7, q * 2, q * 1.4);
    c.setLineDash([24, 14]);
    c.lineWidth = 6;
    c.strokeStyle = trim;
    c.globalAlpha = 0.55;
    c.strokeRect(-q + 12, -q * 0.7 + 12, q * 2 - 24, q * 1.4 - 24);
    c.setLineDash([]);
  } else if (kind === 2) {
    // Loose thread, going nowhere.
    const pts: [number, number][] = [];
    for (let i = 0; i < 9; i++) pts.push([-q * 1.4 + i * q * 0.35, (r() - 0.5) * q]);
    line(c, pts, 9, 'rgba(29,20,16,.4)');
    line(c, pts, 5, ['#d8432f', '#e8b03a', '#3f7fc4', '#f4e7c5'][Math.floor(r() * 4)]!);
  } else if (kind === 3) {
    // A stain that never came out.
    disc(c, 0, 0, q * 0.8, 'rgba(60,24,20,.13)');
    ringOf(c, 0, 0, q * 0.8, 9, 'rgba(60,24,20,.2)');
    disc(c, q * 0.7, q * 0.4, q * 0.22, 'rgba(60,24,20,.15)');
  } else for (let i = 0; i < 6; i++) stitched(c, Math.cos((i / 6) * TAU) * q * 0.5, Math.sin((i / 6) * TAU) * q * 0.5, q * 0.42, q * 0.2, (i / 6) * TAU, 'rgba(255,240,205,.32)', 6);
}

/** Where the ferries go, drawn on the water; and where the trains go, laid over everything. */
function drawRoutes(c: Ctx, zone: Zone, rails: boolean): void {
  const drawn = new Set<string>();
  for (const q of zone.rides ?? []) {
    if (!!q.loop !== rails || drawn.has(String(q.stops))) continue;
    drawn.add(String(q.stops));
    const path = new Path2D();
    q.stops.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
    if (rails) path.closePath();
    c.lineJoin = c.lineCap = 'round';
    const run = (w: number, color: string, dash: number[] = []) => {
      c.setLineDash(dash);
      c.lineWidth = w;
      c.strokeStyle = color;
      c.stroke(path);
      c.setLineDash([]);
    };
    if (!rails) {
      run(120, 'rgba(255,255,255,.13)');
      run(9, 'rgba(255,255,255,.75)', [4, 44]);
      continue;
    }
    c.lineCap = 'butt';
    run(150, 'rgba(20,14,30,.55)');
    run(128, '#8a7a72');
    run(112, INK, [20, 26]);
    run(106, '#8f5a34', [15, 31]);
    // Two rails: a wide line with its middle taken out again would hide the sleepers, so offset them.
    for (const o of [-34, 34]) {
      c.save();
      const pts = q.stops;
      c.beginPath();
      pts.forEach((p, i) => {
        const [a, b] = [pts[(i + pts.length - 1) % pts.length]!, pts[(i + 1) % pts.length]!];
        const [u, v] = [Math.atan2(p[1] - a[1], p[0] - a[0]), Math.atan2(b[1] - p[1], b[0] - p[0])];
        const m = (u + Math.atan2(Math.sin(v - u), Math.cos(v - u)) / 2) + Math.PI / 2;
        const k = o / Math.max(0.4, Math.cos(Math.atan2(Math.sin(v - u), Math.cos(v - u)) / 2));
        c.lineTo(p[0] + Math.cos(m) * k, p[1] + Math.sin(m) * k);
      });
      c.closePath();
      c.lineWidth = 13;
      c.strokeStyle = INK;
      c.stroke();
      c.lineWidth = 6;
      c.strokeStyle = '#dfe3ea';
      c.stroke();
      c.restore();
    }
  }
}

/** The town's streets, between the houses that places.ts puts up. */
function drawStreets(c: Ctx): void {
  const streets: [number, number, number, number][] = [[-3800, 2300, 3800, 2300], [-3800, 900, 3800, 900], [-1400, -900, -1400, 4700], [1400, -900, 1400, 4700]];
  for (const [w, color] of [[300, '#e9dfc2'], [256, '#6a6a78']] as const) for (const [x0, y0, x1, y1] of streets) line(c, [[x0, y0], [x1, y1]], w, color);
  for (const [x0, y0, x1, y1] of streets) {
    c.setLineDash([60, 50]);
    c.beginPath();
    c.moveTo(x0, y0);
    c.lineTo(x1, y1);
    c.lineWidth = 11;
    c.lineCap = 'butt';
    c.strokeStyle = '#f7e9c0';
    c.stroke();
    c.setLineDash([]);
  }
  // Zebra crossings, and a round pond in the square.
  for (const x of [-1400, 1400]) for (const y of [900, 2300]) for (const [dx, dy, up] of [[-210, 0, 0], [210, 0, 0], [0, -210, 1], [0, 210, 1]] as const) {
    for (let i = -2; i < 3; i++) if (up) fill(c, '#f7f1e2', x + i * 46 - 13, y + dy - 34, 26, 68);
    else fill(c, '#f7f1e2', x + dx - 34, y + i * 46 - 13, 68, 26);
  }
  disc(c, 0, 1600, 270, '#e9dfc2');
  disc(c, 0, 1600, 240, '#f3ead0');
  for (const [x, y, q] of [[2500, 2900, 230]] as const) {
    disc(c, x, y, q + 16, '#4f8f54');
    disc(c, x, y, q, '#5fb0d0');
    ringOf(c, x - 30, y - 20, q * 0.6, 7, 'rgba(255,255,255,.5)');
  }
}

type Lay = (skin: Skin, near: (x: number, y: number, n: number) => boolean) => void;
const SPILT: Record<Spill['kind'], { edge: string; skin: Skin }> = {
  ice: { edge: '#e8f6fb', skin: SKINS.ice! },
  suds: {
    edge: '#ffffff',
    skin: { tile: 110, paint: (c, n, r) => { fill(c, '#cfeaf0', 0, 0, n, n); for (let i = 0; i < 8; i++) { const [x, y, q] = [r() * n, r() * n, 9 + r() * 18]; disc(c, x, y, q, 'rgba(255,255,255,.7)'); ringOf(c, x, y, q, 2.5, 'rgba(110,170,190,.6)'); } } },
  },
  honey: { edge: '#a8620c', skin: { tile: 160, paint: (c, n, r) => { fill(c, '#e8a01c', 0, 0, n, n); for (let i = 0; i < 3; i++) disc(c, r() * n, r() * n, 18 + r() * 26, 'rgba(255,214,110,.5)'); line(c, [[20, 40 + r() * 80], [70, 30 + r() * 80]], 9, 'rgba(255,246,206,.75)'); } } },
  jam: { edge: '#5a0f22', skin: { tile: 150, paint: (c, n, r) => { fill(c, '#a8203c', 0, 0, n, n); for (let i = 0; i < 6; i++) disc(c, r() * n, r() * n, 5 + r() * 5, '#e8c07a'); disc(c, r() * n, r() * n, 26, 'rgba(230,80,100,.5)'); line(c, [[20, 40 + r() * 60], [60, 34 + r() * 60]], 8, 'rgba(255,220,226,.65)'); } } },
  drift: { edge: '#b9d4e6', skin: { tile: 180, paint: (c, n, r) => { fill(c, '#ffffff', 0, 0, n, n); for (let i = 0; i < 4; i++) { const [x, y] = [r() * n, r() * n]; line(c, [[x - 30, y + 8], [x, y - 10], [x + 30, y + 8]], 11, 'rgba(170,202,224,.45)'); } } } },
};
function drawSpill(c: Ctx, q: Spill, lay: Lay, touches: (all: Shape[]) => (x: number, y: number, n: number) => boolean): void {
  const { edge, skin } = SPILT[q.kind];
  // Lumpy round the rim, the same lumps every time. What you see is a little more than what you feel.
  const p = new Path2D();
  shape(p, q.at, 8);
  const [x0, y0, x1, y1] = boundsOf(q.at);
  const r = diceAt(Math.round(x0), Math.round(y0), 5);
  const lumps = Math.round((x1 - x0 + y1 - y0) / 110);
  for (let i = 0; i < lumps && q.at.kind === 'circle'; i++) {
    const [a, s] = [((i + r() * 0.6) / lumps) * TAU, 34 + r() * 40];
    const [x, y] = [q.at.x + Math.cos(a) * (q.at.r - s * 0.45), q.at.y + Math.sin(a) * (q.at.r - s * 0.45)];
    p.moveTo(x + s, y);
    p.arc(x, y, s, 0, TAU);
  }
  c.save();
  c.lineJoin = 'round';
  c.lineWidth = 26;
  c.strokeStyle = edge;
  c.stroke(p);
  c.clip(p);
  lay(skin, touches([q.at]));
  c.restore();
}

/** What a trap looks like when it is minding its own business. */
function drawPlateOf(c: Ctx, t: NonNullable<Zone['traps']>[number]): void {
  c.save();
  c.translate(t.x, t.y);
  if (t.kind === 'burner') {
    disc(c, 0, 0, t.r + 12, '#8a8a96');
    disc(c, 0, 0, t.r + 2, INK);
    for (let q = t.r - 14; q > 20; q -= 34) ringOf(c, 0, 0, q, 17, '#7a2a1c');
    for (let q = t.r - 14; q > 20; q -= 34) ringOf(c, 0, 0, q, 6, '#c8482a');
  } else if (t.kind === 'steam') {
    disc(c, 0, 0, t.r * 0.62 + 8, INK);
    disc(c, 0, 0, t.r * 0.62, '#8d95a0');
    for (let i = -2; i < 3; i++) line(c, [[-t.r * 0.4, i * 22], [t.r * 0.4, i * 22]], 10);
  } else if (t.kind === 'press') {
    const q = t.r * 0.86;
    c.lineWidth = 26;
    c.strokeStyle = INK;
    c.strokeRect(-q, -q, q * 2, q * 2);
    c.setLineDash([40, 30]);
    c.lineWidth = 14;
    c.strokeStyle = '#f2c230';
    c.strokeRect(-q, -q, q * 2, q * 2);
    c.setLineDash([]);
  } else {
    // Splinters from the last one.
    for (let i = 0; i < 7; i++) line(c, [[Math.cos(i * 0.9) * 30, Math.sin(i * 0.9) * 30], [Math.cos(i * 0.9) * (54 + (i % 3) * 14), Math.sin(i * 0.9) * (54 + (i % 3) * 14)]], 9, '#8fc4dc');
  }
  c.restore();
}

/** Paint whatever part of a zone's floor shows in `box`, in squashed floor space. Neighbouring pieces match. */
export function drawGround(c: Ctx, zone: Zone, open: number, box: Box = groundBox(zone)): void {
  const look = LOOKS[zone.theme];
  const salt = zone.id.length * 37 + 42;
  const [l, t, right, b] = [box.l, box.t / SQUASH, box.r, box.b / SQUASH];
  const [w, h] = [right - l, b - t];
  const shows = ([x0, y0, x1, y1]: [number, number, number, number], m = 80) => x1 > l - m && x0 < right + m && y1 > t - m && y0 < b + m;
  c.save();
  c.scale(1, SQUASH);
  /** One material, over whatever is clipped. */
  const lay = (skin: Skin, near: (x: number, y: number, n: number) => boolean) => {
    const n = skin.tile;
    for (const [ix, iy] of cells(l, t, right, b, n, 0)) {
      if (!near(ix * n, iy * n, n)) continue;
      c.save();
      c.translate(ix * n, iy * n);
      c.beginPath();
      // A hair bigger than its place, so that no seam shows between one and the next.
      c.rect(0, 0, n + 2, n + 2);
      c.clip();
      c.scale((n + 2) / n, (n + 2) / n);
      skin.paint(c, n, pen(((ix + 500) * 7919 + (iy + 500) * 104_729) % 1_000_003), ix + 1000, iy + 1000);
      c.restore();
    }
  };
  if (look.under) lay(look.under, () => true);
  else fill(c, look.void, l, t, w, h);
  if (look.drape) {
    const whole = groundBox(zone);
    c.globalAlpha = 0.16;
    for (let i = Math.floor((t - 260) / 130); i * 130 < b + 60; i++) {
      const r = diceAt(0, i, salt);
      const [y, across] = [i * 130, whole.r - whole.l];
      line(c, [[whole.l, y + r() * 40], [whole.l + across * r(), y + 60 + r() * 120], [whole.r, y + r() * 40]], 16 + r() * 34, look.drape[Math.floor(r() * 2)]!);
    }
    c.globalAlpha = 1;
  }
  for (const [x, y] of cells(l, t, right, b, 360, 180)) {
    const r = diceAt(x, y, salt + 1);
    c.save();
    c.translate((x + r()) * 360, (y + r()) * 360);
    look.beyond(c, r);
    c.restore();
  }
  if (zone.rides) drawRoutes(c, zone, false);

  // Paths first, so that they run up to a room and not across it.
  const floors = floorsOf(zone, open).filter((f) => shows(boundsOf(f), 200)).sort((a, b) => Number(b.kind === 'lane') - Number(a.kind === 'lane'));
  if (!floors.length) return c.restore();
  const grown = (g: number, all: Shape[] = floors) => {
    const p = new Path2D();
    for (const f of all) shape(p, f, g);
    return p;
  };
  // Thickness first: the floor is a slab with a side you can see.
  const [thick, side] = look.side ?? [28, INK];
  if (thick) {
    c.save();
    c.translate(0, thick + 18);
    c.fillStyle = 'rgba(0,0,0,.35)';
    c.fill(grown(24));
    c.fillStyle = side;
    for (let k = thick; k > 0; k -= 14) {
      c.translate(0, k === thick ? -18 : -14);
      c.fill(grown(18));
    }
    c.restore();
  }
  for (const [g, color] of look.rims ?? [[20, INK], [14, look.trim], [5, INK]] as [number, string][]) {
    c.fillStyle = color;
    c.fill(grown(g));
  }
  c.save();
  c.clip(grown(0));
  const touches = (all: Shape[]) => {
    const boxes = all.map(boundsOf);
    return (x: number, y: number, n: number) => boxes.some((o) => o[2] > x && o[0] < x + n && o[3] > y && o[1] < y + n);
  };
  // Whatever comes later in the list lies on top, with a hem.
  const skinOf = (f: Floor) => `${f.kind === 'lane' ? 'a' : 'b'}:${f.skin && SKINS[f.skin] ? f.skin : ''}`;
  const names = [...new Set(floors.map(skinOf))];
  for (const name of names) {
    const of = floors.filter((f) => skinOf(f) === name);
    c.save();
    if (names.length > 1) {
      c.fillStyle = 'rgba(29,20,16,.5)';
      c.fill(grown(7, of));
      c.clip(grown(0, of));
    }
    lay(SKINS[name.slice(2)] ?? look.skin, touches(of));
    c.restore();
  }
  for (const q of zone.spills ?? []) if (shows(boundsOf(q.at))) drawSpill(c, q, lay, touches);
  if (zone.theme === 'attic') drawStreets(c);
  for (const q of zone.traps ?? []) if (shows([q.x - q.r, q.y - q.r, q.x + q.r, q.y + q.r])) drawPlateOf(c, q);
  for (const [x, y] of cells(l, t, right, b, 640, 340)) {
    const r = diceAt(x, y, salt + 2);
    if (r() > 0.6 || zone.theme === 'attic') continue;
    c.save();
    c.translate((x + r()) * 640, (y + r()) * 640);
    if (look.mark) {
      c.rotate((r() - 0.5) * 1.2);
      look.mark(c, r, 90 + r() * 110);
    } else mark(c, r, look.trim);
    c.restore();
  }
  // Where everybody walks: the pile worn flat, and the odd dropped stitch to follow.
  c.lineCap = c.lineJoin = 'round';
  for (const trail of zone.trails ?? []) {
    const path = new Path2D();
    trail.forEach(([x, y], i) => {
      const [px, py] = trail[i - 1] ?? [x, y];
      // A little out of true, as paths are.
      if (i) path.quadraticCurveTo((px + x) / 2 + (y - py) * 0.035, (py + y) / 2 - (x - px) * 0.035, x, y);
      else path.moveTo(x, y);
    });
    const [worn, stitch] = look.worn ?? ['rgba(255,238,200,.14)', 'rgba(255,244,214,.5)'];
    for (const [wide, color] of [[150, worn], [96, worn]] as const) {
      c.lineWidth = wide;
      c.strokeStyle = color;
      c.stroke(path);
    }
    c.setLineDash([34, 62]);
    c.lineWidth = 8;
    c.strokeStyle = stitch;
    c.stroke(path);
    c.setLineDash([]);
  }
  for (const [x, y] of cells(l, t, right, b, 400, 250)) washes(c, x * 400, y * 400, 400, 400, 5, diceAt(x, y, salt + 3));
  for (const q of zone.lamps) {
    if (!shows([q.x, q.y, q.x, q.y], 340)) continue;
    const glow = c.createRadialGradient(q.x, q.y, 10, q.x, q.y, 330);
    glow.addColorStop(0, 'rgba(255,232,150,.6)');
    glow.addColorStop(1, 'rgba(255,220,130,0)');
    c.fillStyle = glow;
    c.fillRect(q.x - 330, q.y - 330, 660, 660);
  }
  c.restore();
  // An arena nobody has found the way to yet is just more dark.
  const arenas = zone.arenas.filter((a) => floors.some((f) => f.kind === 'circle' && f.x === a.x && f.y === a.y));
  for (const a of arenas) {
    paintArena(c, a, look.trim, pen(Math.abs(Math.round(a.x * 31 + a.y)) + salt));
    // Lay the path back over the rim, so that it reads as a doorway.
    for (const f of floors) {
      if (f.kind === 'circle' || f.kind === 'ring') continue;
      const [cx, cy] = f.kind === 'rect' ? [(f.x0 + f.x1) / 2, (f.y0 + f.y1) / 2] : [(f.x + f.x2) / 2, (f.y + f.y2) / 2];
      const ends = f.kind === 'lane' ? [[f.x, f.y], [f.x2, f.y2]] : f.y1 - f.y0 > f.x1 - f.x0 ? [[cx, f.y0], [cx, f.y1]] : [[f.x0, cy], [f.x1, cy]];
      const wide = f.kind === 'lane' ? f.r : Math.min(f.x1 - f.x0, f.y1 - f.y0) / 2;
      if (Math.min(...ends.map(([x, y]) => Math.hypot(x! - a.x, y! - a.y))) > a.r + 60) continue;
      c.save();
      c.translate(a.x, a.y);
      c.rotate(Math.atan2(cy - a.y, cx - a.x));
      c.beginPath();
      c.rect(a.r - 24, -wide, 90, wide * 2);
      c.clip();
      fill(c, look.trim, a.r - 24, -wide, 90, wide * 2);
      for (let x = a.r - 20; x < a.r + 70; x += 18) line(c, [[x, -wide], [x, wide]], 4, 'rgba(40,18,20,.35)');
      c.restore();
    }
  }
  if (zone.rides) drawRoutes(c, zone, true);
  c.restore();
}

/** A turning floor, seen from straight above: the renderer squashes and spins it. Origin at its middle. */
export function drawDisc(c: Ctx, R: number): void {
  disc(c, 0, 0, R - 8, 'rgba(255,236,200,.13)');
  const teeth = Math.max(16, Math.round(R / 14));
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * TAU;
    line(c, [[Math.cos(a) * (R - 34), Math.sin(a) * (R - 34)], [Math.cos(a) * (R - 12), Math.sin(a) * (R - 12)]], 9, 'rgba(91,38,56,.55)');
  }
  ringOf(c, 0, 0, R - 8, 10, INK);
  ringOf(c, 0, 0, R - 8, 4, '#e8bd6a');
  ringOf(c, 0, 0, R - 40, 4, 'rgba(91,38,56,.5)');
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    c.save();
    c.rotate(a);
    line(c, [[R * 0.32, 0], [R * 0.72, 0]], 12, 'rgba(91,38,56,.34)');
    starAt(c, R * 0.76, 0, 20, 'rgba(232,189,106,.9)');
    c.restore();
  }
}
