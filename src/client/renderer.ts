// Lets the drawing library work on pages that forbid code made from text, as hosted pages often do.
import 'pixi.js/unsafe-eval';
import { Application, Container, Graphics, Sprite, Text, Texture, TilingSprite, type WebGLRenderer } from 'pixi.js';
import { Miniatures } from './miniature/index.ts';
import { hasModel, type Plates } from './miniature/plates.ts';
import type { EnemyView } from '../net/protocol.ts';
import { PLAYER, WEAPONS, rankOf, specialTicks, swingOf } from '../sim/data.ts';
import { BOSSES } from '../sim/enemies/bosses/index.ts';
import { MOBS } from '../sim/enemies/mobs/index.ts';
import { TAU, clamp, lerp } from '../sim/math.ts';
import { fullBook, patchFlag, patchOf } from '../sim/patches.ts';
import type { BossKind, GameEvent, Hazard, MobKind, Player, Rite } from '../sim/types.ts';
import { arenaOf, captivesOf, isGuarded, npcsOf, struggleNeeded, threadRange, zoneOf } from '../sim/world.ts';
import { boundsOf } from '../sim/shape.ts';
import { confine, exitsOf, floorsOf, isFloored, openMask, type Zone } from '../sim/zone.ts';
import { isStanding } from '../sim/player.ts';
import { BODY, under, wings } from '../sim/stage.ts';
import { BOSS_FRAMES, LOOPS, bossBox, drawBoss, turnHue, type BossAnim } from './art/boss.ts';
import { rigOf } from './art/bodies.ts';
import { piston } from './art/brass.ts';
import { cel, dropCels, sweepCels, type Cel } from './art/cels.ts';
import { DEEP, drawDeep } from './art/ground.ts';
import { HERO_FRAMES, SLOT_COLORS, drawHero, heroBox, type HeroAnim } from './art/hero.ts';
import { MOB_FRAMES, drawMob, type MobAnim } from './art/mobs.ts';
import { FX_FRAMES, drawFx, drawProp, drawShot, type FxKind } from './art/props.ts';
import { lookOf } from './art/looks/index.ts';
import { SORTS, WIDTH } from './art/scenery.ts';
import { detail, exitArt, hasDepth, paintKey, propExtent } from './art/paint.ts';
import { Fence } from './fence.ts';
import { createFilm, createRim } from './film.ts';
import { Fixtures, type Easel } from './fixtures.ts';
import type { Guide } from './guide.ts';
import { FloorThread } from './trail.ts';
import { direct, exposure } from './stage.ts';
import { neighbourPose, principal, type Delivery } from './stage/plan.ts';
import { drawNeighbour } from './art/performance.ts';
import { Performers } from './art/acting.ts';
import { SQUASH, bearing, isFront, px, py, squash, toFloor } from './iso.ts';
import { FrontRow } from './front.ts';
import { markAt } from './lock.ts';
import { Lights, blend } from './light.ts';
import { intervenes, meet } from './meeting.ts';
import { cover, sources, type Source } from './shadow.ts';
import { Shadows } from './shadows.ts';
import { HOOK, ribbonPose } from './ribbon.ts';
import { outside } from './art/rim.ts';
import type { View } from './session.ts';
import { settings } from './settings.ts';
import { fightFrame } from './viewport.ts';
import { Tiles } from './tiles.ts';

interface Spot { x: number; y: number; radius: number; lift: number; power: number; colour: number }

const INK = 0x1d1410;
const CREAM = 0xfff3d2;
const PINK = 0xff7fb0;
const RED = 0xc23a2a;

/** On a stage, who stands in front of whom. */
const [FOE, FRIEND, SHOT] = [10, 20, 30];

const isBoss = (e: { kind: string }): e is { kind: BossKind } => e.kind in BOSSES;
const slotColor = (slot: number) => Number(`0x${SLOT_COLORS[slot]!.slice(1)}`);

/** Pick the drawing for a looping action: `hold` is ticks per drawing (5 = "on twos"). */
const loop = (t: number, hold: number, n: number) => Math.floor(Math.max(0, t) / hold) % n;
/** Pick the drawing for a one-shot spread over `ticks`. */
const once = (t: number, ticks: number, n: number) => clamp(Math.floor((t / ticks) * n), 0, n - 1);

/** Arts borrow poses: spins spin, flurries flicker between two thrusts, the rest are one good strike. */
function artPose(p: Player, s: ReturnType<typeof swingOf>): [HeroAnim, number] {
  const into = p.t - s.windup;
  const during = into >= 0 && into < s.active;
  if (s.half >= 3) return during || into >= 0 && into < s.active + 4 ? ['spin', loop(p.t, 3, 6)] : ['attack0', into < 0 ? once(p.t, s.windup, 2) : 5];
  if ((s.hits ?? 1) > 2 && during) return [Math.floor((into * s.hits!) / s.active) % 2 ? 'attack0' : 'attack2', 2 + loop(into, 2, 2)];
  const anim: HeroAnim = p.art === 'rise' ? 'rise' : p.art === 'turn' ? 'attack1' : p.state === 'heavy' ? 'attack0' : 'attack2';
  if (into < 0) return [anim, once(p.t, s.windup, 2)];
  return [anim, into < s.active + 6 ? 2 + once(into, s.active + 6, 2) : 4 + once(into - s.active - 6, Math.max(1, s.recover - 6), 2)];
}

function heroCel(p: Player, clock: number, back: boolean, release = 0, listening = false, models?: Plates): Cel {
  let anim: HeroAnim = 'idle';
  let i = 0;
  const n = (a: HeroAnim) => HERO_FRAMES[a];
  switch (p.state) {
    case 'free':
      if (p.air > 3) {
        anim = 'jump';
        i = p.sy < -420 ? 0 : p.sy < 160 ? 1 : 2 + loop(clock, 5, 2);
        break;
      }
      if (listening) {
        anim = 'listen';
        i = settings.calm ? 0 : loop(clock, 10, n('listen'));
        break;
      }
      anim = p.moving ? 'run' : 'idle';
      i = p.moving ? loop(clock, 4, n('run')) : loop(clock + p.id * 11, 6, n('idle'));
      break;
    case 'sprint': anim = 'run'; i = loop(clock, 2.5, n('run')); break;
    case 'cast':
      // Hold the throw for as long as the thread is pulling.
      anim = 'cast';
      i = p.t < PLAYER.cast.at ? once(p.t, PLAYER.cast.at, 2) : 2 + loop(p.t, 5, 3);
      break;
    case 'attack':
    case 'heavy': {
      const s = swingOf(p);
      if (p.art) {
        [anim, i] = artPose(p, s);
        break;
      }
      const type = WEAPONS[p.weapon].type;
      anim = type === 'sling' ? 'attack2' : p.state === 'heavy' ? 'heavy' : type === 'hook' && p.combo === 0 ? 'attack2' : (['attack0', 'attack1', type === 'needle' ? 'attack2' : 'attack0', 'attack2'] as const)[p.combo % 4]!;
      const wind = anim === 'heavy' ? 4 : 2;
      const hit = anim === 'heavy' ? 1 : 2;
      if (p.t < s.windup) i = once(p.t, s.windup, wind);
      // Hold the strike drawing a little into recovery: impact reads better than follow-through.
      else if (p.t < s.windup + s.active + 5) i = wind + once(p.t - s.windup, s.active + 5, hit);
      else i = wind + hit + once(p.t - s.windup - s.active - 5, Math.max(1, s.recover - 5), 2);
      break;
    }
    case 'dodge': anim = 'dodge'; i = once(p.t, PLAYER.dodge.ticks, n('dodge')); break;
    case 'fly': anim = 'jump'; i = once(p.t, PLAYER.fly, n('jump')); break;
    case 'fall': anim = 'dodge'; i = loop(p.t, 4, n('dodge')); break;
    case 'zip':
      anim = release ? 'jump' : 'hang';
      i = release ? 2 + Number(release > 0.5) : loop(p.t, 4, n('hang'));
      break;
    case 'parry': anim = 'parry'; i = once(p.t, PLAYER.parry.ticks, n('parry')); break;
    case 'heal': anim = 'heal'; i = once(p.t, PLAYER.heal.ticks, n('heal')); break;
    case 'item': anim = 'item'; i = once(p.t, PLAYER.item.ticks, n('item')); break;
    case 'special': anim = 'special'; i = p.art === 'grand' && p.t > PLAYER.special.at ? 3 + loop(p.t, 5, 3) : once(p.t, specialTicks(p) * (p.art === 'grand' ? 0.5 : 1), n('special')); break;
    case 'thread': anim = 'thread'; i = loop(clock, 5, n('thread')); break;
    case 'hurt': anim = 'hurt'; i = once(p.t, PLAYER.hurt.ticks, n('hurt')); break;
    case 'pinned': anim = 'pinned'; i = loop(clock, 4, n('pinned')); break;
    case 'down': anim = 'down'; i = loop(clock, 7, n('down')); break;
    case 'dead': anim = 'dead'; break;
  }
  if (models) return models.hero(p, anim, i, back);
  return cel(`hero:${p.hero}:${p.slot}:${p.weapon}:${back ? 'b' : 'f'}:${anim}:${i}`, heroBox(anim, i, p.weapon), 1.6, (c) =>
    drawHero(c, p.hero, p.slot, anim, i, back, p.weapon));
}

const speakingRoles = new Set<BossKind>(['baron', 'mangle', 'kettle', 'jack', 'mothking', 'stitcher']);
function bossCel(e: EnemyView & { kind: BossKind }, clock: number, voice?: Delivery, models?: Plates): Cel {
  let anim: BossAnim = 'stalk';
  let i = 0;
  const def = BOSSES[e.kind];
  const m = def.moves[e.move];
  switch (e.state) {
    case 'sleep': anim = 'sleep'; i = loop(clock, 9, 8); break;
    case 'wake': anim = 'wake'; i = once(e.t, def.wake * 0.9, 8); break;
    case 'windup': if (m) { anim = `${m.pose}_w`; i = once(e.t, m.windup * (e.phase > 1 ? 0.86 : 1), BOSS_FRAMES[anim]); } break;
    case 'active': if (m) { anim = `${m.pose}_a`; i = LOOPS.includes(anim) ? loop(e.t, 4, BOSS_FRAMES[anim]) : once(e.t, m.active, BOSS_FRAMES[anim]); } break;
    case 'recover':
      // Hang on the final attack drawing for a beat before sagging.
      if (m && e.t < 12 && !['clench', 'spin', 'cast'].includes(m.pose)) { anim = `${m.pose}_a`; i = m.pose === 'roll' ? 0 : BOSS_FRAMES[anim] - 1; }
      else { anim = 'recover'; i = loop(e.t, 8, 6); }
      break;
    case 'stagger': anim = 'stagger'; i = loop(e.t, 6, 8); break;
    case 'roar': anim = 'roar'; i = e.t < 20 ? 0 : 1 + loop(e.t, 4, 5); break;
    case 'dead': anim = 'dead'; break;
    default: i = loop(clock, 6, 8);
  }
  const pink = !!m?.tell?.pink && (e.state === 'windup' || e.state === 'active');
  // Keep the wind-up, weapon and parry colour untouched. Only the lips
  // follow the line delivered on entry or between phases.
  const shape = voice?.who === e.kind && speakingRoles.has(e.kind) && (anim === 'wake' || anim === 'stalk' || anim === 'roar')
    ? voice.acting.mouth : undefined;
  // After the lesson he is already awake and furious. Keep his hands up
  // through the first breath, until the normal combat pose takes over.
  const poised = e.kind === 'baron' && anim === 'wake' && i < 3;
  if (models && hasModel(e.kind)) return models.keeper(e.kind, anim, i, e.phase, pink, shape, poised
    ? { gesture: 'protest', face: 1, frame: 12 + i * 2, mouth: shape ?? 0, speaking: shape !== undefined } : undefined);
  return cel(`boss:${e.kind}:${e.phase}:${pink}:${anim}:${i}:${shape ?? ''}`, bossBox(e.kind, anim, i), 1.2, (c) => {
    drawBoss(c, e.kind, anim, i, e.phase, pink, poised
      ? { gesture: 'protest', face: 1, frame: 12 + i * 2, mouth: shape ?? 0, speaking: shape !== undefined } : undefined, shape);
    turnHue(c, e.kind);
  });
}

function mobCel(e: EnemyView & { kind: MobKind }, clock: number): Cel {
  const anim: MobAnim = e.state === 'roam' ? 'stalk' : e.state in MOB_FRAMES ? (e.state as MobAnim) : 'sleep';
  const i = anim === 'windup' ? once(e.t, MOBS[e.kind].windup, 3) : loop(clock + e.id * 7, e.state === 'roam' ? 9 : 5, MOB_FRAMES[anim]);
  return cel(`mob:${e.kind}:${anim}:${i}`, { l: -90, t: -170, r: 100, b: 24 }, 1.6, (c) => drawMob(c, e.kind, anim, i));
}

export interface Conversation { speaker: string; listener: number; height: number }

interface Actor {
  sprite: Sprite;
  flip: number;
  back: boolean;
  flash: number;
  /** 0..1, thinned because somebody is behind it. */
  hide: number;
  greeting?: boolean;
  stepAside?: { x: number; y: number };
  label?: Text;
}
interface Fx {
  kind: FxKind;
  x: number;
  y: number;
  t: number;
  hold: number;
  scale: number;
  sprite: Sprite;
}
interface Smear {
  x: number;
  y: number;
  a: number;
  range: number;
  half: number;
  big: boolean;
  t: number;
  color: number;
}

/** A thrown thread, for the few frames it is in the air. */
interface Line {
  who: number;
  x: number;
  y: number;
  caught: boolean;
  t: number;
}

export class Renderer implements Easel {
  readonly app = new Application();
  /** The whole stage set, from the dark below to the bars above. */
  private readonly set = new Container();
  private readonly field = new Container();
  private miniatures?: Miniatures;
  private readonly world = new Container();
  /** Two sheets of dark far below, each sliding slower than the floor. */
  private readonly deep = [0.3, 0.55].map((slide) => ({ slide, sheet: new TilingSprite({ texture: Texture.EMPTY }) }));
  private readonly ground = new Tiles();
  private readonly fixtures = new Fixtures(this);
  private readonly row = new FrontRow();
  readonly floor = new Graphics();
  private readonly thread = new FloorThread();
  private readonly listening = new Map<number, number>();
  private readonly pair: Sprite[] = [];
  private readonly fence = new Fence();
  private readonly things = new Container();
  private readonly rim = createRim();
  private readonly lights = new Lights();
  private readonly halo: Cel = { texture: this.lights.glow, anchor: { x: 0.5, y: 0.5 }, scale: 1 };
  readonly shadows = new Shadows(this.lights.glow);
  private emitters: Source[] = [];
  /** Moves with the world but is not dimmed by it: beams, hits, dials, names. */
  private readonly bright = new Container();
  private readonly beams = new Container();
  private readonly motes: { sprite: Sprite; x: number; y: number; far: number }[] = [];
  /** Big dark shapes between us and the stage. */
  private readonly near = new Container();
  private readonly bars = new Graphics();
  readonly air = new Graphics();
  private readonly sparks = new Container();
  private readonly performers = new Performers();
  private performing = false;
  private handoff = false;
  private readonly iris = new Graphics();
  private readonly film = createFilm();
  private readonly actors = new Map<string, Actor>();
  private readonly seen = new Set<string>();
  private readonly cam = { x: 0, y: 0, zoom: 1, ready: false };
  /** The camera is as far back as it goes, and somebody could still walk off the edge. */
  stretched = false;
  /** Where the players on this screen stand on the page. */
  private hides: [number, number][] = [];
  private fx: Fx[] = [];
  private smears: Smear[] = [];
  private lines: Line[] = [];
  private ghosts: { sprite: Sprite; t: number }[] = [];
  private lastGhost = 0;
  private shake = 0;
  clock = 0;
  /** 0..1, how much the picture belongs to the boss making an entrance. */
  private drama = 0;
  private zone = '';
  private partySize = 0;
  private showSeatsUntil = 0;
  /** The doors that were open when the beams were hung. */
  private open = -1;
  /** 0..1, how dark it is away from any lamp. */
  private dark = 0;
  /** 0 = shut, 1 = wide open. */
  private hole = 0;
  /** Whoever has just been cut loose, jumping for joy before they set off home. */
  private loose: { id: string; x: number; y: number; t: number }[] = [];

  async init(host: HTMLElement): Promise<void> {
    await this.app.init({
      resizeTo: window, background: '#17101a', preference: 'webgl', antialias: true,
      autoDensity: true, resolution: Math.min(matchMedia('(pointer: coarse)').matches ? 1.5 : 2, window.devicePixelRatio || 1), autoStart: false,
    });
    this.app.canvas.hidden = true;
    host.append(this.app.canvas);
    await Promise.all([document.fonts.load('44px Ranchers'), document.fonts.load('44px Limelight')]);
    this.things.sortableChildren = true;
    this.world.addChild(this.row.back, this.ground.container, this.fixtures.discs, this.fixtures.rafts, this.shadows.layer, this.floor, this.fence.far, this.things, this.fence.near, this.row.fore);
    this.bright.addChild(this.beams, this.air, this.sparks);
    for (let i = 0; i < 44; i++) {
      const sprite = new Sprite({ texture: this.lights.glow, anchor: 0.5, blendMode: 'add' });
      this.motes.push({ sprite, x: Math.random(), y: Math.random(), far: 0.7 + Math.random() * 0.7 });
    }
    this.field.addChild(...this.deep.map((d) => d.sheet), this.world, this.near, this.lights.shade, this.bright, ...this.motes.map((m) => m.sprite));
    this.set.addChild(this.field);
    const device = this.app.renderer as WebGLRenderer;
    if (typeof WebGL2RenderingContext !== 'undefined' && device.gl instanceof WebGL2RenderingContext) {
      this.miniatures = new Miniatures(device);
      this.set.addChild(this.miniatures.layer);
    }
    this.set.addChild(this.bars);
    this.app.stage.addChild(this.set, this.iris);
    this.app.stage.filters = [this.film.filter];
    this.app.stage.filterArea = this.app.screen;
  }

  /** Compile the projector and shadows, and upload the room's paint behind
   * the loading screen. The party and camera belong to the real game. */
  async prepareSets(progress:(fraction:number)=>void) {
    await this.miniatures?.prepare(progress);
  }

  prepare(view: View, player: number): void {
    this.draw(view, [player], false, 0);
    this.hide();
    this.clearActors();
    this.cam.ready = false;
    this.partySize = 0;
    this.showSeatsUntil = 0;
  }

  /** Where a floor point lands on the page, for mouse aiming. */
  toScreen(x: number, y: number): { x: number; y: number } {
    const { width, height } = this.app.screen;
    return { x: width / 2 + (px(x, y) - this.cam.x) * this.cam.zoom, y: height / 2 + (py(x, y) - this.cam.y) * this.cam.zoom };
  }

  spark(kind: FxKind, x: number, y: number, scale = 1, hold = 3): void {
    if (this.fx.length > 140) return;
    const sprite = new Sprite();
    this.sparks.addChild(sprite);
    this.fx.push({ kind, x, y, t: 0, hold, scale, sprite });
  }
  private burst(kind: FxKind, n: number, x: number, y: number, rx: number, ry: number, scale: number, hold = 4): void {
    for (let i = 0; i < n; i++) this.spark(kind, x + Math.cos((i / n) * TAU) * rx, y + Math.sin((i / n) * TAU) * ry, scale, hold);
  }
  private jolt(n: number, punch = 0): void {
    this.shake = Math.max(this.shake, n);
    this.film.uniforms.uPunch = Math.max(this.film.uniforms.uPunch, settings.calm ? 0 : punch);
  }

  react(e: GameEvent, view: View): void {
    const colorOf = (who: number) => slotColor(view.players.find((p) => p.id === who)?.slot ?? 0);
    // On a stage things happen at the middle of somebody, and all of this is measured from their feet.
    const feet = isFront() && !['slam', 'boom', 'land', 'hop', 'chest', 'lever'].includes(e.e) ? BODY : 0;
    const [x, y] = 'x' in e ? [px(e.x, e.y), py(e.x, e.y) + feet] : [0, 0];
    const flash = (key: string) => {
      const a = this.actors.get(key);
      if (a) a.flash = 6;
    };
    switch (e.e) {
      case 'swing': if (e.range) this.smears.push({ ...e, t: 0, color: colorOf(e.who) }); break;
      case 'hit': {
        const big = view.enemies.some((o) => o.id === e.id && isBoss(o));
        const spread = big ? 60 : 14;
        this.spark('pow', x + (Math.random() - 0.5) * spread, y - (big ? 90 : 30) + (Math.random() - 0.5) * spread, e.big ? 1.25 : 0.7);
        flash(`e${e.id}`);
        this.jolt(e.big ? 7 : 2.5);
        break;
      }
      case 'ouch':
        this.spark('pow', x, y - 60, 0.9);
        flash(`p${e.who}`);
        this.jolt(9, 0.6);
        break;
      case 'parry':
        this.spark('spark', x, y - 80, 1.5, 4);
        this.burst('star', 5, x, y - 80, 58, 44, 0.8);
        this.jolt(5);
        break;
      case 'slip':
        this.burst('star', 6, x, y - 70, 66, 50, 0.7, 4);
        this.spark('spark', x, y - 80, 1.2, 4);
        this.jolt(4, 0.35);
        break;
      case 'cast': this.lines.push({ who: e.who, x: e.x2, y: e.y2, caught: e.caught, t: 0 }); if (e.caught) this.spark('spark', px(e.x2, e.y2), py(e.x2, e.y2) - 40, 0.8); break;
      case 'launch': this.spark('puff', x, y - 4, 0.9); this.spark('star', x, y - 70, 0.8); this.jolt(4); break;
      case 'splat': this.spark('pow', x, y - 40, 1); this.jolt(5); break;
      case 'wound': this.burst('spark', 4, x, y - 90, 40, 30, 0.6); break;
      case 'grand': this.jolt(16, 1); this.burst('star', 12, x, y - 50, 120, 90, 1.2, 5); break;
      case 'hop': this.spark('puff', x, y - 4, 0.45); break;
      case 'land': this.spark('puff', x - 16, y - 4, 0.4); this.spark('puff', x + 16, y - 4, 0.4); break;
      case 'evade': this.spark('star', x, y - 90, 0.6); break;
      case 'dodge': this.spark('puff', x, y - 6, 0.55); break;
      case 'heal': case 'revived': case 'levelup': case 'freed':
        for (let i = 0; i < 7; i++) this.spark('star', x + Math.cos(i * 0.9) * 44, y - 20 - i * 17, 0.8, 5);
        break;
      case 'boing':
        this.fixtures.sprang(e.x, e.y);
        this.spark('pow', x, y - 10, 0.8);
        for (const side of [-1, 1]) this.spark('puff', x + side * 48, y - 10, 0.65);
        break;
      case 'lit': this.jolt(4); this.burst('spark', 6, x, y - 90, 50, 40, 0.8, 4); break;
      case 'honk': this.burst('puff', 3, x, y - 150, 20, 14, 0.6); break;
      case 'chime': this.spark('star', x, y - 70, 0.9, 4); break;
      case 'snag':
        this.burst('star', e.swift ? 16 : 10, x, y - 80, 132, 103, 1.2, 6);
        this.burst('spark', 6, x, y - 30, 64, 48, 0.8);
        break;
      case 'solved':
        this.jolt(12);
        this.burst('star', 12, x, y - 60, 100, 80, 1.2, 6);
        this.burst('puff', 6, x, y, 70, 30, 1);
        break;
      case 'poof': this.spark('puff', x, y - 30, 1.5, 4); break;
      case 'down': this.spark('puff', x, y - 20, 1); break;
      case 'slam':
        this.jolt(20, 1);
        this.burst('puff', 10, x, y, 135, isFront() ? 16 : 95, 1.1);
        break;
      case 'boom':
        this.jolt(8, 0.3);
        this.spark('pow', x, y - 20, 1.5, 4);
        this.burst('puff', 5, x, y, 60, 40, 0.8);
        break;
      case 'pop': this.spark('drop', x, y - 40, 1); break;
      case 'snap': case 'reveal': case 'chest':
        this.jolt(6);
        this.burst('star', 9, x, y - 40, 80, 60, 1.1, 5);
        break;
      case 'lever': this.jolt(10); this.burst('puff', 4, x, y, 40, 20, 0.7); break;
      case 'clank': this.spark('spark', x, y - 40, 0.6); this.jolt(3); break;
      case 'pinned': this.jolt(10, 0.6); this.burst('spark', 4, x, y - 30, 40, 30, 0.6); break;
      case 'bonk': case 'break': {
        // A regular losing its footing is not the event a boss doing so is.
        const small = e.e === 'break' && !view.enemies.some((o) => isBoss(o) && Math.hypot(o.x - e.x, o.y - e.y) < 60);
        this.jolt(small ? 5 : 14, small ? 0 : 0.8);
        this.spark('pow', x, y - (small ? 60 : 120), small ? 0.9 : 2.4, small ? 3 : 5);
        break;
      }
      case 'roar': this.jolt(24, 1); break;
      case 'pins': this.spark('puff', x, y - 110, 1.1); break;
      case 'snare': this.spark('spark', x, y - 40, 1); break;
      case 'pickup': case 'use': this.spark('star', x, y - 40, 1.2, 5); break;
      case 'victory': this.jolt(24, 1); break;
      case 'rescue':
        this.jolt(10, 0.6);
        this.burst('puff', 6, x, y - 60, 50, 60, 0.9, 5);
        this.burst('star', 12, x, y - 80, 110, 90, 1.2, 6);
        this.loose.push({ id: e.ally, x: e.x, y: e.y, t: 0 });
        break;
      case 'zone':
        // A boat trip ends in the zone it began in, but it is still a journey.
        this.cam.ready = false;
        this.hole = 0;
        break;
      default: break;
    }
  }

  private actor(key: string, c: Cel, x: number, y: number, lift = 0): Actor {
    let a = this.actors.get(key);
    if (!a) {
      a = { sprite: new Sprite(), flip: 1, back: false, flash: 0, hide: 0 };
      this.actors.set(key, a);
      this.things.addChild(a.sprite);
    }
    this.seen.add(key);
    a.sprite.texture = c.texture;
    a.sprite.anchor.set(c.anchor.x, c.anchor.y);
    a.sprite.scale.set(c.scale * a.flip, c.scale);
    a.sprite.position.set(px(x, y), py(x, y) - lift);
    a.sprite.zIndex = isFront() ? 0 : x + y;
    a.sprite.alpha = 1;
    a.sprite.rotation = 0;
    a.sprite.tint = 0xffffff;
    return a;
  }
  /** Is this on the screen, or near enough? */
  sees(o: { x: number; y: number }, m = 0): boolean {
    const { width, height } = this.app.screen;
    const { x, y, zoom } = this.cam;
    return Math.abs(px(o.x, o.y) - x) < width / zoom / 2 + 180 + m && Math.abs(py(o.x, o.y) - y) < height / zoom / 2 + 300 + m;
  }
  prop(key: string, kind: string, i: number, x: number, y: number, shadow = 60): Actor {
    return this.stand(key, kind, i, x, y, shadow, 1);
  }
  /** Scenery, at whatever size it comes in. */
  private scenery(key: string, kind: string, i: number, o: { x: number; y: number; r: number }): void {
    // Drawn afresh at each of a few sizes, so that big things have big outlines and not blurred ones.
    const k = o.r / (WIDTH[kind] ?? 62);
    const foot = kind === 'pin' || kind === 'nail' ? 12 : kind === 'bigpeg' ? 32 : WIDTH[kind] ?? 62;
    const scale = k < 1.35 ? 1 : Math.round(k * 4) / 4;
    this.stand(key, kind, i, o.x, o.y, foot * scale, scale);
  }
  private stand(key: string, kind: string, i: number, x: number, y: number, shadow: number, k: number): Actor {
    const c = cel(`prop:${paintKey(kind, i)}:${k}`, { l: -110, t: -210, r: 130, b: 60 }, 1.5 * (k > 1 ? k * 0.85 : 1), (g) => drawProp(g, kind, i));
    const a = this.actor(key, c, x, y);
    a.sprite.scale.set(c.scale * a.flip * k, c.scale * k);
    const luminous = kind === 'lamp' || kind === 'candle' || kind === 'prize' ||
      (i > 0 && (kind.startsWith('gate_') || ['wick', 'exit', 'return', 'trunk', 'frontdoor', 'theatre'].includes(kind)));
    this.shadows.add(a.sprite, x, y, shadow, !luminous);
    // Step behind something tall and it thins, so nobody is ever lost.
    const [sx, sy] = [px(x, y), py(x, y)];
    const art = propExtent(kind, i);
    let obscured = 0;
    for (const [hx, hy] of this.hides) obscured = Math.max(obscured, cover(art.width * k, art.top * k, hx - sx, sy - hy));
    this.clearView(a, art.width * k, art.top * k, obscured * .58);
    if (kind === 'lamp' || kind === 'candle' || (kind === 'wick' && i)) {
      // Keep the flame in the depth sort. Walking in front occludes it, walking
      // behind it fades it with its holder. A small shimmer survives the daylight.
      const lamp = kind === 'lamp';
      const shimmer = settings.calm ? 0 : Math.sin(this.clock * 0.23 + x) + 0.45 * Math.sin(this.clock * 0.41 + y);
      const glow = this.actor('halo:' + key, this.halo, x, y, (lamp ? 64 : 101) * k + 3 * shimmer).sprite;
      glow.setSize((lamp ? 162 : 106) * k, (lamp ? 154 : 132) * k + 7 * shimmer);
      glow.tint = lamp ? 0xff9e32 : 0xff8a1e;
      glow.blendMode = 'add';
      glow.zIndex = a.sprite.zIndex + 0.1;
      glow.alpha = (0.25 + 0.09 * this.dark + shimmer * 0.04) * Math.max(0, 1 - a.hide * 1.46);
    }
    return a;
  }

  /** A close camera can pass behind a lamp, a roof, or another neighbour.
   * Withdraw the foreground with its glow, contact and cast shadow. */
  private clearView(a: Actor, width: number, top: number, obscured = 0): void {
    const hide = intervenes(this.pair, a.sprite, width, top) ? 1 : obscured;
    a.hide = settings.calm ? hide : lerp(a.hide, hide, .16);
    a.sprite.alpha = 1 - a.hide;
  }

  ring(x: number, y: number, r: number): Graphics {
    return this.floor.ellipse(px(x, y), py(x, y), r, r * squash());
  }
  /** On a stage the shadow belongs to the nearest board underfoot. */
  private below(view: View, x: number, feet: number, r: number): void {
    const l = under(zoneOf(view).stage!, x, feet, view.now);
    if (l) this.shadows.below(l, x, feet, r);
  }

  private slice(x: number, y: number, a: number, range: number, half: number, color: number, alpha: number, rim: number): void {
    const pts: number[] = half < 3 ? [px(x, y), py(x, y)] : [];
    for (let i = 0; i <= 20; i++) {
      const q = a - half + (i / 20) * half * 2;
      const [ex, ey] = [x + Math.cos(q) * range, y + Math.sin(q) * range];
      pts.push(px(ex, ey), py(ex, ey));
    }
    this.floor.poly(pts).fill({ color, alpha }).stroke({ color: INK, alpha: rim, width: 5, join: 'round' });
  }

  /** From the front row: the boards stay where they are, and the seat slides along. */
  private frameStage(view: View, mine: number[], dt: number): void {
    const z = zoneOf(view);
    const own = view.players.filter((p) => mine.includes(p.id) && p.state !== 'dead');
    const focus = own.length ? own : view.players.filter((p) => p.state !== 'dead');
    const { width, height } = this.app.screen;
    const a = view.fight === 'active' ? arenaOf(view) : null;
    const boss = a && view.enemies.find((e) => e.kind === view.arena);
    if (focus.length) {
      const xs = focus.map((p) => p.x);
      const [x0, x1] = [Math.min(...xs), Math.max(...xs)];
      const enter = boss && !settings.calm && (boss.state === 'wake' || boss.state === 'roar') ? 1 : 0;
      this.drama = lerp(this.drama, enter, 1 - Math.exp(-dt * (enter ? 5 : 2.6)));
      const full = height / 850;
      const want = Math.min(full, width / Math.max(980, x1 - x0 + 560));
      const zoom = clamp(want, Math.min(full, width / 1700), full) * (1 + this.drama * 0.1);
      this.stretched = focus.length > 1 && x1 - x0 + 200 > width / zoom;
      const [w, h] = [width / zoom, height / zoom];
      // Never past the end of the ring, or of what there is to see.
      const [l, r] = a ? [a.x - a.r - 70, a.x + a.r + 70] : wings(z, view.open);
      let tx = (x0 + x1) / 2;
      if (boss) tx = lerp(tx, boss.x, 0.3 + this.drama * 0.4);
      else if (focus.length === 1 && !settings.calm) tx += focus[0]!.moving ? Math.sign(focus[0]!.dx) * 60 : 0;
      tx = r - l > w ? clamp(tx, l + w / 2, r - w / 2) : (l + r) / 2;
      // Under the boards is where the health bars go. On an upright phone there is sky to spare.
      const ty = Math.max(180 - h / 2, -300);
      const k = this.cam.ready ? 1 - Math.exp(-dt * 5) : 1;
      this.cam.x = lerp(this.cam.x, tx, k);
      this.cam.y = lerp(this.cam.y, ty, k);
      this.cam.zoom = lerp(this.cam.zoom, zoom, this.cam.ready ? 1 - Math.exp(-dt * 2.5) : 1);
      this.cam.ready = true;
    }
    this.point(dt);
    this.row.draw(view.now, this.clock, { x: this.cam.x, y: this.cam.y, w: width / this.cam.zoom, h: height / this.cam.zoom }, a);
  }

  /** A quiet two-shot leaves the bottom of the screen for the reply.
   * Shared controls keep the usual camera on the whole party. */
  private frameVisit(visit: Conversation, dt: number): boolean {
    const p = this.actors.get('p' + visit.listener)?.sprite;
    const npc = this.actors.get('npc' + visit.speaker)?.sprite;
    if (!p || !npc || visit.height < 90) return false;
    const { width, height } = this.app.screen;
    const zoom = Math.min(width / 410, (visit.height - 24) / (240 + Math.abs(npc.y - p.y)), height / 490);
    const k = settings.calm ? 1 : 1 - Math.exp(-dt * 5);
    const x = (p.x + npc.x) / 2;
    const y = (p.y + npc.y) / 2 - 78 + (height - visit.height) / (2 * zoom);
    this.cam.x = lerp(this.cam.x, x, k);
    this.cam.y = lerp(this.cam.y, y, k);
    this.cam.zoom = lerp(this.cam.zoom, zoom, k);
    this.point(dt);
    return true;
  }

  private frameCamera(view: View, mine: number[], dt: number, eyes: Map<number, number>): void {
    const own = view.players.filter((p) => mine.includes(p.id) && p.state !== 'dead');
    const focus = own.length ? own : view.players.filter((p) => p.state !== 'dead');
    const { width, height } = this.app.screen;
    if (focus.length) {
      const boss = view.fight === 'active' ? view.enemies.find((e) => e.kind === view.arena) : undefined;
      const phone = boss && document.body.classList.contains('touch') && fightFrame(width, height, view.players.length, settings.thumbSize);
      const at = focus.map((p) => ({ x: px(p.x, p.y), y: py(p.x, p.y) }));
      const big = boss && { x: px(boss.x, boss.y), y: py(boss.x, boss.y) };
      const pts = big ? [...at, big] : at;
      const [x0, x1] = [Math.min(...pts.map((p) => p.x)), Math.max(...pts.map((p) => p.x))];
      let y0 = Math.min(...at.map(p => p.y)) - (phone ? 146 : 0);
      if (boss && big) {
        const kind = boss.kind as BossKind;
        const move = BOSSES[kind].moves[boss.move];
        // Lead a jump during the tell. Follow the actual descent back to the landing mark.
        const rising = boss.state === 'windup' || (boss.state === 'active' && move && boss.t < move.active / 2);
        const lift = phone ? Math.max(0, boss.z, rising ? (move?.rise ?? 0) * 0.76 : 0) : 0;
        y0 = Math.min(y0, big.y - lift - 250 * rigOf(kind).size);
      }
      const y1 = Math.max(...pts.map(p => p.y)) + (boss && !phone ? 190 : 0);
      // Bosses and phases get their close-up; the bars come in with it.
      const enter = boss && !settings.calm && (boss.state === 'wake' || boss.state === 'roar') ? 1 : 0;
      this.drama = lerp(this.drama, enter, 1 - Math.exp(-dt * (enter ? 5 : 2.6)));
      // A phone on its side comes a little closer; one held upright steps back so there is room to see.
      const near = Math.max(Math.min(height / 830, width / 760), width / 1900) * (height < 520 ? 1.2 : 1) * (view.zone === 'quilt' ? 0.8 : boss || !zoneOf(view).keeper ? 1 : 0.88);
      const vertical = phone ? phone.height / (y1 - y0 + 52) : (height * (1 - this.drama * 0.17)) / (y1 - y0 + (boss ? 100 : 340));
      const fit = Math.min(width / (x1 - x0 + 520), vertical);
      this.stretched = focus.length > 1 && fit < near * 0.56;
      const zoom = clamp(fit, near * 0.55, near * (1 + this.drama * 0.16));
      const mean = (of: (p: { x: number; y: number }) => number) => at.reduce((s, p) => s + of(p), 0) / at.length;
      // Look a little way ahead of whoever is walking.
      const lead = boss || settings.calm ? 0 : 70 / focus.length;
      const [lx, ly] = focus.reduce(([x, y], p) => (p.moving ? [x + px(p.dx, p.dy) * lead, y + py(p.dx, p.dy) * lead] : [x, y]), [0, 0]);
      // Eyes on somebody bring the picture a little their way.
      const [ex, ey] = boss ? [0, 0] : focus.reduce(([x, y], p) => {
        const e = view.enemies.find((o) => o.id === eyes.get(p.id));
        return e ? [x + (clamp(px(e.x - p.x, e.y - p.y), -620, 620) * 0.26) / focus.length, y + (clamp(py(e.x - p.x, e.y - p.y), -460, 460) * 0.26) / focus.length] : [x, y];
      }, [0, 0]);
      const tx = lerp(focus.length > 1 ? (x0 + x1) / 2 : lerp(mean((p) => p.x), big?.x ?? 0, big ? 0.42 : 0), big?.x ?? 0, big ? this.drama * 0.45 : 0) + lx + ex;
      // The health bar moves from the foot of the screen to the top on phones.
      const ty = (boss ? (y0 + y1) / 2 - (phone ? phone.offset / zoom : 0)
        : (focus.length > 1 ? (y0 + y1) / 2 : mean((p) => p.y)) - 55) + ly + ey;
      const k = this.cam.ready ? 1 - Math.exp(-dt * 5) : 1;
      this.cam.x = lerp(this.cam.x, tx, k);
      this.cam.y = lerp(this.cam.y, ty, k);
      this.cam.zoom = lerp(this.cam.zoom, zoom, this.cam.ready ? 1 - Math.exp(-dt * 2.5) : 1);
      this.cam.ready = true;
    }
    this.point(dt);
  }

  /** Put the picture where the camera is, and shake it. */
  private point(dt: number): void {
    const { width, height } = this.app.screen;
    this.shake *= Math.exp(-dt * 9);
    const jolt = () => (Math.random() - 0.5) * this.shake * 1.4 * settings.shake;
    this.world.scale.set(this.cam.zoom);
    this.world.position.set(width / 2 - this.cam.x * this.cam.zoom + jolt(), height / 2 - this.cam.y * this.cam.zoom + jolt());
    this.bright.scale.copyFrom(this.world.scale);
    this.bright.position.copyFrom(this.world.position);
  }

  /** Permanent dressing is shared by gameplay and scenes in this room. */
  private dressPlace(view: View): void {
    const z = zoneOf(view);
    const has = (f: string) => view.flags.includes(f);
    const tick = this.clock;
    z.props.forEach((o, i) => {
      if (!this.sees(o, o.r * 2)) return;
      // Which of its sorts this one is goes by where it stands.
      const sort = Math.abs(Math.round(o.x * 0.727 + o.y * 0.419)) % (SORTS[o.kind] ?? 1);
      this.scenery(`prop${i}`, o.kind, o.kind === 'candle' ? loop(tick, 6, 4) : o.of && has(`ally:${o.of}`) ? 1 : sort, o);
    });
    z.lamps.forEach((l) => this.sees(l) && this.prop(`lamp${l.id}`, has(`lamp:${l.id}`) ? 'lamp' : 'unlit', has(`lamp:${l.id}`) ? loop(tick, 8, 8) : 0, l.x, l.y, 46));
  }

  private friend(key: string, who: string, x: number, y: number, greeting: boolean, voice?: Delivery, captive = 0): Actor {
    const speech = voice?.who === who ? voice.acting : undefined;
    if (!principal(who)) {
      const { hand, mouth, lean, stretch } = neighbourPose(speech, greeting, settings.calm);
      const frame = cel(`prop:friend:${who}:${hand}:${mouth}`, { l: -103, t: -181, r: 103, b: 8 }, 2, c => {
        if (!drawNeighbour(c, who, hand, mouth)) drawProp(c, 'friend:' + who, hand);
      });
      const a = this.actor(key, frame, x, y);
      a.sprite.rotation = a.flip * lean;
      a.sprite.scale.y *= stretch;
      this.shadows.add(a.sprite, x, y, 52, true);
      return a;
    }
    const time = this.clock + (who === 'iron' ? 35 : 0);
    const acting = speech ?? {
      face: captive && !greeting ? (who === 'penny' ? 5 : 2) : 0,
      mouth: 0, frame: captive ? loop(time, 11, 8) * 3 : loop(this.clock, 5, 24),
      gesture: greeting ? 'wave' as const : 'rest' as const,
    };
    const c = this.miniatures?.models.friend(who, acting, captive) ??
      this.performers.drawing({ key, x, y, role: { kind: 'friend', who, captive, acting } });
    const a = this.actor(key, c, x, y);
    this.shadows.add(a.sprite, x, y, 46, true, c.soles);
    return a;
  }

  private prisoners(view: View, voice?: Delivery): void {
    for (const c of captivesOf(view)) {
      if (!this.sees(c, 115)) continue;
      const key = `captive${c.id}`;
      if (!principal(c.id)) {
        this.prop(key, 'cocoon', loop(this.clock, 6, 8), c.x, c.y, 46);
        continue;
      }
      // Keep the two prisoners in the same red thread at ringside.
      // Once the Baron falls, each calls for help as the party draws near.
      const wave = view.flags.includes(`boss:${c.guard}`) && view.players.some(p => Math.hypot(p.x - c.x, p.y - c.y) < 370);
      const a = this.friend(key, c.id, c.x, c.y, wave, voice, 4);
      let obscured = 0;
      for (const [hx, hy] of this.hides) obscured = Math.max(obscured, cover(149, 172, hx - a.sprite.x, a.sprite.y - hy));
      this.clearView(a, 149, 172, obscured * .56);
    }
  }

  private drawPlace(view: View, dt: number, visit?: Conversation, voice?: Delivery): void {
    const z = zoneOf(view);
    const has = (f: string) => view.flags.includes(f);
    const tick = this.clock;
    if (visit && view.fight !== 'active') {
      const host = this.actors.get('npc' + visit.speaker);
      const guest = this.actors.get('p' + visit.listener);
      if (host && guest) this.pair.push(host.sprite, guest.sprite);
    }
    this.dressPlace(view);
    this.fixtures.draw(z, view);
    exitsOf(z, view.flags).forEach((e) => {
      if (!this.sees(e)) return;
      const open = !e.needs || e.needs.every(has);
      const key = `exit${z.exits.indexOf(e)}`;
      const gate = this.prop(key, exitArt(e), open ? 1 + loop(tick, 7, 6) : 0, e.x, e.y, 78).sprite;
      // The patch stays sewn onto the arch even when the next telling locks the way.
      const patch = e.to === 'box' && fullBook(view.flags) ? 'shears' : has(patchFlag(e.to)) && patchOf(e.to)?.id;
      if (patch && e.art !== 'boat') {
        const badge = cel(`prop:patch:${patch}`, { l: -31, t: -31, r: 31, b: 31 }, 2, c => detail(c, 'patch_' + patch, -30, -30, 60, 60));
        const seal = this.actor(key + ':seal', badge, e.x, e.y, 175).sprite;
        seal.zIndex = gate.zIndex + 0.05;
        seal.alpha = gate.alpha;
      }
    });
    z.chests.forEach((c, i) => {
      // Not hung in the air where a bridge is going to be.
      if (!this.sees(c) || !isFloored(z, c.x, c.y, view.flags)) return;
      const shut = c.needs?.some((f) => !has(f)) || isGuarded(view.enemies, c);
      this.prop(`chest${i}`, 'chest', has(`chest:${c.id}`) ? 1 : shut ? 2 : 0, c.x, c.y, 54);
    });
    z.switches.forEach((s, i) => {
      if (!this.sees(s)) return;
      if (s.kind === 'lever') this.prop(`lever${i}`, 'lever', has(s.sets) ? 1 : 0, s.x, s.y, 40);
      else if (s.kind === 'wick') this.prop(`wick${i}`, 'wick', has(s.sets) ? 1 + loop(tick + i * 5, 6, 4) : 0, s.x, s.y, 40);
      else if (!has(s.sets)) this.prop(`crack${i}`, s.faint ? 'slack' : 'crack', 0, s.x + 15, s.y + 15, 0);
    });
    this.prisoners(view, voice);
    for (const f of this.loose) {
      f.t += dt;
      const hop = Math.abs(Math.sin(f.t * 7)) * (f.t < 4 ? 34 : 0);
      const turns = settings.calm ? 0 : Math.max(0, 4 - Math.floor(f.t * 22));
      const a = this.friend(`loose${f.id}`, f.id, f.x, f.y, true, voice, turns);
      a.sprite.position.y -= hop;
      if (f.t > 9) this.spark('puff', px(f.x, f.y), py(f.x, f.y) - 40, 1.6, 4);
    }
    this.loose = this.loose.filter((f) => f.t <= 9);
    this.listening.clear();
    npcsOf(view).forEach((n) => {
      const guest = visit?.speaker === n.id ? view.players.find(p => p.id === visit.listener) : undefined;
      const near = guest ?? view.players.reduce((q, p) => (Math.hypot(p.x - n.x, p.y - n.y) < Math.hypot(q.x - n.x, q.y - n.y) ? p : q), view.players[0]!);
      const key = `npc${n.id}`;
      const prev = this.actors.get(key);
      const range = near ? Math.hypot(near.x - n.x, near.y - n.y) : Infinity;
      const greeting = range < (prev?.greeting ? 360 : 260);
      const side = near ? px(near.x - n.x, near.y - n.y) : 0;
      const towards = Math.abs(side) > 16 ? Math.sign(side) : prev?.flip ?? 1;
      const space = principal(n.id) ? 177 : 149;
      const step = guest && range < 164 ? meet(z, view.open, n, guest, towards, space) : undefined;
      const face = step?.face ?? towards;
      if (near && range < 112 && near.state === 'free' && (!near.moving || guest)
          && (!visit || guest || visit.listener !== near.id)) this.listening.set(near.id, -face);
      const k = settings.calm ? 1 : 1 - Math.exp(-dt * 14);
      const x = lerp(prev?.stepAside?.x ?? 0, step?.x ?? 0, k);
      const y = lerp(prev?.stepAside?.y ?? 0, step?.y ?? 0, k);
      const a = this.friend(key, n.id, n.x + x, n.y + y, greeting, voice);
      if (!guest) {
        // Keep a third face (or a pair of boots) out of the two-shot.
        const beside = this.pair.some(s => Math.abs(a.sprite.x - s.x) < 164 && Math.abs(a.sprite.y - s.y) < 223);
        this.clearView(a, 150, 155, beside ? 1 : 0);
      } else a.hide = 0;
      if (greeting && !a.greeting && !settings.calm) this.spark('star', a.sprite.x + 25, a.sprite.y - 148, .48);
      a.greeting = greeting;
      a.stepAside = { x, y };
      if (a.flip !== face) a.sprite.rotation *= -1;
      a.flip = face;
      a.sprite.scale.x = Math.abs(a.sprite.scale.x) * face;
    });
  }

  /** A pop of red above the hats, with a contracting ring to time the dodge by. */
  private alarm(x: number, y: number, beat: number): void {
    const a = this.air;
    y -= Math.sin(beat * Math.PI) * 8;
    const r = 15 + (1 - beat) * 13;
    a.circle(x, y, r).stroke({ width: 5, color: INK, alpha: 0.8 });
    a.circle(x, y, r).stroke({ width: 2, color: 0xffda78 });
    a.poly([x, y + 23, x - 10, y + 8, x + 10, y + 8]).fill(RED).stroke({ width: 4, color: INK, join: 'round' });
    a.circle(x, y, 15).fill(beat > 0.82 ? 0xff5729 : RED).stroke({ width: 3, color: INK });
    a.roundRect(x - 3, y - 11, 6, 13, 3).fill(CREAM);
    a.circle(x, y + 7, 3).fill(CREAM);
  }

  /** A spinning enemy can turn on impact. Mark only the path to its first bounce,
   * then keep the dangerous rim visible until the spin has run down. */
  private ricochet(e: EnemyView, view: View, beat: number): void {
    const g = this.floor;
    const [x, y] = [px(e.x, e.y), py(e.x, e.y)];
    const [u, v] = [px(e.dx, e.dy), py(e.dx, e.dy)];
    if (e.state === 'windup') {
      const room = zoneOf(view);
      let reach = 0;
      for (let d = 28; d <= 420; d += 28) {
        const tx = e.x + d * e.dx, ty = e.y + d * e.dy;
        const [cx, cy] = confine(room, tx, ty, e.radius, view.open, null);
        if (Math.hypot(tx - cx, ty - cy) > 1) break;
        reach = d;
      }
      if (reach > 0) {
        g.moveTo(x, y).lineTo(x + u * reach, y + v * reach).stroke({ color: RED, width: 2 * e.radius, cap: 'round', alpha: 0.16 + beat * 0.2 });
        const angle = Math.atan2(v, u);
        for (let d = 74; d < reach; d += 70) {
          const ax = x + u * d, ay = y + v * d;
          const fin = (a: number) => [ax - 16 * Math.cos(a), ay - 16 * Math.sin(a)] as const;
          g.moveTo(...fin(angle - 0.7)).lineTo(ax, ay).lineTo(...fin(angle + 0.7))
            .stroke({ color: d < reach * beat ? CREAM : RED, width: 5, join: 'round', cap: 'round', alpha: 0.9 });
        }
      }
    }
    this.ring(e.x, e.y, e.radius + 5).stroke({ color: 0xff4d28, width: 7, alpha: 0.93 });
    if (e.state === 'active') {
      const s = 2 * (e.t % 11);
      for (const sign of [-1, 1]) {
        const ax = x + sign * v * e.radius / SQUASH, ay = y - sign * u * e.radius * SQUASH;
        g.moveTo(ax - u * s, ay - v * s).lineTo(ax - u * (s + 58), ay - v * (s + 58))
          .stroke({ color: CREAM, width: 4, alpha: 0.75, cap: 'round' });
      }
    }
  }

  private drawEnemy(e: EnemyView, view: View, voice?: Delivery): void {
    const boss = isBoss(e);
    if (!this.sees(e, 200)) return;
    const front = isFront();
    const [ex, ey] = [px(e.x, e.y), py(e.x, e.y) + (front ? e.radius : 0)];
    if (e.z < 0) {
      // Travelling under the cloth: only a bulge gives it away.
      const r = boss ? 92 : 38;
      const w = Math.sin(this.clock * 0.5) * 4;
      this.floor.ellipse(ex, ey - 8, r + w, (r + w) * 0.6).fill({ color: 0x2a1018, alpha: 0.5 }).stroke({ color: INK, width: 5, alpha: 0.8 });
      this.floor.ellipse(ex - r * 0.2, ey - 16, r * 0.6, r * 0.3).fill({ color: CREAM, alpha: 0.25 });
      if (boss && e.state === 'active') this.ring(e.tx, e.ty, 140).fill({ color: RED, alpha: 0.22 }).stroke({ color: INK, width: 5, alpha: 0.7 });
      return;
    }
    const c = boss ? bossCel(e as EnemyView & { kind: BossKind }, this.clock, voice, this.miniatures?.models) : mobCel(e as EnemyView & { kind: MobKind }, this.clock);
    const a = this.actor(`e${e.id}`, c, e.x, e.y, e.z);
    if (front) {
      a.sprite.position.y = ey;
      a.sprite.zIndex = FOE;
      this.below(view, e.x, ey, e.radius * 1.1);
    }
    // Turning mid-swing would mirror the weapon, so only flip between attacks.
    const side = px(e.dx, e.dy);
    if (Math.abs(side) > 0.12 && e.state !== 'active' && e.state !== 'recover') a.flip = Math.sign(side);
    const punch = a.flash > 0 ? 1.05 : boss && e.state === 'dead' ? 1 + .013 * Math.sin(this.clock * .048) : 1;
    a.sprite.scale.set(c.scale * a.flip * punch, c.scale / punch);
    if (a.flash > 0) a.sprite.tint = 0xffb59a;
    if (e.bound > 0) a.sprite.tint = 0xd9e6ff;
    this.shadows.add(a.sprite, e.x, e.y, boss ? 100 * rigOf(e.kind as BossKind).size : 32, true, c.soles);
    if (!boss) {
      // A pack's regular may behave like one of ours.
      const { acts, windup, active } = MOBS[e.kind as MobKind];
      if (!front && e.state === 'windup' && (acts === 'lint' || acts === 'peg' || acts === 'soldier' || acts === 'waddle' || acts === 'cog')) {
        this.alarm(ex, ey - Math.max(154, e.radius * 4 + 44), clamp(e.t / Math.max(1, windup), 0, 1));
      }
      if (!front && acts === 'cog' && (e.state === 'windup' || e.state === 'active')) this.ricochet(e, view, clamp(e.t / windup, 0, 1));
      if (!front && e.state === 'windup' && acts === 'moth') for (const turn of [-0.22, 0, 0.22]) {
        const angle = Math.atan2(e.dy, e.dx) + turn;
        const dx = Math.cos(angle) * 330, dy = Math.sin(angle) * 330;
        this.floor.moveTo(ex, ey).lineTo(ex + px(dx, dy), ey + py(dx, dy))
          .stroke({ width: 6, color: turn ? RED : PINK, alpha: 0.4 + 0.4 * e.t / windup, cap: 'round' });
      }
      if (!front && e.state === 'windup' && (acts === 'lint' || acts === 'peg')) {
        // Follow the fixed direction of the committed lunge. The inner line closes as it launches.
        const beat = clamp(e.t / Math.max(1, windup), 0, 1);
        const reach = acts === 'lint' ? 520 * active / 60 : 92 + 420 * active / 60;
        const face = Math.atan2(e.dy, e.dx);
        this.slice(e.x, e.y, face, reach, acts === 'lint' ? 0.24 : 0.9, RED, 0.16 + beat * 0.24, 0.6);
        const [x, y] = [px(e.dx, e.dy) * reach, py(e.dx, e.dy) * reach];
        this.floor.moveTo(ex, ey).lineTo(ex + x * beat, ey + y * beat).stroke({ width: 4, color: CREAM, alpha: 0.94, cap: 'round' });
      }
      if (e.state === 'windup' && acts === 'soldier') this.slice(e.x, e.y, Math.atan2(e.dy, e.dx), 420, 0.03, RED, 0.25, 0.2);
      if (e.state === 'windup' && acts === 'waddle') this.slice(e.x, e.y, Math.atan2(e.dy, e.dx), 330, 0.07, RED, 0.25, 0.2);
      if (e.state === 'active' && acts === 'twinkle') this.ring(e.tx, e.ty, 58).fill({ color: RED, alpha: 0.2 }).stroke({ color: INK, width: 4, alpha: 0.6 });
      if (e.state === 'windup' && acts === 'popper') this.ring(e.x, e.y, 105).fill({ color: RED, alpha: 0.2 }).stroke({ color: INK, width: 4, alpha: 0.6 });
      if (e.hp < e.maxHp && e.hp > 0) {
        this.air.roundRect(ex - 30, ey - 118, 60, 9, 4).fill(INK);
        this.air.roundRect(ex - 28, ey - 116, 56 * (e.hp / e.maxHp), 5, 2).fill(0xd8432f);
      }
      return;
    }
    const m = BOSSES[e.kind as BossKind].moves[e.move];
    if (!m) return;
    const face = Math.atan2(e.dy, e.dx);
    if (e.state === 'windup' && m.tell) {
      const k = clamp(e.t / m.windup, 0, 1);
      this.slice(e.x, e.y, face, m.tell.range, m.tell.half, m.tell.pink ? PINK : RED, 0.1 + k * 0.26, 0.25 + k * 0.5);
    }
    if (e.state === 'active' && m.tell) {
      if (m.pose === 'spit') {
        // A hose: keep the cone lit for as long as it burns.
        this.slice(e.x, e.y, face, m.tell.range, m.tell.half, 0xfbf3e0, 0.75, 0.5);
        if (loop(this.clock, 3, 2)) {
          const d = m.tell.range * Math.random();
          this.spark('puff', ex + px(Math.cos(face), Math.sin(face)) * d, ey + py(Math.cos(face), Math.sin(face)) * d - 20, 1.1);
        }
      } else if (m.pose !== 'roll' && m.pose !== 'grab' && e.t < 10) this.slice(e.x, e.y, face, m.tell.range, m.tell.half, CREAM, 0.7 - e.t * 0.06, 0.8);
    }
    if (front && m.pose === 'leap' && e.state === 'active') {
      // Where it is coming down.
      const l = under(zoneOf(view).stage!, e.tx, e.ty - 20, view.now);
      if (l) this.floor.ellipse(e.tx, l.y + 2, 150, 20).fill({ color: RED, alpha: 0.5 }).stroke({ color: INK, width: 5, alpha: 0.7 });
    }
    if (e.state === 'active' && m.pose === 'spin') this.ring(e.x, e.y, e.radius + 42).stroke({ color: CREAM, width: 10, alpha: 0.5 });
    if (e.state === 'active' && m.pose === 'leap' && e.z > 0) this.ring(e.tx, e.ty, 165).fill({ color: RED, alpha: 0.2 }).stroke({ color: INK, width: 5, alpha: 0.7 });
  }

  private drawPlayer(p: Player, mine: boolean, online: boolean, view: View): void {
    const old = this.actors.get(`p${p.id}`);
    const front = isFront();
    // On a stage somebody is where the middle of them is; everything drawn here goes by their feet.
    const [x, y] = [px(p.x, p.y), py(p.x, p.y) + (front ? BODY : 0)];
    const face = this.listening.get(p.id);
    const back = !face && !front && py(p.dx, p.dy) / SQUASH < (old?.back ? -0.4 : -0.6);
    const drop = p.state === 'fall' ? clamp(p.t / PLAYER.fall.ticks, 0, 1) : 0;
    const zip = p.state === 'zip' ? ribbonPose(p, zoneOf(view).zips ?? []) : undefined;
    const flight = p.state === 'fly' ? clamp(p.t / PLAYER.fly, 0, 1) : 0;
    const lift = zip?.lift ?? 840 * flight * (1 - flight) - drop * drop * 260;
    const feet = zip ?? p;
    const frame = heroCel(p, this.clock, back, zip?.exit, !!face, this.miniatures?.models);
    const a = this.actor(`p${p.id}`, frame, feet.x, feet.y, lift - (front ? BODY : 0));
    if (a.label) a.label.visible = false;
    if (zip && !zip.exit) {
      const cx = a.sprite.x, cy = a.sprite.y - HOOK;
      const angle = p.t * 0.35;
      this.air.circle(cx, cy, 11).fill(0xd98229).stroke({ color: INK, width: 3 });
      this.air.circle(cx, cy, 6).fill(0x663125).stroke({ color: 0xffdd73, width: 2 });
      this.air.circle(cx + Math.cos(angle) * 7, cy + Math.sin(angle) * 7, 2.8).fill(CREAM);
    }
    if (front) a.sprite.zIndex = FRIEND + (mine ? 1 : 0);
    a.back = back;
    if (drop) {
      a.sprite.scale.set(a.sprite.scale.x * (1 - drop * 0.8), a.sprite.scale.y * (1 - drop * 0.8));
      a.sprite.alpha = 1 - drop * 0.7;
      return;
    }
    if (face) a.flip = face;
    else if (Math.abs(px(p.dx, p.dy)) > 0.15) a.flip = Math.sign(px(p.dx, p.dy));
    else if (front) a.flip = p.tx < 0 ? -1 : 1;
    const color = slotColor(p.slot);
    this.drawFlair(p, a, color);
    if (a.flash > 0) a.sprite.tint = 0xff8f7a;
    else if (p.iframes > 0 && p.state !== 'dodge' && Math.floor(this.clock / 4) % 2) a.sprite.alpha = 0.45;
    else if (p.starch > 0) a.sprite.tint = 0xeaf2ff;
    if (p.state === 'dead') a.sprite.alpha = 0.5;
    a.sprite.scale.x = Math.abs(a.sprite.scale.x) * a.flip;
    this.shadows.add(a.sprite, feet.x, feet.y, 30, true, frame.soles);
    if (!front && p.state !== 'dead') this.behindKeeper(p, a.sprite, frame, view);
    const crossing = p.state === 'zip' || p.state === 'fly';
    if (front) {
      this.below(view, p.x, y, 34);
      if (!p.air) this.floor.ellipse(x, y + 2, 36, 7).stroke({ color, width: 4, alpha: mine ? 0.95 : 0.5 });
    } else if (crossing) {
      this.ring(p.tx, p.ty, 36).stroke({ color, width: 5, alpha: 0.95 });
      this.ring(p.tx, p.ty, 42 + Math.sin(this.clock * 0.2) * 5).stroke({ color: CREAM, width: 2, alpha: 0.84 });
    } else if (!face || view.players.length > 1) this.ring(p.x, p.y, 34).stroke({ color, width: 4, alpha: mine ? 0.95 : 0.5 });
    if (p.sugar > 0 && loop(this.clock, 9, 5) === 0 && p.moving) this.spark('star', x, y - 10, 0.4);
    // A bead on the ring for aiming. Leave the floor clear for the fixed gold stitches.
    if (mine && !face && !crossing && isStanding(p) && p.state !== 'pinned'
        && (front || view.fight === 'active' || WEAPONS[p.weapon].type === 'sling')) {
      const radius = front ? 80 : 36;
      const ax = px(p.x + p.dx * radius, p.y + p.dy * radius);
      const ay = py(p.x + p.dx * radius, p.y + p.dy * radius);
      (front ? this.air : this.floor).circle(ax, ay, front ? 5.5 : 4.5).fill(CREAM).stroke({ color: INK, width: 2 });
    }
    const dial = (k: number, fill: number) => {
      const top = y - 130;
      this.air.circle(x, top, 25).fill({ color: CREAM, alpha: 0.95 }).stroke({ color: INK, width: 4 });
      this.air.moveTo(x, top).arc(x, top, 20, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(k, 0.001, 1)).lineTo(x, top).fill(fill);
    };
    if (p.state === 'down') {
      const k = p.revive / PLAYER.revive.ticks;
      dial(k || p.bleed / PLAYER.bleed, k > 0 ? 0x4f8a45 : RED);
    }
    if (p.state === 'pinned') {
      dial(p.struggle / struggleNeeded(view.players.filter(isStanding).length), 0x4f8a45);
      for (const [x0, y0, x1, y1] of [[-42, -52, 42, 6], [42, -52, -42, 6], [-46, -22, 46, -26]] as const) {
        this.air.moveTo(x + x0, y + y0).lineTo(x + x1, y + y1).stroke({ color: INK, width: 8, cap: 'round' });
        this.air.moveTo(x + x0, y + y0).lineTo(x + x1, y + y1).stroke({ color: CREAM, width: 3.5, cap: 'round' });
      }
    }
    const named = online || !mine;
    const seat = view.players.length > 1 && this.clock < this.showSeatsUntil;
    if (named || seat) {
      if (!a.label) {
        a.label = new Text({ text: '', style: { fontFamily: 'Ranchers', fontSize: 22, fill: '#fff3d2', stroke: { color: '#1d1410', width: 6 } } });
        a.label.anchor.set(0.5, 1);
        this.sparks.addChild(a.label);
      }
      a.label.visible = true;
      a.label.alpha = named ? 1 : clamp((this.showSeatsUntil - this.clock) / 26, 0, 1);
      a.label.text = named ? p.name : `P${p.slot + 1}`;
      // Give even the darkest thread colour a bright centre against velvet.
      a.label.tint = named ? 0xffffff : 0x808080 + ((color & 0xfefefe) >>> 1);
      a.label.position.set(a.sprite.x, a.sprite.y - (p.hero === 'zip' ? 177 : 160));
    }
  }

  /** Where a keeper crosses a hero, show just that hero through the cloth.
   * Leave the keeper's face, weapon, shadow and floor opaque everywhere else. */
  private behindKeeper(p: Player, hero: Sprite, frame: Cel, view: View): void {
    let front = hero.zIndex;
    let amount = 0;
    for (const e of view.enemies) {
      if (!isBoss(e) || e.z < 0 || e.x + e.y <= hero.zIndex) continue;
      const size = rigOf(e.kind).size;
      const x = Math.abs(px(e.x, e.y) - hero.x);
      const y = py(e.x, e.y) - e.z - hero.y;
      const over = clamp((170 * size + 20 - x) / 48, 0, 1)
        * clamp((300 * size - y) / 63, 0, 1) * clamp((y + 135) / 59, 0, 1);
      if (!over) continue;
      amount = Math.max(amount, over);
      front = Math.max(front, e.x + e.y);
    }
    if (!amount) return;
    const top = this.actor(`behind${p.id}`, frame, p.x, p.y).sprite;
    if (!top.filters?.length) top.filters = [this.rim];
    top.zIndex = front + .1;
    top.position.copyFrom(hero.position);
    top.scale.copyFrom(hero.scale);
    top.rotation = hero.rotation;
    top.tint = hero.tint;
    top.alpha = .69 * hero.alpha * amount;
  }

  /** Speed ghosts, a heavy winding up, the glint that says answer now, and how hot the band is. */
  private drawFlair(p: Player, a: Actor, color: number): void {
    const [x, y] = [px(p.x, p.y), py(p.x, p.y)];
    const fast = p.state === 'sprint' || (p.state === 'cast' && p.hook) || p.art === 'dash' || p.art === 'reply' || (p.state === 'special' && p.hero === 'zip');
    if (fast && !settings.calm && this.clock - this.lastGhost > 4 && this.ghosts.length < 24) {
      this.lastGhost = this.clock;
      const sprite = new Sprite(a.sprite.texture);
      sprite.anchor.copyFrom(a.sprite.anchor);
      sprite.scale.set(a.sprite.scale.x, a.sprite.scale.y);
      sprite.position.copyFrom(a.sprite.position);
      sprite.zIndex = a.sprite.zIndex - 1;
      sprite.tint = color;
      this.things.addChild(sprite);
      this.ghosts.push({ sprite, t: 0 });
    }
    if (p.charge > 0 && p.state === 'heavy' && p.t < swingOf(p).windup) {
      const k = p.charge / PLAYER.charge.ticks;
      this.ring(p.x, p.y, 34 + (1 - k) * 60).stroke({ color: k >= 1 ? 0xffffff : 0xf2c230, width: 4 + k * 5, alpha: 0.5 + k * 0.5 });
      a.sprite.x += Math.sin(this.clock * 2.4) * 2.5 * k;
    }
    if (p.counter > 0) {
      const k = p.counter / PLAYER.window.counter;
      this.ring(p.x, p.y, 38 + k * 26).stroke({ color: PINK, width: 6, alpha: 0.9 });
    }
    const rank = rankOf(p.verve);
    if (rank > 1) {
      // Notes of thread circling the feet, one for each rank.
      for (let i = 0; i < rank; i++) {
        const q = this.clock * 0.07 + (i / rank) * TAU;
        this.floor.circle(x + Math.cos(q) * 46, y + Math.sin(q) * 46 * squash() + (isFront() ? 8 : 0), 5).fill(rank > 3 ? PINK : 0xf2c230).stroke({ color: INK, width: 3 });
      }
    }
  }

  private drawCasts(view: View, dt: number): void {
    this.lines = this.lines.filter((l) => {
      l.t += dt * 60;
      const p = view.players.find((o) => o.id === l.who);
      const life = l.caught ? 22 : 14;
      if (!p || l.t > life) return false;
      const k = Math.min(1, l.t / 4);
      const [x0, y0] = [px(p.x, p.y), py(p.x, p.y) - 56];
      const [x1, y1] = [lerp(x0, px(l.x, l.y), k), lerp(y0, py(l.x, l.y) - 40, k)];
      const sag = l.caught ? Math.sin(this.clock * 1.9) * 5 : l.t * 3;
      const alpha = clamp((life - l.t) / 6, 0, 1);
      for (const [width, c] of [[9, INK], [4.5, slotColor(p.slot)]] as const) this.air.moveTo(x0, y0).quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + sag, x1, y1).stroke({ color: c, width, alpha, cap: 'round' });
      this.air.circle(x1, y1, 8).fill({ color: CREAM, alpha }).stroke({ color: INK, width: 4, alpha });
      return true;
    });
    this.ghosts = this.ghosts.filter((g) => {
      g.t += dt * 60;
      g.sprite.alpha = 0.45 * (1 - g.t / 14);
      if (g.t < 14) return true;
      g.sprite.destroy();
      return false;
    });
  }

  private drawThreads(view: View): void {
    if (isFront() || view.players.length < 2) return;
    const standing = view.players.filter(p => isStanding(p) && p.state !== 'fall' && p.state !== 'zip' && p.state !== 'fly');
    for (let i = 0; i < standing.length; i++) {
      for (let j = i + 1; j < standing.length; j++) {
        const a = standing[i]!;
        const b = standing[j]!;
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        const range = threadRange(a, b);
        if (d > range) continue;
        const tight = a.state === 'thread' && b.state === 'thread';
        const ready = a.state === 'thread' || b.state === 'thread';
        // Loose thread runs behind the party, between neighbours. Keep every
        // reachable partner visible as soon as somebody raises their end.
        if (!ready && standing.some(p => p !== a && p !== b && Math.hypot(p.x - a.x, p.y - a.y) < d && Math.hypot(p.x - b.x, p.y - b.y) < d)) continue;
        const layer = ready ? this.air : this.floor;
        const h = ready ? 48 : 35;
        const [ax, ay, bx, by] = [px(a.x, a.y), py(a.x, a.y) - h, px(b.x, b.y), py(b.x, b.y) - h];
        // Slack thread droops; pull it and it sings.
        const sag = tight ? Math.sin(this.clock * 1.9) * 5 : (h - 4) * (1 - d / range) + 6;
        const mid = [(ax + bx) / 2, (ay + by) / 2 + sag * (tight ? 1 : 2)] as const;
        layer.moveTo(ax, ay).quadraticCurveTo(mid[0], mid[1], bx, by).stroke({ color: INK, width: tight ? 10 : 4.5, alpha: tight ? 1 : 0.5 });
        layer.moveTo(ax, ay).quadraticCurveTo(mid[0], mid[1], bx, by).stroke({ color: tight ? 0xffffff : ready ? PINK : CREAM, width: tight ? 5 : 2, alpha: tight ? 1 : ready ? 0.9 : 0.58 });
      }
    }
  }

  private drawHazard(h: Hazard): void {
    const [x, y, x2, y2] = [px(h.x, h.y), py(h.x, h.y), px(h.x2, h.y2), py(h.x2, h.y2)];
    const line = h.x !== h.x2 || h.y !== h.y2;
    const band = (w: number, color: number, alpha: number) =>
      this.floor.moveTo(x, y).lineTo(x2, y2).stroke({ color, width: w, alpha, cap: 'round' });
    if (h.delay > 0) {
      const k = 1 - h.delay / Math.max(1, h.warn);
      if (line) {
        band(h.r * 2 * 0.86, RED, 0.12 + k * 0.24);
        // Dashes race along the seam as it is about to be sewn.
        const l = Math.hypot(h.x2 - h.x, h.y2 - h.y);
        for (let d = 0; d < l; d += 70) {
          const [a, b] = [d / l, Math.min(1, (d + 38) / l)];
          if (d / l > k * 1.15) break;
          this.floor.moveTo(lerp(x, x2, a), lerp(y, y2, a)).lineTo(lerp(x, x2, b), lerp(y, y2, b)).stroke({ color: CREAM, width: 9, cap: 'round' });
        }
        return;
      }
      this.ring(h.x, h.y, h.r).fill({ color: h.kind === 'puddle' ? 0x4f8fa8 : RED, alpha: 0.12 + k * 0.2 }).stroke({ color: INK, width: 5, alpha: 0.4 + k * 0.4 });
      this.ring(h.x, h.y, h.r * k).stroke({ color: CREAM, width: 5, alpha: 0.9 });
      // Hangs there, trembling, and comes down all at once at the end.
      if (h.trap === 'press' || h.trap === 'icicle') {
        // A dangerous landing among the moving floor arrows and collectible buttons.
        this.ring(h.x, h.y, h.r).stroke({ color: 0xe42f15, width: 9 });
        this.ring(h.x, h.y, h.r + 6).stroke({ color: INK, width: 3 });
        const r = h.r + 36 * (1 - k);
        for (let i = 0; i < 4; i++) {
          const a = Math.PI * (0.25 + 0.5 * i);
          const dx = Math.cos(a), dy = Math.sin(a);
          const tip = r - 24, back = r + 17;
          this.floor.poly([x + dx * tip, y + dy * tip * SQUASH,
            x + dx * back + dy * 22, y + (dy * back - dx * 22) * SQUASH,
            x + dx * back - dy * 22, y + (dy * back + dx * 22) * SQUASH])
            .fill(k > 0.76 ? 0xfffecc : 0xffa72b).stroke({ color: INK, width: 4, join: 'round' });
        }
        const shake = k > 0.4 && !settings.calm ? Math.sin(this.clock * 1.4) * 3 : 0;
        this.drawDrop(h, 420 * (1 - clamp((k - 0.8) / 0.2, 0, 1) ** 2), clamp(k * 3, 0, 1), shake);
      }
      return;
    }
    const fade = clamp(h.life / 30, 0, 1);
    if (h.trap === 'press' || h.trap === 'icicle') this.drawDrop(h, 0, 1, 0);
    switch (h.kind) {
      case 'seam':
        band(h.r * 2, INK, 0.9);
        band(h.r * 1.6, CREAM, 0.95);
        break;
      case 'blast': this.ring(h.x, h.y, h.r).fill({ color: CREAM, alpha: 0.85 }).stroke({ color: INK, width: 7 }); break;
      case 'puddle':
        this.ring(h.x, h.y, h.r).fill({ color: 0x4f9ab8, alpha: 0.6 * fade }).stroke({ color: INK, width: 5, alpha: 0.7 * fade });
        this.ring(h.x - h.r * 0.2, h.y - h.r * 0.2, h.r * (0.3 + (this.clock % 50) / 110)).stroke({ color: 0xffffff, width: 4, alpha: 0.5 * fade });
        break;
      case 'steam':
        this.ring(h.x, h.y, h.r).fill({ color: 0xf4f0ea, alpha: 0.55 * fade }).stroke({ color: INK, width: 5, alpha: 0.6 * fade });
        for (let k = 0; k < 4; k++) {
          const i = loop(this.clock + k * 5 + h.id * 3, 5, 3);
          const q = (k / 4) * TAU + h.id;
          const rise = (this.clock * 1.6 + k * 19) % 70;
          const c = cel(`fx:puff:${i}`, { l: -80, t: -80, r: 80, b: 80 }, 1.5, (g) => drawFx(g, 'puff', i));
          this.actor(`h${h.id}.${k}`, c, h.x + Math.cos(q) * h.r * 0.5, h.y + Math.sin(q) * h.r * 0.5, rise).sprite.alpha = fade * (1 - rise / 90);
        }
        break;
      case 'mend':
        this.ring(h.x, h.y, h.r).fill({ color: 0x7fc48a, alpha: 0.4 * fade }).stroke({ color: CREAM, width: 7, alpha: fade });
        for (let i = -1; i < 2; i++) this.floor.moveTo(x + i * 60 - 16, y).lineTo(x + i * 60 + 16, y).moveTo(x + i * 60, y - 13).lineTo(x + i * 60, y + 13).stroke({ color: CREAM, width: 7, alpha: fade });
        break;
      default: {
        this.ring(h.x, h.y, h.r).fill({ color: 0x3a1a14, alpha: 0.55 * fade }).stroke({ color: 0xe8602c, width: 5, alpha: 0.7 * fade });
        const n = h.r > 70 ? 4 : 3;
        for (let k = 0; k < n; k++) {
          const i = loop(this.clock + k * 7 + h.id * 3, 5, 3);
          const q = (k / n) * TAU + h.id;
          const c = cel(`fx:flame:${i}`, { l: -80, t: -80, r: 80, b: 80 }, 1.5, (g) => drawFx(g, 'flame', i));
          this.actor(`h${h.id}.${k}`, c, h.x + Math.cos(q) * h.r * 0.45, h.y + Math.sin(q) * h.r * 0.45).sprite.alpha = fade;
        }
      }
    }
  }

  /** Something heavy on its way down, `up` from the floor. */
  private drawDrop(h: Hazard, up: number, alpha: number, tremble: number): void {
    const press = h.trap === 'press';
    const near = press ? h.r * 0.35 : 0;
    const { sprite } = this.prop(`trap${h.id}`, press ? 'stamp' : 'icicle', 0, h.x + near, h.y + near, 0);
    // The warning ring marks the impact, the mass itself approaches the floor.
    this.shadows.add(sprite, h.x, h.y, press ? h.r * 0.86 : h.r * 0.48);
    if (press) {
      // Only the head is at ground level. Keep the high connecting rod
      // behind anyone moving past so it cannot block a second player's view.
      const shaft = cel('prop:piston', { l: -38, t: -890, r: 38, b: 0 }, 1, piston);
      const rod = this.actor(`rod${h.id}`, shaft, h.x + near, h.y + near, up + 177).sprite;
      rod.zIndex = sprite.zIndex - 325;
      rod.alpha = alpha;
      rod.position.x += tremble;
      sprite.scale.x *= h.r / 100;
    }
    sprite.position.x += tremble;
    sprite.position.y -= up;
    sprite.alpha = alpha;
  }

  private drawRite(r: Rite, view: View): void {
    const k = clamp(r.t / r.life, 0, 1);
    const beat = 1 + Math.sin(this.clock * 0.3) * 0.04;
    if (r.kind === 'soak') {
      const c = r.pts[0]!;
      const inside = view.players.filter((p) => isStanding(p) && Math.hypot(p.x - c.x, p.y - c.y) < r.r).length;
      const good = inside > 1 || view.players.length === 1;
      this.ring(c.x, c.y, r.r).fill({ color: good ? 0x4f9a4a : 0xe8602c, alpha: 0.3 }).stroke({ color: INK, width: 9 }).stroke({ color: CREAM, width: 4 });
      this.ring(c.x, c.y, r.r * (1 - k)).stroke({ color: CREAM, width: 6 });
      for (let i = 0; i < 4; i++) {
        // Arrows pointing in: come here.
        const q = (i / 4) * TAU + 0.78;
        const d = r.r + 46 - ((this.clock * 0.8) % 22);
        const at = (f: number, s: number) => {
          const [fx, fy] = [c.x + Math.cos(q) * f - Math.sin(q) * s, c.y + Math.sin(q) * f + Math.cos(q) * s];
          return [px(fx, fy), py(fx, fy)] as const;
        };
        this.floor.poly([...at(d - 26, 0), ...at(d, 22), ...at(d, -22)]).fill(CREAM).stroke({ color: INK, width: 4 });
      }
      return;
    }
    if (r.kind === 'pads') {
      r.pts.forEach((c, i) => {
        const on = r.who.includes(i);
        this.ring(c.x, c.y, r.r * beat).fill({ color: on ? 0x4f9a4a : 0xf2c230, alpha: 0.55 }).stroke({ color: INK, width: 9 });
        this.ring(c.x, c.y, r.r * 0.7).stroke({ color: CREAM, width: 5 });
        const [x, y] = [px(c.x, c.y), py(c.x, c.y) - 120];
        this.air.circle(x, y, 27).fill(CREAM).stroke({ color: INK, width: 5 });
        this.air.moveTo(x, y).arc(x, y, 21, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - k)).lineTo(x, y).fill(k > 0.7 ? RED : 0xf2a52c);
        this.air.poly([x - 13, y + 34, x + 13, y + 34, x, y + 52]).fill(CREAM).stroke({ color: INK, width: 4 });
      });
      return;
    }
    const a = view.players.find((p) => p.id === r.who[0]);
    const b = view.players.find((p) => p.id === r.who[1]) ?? r.pts[0];
    if (!a || !b) return;
    const d = Math.hypot(a.x - b.x, a.y - b.y) / r.r;
    const [ax, ay, bx, by] = [px(a.x, a.y), py(a.x, a.y) - 44, px(b.x, b.y), py(b.x, b.y) - (r.who.length > 1 ? 44 : 4)];
    const sag = 60 * (1 - d) + Math.sin(this.clock * 1.4) * 4;
    for (const [width, color] of [[17, INK], [10, d > 0.75 ? 0xffffff : 0xd8432f]] as const) {
      this.air.moveTo(ax, ay).quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 + sag, bx, by).stroke({ color, width: width * (1.25 - d * 0.5), cap: 'round' });
    }
    if (r.pts[0]) this.ring(r.pts[0].x, r.pts[0].y, 16).fill(0xd8432f).stroke({ color: INK, width: 5 });
    this.air.circle((ax + bx) / 2, (ay + by) / 2 + sag - 36, 22).fill(CREAM).stroke({ color: INK, width: 4 });
    this.air.moveTo((ax + bx) / 2, (ay + by) / 2 + sag - 36).arc((ax + bx) / 2, (ay + by) / 2 + sag - 36, 17, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - k)).lineTo((ax + bx) / 2, (ay + by) / 2 + sag - 36).fill(RED);
  }

  private drawSmears(dt: number): void {
    this.smears = this.smears.filter((s) => {
      s.t += dt * 60;
      const life = s.big ? 13 : 9;
      if (s.t > life) return false;
      const k = s.t / life;
      const outer: number[] = [];
      const inner: number[] = [];
      // Drawn wider than the true arc: a thin crescent reads as speed, a stubby one as a wedge.
      const half = Math.min(s.half + 0.35, Math.PI * 0.98);
      const from = s.a - half + half * 2 * Math.max(0, k * 1.5 - 0.5);
      const to = s.a - half + half * 2 * Math.min(1, k * 2 + 0.6);
      for (let i = 0; i <= 14; i++) {
        const u = i / 14;
        const q = lerp(from, to, u);
        const thick = Math.sin(u * Math.PI) * s.range * 0.24 * (1 - k * 0.7);
        const at = (d: number): [number, number] => {
          const [x, y] = [s.x + Math.cos(q) * d, s.y + Math.sin(q) * d];
          return [px(x, y), py(x, y) - (isFront() ? 0 : 34)];
        };
        outer.push(...at(s.range * 1.06));
        inner.unshift(...at(s.range - thick));
      }
      this.air.poly([...outer, ...inner]).fill({ color: 0xfffaf0, alpha: 0.95 }).stroke({ color: s.big ? s.color : INK, width: s.big ? 7 : 4, join: 'round' });
      return true;
    });
  }

  private drawWind(view: View): void {
    const f = Math.hypot(view.wind.x, view.wind.y);
    const a = arenaOf(view);
    if (f < 5) return;
    // Outdoors there is no ring to fill, so blow across whatever is on screen.
    if (!a || isFront()) {
      const { width, height } = this.app.screen;
      const [w, h] = [width / this.cam.zoom, height / this.cam.zoom];
      const [ux, uy] = [px(view.wind.x, view.wind.y) / f, py(view.wind.x, view.wind.y) / f];
      const n = Math.round(clamp(f / 5, 4, 20));
      for (let i = 0; i < n; i++) {
        const wrap = (v: number, q: number) => ((v % q) + q) % q;
        const x = this.cam.x - w / 2 + wrap(i * 331 + this.clock * ux * f * 0.09 - this.cam.x, w);
        const y = this.cam.y - h / 2 + wrap(i * 197 + this.clock * uy * f * 0.07 - this.cam.y, h);
        this.air.moveTo(x, y).lineTo(x + ux * f * 0.7, y + uy * f * 0.7).stroke({ color: CREAM, width: 5, alpha: clamp(f / 220, 0.15, 0.5), cap: 'round' });
      }
      return;
    }
    const [ux, uy] = [view.wind.x / f, view.wind.y / f];
    for (let i = 0; i < 22; i++) {
      const along = (((this.clock * 11 + i * 211) % (a.r * 2.2)) - a.r * 1.1);
      const side = (((i * 137) % 100) / 100 - 0.5) * a.r * 1.8;
      const [fx, fy] = [a.x + ux * along - uy * side, a.y + uy * along + ux * side];
      const [x, y] = [px(fx, fy), py(fx, fy) - 60];
      this.air.moveTo(x, y).lineTo(x + px(ux, uy) * 90, y + py(ux, uy) * 90).stroke({ color: CREAM, width: 5, alpha: 0.55, cap: 'round' });
    }
  }

  private clearBackdrop(): void {
    // WebGL 1 needs a separate tiling shader for non-power-of-two paintings.
    // Release its references before retiring the previous room's canvases.
    for (const { sheet } of this.deep) {
      sheet.unload();
      sheet.texture = Texture.EMPTY;
    }
    dropCels('deep:');
  }

  /** Somewhere new: forget the old place entirely. */
  private arrive(view: View): void {
    const z = zoneOf(view);
    if (view.zone !== this.zone) {
      this.loose = [];
      this.clearActors();
      this.ground.clear();
      this.clearBackdrop();
      dropCels('near:', 'boss:', 'mob:', 'prop:');
      this.fixtures.hang(z);
      this.row.hang(z);
      this.zone = view.zone;
      this.open = -1;
      this.dark = 0;
      this.cam.ready = false;
      this.hole = 0;
    }
    const front = !!z.stage;
    this.beams.visible = this.near.visible = this.ground.container.visible = !front;
    for (const { sheet } of this.deep) sheet.visible = !front;
    if (front) this.open = view.open;
    else if (view.open !== this.open) this.dress(z, this.open = view.open);
  }
  private paintGround(view: View): void {
    const { width, height } = this.app.screen;
    const { x, y, zoom } = this.cam;
    const [w, h] = [width / zoom / 2 + 30, height / zoom / 2 + 30];
    this.ground.update(zoneOf(view), view.open, { l: x - w, r: x + w, t: y - h, b: y + h });
  }

  /** Set out what stays put for as long as we are in a place: the dark below, beams, and shapes up close. */
  private dress(z: Zone, open: number): void {
    const look = lookOf(z);
    this.shadows.dress(floorsOf(z, open));
    // A proper floor down there is worth more paint than a haze.
    const far = hasDepth(z.theme) ? 0.4 : look.under ? 0.6 : 0.25;
    this.deep.forEach(({ sheet }, i) => {
      sheet.texture = cel(`deep:${z.id}:${i}`, { l: 0, t: 0, r: DEEP, b: DEEP }, i ? 1 : far, (c) => drawDeep(c, z, i > 0)).texture;
      sheet.tileScale.set(DEEP / sheet.texture.width);
      sheet.alpha = i && hasDepth(z.theme) ? 0.32 : 1;
    });
    for (const c of [...this.beams.removeChildren(), ...this.near.removeChildren()]) c.destroy();
    const { glow } = look.mood;
    for (const f of floorsOf(z, open)) {
      const [l, t, right, b] = boundsOf(f);
      // Nothing shines on a path, or down the hole in the middle of a ring.
      if (f.kind === 'lane' || f.kind === 'ring') continue;
      const [x, y, r] = [(l + right) / 2, (t + b) / 2, Math.min(right - l, b - t) / 2];
      if (r < 180) continue;
      const size = 520 + r * 0.7;
      this.beams.addChild(new Sprite({ texture: this.lights.beam, anchor: { x: 0.5, y: 0.96 }, position: { x: px(x, y) - r * 0.35, y: py(x, y) + r * 0.2 }, width: size * 0.8, height: size, skew: { x: 0.42, y: 0 }, tint: glow, blendMode: 'add' }));
      // Out past the near edge, and only where there is nothing to hide.
      const kind = look.afloat ? undefined : z.props[this.near.children.length % Math.max(1, z.props.length)]?.kind;
      const [nx, ny] = [x + r * 0.9 + 330, y + r * 0.9 + 330];
      const clear = [0, 90, 180, 270, 360, 450].every((d) => z.floor.every((o) => outside(o, nx - d, ny - d) > 130));
      if (!kind || !clear || z.isles) continue;
      const c = cel(`near:${kind}`, { l: -110, t: -210, r: 130, b: 60 }, 0.45, (g) => drawProp(g, kind, 0));
      this.near.addChild(new Sprite({ texture: c.texture, anchor: c.anchor, scale: c.scale * 2, tint: 0x150c16, label: `${px(nx, ny)},${py(nx, ny)}` }));
    }
  }

  /** Everything that depends on where the camera is and how the room is lit. */
  private light(view: View, dt: number, spots?: Spot[]): void {
    const { width, height } = this.app.screen;
    const { x, y, zoom } = this.cam;
    const z = zoneOf(view);
    const { motes, ...mood } = lookOf(z).mood;
    const set = z.stage && this.row.at(x);
    const [ambient, glow] = set ? [set.light, set.glow] : [mood.ambient, mood.glow];
    const has = (f: string) => view.flags.includes(f);
    for (const { slide, sheet } of this.deep) {
      sheet.setSize(width, height);
      if (sheet === this.deep[0]!.sheet && hasDepth(z.theme)) {
        // Frame one painting and drift over it, without repeating the landmarks
        // at the edges. Extra travel along the shorter side gives us parallax.
        const side = Math.max(width, height) * 1.24;
        sheet.tileScale.set(side / sheet.texture.width);
        sheet.tilePosition.set(
          (width - side) * (0.5 + 0.48 * Math.tanh(x / 4500)),
          (height - side) * (0.5 + 0.48 * Math.tanh(y / 4500)),
        );
      } else sheet.tilePosition.set(width / 2 - x * slide * zoom, height / 2 - y * slide * zoom);
    }
    for (const s of this.near.children) {
      const [nx, ny] = s.label.split(',').map(Number) as [number, number];
      const slide = 1.22;
      s.position.set(width / 2 + (nx - x) * slide * zoom, height / 2 + (ny - y) * slide * zoom);
      s.scale.set((2 / 0.45) * zoom);
      const over = this.hides.some(([hx, hy]) => Math.abs((hx - x) * zoom + width / 2 - s.x) < 330 * zoom && (hy - y) * zoom + height / 2 > s.y - 640 * zoom);
      s.alpha = lerp(s.alpha, over ? 0.12 : 0.8, 1 - Math.exp(-dt * 6));
    }
    // The boss has lit his own arena.
    this.dark = spots ? 0 : lerp(this.dark, view.fight === 'active' ? 0 : (z.dark ?? 0), 1 - Math.exp(-dt * 2.5));
    const { dark } = this;
    this.beams.children.forEach((b, i) => {
      b.visible = dark < 0.9 && Math.abs(b.x - x) < width / zoom / 2 + 900 && Math.abs(b.y - y) < height / zoom / 2 + 1500;
      b.alpha = (settings.calm ? 0.13 : 0.13 + Math.sin(this.clock / 90 + i * 2) * 0.03) * (1 - dark);
    });

    this.lights.begin(width, height);
    const put = (fx: number, fy: number, r: number, color: number, power: number, up = 0) => {
      const at = this.toScreen(fx, fy);
      const q = r * zoom;
      if (at.x > -q && at.x < width + q && at.y > -q && at.y < height + q) this.lights.add(at.x, at.y - up * zoom, q, q * 0.72, color, power);
    };
    const flicker = settings.calm ? 1 : 0.94 + Math.sin(this.clock * 0.21) * 0.03 + Math.sin(this.clock * 0.37) * 0.03;
    const hush = 1 - this.drama * 0.6;
    for (const { x, y, radius, kind, gain } of this.emitters) {
      if (kind === 'door') put(x, y, radius, glow, 0.5 * hush * gain, 56);
      else if (kind === 'wick') put(x, y, radius, 0xffc070, 0.95 * flicker * gain, 105);
      else put(x, y, radius, kind === 'lamp' ? glow : 0xffb45a, 0.8 * flicker * hush * gain, kind === 'lamp' ? 73 : 105);
    }
    for (const s of z.switches) if (s.kind === 'wick' && !has(s.sets)) put(s.x, s.y, 170, 0xffc070, 0.6 * dark, 90);
    for (const p of view.players) if (p.state !== 'dead') put(p.x, p.y, 330 + dark * 260, 0xffe6c4, 0.36 + dark * 0.6, 40);
    if (dark > 0.05) {
      // Enough to find your way to: lamps nobody has lit, chests, and anyone about to hit you.
      for (const l of z.lamps) put(l.x, l.y, has(`lamp:${l.id}`) ? 860 : 220, glow, 0.8 * dark, 90);
      for (const c of z.chests) if (!has(`chest:${c.id}`)) put(c.x, c.y, 170, 0xffe0a0, 0.6 * dark, 20);
      for (const e of view.enemies) if (e.hp > 0 && !isBoss(e)) put(e.x, e.y, 240, 0xd8e0ff, (e.state === 'windup' || e.state === 'active' ? 0.75 : 0.22) * dark, 40);
    }
    for (const h of view.hazards) if (h.delay <= 0 && (h.kind === 'fire' || h.kind === 'ember')) put(h.x, h.y, h.r * 3.4, 0xff8a3a, 0.75 * flicker, 20);
    for (const b of view.projectiles) put(b.x, b.y, 150, b.pink ? PINK : 0xffe2b0, 0.55, 44);
    for (const f of this.fx) {
      if (f.kind !== 'pow' && f.kind !== 'spark') continue;
      this.lights.add(width / 2 + (f.x - x) * zoom, height / 2 + (f.y - y) * zoom, 260 * f.scale * zoom, 200 * f.scale * zoom, f.kind === 'pow' ? 0xffdc8a : PINK, 0.8 * (1 - f.t / (FX_FRAMES[f.kind] * f.hold)));
    }
    for (const e of view.enemies) {
      if (!isBoss(e) || e.hp <= 0) continue;
      // Always a footlight; a proper follow spot while it makes its entrance.
      put(e.x, e.y, 720, 0xffecd0, 0.4 + this.drama * 0.6, 90);
    }
    if (spots) for (const l of spots) put(l.x, l.y, l.radius, l.colour, l.power, l.lift);
    this.lights.render(this.app.renderer, blend(blend(ambient, 0x4a3a58, this.drama * 0.7), 0x15182b, dark));

    for (const m of this.motes) {
      m.sprite.visible = !settings.calm && !lookOf(z).air;
      m.x += ((motes.vx + Math.sin(this.clock / 60 + m.far * 40) * 9) * m.far * dt) / width;
      m.y += (motes.vy * m.far * dt) / height;
      // Closer specks slide past faster. They wrap, so there are always enough.
      const wrap = (v: number, size: number) => ((v % size) + size) % size;
      m.sprite.position.set(wrap(m.x * width - x * zoom * m.far, width + 40) - 20, wrap(m.y * height - y * zoom * m.far, height + 40) - 20);
      m.sprite.width = m.sprite.height = motes.size * 3.4 * m.far;
      m.sprite.tint = motes.color;
      m.sprite.alpha = 0.3 + 0.35 * Math.sin(this.clock / 40 + m.far * 90) ** 2;
    }

    this.bars.clear();
    const bar = height * 0.085 * this.drama;
    if (bar > 0.5) this.bars.rect(0, 0, width, bar).rect(0, height - bar, width, bar).fill(0x0d080b);
  }

  /** Stage on the room itself. The authoritative players, hazards, bosses and
   * combat clocks remain frozen while their stand-ins move on the same floor. */
  private perform(view: View, mine: number[], dt: number): void {
    const shot = direct(exposure(view.scene!), view.players, settings.calm, view.flags);
    if (!this.performing) {
      this.clearActors();
      this.performing = true;
      this.shake = this.film.uniforms.uPunch = 0;
    }
    const { width, height } = this.app.screen;
    if (this.miniatures?.perform(shot, width, height)) {
      this.field.visible = false;
      this.bars.clear();
      if (shot.fade > 0) this.bars.rect(0, 0, width, height).fill({ color: 0x100a12, alpha: shot.fade });
      this.hole = 1;
      this.stretched = this.handoff = false;
      this.drama = shot.ambience;
      return;
    }
    this.field.visible = true;
    const room: View = {
      ...view, zone: shot.zone, open: shot.zone === view.zone ? view.open : openMask(zoneOf(shot), view.flags),
      fight: 'none', players: [], enemies: [], projectiles: [], hazards: [],
    };
    this.arrive(room);
    this.hole = 1;
    this.stretched = false;
    this.shadows.begin(false);
    this.near.visible = this.fixtures.discs.visible = this.fixtures.rafts.visible = false;
    // On the dolly out, the pins, prisoners and footlights are already
    // in place when the edge of the arena comes back into shot.
    const ring = shot.id === 'audience' && shot.dress ? arenaOf({ zone: shot.zone, arena: 'baron' }) : null;
    this.fence.update(ring, this.clock);
    this.hides = [];
    const { x, y } = shot.origin;
    const a = shot.camera;
    const zoom = Math.min(width / a.width, height / a.height);
    const blend = shot.follow;
    this.drama = shot.ambience;
    if (blend > 0) {
      this.cam.ready = false;
      const next: View = shot.id === 'audience' ? { ...view, fight: 'active', arena: 'baron' } : view;
      this.frameCamera(next, mine, 0, new Map());
    }
    const tap = settings.calm ? 0 : shot.jolt * settings.shake;
    this.cam.x = lerp(px(x, y) + a.x + Math.sin(shot.t * 1.7) * tap, this.cam.x, blend);
    this.cam.y = lerp(py(x, y) + a.y + Math.cos(shot.t * 2.1) * tap, this.cam.y, blend);
    this.cam.zoom = lerp(zoom, this.cam.zoom, blend);
    this.cam.ready = true;
    this.point(dt);
    this.paintGround(room);
    this.emitters = [];
    if (shot.dress) {
      this.dressPlace(room);
      if (ring) this.prisoners(room);
      this.emitters = sources(zoneOf(room), room.flags);
    }
    const lights: Spot[] = [];
    for (const actor of shot.actors) {
      const [dx, dy] = toFloor(actor.x, actor.y);
      const ax = x + dx, ay = y + dy;
      const role = actor.role;
      const real = ring && blend > 0 && role.kind === 'player' ? view.players.find(p => p.id === role.player.id) : undefined;
      const c = real
        ? heroCel({ ...real, moving: false }, this.clock, py(real.dx, real.dy) < -.6 * SQUASH, 0, false, this.miniatures?.models)
        : this.miniatures?.models.actor(role) ?? this.performers.drawing(actor);
      const { sprite } = this.actor('scene:' + actor.key, c, ax, ay, actor.lift);
      const size = actor.size ?? 1;
      const stretch = actor.stretch ?? 1;
      const scale = size * c.scale;
      const flip = real && Math.abs(px(real.dx, real.dy)) > .15 ? px(real.dx, real.dy) < 0 : actor.flip;
      sprite.scale.set((flip ? -1 : 1) * scale / Math.sqrt(stretch), scale * stretch);
      if (ring && role.kind === 'boss')
        lights.push({ x: ax, y: ay, radius: 720, lift: 90, power: (.4 + this.drama * .6) * blend, colour: 0xffecd0 });
      if (real)
        lights.push({ x: ax, y: ay, radius: 330, lift: 40, power: .36 * blend, colour: 0xffe6c4 });
      sprite.rotation = actor.lean ?? 0;
      sprite.alpha = actor.alpha ?? 1;
      const radius = (actor.shadow ?? 0) * size;
      if (radius > 0) {
        const soles = c.soles?.map(([sx, sy]) => [sx * size / Math.sqrt(stretch), sy * size * stretch] as [number, number]);
        this.shadows.add(sprite, ax, ay, radius, actor.cast !== false, soles);
      }
      if (actor.role.kind === 'prop' && actor.role.name === 'candle')
        this.emitters.push({ kind: 'candle', x: ax, y: ay, radius: 420, gain: sprite.alpha });
      if (actor.role.kind === 'motif' && actor.role.name === 'open')
        this.emitters.push({ kind: 'door', x: ax, y: ay, radius: 480, gain: sprite.alpha });
      if (actor.glow) {
        const high = actor.role.kind === 'prop' && actor.role.name === 'chandelier' ? 183 : actor.role.kind === 'motif' ? 0 : 109;
        lights.push({ x: ax, y: ay, lift: (actor.lift ?? 0) + high, radius: 294 * size, power: actor.glow * sprite.alpha, colour: shot.light });
      }
    }
    const [fx, fy] = toFloor(a.x, a.y);
    lights.push({ x: x + fx, y: y + fy, lift: 0, radius: a.width * .82, power: shot.power * (1 - blend), colour: shot.light });
    this.light(room, dt, lights);
    this.shadows.finish(this.emitters, this.dark);
    if (shot.fade > 0) this.bars.rect(0, 0, width, height).fill({ color: 0x100a12, alpha: shot.fade });
    this.handoff = blend > .99;
  }

  private endPerformance(): void {
    if (!this.performing) return;
    this.miniatures?.hide();
    this.field.visible = true;
    this.clearActors();
    this.performers.clear();
    this.performing = false;
    if (!this.handoff) this.drama = 0;
    this.cam.ready = this.handoff;
    this.hole = this.handoff ? 1 : 0;
    this.handoff = false;
    this.fixtures.discs.visible = this.fixtures.rafts.visible = !isFront();
    dropCels('hero:cinema:', 'prop:story:', 'prop:stage:');
  }

  private drawIris(view: View | null, mine: number[], dt: number): void {
    this.iris.clear();
    if (view && !view.scene) this.hole = Math.min(1, this.hole + dt * 1.6);
    if (this.hole >= 1) return;
    const { width, height } = this.app.screen;
    const me = !view || view.scene ? undefined : view.players.find((p) => mine.includes(p.id));
    const at = me ? this.toScreen(me.x, me.y) : { x: width / 2, y: height / 2 };
    const wide = Math.hypot(width, height);
    const r = Math.max(0.5, this.hole ** 1.6 * wide);
    this.iris.circle(at.x, at.y, r + wide).stroke({ color: 0x0d080b, width: wide * 2 });
  }

  /** A mark on whoever each player here has their eye on. */
  private drawEyes(view: View, eyes: Map<number, number>): void {
    const on = new Map<number, number>();
    for (const [pid, id] of eyes) {
      const e = view.enemies.find((o) => o.id === id && o.hp > 0 && o.z >= 0);
      const p = view.players.find((o) => o.id === pid);
      if (!e || !p) continue;
      // Two people looking at the same one get a ring each.
      const n = on.get(id) ?? 0;
      on.set(id, n + 1);
      const boss = isBoss(e);
      const [x, y] = markAt(e, isFront() ? 20 : boss ? 122 * rigOf(e.kind).size : 46);
      const [r, color, turn] = [(boss ? 30 : 23) + n * 13 + Math.sin(this.clock * 0.12) * 1.5, slotColor(p.slot), settings.calm ? 0 : this.clock * 0.022 * (n % 2 ? -1 : 1)];
      for (const [width, c] of [[9, INK], [4.5, CREAM]] as const) this.air.moveTo(x + r, y).arc(x, y, r, 0, TAU).stroke({ color: c, width });
      for (let i = 0; i < 4; i++) {
        const q = turn + (i / 4) * TAU;
        const at = (d: number, s: number) => [x + Math.cos(q + s) * d, y + Math.sin(q + s) * d] as const;
        this.air.poly([...at(r - 13, 0), ...at(r + 10, 0.24), ...at(r + 10, -0.24)]).fill(color).stroke({ color: INK, width: 3.5, join: 'round' });
      }
      this.air.circle(x, y, 4.5).fill(color).stroke({ color: INK, width: 3 });
    }
  }

  /** `eyes`: who each player on this screen is locked on to. */
  draw(view: View, mine: number[], online: boolean, dt: number, eyes = new Map<number, number>(), guide?: Guide, visit?: Conversation, voice?: Delivery): void {
    // Never cache an empty pose while the browser rebuilds the GPU context.
    if ((this.app.renderer as WebGLRenderer).context.isLost) return;
    this.clock += dt * 60;
    this.seen.clear();
    this.pair.length = 0;
    this.floor.clear();
    this.air.clear();
    this.set.visible = true;
    if (view.scene) this.perform(view, mine, dt);
    else {
      this.endPerformance();
      const arriving = this.zone !== view.zone;
      if (arriving || view.players.length !== this.partySize) {
        this.partySize = view.players.length;
        this.showSeatsUntil = this.clock + 210;
      }
      this.arrive(view);
      const front = isFront();
      this.shadows.begin(front);
      const lit = sources(zoneOf(view), view.flags);
      if (!arriving) for (const l of lit) {
        const was = this.emitters.find((o) => o.x === l.x && o.y === l.y && o.kind === l.kind);
        l.gain = Math.min(1, (was?.gain ?? 0) + dt * 3);
      }
      this.emitters = lit;
      if (front) this.frameStage(view, mine, dt);
      else {
        if (!visit || mine.length !== 1 || view.fight === 'active' || !this.frameVisit(visit, dt)) {
          this.frameCamera(view, mine, dt, eyes);
        }
        this.paintGround(view);
        if (guide) this.thread.draw(this.floor, guide, `${view.zone}/${view.open}`, this.clock);
      }
      this.hides = front ? [] : view.players.filter((p) => mine.includes(p.id) && p.state !== 'dead').map((p) => [px(p.x, p.y), py(p.x, p.y)]);
      this.drawPlace(view, dt, visit, voice);
      for (const h of view.hazards) this.drawHazard(h);
      for (const r of view.rites) this.drawRite(r, view);
      for (const r of view.rings) {
        if (r.delay > 0) continue;
        const fade = clamp(1.4 - r.r / r.max, 0.2, 1);
        for (const [w, color] of [[30, INK], [20, CREAM], [8, 0xd9703a]] as const) this.ring(r.x, r.y, r.r).stroke({ color, width: w, alpha: fade });
      }
      for (const g of view.graves) this.prop(`g${g.id}`, 'grave', loop(this.clock, 7, 6), g.x, g.y, 30);
      for (const e of view.enemies) this.drawEnemy(e, view, voice);
      for (const p of view.players) this.drawPlayer(p, mine.includes(p.id), online, view);
      for (const b of view.projectiles) {
        const i = loop(this.clock, 4, 4);
        const a = this.actor(`b${b.id}`, cel(`shot:${b.kind}:${b.pink}:${i}`, { l: -160, t: -50, r: 120, b: 50 }, 1.5, (g) => drawShot(g, b.kind, b.pink, i)), b.x, b.y, front ? 0 : 44);
        if (front) a.sprite.zIndex = SHOT;
        a.sprite.rotation = bearing(b.vx, b.vy);
        this.shadows.add(a.sprite, b.x, b.y, b.r + 4, false);
      }
      this.drawThreads(view);
      // On a stage the curtains do this.
      this.fence.update(view.fight === 'active' && !isFront() ? arenaOf(view) : null, this.clock);
      this.drawWind(view);
      this.drawSmears(dt);
      this.drawCasts(view, dt);
      this.drawEyes(view, eyes);
      this.fixtures.drawAir(view, zoneOf(view), this.cam, this.app.screen.width, this.app.screen.height);
      this.light(view, dt);
      this.shadows.finish(this.emitters, this.dark);
    }

    this.fx = this.fx.filter((f) => {
      f.t += dt * 60;
      const i = Math.floor(f.t / f.hold);
      if (i >= FX_FRAMES[f.kind]) {
        f.sprite.destroy();
        return false;
      }
      const c = cel(`fx:${f.kind}:${i}`, { l: -80, t: -80, r: 80, b: 80 }, 1.5, (g) => drawFx(g, f.kind, i));
      f.sprite.texture = c.texture;
      f.sprite.anchor.set(c.anchor.x, c.anchor.y);
      f.sprite.scale.set(c.scale * f.scale);
      f.sprite.position.set(f.x, f.y);
      return true;
    });

    for (const [key, a] of this.actors) {
      if (a.flash > 0) a.flash -= dt * 60;
      if (this.seen.has(key)) continue;
      a.sprite.destroy();
      a.label?.destroy();
      this.actors.delete(key);
    }
    this.drawIris(view, mine, dt);
    const u = this.film.uniforms;
    u.uFade = lerp(u.uFade, view.wipe > 0 ? 0.85 : 0, 1 - Math.exp(-dt * 3));
    const { keeper } = zoneOf(view);
    u.uDull = lerp(u.uDull, !view.scene && keeper && !view.flags.includes(`boss:${keeper}`) ? 1 : 0, 1 - Math.exp(-dt * 1.2));
    this.project(dt);
  }

  private project(dt: number): void {
    sweepCels();
    const u = this.film.uniforms;
    u.uFrame = Math.floor(this.clock / (settings.calm ? 8 : 2.5)) % 100000;
    u.uGrain = settings.grain ? this.miniatures?.layer.visible ? 1.28 : 1 : 0;
    u.uPunch *= Math.exp(-dt * 8);
    this.app.renderer.render(this.app.stage);
    if (this.app.canvas.hidden) this.app.canvas.hidden = false;
  }

  private clearActors(): void {
    for (const a of this.actors.values()) {
      a.sprite.destroy();
      a.label?.destroy();
    }
    this.actors.clear();
    for (const f of this.fx) f.sprite.destroy();
    for (const g of this.ghosts) g.sprite.destroy();
    this.ghosts = [];
    this.lines = [];
    this.fx = [];
    this.smears = [];
  }

  /** Close the projector without throwing away the room prepared for play. */
  hide(): void {
    this.app.canvas.hidden = true;
    this.film.uniforms.uFade = this.film.uniforms.uDull = this.film.uniforms.uPunch = 0;
    this.hole = 0;
    this.set.visible = false;
    this.endPerformance();
    this.iris.clear();
  }

  /** Forget the last game. */
  reset(): void {
    this.hide();
    this.clearActors();
    this.performers.clear();
    this.ground.clear();
    this.row.strike();
    this.clearBackdrop();
    this.zone = '';
    this.cam.ready = false;
    // Nothing of the last game is on the page any more, so all of its paint can go.
    this.fixtures.clear();
    for (const c of [...this.beams.removeChildren(), ...this.near.removeChildren()]) c.destroy();
    dropCels('near:', 'boss:', 'mob:', 'prop:', 'hero:', 'shot:', 'fx:', 'disc:');
    this.loose = [];
    this.fence.clear();
    this.drama = 0;
  }
}
