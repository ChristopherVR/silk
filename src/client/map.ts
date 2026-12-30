import { ALLIES, ALLY_IDS } from '../sim/allies.ts';
import { drawBoss } from './art/boss.ts';
import { ZONES, openMask } from '../sim/zone.ts';
import { drawGround, groundBox } from './art/ground.ts';
import { INK, blob, line, pen, round } from './art/ink.ts';
import { drawProp } from './art/props.ts';
import { detail, exitArt } from './art/paint.ts';
import { fromAbove, px, py } from './iso.ts';

const WIDE = 1240;
const quilt = ZONES.quilt!;
const page = groundBox(quilt);
const k = WIDE / (page.r - page.l);
/** The page leaves room above for tall walls, and there are none out here. */
const TOP = page.t + 170;
const TALL = Math.round((page.b - TOP) * k);
let sheet: { open: number; canvas: HTMLCanvasElement } | undefined;

function blank(): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = WIDE;
  canvas.height = TALL;
  return [canvas, canvas.getContext('2d')!];
}

/** The islands themselves, painted once and kept until another bridge goes down. */
export const landBox = () => ({ k, l: page.l, t: TOP });
export function land(open: number): HTMLCanvasElement {
  if (sheet?.open === open) return sheet.canvas;
  const [canvas, c] = blank();
  c.fillStyle = '#15434b';
  c.fillRect(0, 0, WIDE, TALL);
  detail(c, 'atlas_cloth', 0, 0, WIDE, TALL);
  c.fillStyle = 'rgba(28, 87, 96, 0.36)';
  c.fillRect(0, 0, WIDE, TALL);
  c.scale(k, k);
  c.translate(-page.l, -TOP);
  // Every island is on the map from the start; the bridges come as they are earned.
  drawGround(c, quilt, open);
  sheet = { open, canvas };
  return canvas;
}

/** The Patchwork as a picture: who lives where, who is still missing, and where you are standing. */
export const drawMap = (flags: readonly string[], you?: { x: number; y: number }): HTMLCanvasElement => fromAbove(() => paint(flags, you));
function paint(flags: readonly string[], you?: { x: number; y: number }): HTMLCanvasElement {
  const [canvas, c] = blank();
  c.drawImage(land(openMask(quilt, [...flags])), 0, 0);
  const spot = (x: number, y: number) => [(px(x, y) - page.l) * k, (py(x, y) - TOP) * k] as const;
  const has = (f: string) => flags.includes(f);
  const text = (words: string, x: number, y: number, size: number, fill: string) => {
    c.font = `${size}px Ranchers, sans-serif`;
    c.textAlign = 'center';
    c.lineJoin = 'round';
    c.lineWidth = size * 0.3;
    c.strokeStyle = INK;
    c.strokeText(words, x, y);
    c.fillStyle = fill;
    c.fillText(words, x, y);
  };
  const stand = (kind: string, i: number, x: number, y: number, size: number) => {
    c.save();
    c.translate(...spot(x, y));
    c.scale(size, size);
    drawProp(c, kind, i);
    c.restore();
  };
  for (const e of quilt.exits) if (e.art !== 'boat') stand(exitArt(e), !e.needs || e.needs.every(has) ? 1 : 0, e.x, e.y, 0.36);
  for (const o of [...quilt.props].sort((a, b) => a.x + a.y - b.x - b.y)) if (o.of) stand(o.kind, has(`ally:${o.of}`) ? 1 : 0, o.x, o.y, 0.36);
  for (const id of ALLY_IDS) {
    const at = quilt.npcs.find((n) => n.id === id);
    if (at && has(`ally:${id}`)) stand('friend:' + id, 1, at.x, at.y, 0.4);
  }
  // Strays: not a word until they are beaten, and a likeness afterwards.
  for (const a of quilt.arenas) {
    if (!has(`boss:${a.id}`)) continue;
    const [x, y] = spot(a.x, a.y);
    c.save();
    c.translate(x, y + 26);
    c.scale(0.27, 0.27);
    drawBoss(c, a.id, 'stagger', 0, 1, false);
    c.restore();
  }
  for (const i of quilt.isles ?? []) {
    const [x, y] = spot(i.x + i.r * 0.72, i.y + i.r * 0.72);
    // The boat crosses between these two at the same height on the page.
    const offset = i.id === 'cove' ? -42 : i.id === 'rock' ? 42 : 0;
    text(i.name, x + offset, y + 30, 36, '#f4e7c5');
  }
  if (you) {
    const [x, y] = spot(you.x, you.y);
    line(c, [[x, y], [x, y - 34]], 9);
    line(c, [[x, y], [x, y - 34]], 4, '#f4e7c5');
    blob(c, round(x, y - 44, 15, 15, pen(4)), '#c8412f', { line: 5 });
    text('You', x, y - 68, 32, '#ffd36a');
  }
  return canvas;
}

/** Where a friend is to be found, or roughly where to start looking. */
export const homeOf = (id: (typeof ALLY_IDS)[number]): string => {
  const at = quilt.npcs.find((n) => n.id === id)!;
  return (quilt.isles ?? []).reduce((q, i) => (Math.hypot(i.x - at.x, i.y - at.y) - i.r < Math.hypot(q.x - at.x, q.y - at.y) - q.r ? i : q)).name;
};
export const heldIn = (id: (typeof ALLY_IDS)[number]): string => ZONES[ALLIES[id].from]?.name ?? '';
