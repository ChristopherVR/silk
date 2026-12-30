import '@fontsource/ranchers';
import '@fontsource/limelight';
import { drawBoss, BOSS_FRAMES, type BossAnim } from '../src/client/art/boss.ts';
import { drawPlate } from '../src/client/art/cards.ts';
import { loadPaint } from '../src/client/art/paint.ts';
import { drawGround, groundBox } from '../src/client/art/ground.ts';
import { SQUASH, px, py } from '../src/client/iso.ts';
import { HERO_FRAMES, drawHero, type HeroAnim } from '../src/client/art/hero.ts';
import type { Ctx } from '../src/client/art/ink.ts';
import { MOB_FRAMES, drawMob, type MobAnim } from '../src/client/art/mobs.ts';
import { FOUND } from '../src/client/art/found.ts';
import { lookOf } from '../src/client/art/looks/index.ts';
import { drawIcon } from '../src/client/art/icons.ts';
import { drawProp, drawShot } from '../src/client/art/props.ts';
import { SCENES as SCENES_, SORTS } from '../src/client/art/scenery.ts';
import { ALLIES, ALLY_IDS } from '../src/sim/allies.ts';
import { CHARMS, HEROES, HERO_IDS, WEAPON_IDS, type CharmId } from '../src/sim/data.ts';
import { BOSSES } from '../src/sim/enemies/bosses/index.ts';
import { MOBS } from '../src/sim/enemies/mobs/index.ts';
import { puzzleFlag } from '../src/sim/puzzles.ts';
import { SCENES } from '../src/sim/story.ts';
import type { BossKind, MobKind, ShotKind } from '../src/sim/types.ts';
import { PLACES } from '../src/sim/voyage.ts';
import { openMask, zoneById } from '../src/sim/zone.ts';

await document.fonts.load('44px Ranchers');
const [show, arg] = (new URLSearchParams(location.search).get('show') ?? 'bosses').split(':');

await loadPaint(undefined, true);

function grid(cells: { name: string; draw: (c: Ctx) => void }[], w: number, h: number, ox: number, oy: number, k: number): void {
  const cols = Math.floor(1600 / w);
  const canvas = document.createElement('canvas');
  canvas.width = 1600;
  canvas.height = Math.ceil(cells.length / cols) * h;
  const c = canvas.getContext('2d')!;
  cells.forEach(({ name, draw }, i) => {
    c.save();
    c.translate((i % cols) * w, Math.floor(i / cols) * h);
    c.strokeStyle = 'rgba(0,0,0,.2)';
    c.lineWidth = 1;
    c.strokeRect(0, 0, w, h);
    c.fillStyle = '#1d1410';
    c.font = '13px sans-serif';
    c.fillText(name, 6, 16);
    c.beginPath();
    c.rect(0, 0, w, h);
    c.clip();
    c.translate(ox, oy);
    c.scale(k, k);
    draw(c);
    c.restore();
  });
  document.body.append(canvas);
}

const bosses = Object.keys(BOSSES) as BossKind[];
// `bosses:tusk+lune` draws only those, `bosses:secret` the ones behind puzzles.
const some = <T extends string>(all: T[]) => all.filter((k) => !arg || arg.split(' ').includes(k) || (arg === 'secret' && BOSSES[k as BossKind]?.secret));
if (show === 'bosses') grid(some(bosses).flatMap((b) => (['stalk', 'sweep_w', 'cast_a', 'stagger'] as BossAnim[]).map((a, i) => ({ name: `${b} ${a}`, draw: (c: Ctx) => drawBoss(c, b, a, 1, a === 'cast_a' ? BOSSES[b].phases.length + 1 : 1, i === 1) }))), 400, 330, 190, 300, 0.66);
if (show === 'poses') grid((Object.keys(BOSS_FRAMES) as BossAnim[]).map((a) => ({ name: a, draw: (c) => drawBoss(c, (arg ?? 'baron') as BossKind, a, Math.min(1, BOSS_FRAMES[a] - 1), 2, false) })), 266, 220, 126, 195, 0.44);
if (show === 'mobs') grid(some(Object.keys(MOBS) as MobKind[]).flatMap((m) => (Object.keys(MOB_FRAMES) as MobAnim[]).map((a) => ({ name: `${m} ${a}`, draw: (c: Ctx) => drawMob(c, m, a, 1) }))), 228, 210, 100, 185, 1.3);
if (show === 'heroes') grid(HERO_IDS.flatMap((h, s) => (Object.keys(HERO_FRAMES) as HeroAnim[]).map((a) => ({ name: `${h} ${a}`, draw: (c: Ctx) => drawHero(c, h, s, a, Math.min(2, HERO_FRAMES[a] - 1), false, HEROES[h].start) }))), 200, 190, 85, 165, 1);
if (show === 'moves') grid((['rise', 'spin', 'cast'] as HeroAnim[]).flatMap((a) => HERO_IDS.slice(0, 2).flatMap((h, s) => Array.from({ length: HERO_FRAMES[a] }, (_, i) => ({ name: `${h} ${a} ${i}`, draw: (c: Ctx) => drawHero(c, h, s, a, i, false, HEROES[h].start) })))), 228, 230, 100, 200, 1);
if (show === 'weapons') grid(WEAPON_IDS.map((w, i) => ({ name: w, draw: (c) => drawHero(c, HERO_IDS[i % 4]!, i % 4, 'attack0', 3, false, w) })), 266, 220, 90, 190, 1.1);
if (show === 'allies') grid([...ALLY_IDS, 'cocoon', 'wellies', 'boat', 'frontdoor'].flatMap((k) => [...[0, 5].map((i) => ({ name: `${k} ${i}`, draw: (c: Ctx) => drawProp(c, k, k === 'frontdoor' ? 0 : i) })), ...(k in ALLIES ? [0, 1].map((i) => ({ name: `home ${k} ${i}`, draw: (c: Ctx) => drawProp(c, `home_${k}`, i) })) : [])]), 200, 200, 95, 180, 0.8);
if (show === 'props') {
  grid(['spool', 'button', 'cushion', 'soap', 'basket', 'tin', 'bottle', 'cup', 'blocks', 'drum', 'gear', 'spring', 'candle', 'lamp', 'unlit', 'grave', 'lever', 'chest', 'crack', 'exit', 'specs', 'iron', 'penny', 'trunk', 'rightsock', 'pair', 'telescope', 'mat', 'sampler', ...Object.values(PLACES).flatMap((p) => p.props)].flatMap((k) => (['lever', 'chest', 'exit', 'trunk'].includes(k) ? [0, 1] : [0]).map((i) => ({ name: `${k} ${i}`, draw: (c: Ctx) => drawProp(c, k, i) }))), 200, 200, 100, 180, 0.95);
  grid((['pin', 'needle', 'button', 'bubble', 'lid', 'ball', 'card', 'shot', 'dust', 'spark', 'bomb', 'note', 'feather', 'snow', 'ice', 'seed', 'ink', 'star', 'egg', 'drop'] as ShotKind[]).map((k) => ({ name: k, draw: (c) => drawShot(c, k, false, 1) })), 200, 110, 100, 60, 1);
}
if (show === 'found') {
  const states: Record<string, number[]> = { tine: [0, 3, 6], arrow: [0, 3, 16, 36], pot: [0, 1], boinger: [0, 1], bell: [0, 3, 4, 7], tap: [0, 1], letter: [83, 73, 76, 75], treadle: [0, 1], pan: [0, 1, 3] };
  grid(Object.keys(FOUND).flatMap((k) => (states[k] ?? [0]).map((i) => ({ name: `${k} ${i}`, draw: (c: Ctx) => drawProp(c, k, i) }))), 228, 200, 110, 165, 1.1);
}
if (show === 'scenery') grid(Object.keys(SCENES_).flatMap((k) => Array.from({ length: k === 'wick' ? 2 : (SORTS[k] ?? 1) }, (_, i) => ({ name: `${k} ${i}`, draw: (c: Ctx) => drawProp(c, k, i) }))), 250, 240, 120, 210, 1);
if (show === 'charms') grid((Object.keys(CHARMS) as CharmId[]).map((k) => ({ name: k, draw: (c) => drawIcon(c, k) })), 133, 133, 66, 76, 1.2);
if (show === 'ground' || show === 'map') {
  const z = zoneById(arg ?? 'box')!;
  const b = groundBox(z);
  const k = Math.min(1600 / (b.r - b.l), 1500 / (b.b - b.t));
  const canvas = document.createElement('canvas');
  canvas.width = (b.r - b.l) * k;
  canvas.height = (b.b - b.t) * k;
  const c = canvas.getContext('2d')!;
  c.scale(k, k);
  c.translate(-b.l, -b.t);
  c.fillStyle = lookOf(z).void;
  c.fillRect(b.l, b.t, b.r - b.l, b.b - b.t);
  drawGround(c, z, openMask(z, [...z.switches.map((s) => s.sets), ...(z.puzzles ?? []).map(puzzleFlag), ...z.floor.flatMap((f) => f.needs ?? [])]));
  if (show === 'map') {
    // What is where, for whoever is drawing the place up.
    const dot = (o: { x: number; y: number }, r: number, color: string, text = '') => {
      c.beginPath();
      c.ellipse(px(o.x, o.y), py(o.x, o.y), r, r * SQUASH, 0, 0, 7);
      c.fillStyle = color;
      c.fill();
      c.lineWidth = 8;
      c.strokeStyle = '#000';
      c.stroke();
      if (!text) return;
      c.font = 'bold 170px sans-serif';
      c.lineWidth = 30;
      c.strokeText(text, px(o.x, o.y) + r + 20, py(o.x, o.y) + 50);
      c.fillStyle = '#fff';
      c.fillText(text, px(o.x, o.y) + r + 20, py(o.x, o.y) + 50);
    };
    z.props.forEach((o) => dot(o, o.r, '#7a5a3a'));
    z.rides?.forEach((o) => !o.loop && o.stops.forEach(([x, y]) => dot({ x, y }, o.r, '#f0b4c4')));
    z.blinks?.forEach((o) => o.at.kind === 'circle' && dot(o.at, o.at.r, '#f7d6de'));
    z.zips?.forEach((o) => [[o.x, o.y], [o.tx, o.ty]].forEach(([x, y]) => dot({ x: x!, y: y! }, 90, '#ff3030')));
    z.mobs.forEach((o) => dot(o, 34, '#e0402c'));
    z.chests.forEach((o) => dot(o, 60, '#ffd040'));
    z.curios?.forEach((o) => dot(o, 60, '#40d0ff'));
    z.puzzles?.forEach((p) => p.parts.forEach((o) => dot(o, 45, '#ff70e0')));
    z.springs?.forEach((o) => dot(o, 60, '#80ff60'));
    z.exits.forEach((o) => dot(o, 80, '#ffffff', o.to));
    z.switches.forEach((o) => dot(o, 70, '#c060ff', o.sets));
    z.lamps.forEach((o) => dot(o, 90, '#ffff90', o.name));
    z.arenas.forEach((o) => dot(o, 110, o.needs ? '#a02020' : '#ff2020', o.id));
  }
  document.body.append(canvas);
}
if (show === 'cards') grid(Object.entries(SCENES).flatMap(([id, s]) => s.cards.map((card, i) => ({ name: `${id} ${i}`, draw: (c: Ctx) => drawPlate(c, card) }))), 400, 225, 0, 0, 0.25);
document.title = 'ready';
