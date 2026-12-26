import { CHARMS, type CharmDef, type CharmId, type ItemId } from '../../sim/data.ts';
import { drawPicture } from './pictures.ts';

/** Small pictures for the menus, drawn in a box from -42 to 42. */
type Draw = (c: CanvasRenderingContext2D) => void;
const INK = '#1d1410';
const TAU = Math.PI * 2;

/** Fill and ink an SVG path. */
function p(c: CanvasRenderingContext2D, d: string, fill: string | null, width = 5): void {
  const path = new Path2D(d);
  if (fill) {
    c.fillStyle = fill;
    c.fill(path);
  }
  if (width) c.stroke(path);
}
function o(c: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string | null, width = 5): void {
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  c.lineWidth = width;
  if (width) c.stroke();
  c.lineWidth = 5;
}

const ICONS: Record<CharmId | Exclude<ItemId, 'pepper'>, Draw> = {
  spare: (c) => {
    o(c, 0, 0, 34, '#d24a3a');
    o(c, 0, 0, 24, null, 3);
    for (const [x, y] of [[-8, -8], [8, -8], [-8, 8], [8, 8]] as const) o(c, x, y, 4, INK, 0);
  },
  beeswax: (c) => {
    for (const [x, y] of [[-17, 10], [17, 10], [0, -18]] as const) p(c, `M${x} ${y - 20}l17 10v20l-17 10l-17-10v-20z`, '#eeb13c');
  },
  hem: (c) => {
    p(c, 'M-36-24H36V14Q18 30 0 14T-36 14Z', '#4a9a94');
    c.setLineDash([8, 6]);
    p(c, 'M-34-10H34', null, 1);
    c.setLineDash([]);
  },
  wing: (c) => {
    p(c, 'M-30 32C-40-10-10-42 34-34C40-6 22 6 4 8C18 22-4 38-30 32Z', '#b9a7b4');
    o(c, 12, -14, 9, '#f3e3b6', 4);
    p(c, 'M-30 32L-4 2', null);
  },
  sequin: (c) => {
    o(c, 0, 0, 33, '#bcd9de');
    p(c, 'M-20 2L4-22M-10 16L18-12', null);
    p(c, 'M22-38l4 10l10 4l-10 4l-4 10l-4-10l-10-4l10-4z', '#fffaf0', 3);
  },
  tooth: (c) => p(c, 'M-24-30Q0-40 24-30Q24 8 4 38Q-20 14-24-30Z', '#fbf3dc'),
  oilcan: (c) => {
    p(c, 'M4-4L36-36', null);
    p(c, 'M-34 34L-22 0H12L24 34Z', '#d9a13a');
    p(c, 'M-14 0V-12H4V0', '#d9a13a');
    p(c, 'M34-22q8 12 0 14q-8-2 0-14z', '#8b5a2b', 3);
  },
  knot: (c) => {
    for (const [w, s] of [[15, INK], [7, '#e8cfa0']] as const) {
      c.lineWidth = w;
      c.strokeStyle = s;
      c.stroke(new Path2D('M-36 24C-10 24 24 8 16-14C8-34-22-26-14-4C-6 16 20 22 36 20'));
    }
    c.lineWidth = 3;
    c.strokeStyle = INK;
    c.stroke(new Path2D('M-36 24l-6-8M-36 24l-6 8M36 20l6-8M36 20l6 8'));
  },
  medal: (c) => {
    p(c, 'M-20-40H20L10-6H-10Z', '#d24a3a');
    o(c, 0, 14, 23, '#c9ccd0');
    p(c, 'M0 1l4 9l10 1l-8 6l3 10l-9-6l-9 6l3-10l-8-6l10-1z', '#fffaf0', 3);
  },
  ribbon: (c) => {
    p(c, 'M-6 4L-22 38L-10 32L-4 40L4 8ZM6 4L22 38L10 32L4 40L-4 8Z', '#b93a2e');
    p(c, 'M0 0C-14-26-40-26-38 0C-38 20-14 16 0 0C14-26 40-26 38 0C38 20 14 16 0 0Z', '#d24a3a');
    o(c, 0, 0, 8, '#d24a3a');
  },
  spool: (c) => {
    p(c, 'M-20-24H20V24H-20Z', '#4a9a94');
    p(c, 'M-20-10L20-16M-20 4L20-2M-20 18L20 12', null);
    p(c, 'M-30-36H30V-24H-30ZM-30 24H30V36H-30Z', '#d79a57');
  },
  penny: (c) => {
    o(c, 0, 0, 34, '#c77b3f');
    o(c, 0, 0, 25, '#dc9252', 3);
    p(c, 'M0 4C-4-14-22-8-14 2C-24 8-10 20 0 4C10 20 24 8 14 2C22-8 4-14 0 4ZM0 4Q2 14 8 20', '#6a9a4b', 4);
  },
  spring: (c) => {
    for (const [w, s] of [[13, INK], [6, '#c9ccd0']] as const) {
      c.lineWidth = w;
      c.strokeStyle = s;
      c.stroke(new Path2D('M-22-34H22L-22-17H22L-22 0H22L-22 17H22L-22 34H22'));
    }
  },
  whistle: (c) => {
    p(c, 'M-14 34V-4Q-14-18 0-18T14-4V34Z', '#d9a13a');
    p(c, 'M-22 24H22V36H-22Z', '#d9a13a');
    p(c, 'M-7 0H7V8H-7Z', INK, 0);
    p(c, 'M0-26q-8-8 0-16M-18-22q-10-6-6-16M18-22q10-6 6-16', null);
  },
  padding: (c) => p(c, 'M-24 24C-46 20-40-8-24-8C-26-34 8-40 14-20C36-26 46 2 30 10C34 32 6 36 0 24C-6 34-20 34-24 24Z', '#fbf3dc'),
  greasepaint: (c) => {
    p(c, 'M-14 40V-4H14V40Z', '#2b3b66');
    p(c, 'M-10-4V-30L8-42L10-4Z', '#d8432f');
    p(c, 'M-14 10H14', null, 4);
    p(c, 'M-40 26Q-30 8-24 26M24-20Q34-38 40-18', null, 4);
  },
  tideline: (c) => {
    p(c, 'M-40 34V2Q-28-26-12-24Q-22-12-8 0Q4-26 22-24Q12-12 26 0Q32-10 40-10V34Z', '#3f8fae');
    p(c, 'M-40 16Q-20 6 0 16T40 16', null, 4);
  },
  thundersheet: (c) => {
    p(c, 'M-30-34Q0-26 30-34L28 36Q0 28-28 36Z', '#c6cedb');
    p(c, 'M6-24L-14 6H0L-8 28L16-4H2Z', '#f2c230', 4);
    p(c, 'M-34-40H34V-30H-34Z', '#8a5a34', 4);
  },
  gauze: (c) => {
    p(c, 'M-34 30Q-28-8-30-20L-12-2L0-32L12-2L30-20Q28-8 34 30Z', '#cfd3dd');
    p(c, 'M-30 16H30M-14 2V28M0-10V28M14 2V28', null);
    o(c, 0, -34, 5, '#eeb13c', 3);
  },
  tape: (c) => {
    p(c, 'M6 20H40V32H6Z', '#f2dc94', 4);
    p(c, 'M16 20V26M25 20V26M34 20V26', null, 3);
    o(c, -6, 0, 31, '#c8412f');
    o(c, -6, 0, 18, '#fbf3dc', 4);
    o(c, -6, 0, 4, INK, 0);
  },
  crust: (c) => {
    p(c, 'M-36 6H36L26 32H-26Z', '#aab4ba');
    p(c, 'M-38 6C-34-24-16-32 0-32S34-24 38 6Z', '#dba254');
    p(c, 'M-12-22L-8-10M0-24V-12M12-22L8-10', null, 4);
  },
  wobble: (c) => {
    p(c, 'M0-36C18-30 34 4 30 22C26 38-26 38-30 22C-34 4-18-30 0-36Z', '#fbf3dc');
    p(c, 'M-31 10Q0 20 31 10Q34 36 0 36T-31 10Z', '#2f9c95');
    o(c, -9, -8, 4, INK, 0);
    o(c, 9, -8, 4, INK, 0);
  },
  slipper: (c) => {
    p(c, 'M-36-4C-34-22-18-24-10-10C2 6 22 4 36 14C44 24 32 32 16 30L-26 28C-38 26-38 8-36-4Z', '#e86f9c');
    p(c, 'M-34-8C-22-14-16-8-10 0', null, 3);
    p(c, 'M-30-14C-20-40 0-40 8-28M-14-12C-4-34 14-32 22-20', null, 4);
  },
  winder: (c) => {
    for (const x of [-15, 15]) {
      o(c, x, -18, 13, null, 13);
      c.strokeStyle = '#e8bd4a';
      o(c, x, -18, 13, null, 6);
      c.strokeStyle = INK;
    }
    p(c, 'M-6-14H6V36H-6Z', '#e8bd4a');
    p(c, 'M6 18H18V30H6', '#e8bd4a');
  },
  tempo: (c) => {
    p(c, 'M-12-34H12L28 34H-28Z', '#9a5a34');
    p(c, 'M-6-22H6L14 16H-14Z', '#f4e7c5', 3);
    p(c, 'M0 20L20-34', null);
    p(c, 'M8-22L20-17L15-6L4-11Z', '#e8bd4a', 4);
  },
  compass: (c) => {
    o(c, 0, 4, 32, '#d9a13a');
    o(c, 0, 4, 23, '#fbf3dc', 4);
    p(c, 'M0-16L7 4L0 24L-7 4Z', '#fffaf0', 3);
    p(c, 'M0-16L7 4H-7Z', '#d8432f', 3);
    p(c, 'M-6-30H6V-38H-6Z', '#d9a13a', 4);
  },
  kitetail: (c) => {
    p(c, 'M10-40L34-14L6 12L-14-18Z', '#5b8fb0');
    p(c, 'M10-40L6 12M-14-18L34-14', null, 3);
    p(c, 'M6 12C-10 16 4 28-10 30S-22 38-34 36', null, 4);
    for (const [x, y] of [[-4, 22], [-20, 33]] as const) p(c, `M${x} ${y}l-9-7v13zM${x} ${y}l9-7v13z`, '#d8432f', 3);
  },
  thorns: (c) => {
    p(c, 'M-16 10C-22-34 22-34 16 10Z', '#6fa35a');
    for (const [x, y] of [[-6, -12], [7, -4], [0, -24], [-7, 2]] as const) p(c, `M${x} ${y}l-6-6M${x} ${y}l6-6`, null, 3);
    p(c, 'M-26 8H26L18 36H-18Z', '#c2623d');
    p(c, 'M-28 4H28V14H-28Z', '#d8794f', 4);
  },
  moonlight: (c) => {
    p(c, 'M-26-18Q-32 34 0 36T26-18Z', '#3a4a7a');
    p(c, 'M-20-34H20V-18H-20Z', '#c9ccd0');
    p(c, 'M8-8A17 17 0 1 0 14 22A14 14 0 0 1 8-8Z', '#fff6c9', 3);
  },
  patchwork: (c) => {
    p(c, 'M0 34C-60-6-30-44 0-18C30-44 60-6 0 34Z', '#d24a3a');
    c.save();
    c.clip(new Path2D('M0 34C-60-6-30-44 0-18C30-44 60-6 0 34Z'));
    c.fillStyle = '#e3a72f';
    c.fillRect(0, -44, 44, 44);
    c.fillStyle = '#4a9a94';
    c.fillRect(-44, 0, 44, 44);
    c.restore();
    c.setLineDash([6, 5]);
    p(c, 'M0-18V34M-38 0H38', null, 1);
    c.setLineDash([]);
    p(c, 'M0 34C-60-6-30-44 0-18C30-44 60-6 0 34Z', null);
  },
  bosun: (c) => {
    o(c, 0, 0, 34, '#2f4769');
    o(c, 0, 0, 25, '#d9b252', 4);
    p(c, 'M0-16V16M-9-9H9M-15 4Q-12 17 0 17T15 4', null);
  },
  chilli: (c) => {
    p(c, 'M-22-20C2-34 26-16 22 8C20 28 4 38-14 36C0 26 4 14-4 4C-12-4-24-6-22-20Z', '#d8321f');
    p(c, 'M-22-18Q-14-26-6-24M-18-24Q-22-36-32-36', null, 7);
  },
  pearl: (c) => {
    p(c, 'M-36 6Q-30-30 0-30T36 6Q18 30 0 30T-36 6Z', '#b7a1cf');
    p(c, 'M-22-18L-8 4M0-28V2M22-18L8 4', null, 3);
    o(c, 0, 12, 15, '#3a3550');
    p(c, 'M-6 8Q-4 2 2 2', null, 3);
  },
  evergreen: (c) => {
    p(c, 'M0 38C-26 34-28 4 0-8C28 4 26 34 0 38Z', '#8a5a2c');
    p(c, 'M0-8C-4-30-24-34-34-30C-32-14-16-6 0-8ZM0-8C4-34 22-40 36-34C34-16 18-6 0-8Z', '#6fa650');
  },
  moonbeam: (c) => {
    p(c, 'M10-36A37 37 0 1 0 34 18A30 30 0 1 1 10-36Z', '#f6e3a1');
    p(c, 'M22-22l4 9l9 4l-9 4l-4 9l-4-9l-9-4l9-4z', '#fffdf0', 3);
  },
  starch: (c) => {
    p(c, 'M-24-26V28Q0 42 24 28V-26Z', '#5f8fb5');
    p(c, 'M-24-12Q0 0 24-12V16Q0 28-24 16Z', '#fbf3dc');
    p(c, 'M-24-26A24 9 0 0 1 24-26A24 9 0 0 1-24-26Z', '#c9ccd0');
    p(c, 'M-10-2L8 14M8-2L-10 14', null);
  },
  sugar: (c) => {
    p(c, 'M-30-12L0-30L30-12V18L0 36L-30 18Z', '#fffaf0');
    p(c, 'M-30-12L0 4L30-12M0 4V36', null);
    for (const [x, y] of [[-17, 10], [-10, 20], [14, 8], [18, 18], [0, -14]] as const) o(c, x, y, 2, '#b7a893', 0);
  },
  patchkit: (c) => {
    p(c, 'M-32-28H32V32H-32Z', '#8a6bb0');
    p(c, 'M-2-28V32M-32 2H32', null);
    c.strokeStyle = '#fbf3dc';
    p(c, 'M0-16V20M-18 2H18', null);
    c.strokeStyle = INK;
    c.setLineDash([7, 6]);
    p(c, 'M-25-21H25V25H-25Z', null);
    c.setLineDash([]);
  },
  chime: (c) => {
    p(c, 'M0-36L34-10H26V34H-26V-10H-34Z', '#a8713d');
    o(c, 0, 10, 17, '#fbf3dc', 4);
    p(c, 'M0 0V10L8 15', null, 4);
    p(c, 'M-6-16H6', null);
  },
  chalk: (c) => {
    p(c, 'M-28-14L2-26L30-14V18L0 32L-28 18Z', '#5f9fd0');
    p(c, 'M-28-14L0-2L30-14M0-2V32', null);
    p(c, 'M-12-14Q2-22 14-14Q2-6-12-14Z', '#2f5f8c', 3);
  },
  pair: (c) => {
    for (const s of [-1, 1]) {
      c.save();
      c.scale(s, 1);
      p(c, 'M4-32H26V6L38 18Q38 32 22 32L4 18Z', '#f4e7c5');
      p(c, 'M4-32H26V-20H4ZM4-8H26V2H4Z', '#d8432f', 3.5);
      c.restore();
    }
  },
  cherry: (c) => {
    o(c, -4, 12, 25, '#d8242f');
    p(c, 'M-2-10Q4-34 28-36', null);
    o(c, -13, 3, 5, '#fff', 0);
  },
  nightlight: (c) => {
    p(c, 'M-26 34Q-32-8 0-34Q32-8 26 34Z', '#5b4f8c');
    p(c, 'M-12 26Q-16 4 0-14Q16 4 12 26Z', '#ffe27a', 4);
    p(c, 'M-32 34H32', null, 7);
  },
  tealeaf: (c) => {
    p(c, 'M-32-14H24Q26 28-4 30Q-34 28-32-14Z', '#fbf3dc');
    p(c, 'M24-8Q42-6 34 8Q28 18 18 16', null);
    p(c, 'M-22-6Q-4-14 14-6Q-4 2-22-6Z', '#8a5a2c', 3);
    p(c, 'M-4-20q-8-8 0-18', null);
  },
  inch: (c) => {
    o(c, -6, -2, 28, '#2f9c95');
    o(c, -6, -2, 12, '#c8ccd0', 4);
    p(c, 'M-6 26H38V12H18', '#f2d67a');
    p(c, 'M10 26V20M20 26V18M30 26V20', null, 3);
  },
  sponge: (c) => {
    p(c, 'M-30-6C-38-26-18-32-8-24C0-36 22-32 22-20C38-22 40 0 32 6C38 22 18 32 8 24C-4 36-24 30-24 18C-40 16-38 0-30-6Z', '#c98a72');
    for (const [x, y, r] of [[-18, -4, 5], [2, 6, 6], [20, -6, 5], [-6, -12, 3], [16, 10, 3], [-24, 10, 3]] as const) o(c, x, y, r, '#8f5546', 0);
  },
  rind: (c) => {
    p(c, 'M-34 18L20-28Q40-10 32 18Z', '#f2d58a');
    p(c, 'M20-28Q40-10 32 18', null, 9);
    for (const [x, y, r] of [[4, 6, 6], [18, -8, 4], [-12, 10, 3]] as const) o(c, x, y, r, '#5f86a8', 3);
  },
  horseshoe: (c) => {
    for (const [w, s] of [[23, INK], [13, '#c8ccd0']] as const) {
      c.lineWidth = w;
      c.strokeStyle = s;
      c.stroke(new Path2D('M-20 28C-44-10-20-28 0-28S44-10 20 28'));
    }
    for (const [x, y] of [[-26, 2], [-14, -22], [14, -22], [26, 2]] as const) o(c, x, y, 3, INK, 0);
    c.strokeStyle = INK;
  },
  tuft: (c) => {
    p(c, 'M-26 20C-42 6-30-14-18-12C-18-32 8-34 12-20C30-26 40-4 28 6C36 24 12 34 2 24C-6 34-22 32-26 20Z', '#fffaf0');
    p(c, 'M-12-2L-4 4M14-2L6 4', null, 4);
    p(c, 'M-14 10H16L10 20L6 11L1 20L-4 11L-9 20Z', '#d8242f', 3);
  },
  rosette: (c) => {
    p(c, 'M-14 8L-20 38L-6 30L0 38L6 30L20 38L14 8Z', '#2f7f7a');
    for (let k = 0; k < 8; k++) o(c, Math.cos(k * 0.785) * 18, -8 + Math.sin(k * 0.785) * 18, 9, '#c8412f', 4);
    o(c, 0, -8, 17, '#fff3cf', 4);
    o(c, 0, -8, 7, '#c8412f', 3);
  },
};

export function drawIcon(c: CanvasRenderingContext2D, id: keyof typeof ICONS): void {
  c.save();
  c.strokeStyle = INK;
  c.lineWidth = 5;
  c.lineCap = c.lineJoin = 'round';
  const looks = (CHARMS[id as CharmId] as CharmDef | undefined)?.looks;
  if (!ICONS[id] && looks?.startsWith('pic:')) drawPicture(c, looks.slice(4), 0, 42, 84, 84);
  else (ICONS[id] ?? ICONS[looks as CharmId] ?? ICONS.spare)(c);
  c.restore();
}
