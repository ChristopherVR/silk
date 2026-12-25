import type { BossKind } from '../../sim/types.ts';
import { BOSSES } from '../../sim/enemies/bosses/index.ts';
import { TAU } from '../../sim/math.ts';
import { disc, fill, ringOf, starAt } from './brush.ts';
import { INK, line, type Ctx } from './ink.ts';
import { stitched, type Rnd } from './looks/look.ts';
import { STRAY_RINGS } from './rings.ts';
import { PLACE_ARENAS, PLACE_STAGES } from './souvenirs/places.ts';
import { STAGES, type WallPaint } from './walls.ts';

type Paint = (c: Ctx, R: number, r: Rnd) => void;
const ROSE = ['#b9544a', '#cf7a5c', '#d99a5e'];
/** What is embroidered, painted or bolted onto each arena. Origin at its middle, facing the camera. */
const ARENAS: Partial<Record<BossKind, Paint>> = {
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

/** The boss whose things these are: a pack's boss borrows somebody else's. */
const owner = (id: BossKind): BossKind => (ARENAS[id] ? id : BOSSES[id].looks ?? 'baron');
export const arenaPaint = (id: BossKind): Paint => ARENAS[owner(id)]!;
/** The curtain behind them, if they hang one of their own. */
export const stageOf = (id: BossKind): WallPaint | undefined => ({ ...STAGES, ...PLACE_STAGES })[owner(id) as never];
