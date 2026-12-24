import type { Card, CardArt } from '../../sim/story.ts';
import { drawBoss } from './boss.ts';
import { drawHero } from './hero.ts';
import { INK, blob, blobPath, gouache, hose, line, pen, round, star, type Ctx, type Pt } from './ink.ts';
import { drawProp } from './props.ts';

/** Storybook plates, 1600 x 900. `i` is the drawing number, so held shots still breathe. */
export const CARD = { w: 1600, h: 900 };

const rect = (c: Ctx, x: number, y: number, w: number, h: number, q = 6) => () => {
  c.beginPath();
  c.roundRect(x, y, w, h, q);
};
function sky(c: Ctx, top: string, bottom: string): void {
  const g = c.createLinearGradient(0, 0, 0, 900);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  c.fillStyle = g;
  c.fillRect(0, 0, 1600, 900);
  // Brushwork.
  const r = pen(71);
  for (let i = 0; i < 46; i++) {
    const [x, y, w] = [r() * 1600, r() * 900, 160 + r() * 420];
    c.globalAlpha = 0.03 + r() * 0.03;
    line(c, [[x - w, y], [x, y + r() * 40 - 20], [x + w, y + r() * 30 - 15]], 26 + r() * 70, i % 2 ? '#fff' : '#201018');
  }
  c.globalAlpha = 1;
}
function glow(c: Ctx, x: number, y: number, q: number, rgb: string, a: number): void {
  const g = c.createRadialGradient(x, y, 0, x, y, q);
  g.addColorStop(0, `rgba(${rgb},${a})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g;
  c.fillRect(x - q, y - q, q * 2, q * 2);
}
function at(c: Ctx, x: number, y: number, k: number, draw: () => void): void {
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  draw();
  c.restore();
}
function floorboards(c: Ctx, y: number, a: string, b: string): void {
  c.fillStyle = a;
  c.fillRect(0, y, 1600, 900 - y);
  for (let i = -9; i < 10; i++) line(c, [[800 + i * 95, y], [800 + i * 260, 900]], 6, b);
  line(c, [[0, y], [1600, y]], 9);
}
function wallpaper(c: Ctx, base: string, stripe: string, motif: string): void {
  c.fillStyle = base;
  c.fillRect(0, 0, 1600, 900);
  for (let x = 0; x < 1600; x += 120) {
    c.fillStyle = stripe;
    c.fillRect(x, 0, 60, 900);
    c.globalAlpha = 0.5;
    for (let y = 60; y < 700; y += 120) star(c, x + 90, y + ((x / 120) % 2) * 60, 12, motif, 5);
    c.globalAlpha = 1;
  }
}

function house(c: Ctx, lit: boolean, sewn: boolean, r: () => number): void {
  const wall = sewn ? '#7a6a78' : '#c9a878';
  gouache(c, () => blobPath(c, [[560, 760], [530, 430], [610, 400], [1000, 380], [1070, 440], [1050, 760], [800, 772]]), wall, { line: 10, dx: -20, dy: -10 });
  gouache(c, () => blobPath(c, [[480, 450], [660, 220], [720, 160], [900, 190], [1130, 420], [1120, 460], [800, 430], [500, 470]]), sewn ? '#4a3a52' : '#a9604f', { line: 11, dx: -16, dy: -16 });
  gouache(c, rect(c, 930, 150, 70, 130), '#8a5a4a', { line: 9 });
  for (const [x, y] of [[640, 520], [900, 510]] as const) {
    gouache(c, rect(c, x, y, 110, 110, 10), lit ? '#ffe08a' : '#3a3350', { line: 9, shade: 0.1 });
    line(c, [[x + 55, y], [x + 55, y + 110]], 8);
    line(c, [[x, y + 55], [x + 110, y + 55]], 8);
  }
  gouache(c, () => blobPath(c, [[770, 764], [766, 640], [812, 604], [860, 640], [856, 764]]), '#5b7f86', { line: 9 });
  blob(c, round(842, 700, 7, 7, r), '#f2c230', { line: 4, shade: 0 });
  if (sewn) {
    // Great dark stitches over every opening.
    for (const [x, y, w] of [[640, 520, 110], [900, 510, 110], [764, 630, 96]] as const) {
      for (let k = 0; k < 5; k++) {
        line(c, [[x - 18, y + k * 27], [x + w + 18, y + 20 + k * 27]], 11);
        line(c, [[x - 18, y + k * 27], [x + w + 18, y + 20 + k * 27]], 4, '#d8432f');
      }
    }
    for (let k = 0; k < 9; k++) line(c, [[500 + k * 72, 440 - Math.sin(k * 0.4) * 80], [530 + k * 72, 480 - Math.sin(k * 0.4) * 80]], 10, '#d8432f');
  }
}
function letter(c: Ctx, torn: boolean, silver: boolean): void {
  c.save();
  c.rotate(-0.09);
  const edge: Pt[] = [[-230, -290], [230, -290]];
  if (torn && !silver) for (let k = 0; k <= 10; k++) edge.push([230 - k * 46, 10 + (k % 2 ? 34 : -8) + Math.sin(k) * 18]);
  else edge.push([230, 250], [-230, 250]);
  gouache(c, () => {
    c.beginPath();
    edge.forEach(([x, y], k) => (k ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
  }, '#f7eeda', { line: 9, dx: -10, dy: -10 });
  c.fillStyle = INK;
  c.font = '40px Limelight, serif';
  c.textAlign = 'left';
  const rows = ['My dear old thing,', 'Gone to have my', 'eyes seen to.', ...(torn && !silver ? [] : ['Home by spring.', 'Do try to rest.'])];
  rows.forEach((t, k) => c.fillText(t, -190, -216 + k * 78 + (k > 2 ? 12 : 0)));
  if (silver) {
    line(c, [[-236, -22], [0, -12], [236, -26]], 10);
    line(c, [[-236, -22], [0, -12], [236, -26]], 4, '#cfdcff');
    for (let k = 0; k < 9; k++) line(c, [[-212 + k * 52, -30], [-204 + k * 52, -4]], 7, '#cfdcff');
  }
  c.restore();
}
function spool(c: Ctx, color: string, i: number): void {
  const r = pen(i + 4);
  blob(c, round(0, 150, 190, 48, r, 0.008), '#b97a3d', { line: 11 });
  gouache(c, () => blobPath(c, [[-140, -150], [0, -130], [140, -150], [156, 0], [140, 140], [0, 158], [-140, 140], [-156, 0]]), color, { line: 11, dx: -30, dy: -12 });
  c.globalAlpha = 0.4;
  for (let y = -130; y < 140; y += 20) line(c, [[-146, y], [0, y + 26], [146, y]], 5);
  c.globalAlpha = 1;
  blob(c, round(0, -160, 186, 46, r, 0.008), '#d79c57', { line: 11, dx: -8, dy: -8 });
  blob(c, round(0, -164, 46, 12, r, 0.01), INK, { line: 2, shade: 0 });
  for (const [w, k] of [[17, INK], [8, color]] as const) {
    c.beginPath();
    c.moveTo(150, 40);
    c.bezierCurveTo(330, 40 + Math.sin(i) * 14, 300, 250, 640, 190);
    c.lineWidth = w;
    c.lineCap = 'round';
    c.strokeStyle = k;
    c.stroke();
  }
}
/** The Seamstress: seen from behind, or in silhouette, until the very end. */
function seamstress(c: Ctx, front: boolean, r: () => number): void {
  gouache(c, () => blobPath(c, [[-120, 250], [-104, 60], [-60, -30], [60, -30], [104, 60], [126, 250], [0, 268]]), '#5b7f86', { line: 9, dx: -14, dy: -10 });
  hose(c, [-80, 30], [-140, 150], -20, 30, '#5b7f86');
  hose(c, [80, 30], [140, 140], 20, 30, '#5b7f86');
  blob(c, round(0, -96, 72, 76, r, 0.01), '#f0cfa8', { line: 9 });
  gouache(c, () => blobPath(c, [[-80, -92], [-84, -160], [0, -196], [84, -160], [80, -92], [40, -140], [-40, -140]]), '#e6e2de', { line: 8 });
  if (!front) blob(c, round(0, -110, 72, 74, r, 0.01), '#e6e2de', { line: 8, dx: -9, dy: -9 });
  else {
    for (const x of [-27, 33]) {
      blob(c, round(x, -98, 27, 27, r, 0.01), '#e6f3f2', { line: 8, shade: 0 });
      line(c, [[x - 13, -96], [x, -106], [x + 13, -96]], 6);
    }
    line(c, [[-6, -98], [6, -98]], 7);
    line(c, [[-22, -56], [4, -40], [30, -58]], 6);
    for (const x of [-46, 52]) blob(c, round(x, -66, 13, 9, r), '#e88f7f', { line: 0, shade: 0 });
  }
  gouache(c, () => blobPath(c, [[-110, -160], [0, -182], [110, -160], [70, -150], [58, -224], [0, -244], [-58, -224], [-70, -150]]), '#7a3d52', { line: 9 });
  star(c, 46, -176, 18, '#f2c230');
}

const DRAW: Record<CardArt, (c: Ctx, i: number, r: () => number, card: Card) => void> = {
  house: (c, i, r) => {
    sky(c, '#4f7f94', '#f0c98a');
    blob(c, round(1280, 200, 86, 86, r, 0.01), '#fff0c0', { line: 8, shade: 0.06 });
    gouache(c, () => blobPath(c, [[-80, 960], [-80, 740], [300, 660], [800, 730], [1300, 650], [1700, 740], [1700, 960]]), '#7f9a5a', { line: 10, dx: 0, dy: -20 });
    line(c, [[300, 910], [620, 800], [810, 770]], 74, '#d9bd88');
    house(c, true, false, r);
    for (let k = 0; k < 4; k++) blob(c, round(966 + Math.sin(i * 0.9 + k) * 12 + k * 26, 120 - k * 34, 22 + k * 8, 18 + k * 6, r), '#fbf3e0', { line: 6, shade: 0.06 });
  },
  mending: (c, i, r) => {
    wallpaper(c, '#d9b98a', '#cfac7a', '#b8674e');
    floorboards(c, 640, '#9a6a44', '#6d4629');
    glow(c, 800, 330, 560, '255,232,150', 0.6);
    at(c, 800, 480, 1.35, () => seamstress(c, false, r));
    gouache(c, rect(c, 420, 600, 760, 60, 12), '#8a5a34', { line: 10 });
    for (const x of [470, 1110]) gouache(c, rect(c, x, 655, 40, 260), '#7a4d2c', { line: 9 });
    // A kite and a coat, waiting their turn.
    at(c, 330, 360 + Math.sin(i) * 6, 1, () => {
      gouache(c, () => { c.beginPath(); c.moveTo(0, -130); c.lineTo(90, 0); c.lineTo(0, 150); c.lineTo(-90, 0); c.closePath(); }, '#d8432f', { line: 9 });
      line(c, [[0, -130], [0, 150]], 6);
      line(c, [[-90, 0], [90, 0]], 6);
      line(c, [[0, 150], [40, 210], [10, 280]], 6, '#f2c230');
    });
    at(c, 1290, 330, 1, () => {
      line(c, [[-80, -110], [0, -150], [80, -110]], 9);
      gouache(c, () => blobPath(c, [[-100, -110], [100, -110], [160, 60], [90, 60], [96, 230], [-96, 230], [-90, 60], [-160, 60]]), '#3d5a86', { line: 9 });
      gouache(c, rect(c, 10, 80, 60, 64), '#e3a72f', { line: 5 });
    });
  },
  letter: (c, i, r, card) => {
    const eaten = card.lines.includes('silver2');
    sky(c, eaten ? '#1c1626' : '#3a3350', eaten ? '#3a2440' : '#7a5a5a');
    glow(c, 800, 420, 600, '255,220,150', eaten ? 0.25 : 0.4);
    gouache(c, () => blobPath(c, [[-60, 960], [100, 640], [800, 600], [1500, 640], [1700, 960]]), '#7a4d2c', { line: 11, dx: 0, dy: -16 });
    at(c, 800, 420, 1.1, () => letter(c, true, eaten));
    if (!eaten) at(c, 1230, 720, 1.5, () => drawProp(c, 'candle', i));
    void r;
  },
  machine: (c, i, r) => {
    sky(c, '#120d18', '#4a1c26');
    glow(c, 800, 420, 620, '255,120,60', 0.45);
    for (let k = 0; k < 5; k++) line(c, [[0, 120 + k * 190], [800, 60 + k * 200 + Math.sin(i + k) * 20], [1600, 120 + k * 190]], 6, 'rgba(216,67,47,.5)');
    at(c, 800, 850, 2.1, () => drawBoss(c, 'stitcher', 'cast_a', i % 4, 1, false));
    void r;
  },
  quiet: (c, i) => {
    sky(c, '#141726', '#3d4663');
    glow(c, 520, 300, 620, '200,220,255', 0.45);
    at(c, 800, 800, 1.8, () => drawBoss(c, 'stitcher', 'sleep', i % 8, 1, false));
  },
  shroud: (c, _i, r) => {
    sky(c, '#1c1830', '#4a4a70');
    blob(c, round(300, 190, 70, 70, r, 0.01), '#e9e6f4', { line: 8, shade: 0.08 });
    gouache(c, () => blobPath(c, [[-80, 960], [-80, 740], [300, 660], [800, 730], [1300, 650], [1700, 740], [1700, 960]]), '#e6e8f2', { line: 10, dx: 0, dy: -20 });
    house(c, false, true, r);
    const q = pen(5);
    for (let k = 0; k < 60; k++) blob(c, round(q() * 1600, q() * 900, 6, 6, r), '#fff', { line: 0, shade: 0 });
  },
  lamp: (c, i, r) => {
    sky(c, '#140e18', '#2a1c26');
    glow(c, 860, 430, 620, '255,226,130', 0.75);
    gouache(c, () => blobPath(c, [[-80, 960], [0, 730], [800, 690], [1600, 730], [1700, 960]]), '#a9604f', { line: 10, dx: 0, dy: -14 });
    for (let k = 0; k < 14; k++) line(c, [[80 + k * 112, 780 + (k % 2) * 20], [130 + k * 112, 780 + (k % 2) * 20]], 7, '#fff3cf');
    at(c, 860, 760, 3.1, () => drawProp(c, 'lamp', i));
    at(c, 540, 700, 2.3, () => drawHero(c, 'bobbin', 0, i % 4 < 2 ? 'down' : 'idle', i % 6, false, 'darning'));
    for (const [x, h, s] of [[300, 'thimble', 1], [1180, 'patch', 3], [1360, 'zip', 2]] as const) at(c, x, 740, 1.9, () => drawHero(c, h, s, 'down', i % 6, false, 'mallet'));
    void r;
  },
  spool: (c, i, _r, card) => {
    sky(c, '#2a1c26', '#6d3d3a');
    glow(c, 700, 440, 600, '255,232,170', 0.6);
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2 + i * 0.05;
      line(c, [[700 + Math.cos(a) * 330, 440 + Math.sin(a) * 330], [700 + Math.cos(a) * 520, 440 + Math.sin(a) * 520]], 16, 'rgba(255,236,190,.35)');
    }
    at(c, 700, 450, 1.35, () => spool(c, card.tint ?? '#d8432f', i));
  },
  king: (c, i, r) => {
    sky(c, '#0d0a12', '#3a2440');
    glow(c, 800, 380, 520, '200,210,255', 0.35);
    at(c, 800, 780, 1.9, () => drawBoss(c, 'mothking', 'dead', 0, 3, false));
    at(c, 800, 300, 1.2, () => {
      gouache(c, () => { c.beginPath(); c.roundRect(-170, -60, 340, 120, 4); }, '#f7eeda', { line: 8 });
      c.fillStyle = INK;
      c.font = '38px Limelight, serif';
      c.textAlign = 'center';
      c.fillText('Home by spring.', 0, 14);
      for (const [w, q] of [[12, INK], [5, '#dfe6ff']] as const) line(c, [[-190, -70], [-90, -96 + Math.sin(i) * 6], [60, -70], [190, -92]], w, q);
    });
    for (let k = 0; k < 26; k++) blob(c, round(250 + ((k * 197 + i * 9) % 1100), 180 + ((k * 131 + i * 14) % 560), 5, 5, r), '#b9a8bd', { line: 0, shade: 0 });
  },
  door: (c, i, r) => {
    sky(c, '#17121a', '#4b2a30');
    gouache(c, () => blobPath(c, [[440, 900], [430, 260], [560, 90], [800, 50], [1040, 90], [1170, 260], [1160, 900]]), '#4b4350', { line: 14, dx: -20, dy: -20 });
    gouache(c, () => blobPath(c, [[540, 910], [530, 320], [630, 190], [800, 160], [970, 190], [1070, 320], [1060, 910]]), '#1a1018', { line: 12, shade: 0 });
    glow(c, 800, 560, 380, '255,120,60', 0.6 + Math.sin(i) * 0.08);
    ['#d8432f', '#3f7fc4', '#e8b03a', '#4f9a4a'].forEach((col, k) => {
      for (const [w, q] of [[22, INK], [12, col]] as const) line(c, [[430, 300 + k * 120], [800, 330 + k * 120 + Math.sin(i + k) * 16], [1170, 300 + k * 120]], w, q);
    });
    for (let k = 0; k < 10; k++) {
      const a = Math.PI + (k / 9) * Math.PI;
      blob(c, round(800 + Math.cos(a) * 320, 340 + Math.sin(a) * 210, 14, 14, r), '#d9b252', { line: 5 });
    }
    (['bobbin', 'thimble', 'zip', 'patch'] as const).forEach((h, k) => at(c, 590 + k * 140, 860, 1.15, () => drawHero(c, h, k, 'idle', (i + k) % 8, true, 'darning')));
  },
  needle: (c, i, r) => {
    sky(c, '#26202e', '#c98a5a');
    glow(c, 800, 380, 560, '255,240,200', 0.75);
    at(c, 800, 120 - Math.min(i, 8) * 4, 1, () => {
      gouache(c, rect(c, -70, -260, 140, 260, 16), '#aab4ba', { line: 11 });
      gouache(c, () => blobPath(c, [[-24, -10], [24, -10], [20, 300], [0, 440], [-20, 300]]), '#eef3f0', { line: 9, dx: -10, dy: 0 });
      blob(c, round(0, 300, 7, 26, r), INK, { line: 2, shade: 0 });
      line(c, [[0, 300], [170, 420], [60, 660]], 8, '#d8432f');
    });
    gouache(c, () => blobPath(c, [[-80, 960], [-60, 720], [800, 690], [1660, 720], [1700, 960]]), '#ead9ae', { line: 10, dx: 0, dy: -14 });
    for (let k = 0; k < 10; k++) line(c, [[120 + k * 80, 770], [165 + k * 80, 770]], 10, '#d8432f');
  },
  dawn: (c, i, r) => {
    sky(c, '#f0a86a', '#ffe9b0');
    glow(c, 1160, 420, 700, '255,250,220', 0.9);
    blob(c, round(1160, 420, 110, 110, r, 0.01), '#fff6d2', { line: 8, shade: 0.04 });
    gouache(c, () => blobPath(c, [[-80, 960], [-80, 740], [300, 660], [800, 730], [1300, 650], [1700, 740], [1700, 960]]), '#8fae62', { line: 10, dx: 0, dy: -20 });
    house(c, true, false, r);
    // Loosed stitches drifting off like birds.
    for (let k = 0; k < 11; k++) {
      const [x, y] = [420 + k * 92, 330 - Math.sin(k * 1.3 + i * 0.4) * 60 - k * 12];
      line(c, [[x - 24, y - 10], [x, y + 8], [x + 24, y - 10]], 8, '#d8432f');
    }
  },
  cloth: (c, i, r) => {
    wallpaper(c, '#cdb48c', '#c3a97e', '#8fa86a');
    floorboards(c, 660, '#9a6a44', '#6d4629');
    glow(c, 1300, 260, 600, '255,246,210', 0.75);
    gouache(c, rect(c, 400, 640, 800, 50, 10), '#8a5a34', { line: 10 });
    gouache(c, () => blobPath(c, [[470, 660], [520, 420], [600, 330], [900, 320], [1060, 360], [1110, 480], [1150, 660], [1000, 700], [800, 680], [620, 706]]), '#f1ead6', { line: 11, dx: -16, dy: -16 });
    for (const [a, b, d] of [[[600, 360], [580, 520], [540, 660]], [[820, 340], [840, 520], [800, 670]], [[1040, 390], [1040, 540], [1080, 660]]] as const) line(c, [a, b, d], 6, 'rgba(90,60,60,.4)');
    for (let k = 0; k < 7; k++) star(c, 620 + k * 72, 610 + (k % 2) * 24, 16, '#c9879c');
    void i;
    void r;
  },
  chair: (c, i, r) => {
    wallpaper(c, '#b9a585', '#ae9a79', '#7f9a8a');
    floorboards(c, 660, '#8a6040', '#5f3f28');
    gouache(c, rect(c, 860, 90, 420, 440, 14), '#f7e6b0', { line: 14, shade: 0 });
    gouache(c, () => blobPath(c, [[868, 530], [868, 420], [1000, 380], [1130, 410], [1272, 370], [1272, 530]]), '#8fae62', { line: 5 });
    line(c, [[900, 520], [1050, 450], [1240, 400]], 20, '#e0c48c');
    line(c, [[1070, 96], [1070, 524]], 12);
    line(c, [[866, 300], [1274, 300]], 12);
    glow(c, 1070, 320, 620, '255,246,200', 0.55);
    at(c, 560, 780, 1, () => {
      for (const s of [-1, 1]) line(c, [[s * 130, -40], [s * 150, 20]], 24, '#6d4629');
      gouache(c, () => blobPath(c, [[-150, -60], [-170, -420], [0, -480], [170, -420], [150, -60]]), '#a9604f', { line: 11, dx: -14, dy: -14 });
      gouache(c, () => blobPath(c, [[-180, 0], [-190, -150], [0, -180], [190, -150], [180, 0], [0, 20]]), '#c47a5c', { line: 11, dx: -12, dy: -12 });
      gouache(c, rect(c, -40, -230, 110, 60, 20), '#e3a72f', { line: 7 });
    });
    at(c, 1080, 550, 0.8, () => drawHero(c, 'bobbin', 0, 'idle', i % 8, true, 'darning'));
    void r;
  },
  silver: (c, i, r) => {
    sky(c, '#26202e', '#8f98c4');
    glow(c, 800, 400, 640, '225,232,255', 0.8);
    at(c, 800, 330, 0.86, () => letter(c, true, true));
    (['bobbin', 'thimble', 'zip', 'patch'] as const).forEach((h, k) => at(c, 440 + k * 240, 750, 1.7, () => drawHero(c, h, k, 'special', 4, true, 'darning')));
    for (let k = 0; k < 16; k++) star(c, 160 + ((k * 337) % 1300), 80 + ((k * 191) % 560), 8 + ((k + i) % 4) * 4, '#fff', 4, i * 0.2);
    void r;
  },
  key: (c, i, r) => {
    wallpaper(c, '#8a7a78', '#80706e', '#a99a86');
    gouache(c, rect(c, 460, 30, 680, 900, 16), '#5b7f86', { line: 14, dx: -14, dy: -8 });
    for (const [x, y] of [[530, 90], [840, 90], [530, 480], [840, 480]] as const) gouache(c, rect(c, x, y, 230, 320, 10), '#6d939a', { line: 8 });
    glow(c, 1050, 520, 300, '255,240,180', 0.9);
    at(c, 1050, 500, 1.7, () => {
      gouache(c, () => blobPath(c, [[-34, -60], [34, -60], [40, 60], [0, 80], [-40, 60]]), '#d9b252', { line: 8 });
      blob(c, round(0, -16, 12, 12, r), INK, { line: 1, shade: 0 });
      line(c, [[0, -12], [0, 26]], 11);
      c.save();
      c.rotate((i % 2) * 0.12);
      line(c, [[-10, 6], [-88, 34]], 13);
      line(c, [[-10, 6], [-88, 34]], 6, '#e8cf8a');
      c.restore();
    });
  },
  home: (c, i, r) => {
    sky(c, '#f7d9a0', '#fff3cf');
    glow(c, 800, 380, 760, '255,255,235', 0.9);
    gouache(c, rect(c, 420, -40, 760, 880, 10), '#ffefc4', { line: 14, shade: 0 });
    gouache(c, () => blobPath(c, [[430, 840], [430, 660], [700, 610], [1000, 640], [1170, 600], [1170, 840]]), '#8fae62', { line: 6 });
    at(c, 800, 520, 1.45, () => seamstress(c, true, r));
    floorboards(c, 830, '#9a6a44', '#6d4629');
    (['bobbin', 'thimble', 'zip', 'patch'] as const).forEach((h, k) => at(c, [290, 480, 1120, 1310][k]!, 740, 1.35, () => drawHero(c, h, k, k % 2 ? 'idle' : 'special', k % 2 ? i % 8 : 5, false, 'darning')));
  },
  curtain: (c, i) => {
    c.fillStyle = '#7a1f22';
    c.fillRect(0, 0, 1600, 900);
    for (let x = 0; x < 1600; x += 80) {
      const g = c.createLinearGradient(x, 0, x + 80, 0);
      g.addColorStop(0, 'rgba(20,4,10,.55)');
      g.addColorStop(0.5, 'rgba(255,150,110,.22)');
      g.addColorStop(1, 'rgba(20,4,10,.55)');
      c.fillStyle = g;
      c.fillRect(x, 0, 80, 900);
    }
    for (let x = 0; x < 1700; x += 100) line(c, [[x - 50, 60], [x, 130 + Math.sin(i * 0.5 + x) * 4], [x + 50, 60]], 34, '#d9b252');
    c.textAlign = 'center';
    for (const [d, col] of [[9, INK], [0, '#f4e7c5']] as const) {
      c.fillStyle = col;
      c.font = '210px Limelight, serif';
      c.fillText('The End', 800 + d, 450 + d);
      c.font = '50px Ranchers, sans-serif';
      c.fillText('for now: the knots are tighter next time', 800 + d / 3, 590 + d / 3);
    }
  },
};

export function drawCard(c: Ctx, card: Card, i: number): void {
  DRAW[card.art](c, i, pen(i + 9), card);
}
