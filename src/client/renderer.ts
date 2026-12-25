import { Application, Container, Graphics, Sprite, Text, Texture } from 'pixi.js';
import type { EnemyView } from '../net/protocol.ts';
import { PLAYER, WEAPONS, swingOf } from '../sim/data.ts';
import { BOSSES } from '../sim/enemies/bosses.ts';
import { MOBS } from '../sim/enemies/mobs.ts';
import { TAU, clamp, lerp } from '../sim/math.ts';
import { sceneAt, type Card } from '../sim/story.ts';
import type { BossKind, GameEvent, Hazard, MobKind, Player, Rite } from '../sim/types.ts';
import { arenaOf, struggleNeeded, tautThreads, zoneOf } from '../sim/world.ts';
import { isRunning, isStanding } from '../sim/player.ts';
import { Echo, Whack, puzzleFlag, type Puzzle } from '../sim/puzzles.ts';
import { curioAt, exitsOf, type Zone } from '../sim/zone.ts';
import { BOSS_FRAMES, LOOPS, drawBoss, turnHue, type BossAnim } from './art/boss.ts';
import { rigOf } from './art/bodies.ts';
import { CARD, drawCard } from './art/cards.ts';
import { cel, dropCels, type Cel } from './art/cels.ts';
import { SQUASH, drawDisc, voidColor } from './art/ground.ts';
import { HERO_FRAMES, SLOT_COLORS, drawHero, type HeroAnim } from './art/hero.ts';
import { MOB_FRAMES, drawMob, type MobAnim } from './art/mobs.ts';
import { FX_FRAMES, drawFx, drawProp, drawShot, type FxKind } from './art/props.ts';
import { LIVELY } from './art/found.ts';
import { createFilm } from './film.ts';
import type { View } from './session.ts';
import { settings } from './settings.ts';
import { LOOKS } from './art/skins.ts';
import { SORTS, WIDTH } from './art/scenery.ts';
import { Tiles } from './tiles.ts';
import { blinkLeft, rideAt } from '../sim/terrain.ts';

const INK = 0x1d1410;
const CREAM = 0xfff3d2;
const PINK = 0xff7fb0;
const RED = 0xc23a2a;
const TEAL = 0x2f9c95;

const isBoss = (e: { kind: string }): e is { kind: BossKind } => e.kind in BOSSES;
const slotColor = (slot: number) => Number(`0x${SLOT_COLORS[slot]!.slice(1)}`);

/** Pick the drawing for a looping action: `hold` is ticks per drawing (5 = "on twos"). */
const loop = (t: number, hold: number, n: number) => Math.floor(Math.max(0, t) / hold) % n;
/** Pick the drawing for a one-shot spread over `ticks`. */
const once = (t: number, ticks: number, n: number) => clamp(Math.floor((t / ticks) * n), 0, n - 1);

function heroCel(p: Player, clock: number, back: boolean): Cel {
  let anim: HeroAnim = 'idle';
  let i = 0;
  const n = (a: HeroAnim) => HERO_FRAMES[a];
  switch (p.state) {
    case 'free':
      anim = p.moving ? 'run' : 'idle';
      i = p.moving ? loop(clock, isRunning(p) ? 2.6 : 4, n('run')) : loop(clock + p.id * 11, 6, n('idle'));
      break;
    case 'attack':
    case 'heavy': {
      const s = swingOf(p);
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
    case 'fly': case 'fall': anim = 'dodge'; i = loop(p.t, 4, n('dodge')); break;
    case 'zip': anim = 'pinned'; i = loop(clock, 4, n('pinned')); break;
    case 'parry': anim = 'parry'; i = once(p.t, PLAYER.parry.ticks, n('parry')); break;
    case 'heal': anim = 'heal'; i = once(p.t, PLAYER.heal.ticks, n('heal')); break;
    case 'item': anim = 'item'; i = once(p.t, PLAYER.item.ticks, n('item')); break;
    case 'special': anim = 'special'; i = once(p.t, PLAYER.special.ticks, n('special')); break;
    case 'thread': anim = 'thread'; i = loop(clock, 5, n('thread')); break;
    case 'hurt': anim = 'hurt'; i = once(p.t, PLAYER.hurt.ticks, n('hurt')); break;
    case 'pinned': anim = 'pinned'; i = loop(clock, 4, n('pinned')); break;
    case 'down': anim = 'down'; i = loop(clock, 7, n('down')); break;
    case 'dead': anim = 'dead'; break;
  }
  return cel(`hero:${p.hero}:${p.slot}:${p.weapon}:${back ? 'b' : 'f'}:${anim}:${i}`, { l: -170, t: -230, r: 210, b: 60 }, 1.6, (c) =>
    drawHero(c, p.hero, p.slot, anim, i, back, p.weapon));
}

function bossCel(e: EnemyView & { kind: BossKind }, clock: number): Cel {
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
  const k = rigOf(e.kind).size;
  const pink = !!m?.tell?.pink && (e.state === 'windup' || e.state === 'active');
  return cel(`boss:${e.kind}:${e.phase}:${pink}:${anim}:${i}`, { l: -340 * k, t: -440 * k, r: 380 * k, b: 60 }, 1.2, (c) => {
    drawBoss(c, e.kind, anim, i, e.phase, pink);
    turnHue(c, e.kind);
  });
}

function mobCel(e: EnemyView & { kind: MobKind }, clock: number): Cel {
  const anim: MobAnim = e.state === 'roam' ? 'stalk' : e.state in MOB_FRAMES ? (e.state as MobAnim) : 'sleep';
  const i = anim === 'windup' ? once(e.t, MOBS[e.kind].windup, 3) : loop(clock + e.id * 7, e.state === 'roam' ? 9 : 5, MOB_FRAMES[anim]);
  return cel(`mob:${e.kind}:${anim}:${i}`, { l: -90, t: -170, r: 100, b: 24 }, 1.6, (c) => drawMob(c, e.kind, anim, i));
}

interface Actor {
  sprite: Sprite;
  flip: number;
  back: boolean;
  flash: number;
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

export class Renderer {
  readonly app = new Application();
  private readonly world = new Container();
  private readonly table = new Graphics().rect(-30000, -30000, 60000, 60000).fill(0xffffff);
  private readonly ground = new Tiles();
  /** Turning floors. Each is a squashed box with a spinning picture in it. */
  private readonly discs = new Container();
  /** Boats, trucks and the floors that come and go: under everyone's feet, over everything else. */
  private readonly rafts = new Container();
  private readonly floor = new Graphics();
  private readonly things = new Container();
  private readonly air = new Graphics();
  private readonly sparks = new Container();
  /** Storybook plates and the iris sit over the world but under the projector. */
  private readonly plate = new Sprite();
  private readonly iris = new Graphics();
  private readonly film = createFilm();
  private readonly actors = new Map<string, Actor>();
  private readonly seen = new Set<string>();
  private readonly cam = { x: 0, y: 0, zoom: 1, ready: false };
  private fx: Fx[] = [];
  private smears: Smear[] = [];
  private shake = 0;
  private clock = 0;
  private zone = '';
  /** 0 = shut, 1 = wide open. */
  private hole = 0;
  private card = '';
  /** Springs that have just gone off, by roughly where they are. */
  private readonly sprung = new Map<string, number>();

  async init(host: HTMLElement): Promise<void> {
    await this.app.init({
      resizeTo: window, background: '#17101a', preference: 'webgl', antialias: true,
      autoDensity: true, resolution: Math.min(2, window.devicePixelRatio || 1), autoStart: false,
    });
    host.append(this.app.canvas);
    await Promise.all([document.fonts.load('44px Ranchers'), document.fonts.load('44px Limelight')]);
    this.things.sortableChildren = true;
    this.plate.anchor.set(0.5);
    // The film filter only sees what is drawn, so the endless dark has to be drawn too.
    this.world.addChild(this.table, this.ground.container, this.discs, this.rafts, this.floor, this.things, this.air, this.sparks);
    this.app.stage.addChild(this.world, this.plate, this.iris);
    this.app.stage.filters = [this.film.filter];
    this.app.stage.filterArea = this.app.screen;
  }

  /** Where a floor point lands on the page, for mouse aiming. */
  toScreen(x: number, y: number): { x: number; y: number } {
    const { width, height } = this.app.screen;
    return { x: width / 2 + (x - this.cam.x) * this.cam.zoom, y: height / 2 + (y * SQUASH - this.cam.y) * this.cam.zoom };
  }

  private spark(kind: FxKind, x: number, y: number, scale = 1, hold = 3): void {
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
    const y = 'y' in e ? e.y * SQUASH : 0;
    const flash = (key: string) => {
      const a = this.actors.get(key);
      if (a) a.flash = 6;
    };
    switch (e.e) {
      case 'swing': if (e.range) this.smears.push({ ...e, t: 0, color: colorOf(e.who) }); break;
      case 'hit': {
        const big = view.enemies.some((o) => o.id === e.id && isBoss(o));
        const spread = big ? 60 : 14;
        this.spark('pow', e.x + (Math.random() - 0.5) * spread, y - (big ? 90 : 30) + (Math.random() - 0.5) * spread, e.big ? 1.25 : 0.7);
        flash(`e${e.id}`);
        this.jolt(e.big ? 7 : 2.5);
        break;
      }
      case 'ouch':
        this.spark('pow', e.x, y - 60, 0.9);
        flash(`p${e.who}`);
        this.jolt(9, 0.6);
        break;
      case 'parry':
        this.spark('spark', e.x, y - 80, 1.5, 4);
        this.burst('star', 5, e.x, y - 80, 58, 44, 0.8);
        this.jolt(5);
        break;
      case 'evade': this.spark('star', e.x, y - 90, 0.6); break;
      case 'dodge': this.spark('puff', e.x, y - 6, 0.55); break;
      case 'heal': case 'revived': case 'levelup': case 'freed':
        for (let i = 0; i < 7; i++) this.spark('star', e.x + Math.cos(i * 0.9) * 44, y - 20 - i * 17, 0.8, 5);
        break;
      case 'boing':
        this.sprung.set(`${Math.round(e.x / 90)}:${Math.round(e.y / 90)}`, this.clock);
        this.spark('pow', e.x, y - 10, 0.8);
        this.burst('puff', 5, e.x, y, 46, 24, 0.7);
        break;
      case 'poof': this.spark('puff', e.x, y - 30, 1.5, 4); break;
      case 'down': this.spark('puff', e.x, y - 20, 1); break;
      case 'slam':
        this.jolt(20, 1);
        this.burst('puff', 10, e.x, y, 135, 95, 1.1);
        break;
      case 'boom':
        this.jolt(8, 0.3);
        this.spark('pow', e.x, y - 20, 1.5, 4);
        this.burst('puff', 5, e.x, y, 60, 40, 0.8);
        break;
      case 'pop': this.spark('drop', e.x, y - 40, 1); break;
      case 'snap': case 'reveal': case 'chest':
        this.jolt(6);
        this.burst('star', 9, e.x, y - 40, 80, 60, 1.1, 5);
        break;
      case 'lit': this.jolt(4); this.burst('spark', 6, e.x, y - 90, 50, 40, 0.8, 4); break;
      case 'honk': this.burst('puff', 3, e.x, y - 150, 20, 14, 0.6); break;
      case 'chime': this.spark('star', e.x, y - 70, 0.9, 4); break;
      case 'solved':
        this.jolt(12);
        this.burst('star', 12, e.x, y - 60, 100, 80, 1.2, 6);
        this.burst('puff', 6, e.x, y, 70, 30, 1);
        break;
      case 'lever': this.jolt(10); this.burst('puff', 4, e.x, y, 40, 20, 0.7); break;
      case 'clank': this.spark('spark', e.x, y - 40, 0.6); this.jolt(3); break;
      case 'pinned': this.jolt(10, 0.6); this.burst('spark', 4, e.x, y - 30, 40, 30, 0.6); break;
      case 'bonk': case 'break':
        this.jolt(14, 0.8);
        this.spark('pow', e.x, y - 120, 2.4, 5);
        break;
      case 'roar': this.jolt(24, 1); break;
      case 'pins': this.spark('puff', e.x, y - 110, 1.1); break;
      case 'snare': this.spark('spark', e.x, y - 40, 1); break;
      case 'pickup': case 'use': this.spark('star', e.x, y - 40, 1.2, 5); break;
      case 'victory': this.jolt(24, 1); break;
      default: break;
    }
  }

  private actor(key: string, c: Cel, x: number, y: number, lift = 0): Actor {
    let a = this.actors.get(key);
    if (!a) {
      a = { sprite: new Sprite(), flip: 1, back: false, flash: 0 };
      this.actors.set(key, a);
      this.things.addChild(a.sprite);
    }
    this.seen.add(key);
    a.sprite.texture = c.texture;
    a.sprite.anchor.set(c.anchor.x, c.anchor.y);
    a.sprite.scale.set(c.scale * a.flip, c.scale);
    a.sprite.position.set(x, y * SQUASH - lift);
    a.sprite.zIndex = y;
    a.sprite.alpha = 1;
    a.sprite.rotation = 0;
    a.sprite.tint = 0xffffff;
    return a;
  }
  /** Is this on the screen, or near enough? */
  private sees(o: { x: number; y: number }, m = 0): boolean {
    const { width, height } = this.app.screen;
    const z = this.cam.zoom;
    return Math.abs(o.x - this.cam.x) < width / z / 2 + 180 + m && Math.abs(o.y * SQUASH - this.cam.y) < height / z / 2 + 300 + m;
  }
  /** Scenery, at whatever size it comes in. */
  private scenery(key: string, kind: string, i: number, o: { x: number; y: number; r: number }, view: View): void {
    // Drawn afresh at each of a few sizes, so that big things have big outlines and not blurred ones.
    const k = o.r / (WIDTH[kind] ?? 62) < 1.35 ? 1 : Math.round((o.r / (WIDTH[kind] ?? 62)) * 4) / 4;
    this.shadow(o.x + 6 * k, o.y + 4, o.r + 18 * k);
    const c = cel(`prop:${kind}:${i}:${k}`, { l: -110, t: -210, r: 130, b: 60 }, 1.5 * (k > 1 ? k * 0.85 : 1), (g) => drawProp(g, kind, i));
    const a = this.actor(key, c, o.x, o.y);
    a.sprite.scale.set(c.scale * k);
    // Do not lose anybody behind the furniture.
    if (k > 1 && view.players.some((p) => p.y < o.y && o.y - p.y < 230 * k && Math.abs(p.x - o.x) < o.r + 30)) a.sprite.alpha = 0.5;
  }
  private prop(key: string, kind: string, i: number, x: number, y: number, shadow = 60): Actor {
    if (shadow) this.shadow(x + 6, y + 4, shadow);
    return this.actor(key, cel(`prop:${kind}:${i}`, { l: -110, t: -210, r: 130, b: 60 }, 1.5, (c) => drawProp(c, kind, i)), x, y);
  }

  private shadow(x: number, y: number, r: number, alpha = 0.3): void {
    this.floor.ellipse(x, y * SQUASH, r, r * 0.42).fill({ color: 0x2a1018, alpha });
  }
  private ring(x: number, y: number, r: number): Graphics {
    return this.floor.ellipse(x, y * SQUASH, r, r * SQUASH);
  }

  private slice(x: number, y: number, a: number, range: number, half: number, color: number, alpha: number, rim: number): void {
    const pts: number[] = half < 3 ? [x, y * SQUASH] : [];
    for (let i = 0; i <= 20; i++) {
      const q = a - half + (i / 20) * half * 2;
      pts.push(x + Math.cos(q) * range, (y + Math.sin(q) * range) * SQUASH);
    }
    this.floor.poly(pts).fill({ color, alpha }).stroke({ color: INK, alpha: rim, width: 5, join: 'round' });
  }

  private frameCamera(view: View, mine: number[], dt: number): void {
    const own = view.players.filter((p) => mine.includes(p.id) && p.state !== 'dead');
    const focus = own.length ? own : view.players.filter((p) => p.state !== 'dead');
    const { width, height } = this.app.screen;
    if (focus.length) {
      const boss = view.fight === 'active' ? view.enemies.find((e) => e.kind === view.arena) : undefined;
      const pts = [...focus.map((p) => ({ x: p.x, y: p.y * SQUASH })), ...(boss ? [{ x: boss.x, y: boss.y * SQUASH - 250 * rigOf(boss.kind as BossKind).size }] : [])];
      const [x0, x1] = [Math.min(...pts.map((p) => p.x)), Math.max(...pts.map((p) => p.x))];
      // In a fight the foot of the screen belongs to the boss's health, so keep feet above it. On a phone it is the top.
      const thumbs = document.body.classList.contains('touch');
      const [y0, y1] = [Math.min(...pts.map((p) => p.y)) - (boss && thumbs ? 150 : 0), Math.max(...pts.map((p) => p.y)) + (boss ? (thumbs ? 60 : 210) : 0)];
      const tall = height > width;
      // Upright on a phone, show enough to either side to see a swing coming.
      // Out on the road, stand back and see where you are going.
      const near = (thumbs ? (tall ? width / 640 : height / 700) : Math.max(height / 860, width / 2000)) * (boss ? 1 : 0.86);
      const zoom = clamp(Math.min(width / (x1 - x0 + 520), height / (y1 - y0 + (boss ? 90 : 340))), near * 0.55, near);
      const px = focus.reduce((s, p) => s + p.x, 0) / focus.length;
      const py = focus.reduce((s, p) => s + p.y * SQUASH, 0) / focus.length;
      const pull = boss ? 0.42 : 0;
      const tx = focus.length > 1 ? (x0 + x1) / 2 : lerp(px, boss?.x ?? px, pull);
      const ty = boss ? (y0 + y1) / 2 : (focus.length > 1 ? (y0 + y1) / 2 : py) - 45 + (thumbs && tall ? (height * 0.1) / this.cam.zoom : 0);
      const k = this.cam.ready ? 1 - Math.exp(-dt * 5) : 1;
      this.cam.x = lerp(this.cam.x, tx, k);
      this.cam.y = lerp(this.cam.y, ty, k);
      this.cam.zoom = lerp(this.cam.zoom, zoom, this.cam.ready ? 1 - Math.exp(-dt * 2.5) : 1);
      this.cam.ready = true;
    }
    this.shake *= Math.exp(-dt * 9);
    const jolt = () => (Math.random() - 0.5) * this.shake * 1.4 * settings.shake;
    this.world.scale.set(this.cam.zoom);
    this.world.position.set(width / 2 - this.cam.x * this.cam.zoom + jolt(), height / 2 - this.cam.y * this.cam.zoom + jolt());
  }

  /** Everything the zone comes with: scenery, lamps, doors, chests, people. */
  private drawPlace(view: View): void {
    const z = zoneOf(view);
    const has = (f: string) => view.flags.includes(f);
    const tick = this.clock;
    z.props.forEach((o, i) => this.sees(o, o.r * 2) && this.scenery(`prop${i}`, o.kind, o.kind === 'candle' ? loop(tick, 6, 4) : Math.abs(Math.round(o.x * 7 + o.y * 3)) % (SORTS[o.kind] ?? 1), o, view));
    this.drawMoving(z, view);
    z.springs?.forEach((s, i) => {
      if (!this.sees(s, Math.hypot(s.tx - s.x, s.ty - s.y))) return;
      const near = [...this.sprung].some(([k, t]) => tick - t < 20 && k.split(':').every((v, a) => Math.abs(Number(v) * 90 - (a ? s.y : s.x)) < 130));
      this.prop(`spring${i}`, 'boinger', near ? 1 : 0, s.x, s.y + 8, 0).sprite.zIndex = s.y - 60;
      // A dotted line through the air to where it will put you down.
      const [dx, dy] = [s.tx - s.x, s.ty - s.y];
      for (let k = 1; k < 12; k++) {
        const f = (k + (tick / 26) % 1) / 12.5;
        this.floor.ellipse(s.x + dx * f, (s.y + dy * f) * SQUASH - 420 * f * (1 - f), 6, 5).fill({ color: CREAM, alpha: 0.6 });
      }
      this.ring(s.tx, s.ty, 46).stroke({ color: CREAM, width: 5, alpha: 0.5 });
    });
    z.belts?.forEach((b) => {
      const [w, h] = [b.x1 - b.x0, b.y1 - b.y0];
      this.floor.rect(b.x0, b.y0 * SQUASH, w, h * SQUASH).fill({ color: 0x3b2430, alpha: 0.42 });
      const sideways = Math.abs(b.vx) > Math.abs(b.vy);
      const [long, wide, v] = sideways ? [w, h, b.vx] : [h, w, b.vy];
      const way = Math.sign(v);
      // Chevrons, moving exactly as fast as the floor does.
      for (let k = 0; k * 70 < long; k++) {
        const at = (((k * 70 + (view.now / 60) * v) % long) + long) % long;
        const [tip, back] = [clamp(at + way * 14, 0, long), clamp(at - way * 14, 0, long)];
        const pts = [[back, wide * 0.24], [tip, wide * 0.5], [back, wide * 0.76]].map(([l, s]) => (sideways ? [b.x0 + l!, (b.y0 + s!) * SQUASH] : [b.x0 + s!, (b.y0 + l!) * SQUASH]));
        this.floor.poly(pts.flat(), false).stroke({ color: CREAM, width: 9, alpha: 0.5, cap: 'round', join: 'round' });
      }
    });
    z.discs?.forEach((d, i) => {
      const box = this.discs.children[i];
      if (box?.children[0]) box.children[0].rotation = (d.spin * view.now) / 60;
    });
    z.lamps.forEach((l) => this.sees(l) && this.prop(`lamp${l.id}`, has(`lamp:${l.id}`) ? 'lamp' : 'unlit', has(`lamp:${l.id}`) ? loop(tick, 8, 8) : 0, l.x, l.y - 8, 0));
    exitsOf(z, view.flags).forEach((e) => {
      if (!this.sees(e)) return;
      const open = !e.needs || e.needs.every(has);
      this.prop(`exit${e.to}`, 'exit', open ? 1 + loop(tick, 7, 6) : 0, e.x, e.y - 14, 70);
    });
    z.chests.forEach((c, i) => {
      if (!this.sees(c)) return;
      const guarded = c.needs?.some((f) => !has(f)) || (c.guard && view.enemies.some((e) => e.hp > 0 && Math.hypot(e.x - c.x, e.y - c.y) < 1100));
      this.prop(`chest${i}`, 'chest', has(`chest:${c.id}`) ? 1 : guarded ? 2 : 0, c.x, c.y, 54);
    });
    z.switches.forEach((s, i) => {
      if (!this.sees(s)) return;
      if (s.kind === 'lever') this.prop(`lever${i}`, 'lever', has(s.sets) ? 1 : 0, s.x, s.y, 40);
      else if (s.kind === 'wick') this.prop(`wick${i}`, 'wick', has(s.sets) ? 1 + loop(tick + i * 5, 6, 4) : 0, s.x, s.y, 40);
      else if (!has(s.sets)) this.prop(`crack${i}`, s.faint ? 'slack' : 'crack', 0, s.x, s.y + 30, 0);
    });
    z.curios?.forEach((c) => {
      const look = c.look ?? c.id;
      const [n, hold] = LIVELY[look] ?? [1, 1];
      const at = curioAt(c, view.flags);
      if (!this.sees(at)) return;
      this.prop(`curio${c.id}`, look, loop(tick, hold, n), at.x, at.y, 46);
      // A glint now and then, until somebody has had a look.
      if (!has(`curio:${c.id}`) && Math.random() < 0.012) this.spark('star', at.x + (Math.random() - 0.5) * 50, at.y * SQUASH - 40 - Math.random() * 40, 0.4, 5);
    });
    z.puzzles?.forEach((p, i) => this.drawPuzzle(p, view.puzzles[i] ?? [], has(puzzleFlag(p))));
    z.npcs.forEach((n) => {
      const a = this.prop(`npc${n.id}`, n.id, loop(tick, 7, 8), n.x, n.y, 52);
      const near = view.players.reduce((q, p) => (Math.hypot(p.x - n.x, p.y - n.y) < Math.hypot(q.x - n.x, q.y - n.y) ? p : q), view.players[0]!);
      if (near && Math.abs(near.x - n.x) > 30) a.flip = Math.sign(near.x - n.x);
    });
  }

  /** Whatever goes by the clock. */
  private drawMoving(z: Zone, view: View): void {
    const now = view.now;
    let n = 0;
    const raft = (look: string, x: number, y: number, r: number, alpha = 1): void => {
      let s = this.rafts.children[n++] as Sprite | undefined;
      if (!s) s = this.rafts.addChild(new Sprite());
      const c = cel(`prop:${look}`, { l: -125, t: -100, r: 125, b: 100 }, 1.4 * Math.min(2, r / 97), (g) => drawProp(g, look, 0));
      s.texture = c.texture;
      s.anchor.set(c.anchor.x, c.anchor.y);
      s.scale.set((c.scale * r) / 97);
      s.position.set(x, y * SQUASH);
      s.alpha = alpha;
      s.visible = true;
    };
    z.blinks?.forEach((b) => {
      if (b.at.kind !== 'circle' || !this.sees(b.at, b.at.r)) return;
      const { x, y, r } = b.at;
      const left = blinkLeft(b, now);
      this.ring(x, y, r - 16).stroke({ color: CREAM, width: 5, alpha: 0.3 });
      if (!left) {
        // Nearly back: it draws itself in.
        const due = b.every - ((((now + b.from) % b.every) + b.every) % b.every);
        if (due < 60) this.ring(x, y, (r - 16) * (1 - due / 60)).fill({ color: PINK, alpha: 0.35 });
        return;
      }
      const going = left < 60;
      raft('petal', x + (going && !settings.calm ? Math.sin(now * 1.7) * 4 : 0), y, r * Math.min(1, left / 14, (b.on - left) / 10 + 0.3), going ? 0.6 + Math.sin(now * 0.5) * 0.25 : 1);
    });
    z.rides?.forEach((q, i) => {
      const at = rideAt(q, now);
      if (!this.sees(at, q.r)) return;
      if (q.hits) {
        const on = rideAt(q, now + 4);
        const a = this.prop(`ride${i}`, 'engine', loop(this.clock, 4, 4), at.x, at.y + 34, 96);
        a.sprite.scale.x *= on.x < at.x - 1 ? -1.25 : 1.25;
        a.sprite.scale.y *= 1.25;
        return;
      }
      const look = q.look === 'soap' ? 'soapraft' : q.look;
      const bob = q.loop ? 0 : Math.sin(now * 0.05 + i) * 4;
      if (!q.loop) for (let k = 0; k < 3; k++) this.ring(at.x, at.y + 14, q.r + 10 + ((now * 0.5 + k * 16) % 48)).stroke({ color: 0xffffff, width: 5, alpha: 0.4 * (1 - ((now * 0.5 + k * 16) % 48) / 48) });
      raft(look, at.x, at.y + bob, q.r);
    });
    for (let k = n; k < this.rafts.children.length; k++) this.rafts.children[k]!.visible = false;

    z.zips?.forEach((l, i) => {
      const mid = { x: (l.x + l.tx) / 2, y: (l.y + l.ty) / 2 };
      if (!this.sees(mid, Math.hypot(l.tx - l.x, l.ty - l.y) / 2)) return;
      for (const [k, x, y] of [[0, l.x, l.y], [1, l.tx, l.ty]] as const) {
        this.prop(`zip${i}.${k}`, 'bollard', 0, x, y - 30, 30);
        this.ring(x, y, 44).stroke({ color: CREAM, width: 5, alpha: 0.4 + Math.sin(this.clock * 0.08) * 0.2 });
      }
      const [ay, by] = [(l.y - 30) * SQUASH - 158, (l.ty - 30) * SQUASH - 158];
      for (const [w, color] of [[13, INK], [7, 0xd8432f]] as const) this.air.moveTo(l.x, ay).quadraticCurveTo(mid.x, (ay + by) / 2 + 60, l.tx, by).stroke({ color, width: w });
    });
  }

  /** What hangs in the air here. Worked out from the clock alone, so there is nothing to keep. */
  private drawAir(view: View): void {
    const kind = LOOKS[zoneOf(view).theme].air;
    if (!kind || settings.calm) return;
    const { width, height } = this.app.screen;
    const [w, h] = [width / this.cam.zoom + 160, height / this.cam.zoom + 160];
    const t = this.clock;
    const [many, vx, vy] = ({ motes: [22, 0.25, 0.12], bubbles: [26, 0.2, -1.1], crumbs: [18, 0.3, 0.3], sparks: [26, 0.5, -1.9], embers: [20, 0.2, -0.25], glitter: [26, 0, 0.7], snow: [90, -1.5, 2.5] } as const)[kind];
    const wind = view.wind;
    for (let i = 0; i < many; i++) {
      const deep = 0.6 + ((i * 37) % 50) / 50;
      const wrap = (v: number, n: number) => ((v % n) + n) % n;
      const sway = Math.sin(t * 0.02 + i * 2.1) * 30;
      const x = this.cam.x - w / 2 + wrap(i * 397.3 + t * (vx + wind.x * 0.05) * deep + sway - this.cam.x * (deep - 0.4) * 0.4, w);
      const y = this.cam.y - h / 2 + wrap(i * 263.7 + t * vy * deep - this.cam.y * (deep - 0.4) * 0.4, h);
      const near = 0.5 + 0.5 * Math.sin(t * 0.06 + i * 1.7);
      if (kind === 'snow') this.air.circle(x, y, 3 + deep * 3.4).fill({ color: 0xffffff, alpha: 0.9 });
      else if (kind === 'bubbles') this.air.circle(x, y, 7 + deep * 11).fill({ color: 0xffffff, alpha: 0.14 }).stroke({ color: 0xffffff, width: 3, alpha: 0.75 }).circle(x - 4 * deep, y - 5 * deep, 3).fill({ color: 0xffffff, alpha: 0.9 });
      else if (kind === 'sparks') this.air.moveTo(x, y).lineTo(x + 4, y + 13 * deep).stroke({ color: i % 3 ? 0xffa53a : 0xffe08a, width: 4, alpha: near });
      else if (kind === 'embers') this.air.circle(x, y, 3 + deep * 2).fill({ color: 0xbfe8a0, alpha: near * 0.8 });
      else if (kind === 'glitter') this.air.star(x, y, 4, 9 * deep * near + 1, 2.4).fill({ color: 0xfff0b8, alpha: near });
      else this.air.circle(x, y, 2.4 + deep * 2.4).fill({ color: kind === 'crumbs' ? 0xf4e2b8 : 0xfff3d2, alpha: 0.18 + near * 0.4 });
    }
  }

  /** The light in here, and who is carrying some. */
  private light(view: View, dt: number): void {
    const u = this.film.uniforms;
    const z = zoneOf(view);
    const [r, g, b] = view.scene ? [1, 1, 1] : (LOOKS[z.theme].light ?? [1, 1, 1]);
    [u.uLight[0], u.uLight[1], u.uLight[2]] = [r!, g!, b!];
    // The boss has lit his own arena.
    u.uDark = lerp(u.uDark, view.scene || view.fight === 'active' ? 0 : (z.dark ?? 0), 1 - Math.exp(-dt * 2.5));
    if (u.uDark < 0.01) return void (u.uDark = 0);
    const { height } = this.app.screen;
    const lamps: [number, number, number, number, number][] = [];
    const add = (x: number, y: number, r2: number, warm: number, lift = 40) => {
      const s = this.toScreen(x, y);
      lamps.push([s.x / height, (s.y - lift * this.cam.zoom) / height, (r2 * this.cam.zoom) / height, warm, Math.hypot(x - this.cam.x, y * SQUASH - this.cam.y)]);
    };
    for (const p of view.players) if (p.state !== 'dead') add(p.x, p.y, 480, 0.45);
    for (const l of z.lamps) add(l.x, l.y, view.flags.includes(`lamp:${l.id}`) ? 760 : 190, 1, 90);
    for (const s of z.switches) if (s.kind === 'wick') add(s.x, s.y, view.flags.includes(s.sets) ? 860 : 120, 1, 90);
    for (const h of view.hazards) if (h.delay <= 0 && (h.kind === 'fire' || h.kind === 'blast')) add(h.x, h.y, h.r * 2.4, 1);
    for (const c of z.chests) if (!view.flags.includes(`chest:${c.id}`)) add(c.x, c.y, 130, 0.8);
    for (const e of view.enemies) if (e.hp > 0 && (e.state === 'windup' || e.state === 'active')) add(e.x, e.y, 200, 0.2);
    // Nearest first: there are only so many the shader will look at.
    lamps.sort((p, q) => p[4] - q[4]);
    u.uLamps.fill(0);
    lamps.slice(0, 16).forEach(([x, y, reach, warm], i) => u.uLamps.set([x, y, reach, warm], i * 4));
  }

  private drawPuzzle(p: Puzzle, at: number[], solved: boolean): void {
    if (!solved && this.sees(p.gate)) this.prop(`gate${p.id}`, 'patch', 0, p.gate.x, p.gate.y, 0);
    p.parts.forEach((o, i) => {
      if (!this.sees(o)) return;
      const v = at[i] ?? 0;
      let frame = 0;
      if (p.kind === 'order') frame = i * 2 + Number(solved || v > 0);
      else if (p.kind === 'turn') frame = p.faces![i]!.charCodeAt(solved ? 0 : v);
      else if (p.kind === 'lure') frame = Math.min(6, solved ? p.need! : v);
      else if (p.kind === 'echo') frame = i * 2 + Number(solved || (at[Echo.lit] === i + 1 && (at[Echo.mode] === 2 || at[Echo.wait]! > 6)));
      else if (p.kind === 'whack') frame = Number(!solved && at[Whack.up] === i + 1);
      else if (p.kind === 'path') {
        // Each one points at the next; the last points at itself being the end of it.
        const to = p.parts[i + 1] ?? p.gate;
        frame = (Math.round((Math.atan2(to.y - o.y, to.x - o.x) / TAU) * 16) + 16) % 16 + (solved || v > 0 ? 16 : 0) + (i ? 0 : 32);
      } else frame = Number(solved || v > 0);
      const flat = p.kind === 'step' || p.kind === 'lure' || p.kind === 'path';
      // Things you stand on sort beneath anyone standing on them.
      const a = this.prop(`${p.id}${i}`, p.look, frame, o.x, o.y, flat ? 0 : 42);
      if (flat) a.sprite.zIndex = o.y - 90;
      if (p.kind === 'step' && v > 0 && !solved) this.ring(o.x, o.y, 58 * (v / p.need!) + 14).stroke({ color: CREAM, width: 6, alpha: 0.9 });
      if (p.kind === 'lure' && !solved) this.ring(o.x, o.y, p.r!).stroke({ color: CREAM, width: 5, alpha: 0.35 + Math.sin(this.clock * 0.08) * 0.15 });
    });
    // How far along you are, over the top of the lot.
    const pips = solved ? 0 : p.kind === 'whack' ? (p.need ?? 5) : p.kind === 'echo' && at[Echo.mode] ? p.start!.length : 0;
    const got = p.kind === 'whack' ? at[Whack.score]! : at[Echo.length]! - 1;
    const [mx, my] = [p.parts.reduce((s, o) => s + o.x, 0) / p.parts.length, Math.min(...p.parts.map((o) => o.y)) * SQUASH - 190];
    for (let k = 0; k < pips; k++) this.air.circle(mx + (k - (pips - 1) / 2) * 30, my, 10).fill(k < got ? 0xf2c230 : CREAM).stroke({ color: INK, width: 5 });
  }

  private drawEnemy(e: EnemyView, view: View): void {
    const boss = isBoss(e);
    if (!this.sees(e, 200)) return;
    if (e.z < 0) {
      // Travelling under the cloth: only a bulge gives it away.
      const r = boss ? 92 : 38;
      const w = Math.sin(this.clock * 0.5) * 4;
      this.floor.ellipse(e.x, e.y * SQUASH - 8, r + w, (r + w) * 0.6).fill({ color: 0x2a1018, alpha: 0.5 }).stroke({ color: INK, width: 5, alpha: 0.8 });
      this.floor.ellipse(e.x - r * 0.2, e.y * SQUASH - 16, r * 0.6, r * 0.3).fill({ color: CREAM, alpha: 0.25 });
      if (boss && e.state === 'active') this.ring(e.tx, e.ty, 140).fill({ color: RED, alpha: 0.22 }).stroke({ color: INK, width: 5, alpha: 0.7 });
      return;
    }
    const c = boss ? bossCel(e as EnemyView & { kind: BossKind }, this.clock) : mobCel(e as EnemyView & { kind: MobKind }, this.clock);
    const a = this.actor(`e${e.id}`, c, e.x, e.y, e.z);
    // Turning mid-swing would mirror the weapon, so only flip between attacks.
    if (Math.abs(e.dx) > 0.12 && e.state !== 'active' && e.state !== 'recover') a.flip = Math.sign(e.dx);
    const punch = a.flash > 0 ? 1.05 : 1;
    a.sprite.scale.set(c.scale * a.flip * punch, c.scale / punch);
    if (a.flash > 0) a.sprite.tint = 0xffb59a;
    if (e.bound > 0) a.sprite.tint = 0xd9e6ff;
    this.shadow(e.x, e.y, (boss ? 116 * rigOf(e.kind as BossKind).size : 30) * (1 - e.z / 700), boss && e.z > 0 ? 0.5 : 0.3);
    if (!boss) {
      if (e.state === 'windup' && (MOBS[e.kind as MobKind].acts ?? e.kind) === 'soldier') this.slice(e.x, e.y, Math.atan2(e.dy, e.dx), 420, 0.03, RED, 0.25, 0.2);
      if (e.state === 'windup' && (MOBS[e.kind as MobKind].acts ?? e.kind) === 'popper') this.ring(e.x, e.y, 105).fill({ color: RED, alpha: 0.2 }).stroke({ color: INK, width: 4, alpha: 0.6 });
      if (e.hp < e.maxHp && e.hp > 0) {
        this.air.roundRect(e.x - 30, e.y * SQUASH - 118, 60, 9, 4).fill(INK);
        this.air.roundRect(e.x - 28, e.y * SQUASH - 116, 56 * (e.hp / e.maxHp), 5, 2).fill(0xd8432f);
      }
      return;
    }
    // Never lose track of yourself behind the big fellow.
    const hiding = view.players.some((p) => p.state !== 'dead' && p.y < e.y && e.y - p.y < 260 && Math.abs(p.x - e.x) < 120);
    if (hiding && e.state !== 'dead') a.sprite.alpha = 0.6;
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
        if (loop(this.clock, 3, 2)) this.spark('puff', e.x + Math.cos(face) * m.tell.range * Math.random(), (e.y + Math.sin(face) * m.tell.range * Math.random()) * SQUASH - 20, 1.1);
      } else if (m.pose !== 'roll' && m.pose !== 'grab' && e.t < 10) this.slice(e.x, e.y, face, m.tell.range, m.tell.half, CREAM, 0.7 - e.t * 0.06, 0.8);
    }
    if (e.state === 'active' && m.pose === 'spin') this.ring(e.x, e.y, e.radius + 42).stroke({ color: CREAM, width: 10, alpha: 0.5 });
    if (e.state === 'active' && m.pose === 'leap' && e.z > 0) this.ring(e.tx, e.ty, 165).fill({ color: RED, alpha: 0.2 }).stroke({ color: INK, width: 5, alpha: 0.7 });
  }

  private drawPlayer(p: Player, mine: boolean, online: boolean, view: View): void {
    const old = this.actors.get(`p${p.id}`);
    const back = p.dy < (old?.back ? -0.4 : -0.6);
    const drop = p.state === 'fall' ? clamp(p.t / PLAYER.fall.ticks, 0, 1) : 0;
    const a = this.actor(`p${p.id}`, heroCel(p, this.clock, back), p.x, p.y, p.state === 'zip' ? 62 + Math.sin(this.clock * 0.3) * 6 : -drop * drop * 260);
    a.back = back;
    if (drop) {
      a.sprite.scale.set(a.sprite.scale.x * (1 - drop * 0.8), a.sprite.scale.y * (1 - drop * 0.8));
      a.sprite.alpha = 1 - drop * 0.7;
      return;
    }
    if (Math.abs(p.dx) > 0.15) a.flip = Math.sign(p.dx);
    const color = slotColor(p.slot);
    if (a.flash > 0) a.sprite.tint = 0xff8f7a;
    else if (p.iframes > 0 && p.state !== 'dodge' && Math.floor(this.clock / 4) % 2) a.sprite.alpha = 0.45;
    else if (p.starch > 0) a.sprite.tint = 0xeaf2ff;
    if (p.state === 'dead') a.sprite.alpha = 0.5;
    this.shadow(p.x, p.y, 28);
    this.ring(p.x, p.y, 34).stroke({ color, width: 4, alpha: mine ? 0.95 : 0.5 });
    if (p.sugar > 0 && loop(this.clock, 9, 5) === 0 && p.moving) this.spark('star', p.x, p.y * SQUASH - 10, 0.4);
    if (mine && isStanding(p) && p.state !== 'pinned') {
      const [nx, ny] = [-p.dy, p.dx];
      const at = (f: number, s: number) => [p.x + p.dx * f + nx * s, (p.y + p.dy * f + ny * s) * SQUASH] as const;
      this.floor.poly([...at(62, 0), ...at(44, 11), ...at(44, -11)]).fill(color).stroke({ color: INK, width: 3 });
    }
    const dial = (k: number, fill: number) => {
      const y = p.y * SQUASH - 130;
      this.air.circle(p.x, y, 25).fill({ color: CREAM, alpha: 0.95 }).stroke({ color: INK, width: 4 });
      this.air.moveTo(p.x, y).arc(p.x, y, 20, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(k, 0.001, 1)).lineTo(p.x, y).fill(fill);
    };
    if (p.state === 'down') {
      const k = p.revive / PLAYER.revive.ticks;
      dial(k || p.bleed / PLAYER.bleed, k > 0 ? 0x4f8a45 : RED);
    }
    if (p.state === 'pinned') {
      dial(p.struggle / struggleNeeded(view.players.filter(isStanding).length), 0x4f8a45);
      const y = p.y * SQUASH;
      for (const [x0, y0, x1, y1] of [[-42, -52, 42, 6], [42, -52, -42, 6], [-46, -22, 46, -26]] as const) {
        this.air.moveTo(p.x + x0, y + y0).lineTo(p.x + x1, y + y1).stroke({ color: INK, width: 8, cap: 'round' });
        this.air.moveTo(p.x + x0, y + y0).lineTo(p.x + x1, y + y1).stroke({ color: CREAM, width: 3.5, cap: 'round' });
      }
    }
    if (online || !mine) {
      if (!a.label) {
        a.label = new Text({ text: '', style: { fontFamily: 'Ranchers', fontSize: 22, fill: '#fff3d2', stroke: { color: '#1d1410', width: 6 } } });
        a.label.anchor.set(0.5, 1);
        this.sparks.addChild(a.label);
      }
      a.label.text = p.name;
      a.label.position.set(p.x, p.y * SQUASH - 160);
    }
  }

  private drawThreads(view: View): void {
    const standing = view.players.filter((p) => p.state !== 'dead');
    const taut = new Set([...tautThreads(view.players)].map(([a, b]) => `${a.id}-${b.id}`));
    for (let i = 0; i < standing.length; i++) {
      for (let j = i + 1; j < standing.length; j++) {
        const a = standing[i]!;
        const b = standing[j]!;
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        const tight = taut.has(`${a.id}-${b.id}`);
        if (d > PLAYER.thread.range && !tight) continue;
        const [ay, by] = [a.y * SQUASH - 48, b.y * SQUASH - 48];
        // Slack thread droops; pull it and it sings.
        const sag = tight ? Math.sin(this.clock * 1.9) * 5 : 46 * (1 - d / PLAYER.thread.range) + 8;
        const mid = [(a.x + b.x) / 2, (ay + by) / 2 + sag * (tight ? 1 : 2)] as const;
        const ready = a.state === 'thread' || b.state === 'thread';
        this.air.moveTo(a.x, ay).quadraticCurveTo(mid[0], mid[1], b.x, by).stroke({ color: INK, width: tight ? 10 : 4.5, alpha: tight ? 1 : 0.5 });
        this.air.moveTo(a.x, ay).quadraticCurveTo(mid[0], mid[1], b.x, by).stroke({ color: tight ? 0xffffff : ready ? PINK : CREAM, width: tight ? 5 : 2, alpha: tight ? 1 : 0.8 });
      }
    }
  }

  /** Pins and thread close the arena while a fight is on. */
  private drawGate(view: View): void {
    const a = view.fight === 'active' ? arenaOf(view) : null;
    if (!a) return;
    const n = Math.round(a.r / 17);
    const at = (i: number, up: number): [number, number] => {
      const q = (i / n) * TAU;
      return [a.x + Math.cos(q) * (a.r + 14), (a.y + Math.sin(q) * (a.r + 14)) * SQUASH - up];
    };
    for (const [up, color] of [[24, CREAM], [44, 0xd8432f]] as const) {
      for (const [width, c] of [[7, INK], [3, color]] as const) {
        for (let i = 0; i < n; i++) {
          const [x0, y0] = at(i, up);
          const [x1, y1] = at(i + 1, up);
          const w = Math.sin(this.clock * 0.09 + i * 1.7) * 6 + 5;
          this.air.moveTo(x0, y0).quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + w, x1, y1).stroke({ color: c, width });
        }
      }
    }
    for (let i = 0; i < n; i++) {
      const [x, y] = at(i, 0);
      this.air.moveTo(x, y).lineTo(x, y - 58).stroke({ color: INK, width: 9, cap: 'round' });
      this.air.moveTo(x, y).lineTo(x, y - 58).stroke({ color: 0xdfe6e4, width: 4, cap: 'round' });
      this.air.circle(x, y - 62, 9).fill(i % 2 ? 0xf2c230 : TEAL).stroke({ color: INK, width: 4 });
    }
  }

  private drawHazard(h: Hazard): void {
    const line = h.x !== h.x2 || h.y !== h.y2;
    const band = (w: number, color: number, alpha: number) =>
      this.floor.moveTo(h.x, h.y * SQUASH).lineTo(h.x2, h.y2 * SQUASH).stroke({ color, width: w, alpha, cap: 'round' });
    if (h.delay > 0) {
      const k = 1 - h.delay / Math.max(1, h.warn);
      if (line) {
        band(h.r * 2 * 0.86, RED, 0.12 + k * 0.24);
        // Dashes race along the seam as it is about to be sewn.
        const l = Math.hypot(h.x2 - h.x, h.y2 - h.y);
        for (let d = 0; d < l; d += 70) {
          const [a, b] = [d / l, Math.min(1, (d + 38) / l)];
          if (d / l > k * 1.15) break;
          this.floor.moveTo(lerp(h.x, h.x2, a), lerp(h.y, h.y2, a) * SQUASH).lineTo(lerp(h.x, h.x2, b), lerp(h.y, h.y2, b) * SQUASH).stroke({ color: CREAM, width: 9, cap: 'round' });
        }
        return;
      }
      this.ring(h.x, h.y, h.r).fill({ color: h.kind === 'puddle' ? 0x4f8fa8 : RED, alpha: 0.12 + k * 0.2 }).stroke({ color: INK, width: 5, alpha: 0.4 + k * 0.4 });
      this.ring(h.x, h.y, h.r * k).stroke({ color: CREAM, width: 5, alpha: 0.9 });
      if (h.trap === 'press' || h.trap === 'icicle') {
        // Hangs there, trembling, and comes down all at once at the end.
        const up = 420 * (1 - clamp((k - 0.8) / 0.2, 0, 1) ** 2);
        const a = this.prop(`trap${h.id}`, h.trap === 'press' ? 'stamp' : 'icicle', 0, h.x + (k > 0.4 ? Math.sin(this.clock * 1.4) * 3 : 0), h.y + (h.trap === 'press' ? h.r * 0.5 : 0), 0);
        if (h.trap === 'press') a.sprite.scale.set(a.sprite.scale.x * (h.r / 100));
        a.sprite.position.y -= up;
        a.sprite.alpha = clamp(k * 3, 0, 1);
      }
      return;
    }
    const fade = clamp(h.life / 30, 0, 1);
    if (h.trap === 'press' || h.trap === 'icicle') {
      const a = this.prop(`trap${h.id}`, h.trap === 'press' ? 'stamp' : 'icicle', 0, h.x, h.y + (h.trap === 'press' ? h.r * 0.5 : 0), 0);
      if (h.trap === 'press') a.sprite.scale.set(a.sprite.scale.x * (h.r / 100));
    }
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
        for (let i = -1; i < 2; i++) this.floor.moveTo(h.x + i * 60 - 16, h.y * SQUASH).lineTo(h.x + i * 60 + 16, h.y * SQUASH).moveTo(h.x + i * 60, h.y * SQUASH - 13).lineTo(h.x + i * 60, h.y * SQUASH + 13).stroke({ color: CREAM, width: 7, alpha: fade });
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
        const at = (f: number, s: number) => [c.x + Math.cos(q) * f - Math.sin(q) * s, (c.y + Math.sin(q) * f + Math.cos(q) * s) * SQUASH] as const;
        this.floor.poly([...at(d - 26, 0), ...at(d, 22), ...at(d, -22)]).fill(CREAM).stroke({ color: INK, width: 4 });
      }
      return;
    }
    if (r.kind === 'pads') {
      r.pts.forEach((c, i) => {
        const on = r.who.includes(i);
        this.ring(c.x, c.y, r.r * beat).fill({ color: on ? 0x4f9a4a : 0xf2c230, alpha: 0.55 }).stroke({ color: INK, width: 9 });
        this.ring(c.x, c.y, r.r * 0.7).stroke({ color: CREAM, width: 5 });
        const y = c.y * SQUASH - 120;
        this.air.circle(c.x, y, 27).fill(CREAM).stroke({ color: INK, width: 5 });
        this.air.moveTo(c.x, y).arc(c.x, y, 21, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - k)).lineTo(c.x, y).fill(k > 0.7 ? RED : 0xf2a52c);
        this.air.poly([c.x - 13, y + 34, c.x + 13, y + 34, c.x, y + 52]).fill(CREAM).stroke({ color: INK, width: 4 });
      });
      return;
    }
    const a = view.players.find((p) => p.id === r.who[0]);
    const b = view.players.find((p) => p.id === r.who[1]) ?? r.pts[0];
    if (!a || !b) return;
    const d = Math.hypot(a.x - b.x, a.y - b.y) / r.r;
    const [ay, by] = [a.y * SQUASH - 44, b.y * SQUASH - (r.who.length > 1 ? 44 : 4)];
    const sag = 60 * (1 - d) + Math.sin(this.clock * 1.4) * 4;
    for (const [width, color] of [[17, INK], [10, d > 0.75 ? 0xffffff : 0xd8432f]] as const) {
      this.air.moveTo(a.x, ay).quadraticCurveTo((a.x + b.x) / 2, (ay + by) / 2 + sag, b.x, by).stroke({ color, width: width * (1.25 - d * 0.5), cap: 'round' });
    }
    if (r.pts[0]) this.floor.circle(r.pts[0].x, r.pts[0].y * SQUASH, 16).fill(0xd8432f).stroke({ color: INK, width: 5 });
    this.air.circle((a.x + b.x) / 2, (ay + by) / 2 + sag - 36, 22).fill(CREAM).stroke({ color: INK, width: 4 });
    this.air.moveTo((a.x + b.x) / 2, (ay + by) / 2 + sag - 36).arc((a.x + b.x) / 2, (ay + by) / 2 + sag - 36, 17, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - k)).lineTo((a.x + b.x) / 2, (ay + by) / 2 + sag - 36).fill(RED);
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
      const half = s.half + 0.35;
      const from = s.a - half + half * 2 * Math.max(0, k * 1.5 - 0.5);
      const to = s.a - half + half * 2 * Math.min(1, k * 2 + 0.6);
      for (let i = 0; i <= 14; i++) {
        const u = i / 14;
        const q = lerp(from, to, u);
        const thick = Math.sin(u * Math.PI) * s.range * 0.24 * (1 - k * 0.7);
        outer.push(s.x + Math.cos(q) * s.range * 1.06, (s.y + Math.sin(q) * s.range * 1.06) * SQUASH - 34);
        inner.unshift(s.x + Math.cos(q) * (s.range - thick), (s.y + Math.sin(q) * (s.range - thick)) * SQUASH - 34);
      }
      this.air.poly([...outer, ...inner]).fill({ color: 0xfffaf0, alpha: 0.95 }).stroke({ color: s.big ? s.color : INK, width: s.big ? 7 : 4, join: 'round' });
      return true;
    });
  }

  private drawWind(view: View): void {
    const f = Math.hypot(view.wind.x, view.wind.y);
    if (f < 5) return;
    // Out on the ledge there is no ring to blow across, so it blows across whatever you can see.
    const { width, height } = this.app.screen;
    const a = arenaOf(view) ?? { x: this.cam.x, y: this.cam.y / SQUASH, r: (Math.max(width, height) / this.cam.zoom) * 0.6 };
    const [ux, uy] = [view.wind.x / f, view.wind.y / f];
    for (let i = 0; i < 22; i++) {
      const along = (((this.clock * 11 + i * 211) % (a.r * 2.2)) - a.r * 1.1);
      const side = (((i * 137) % 100) / 100 - 0.5) * a.r * 1.8;
      const [x, y] = [a.x + ux * along - uy * side, (a.y + uy * along + ux * side) * SQUASH - 60];
      this.air.moveTo(x, y).lineTo(x + ux * 90, y + uy * 90 * SQUASH).stroke({ color: CREAM, width: 5, alpha: 0.55, cap: 'round' });
    }
  }

  /** Somewhere new: forget the old place entirely. */
  private arrive(view: View): void {
    if (view.zone === this.zone) return;
    const z = zoneOf(view);
    this.hangDiscs(z);
    this.clearActors();
    this.ground.clear();
    dropCels('boss:', 'mob:', 'prop:');
    this.zone = view.zone;
    this.cam.ready = false;
    this.hole = 0;
    this.table.tint = voidColor(z);
  }
  private paintGround(view: View): void {
    const { width, height } = this.app.screen;
    const [w, h] = [width / this.cam.zoom / 2 + 30, height / this.cam.zoom / 2 + 30];
    this.ground.update(zoneOf(view), view.open, { l: this.cam.x - w, r: this.cam.x + w, t: this.cam.y - h, b: this.cam.y + h });
  }

  private hangDiscs(z: Zone): void {
    for (const old of this.discs.removeChildren()) old.destroy({ children: true });
    for (const s of this.rafts.children) s.visible = false;
    dropCels('disc:');
    for (const d of z.discs ?? []) {
      if (d.r0) {
        // Far too big for one picture. Stars let into the floor go round instead, all the way along it.
        const spin = new Container();
        const c = cel('disc:inlay', { l: -40, t: -40, r: 40, b: 40 }, 1.4, (g) => drawProp(g, 'inlay', 0));
        for (const [rad, size] of [[d.r - 40, 0.55], [(d.r + d.r0) / 2, 1.1], [d.r0 + 40, 0.55]] as const) {
          const n = Math.round((rad * TAU) / 330);
          for (let i = 0; i < n; i++) {
            const s = new Sprite(c.texture);
            s.anchor.set(0.5);
            s.scale.set(c.scale * size);
            s.position.set(Math.cos((i / n) * TAU) * rad, Math.sin((i / n) * TAU) * rad);
            s.alpha = 0.85;
            spin.addChild(s);
          }
        }
        const box = new Container();
        box.addChild(spin);
        box.position.set(d.x, d.y * SQUASH);
        box.scale.y = SQUASH;
        this.discs.addChild(box);
        continue;
      }
      const box = new Container();
      const c = cel(`disc:${d.r}`, { l: -d.r, t: -d.r, r: d.r, b: d.r }, Math.min(1, 700 / d.r), (g) => drawDisc(g, d.r));
      const s = new Sprite(c.texture);
      s.anchor.set(0.5);
      s.scale.set(c.scale);
      box.addChild(s);
      box.position.set(d.x, d.y * SQUASH);
      box.scale.y = SQUASH;
      this.discs.addChild(box);
    }
  }

  /** Hang a storybook plate. `drift` 0..1 pans it slowly. */
  private hang(key: string, card: Card, drift: number): void {
    if (key !== this.card) {
      // Each plate is four big paintings: keep one plate at a time.
      this.plate.texture = Texture.EMPTY;
      dropCels('card:');
      this.card = key;
    }
    const i = settings.calm ? 0 : loop(this.clock, 9, 4);
    const { width, height } = this.app.screen;
    this.plate.visible = true;
    const made = cel(`${key}:${i}`, { l: 0, t: 0, r: CARD.w, b: CARD.h }, 1, (c) => drawCard(c, card, i));
    this.plate.texture = made.texture;
    this.plate.scale.set(made.scale * Math.max(width / CARD.w, height / CARD.h) * (1.03 + drift * 0.08));
    this.plate.position.set(width / 2 + (drift - 0.5) * width * 0.02, height / 2);
  }
  private unhang(): void {
    this.plate.visible = false;
    if (!this.card) return;
    this.plate.texture = Texture.EMPTY;
    dropCels('card:');
    this.card = '';
    this.hole = 0;
  }

  /** The picture behind the menu. */
  drawTitle(dt: number): void {
    this.clock += dt * 60;
    this.world.visible = false;
    this.iris.clear();
    this.hang('card:title', { art: 'house', lines: [] }, settings.calm ? 0 : 0.5 + Math.sin(this.clock / 700) * 0.5);
    this.film.uniforms.uFade = this.film.uniforms.uDull = this.film.uniforms.uDark = 0;
    this.film.uniforms.uLight.fill(1);
    this.project(dt);
  }

  private drawScene(view: View): void {
    const s = view.scene;
    if (!s) return this.unhang();
    const at = sceneAt(s.id, s.t);
    const k = clamp(at.t / at.ticks, 0, 1);
    this.hang(`card:${s.id}:${at.index}`, at.card, settings.calm ? 0 : at.index % 2 ? 1 - k : k);
    // The iris closes on the last beat of each card and opens on the next.
    this.hole = Math.min(1, at.t / 30, Math.max(0, (at.ticks - at.t) / 26));
  }

  private drawIris(view: View, mine: number[], dt: number): void {
    this.iris.clear();
    if (!view.scene) this.hole = Math.min(1, this.hole + dt * 1.6);
    if (this.hole >= 1) return;
    const { width, height } = this.app.screen;
    const me = view.scene ? undefined : view.players.find((p) => mine.includes(p.id));
    const at = me ? this.toScreen(me.x, me.y) : { x: width / 2, y: height / 2 };
    const wide = Math.hypot(width, height);
    const r = Math.max(0.5, this.hole ** 1.6 * wide);
    this.iris.circle(at.x, at.y, r + wide).stroke({ color: 0x0d080b, width: wide * 2 });
  }

  draw(view: View, mine: number[], online: boolean, dt: number): void {
    this.clock += dt * 60;
    this.seen.clear();
    this.floor.clear();
    this.air.clear();
    this.world.visible = !view.scene;
    if (!view.scene) {
      this.arrive(view);
      this.frameCamera(view, mine, dt);
      this.paintGround(view);
      this.drawPlace(view);
      for (const h of view.hazards) this.drawHazard(h);
      for (const r of view.rites) this.drawRite(r, view);
      for (const r of view.rings) {
        if (r.delay > 0) continue;
        const fade = clamp(1.4 - r.r / r.max, 0.2, 1);
        for (const [w, color] of [[30, INK], [20, CREAM], [8, 0xd9703a]] as const) this.ring(r.x, r.y, r.r).stroke({ color, width: w, alpha: fade });
      }
      for (const g of view.graves) this.prop(`g${g.id}`, 'grave', loop(this.clock, 7, 6), g.x, g.y, 30);
      for (const e of view.enemies) this.drawEnemy(e, view);
      for (const p of view.players) this.drawPlayer(p, mine.includes(p.id), online, view);
      for (const b of view.projectiles) {
        const i = loop(this.clock, 4, 4);
        const a = this.actor(`b${b.id}`, cel(`shot:${b.kind}:${b.pink}:${i}`, { l: -160, t: -50, r: 120, b: 50 }, 1.5, (g) => drawShot(g, b.kind, b.pink, i)), b.x, b.y, 44);
        a.sprite.rotation = Math.atan2(b.vy * SQUASH, b.vx);
        this.shadow(b.x, b.y, b.r + 2, 0.35);
      }
      this.drawThreads(view);
      this.drawGate(view);
      this.drawWind(view);
      this.drawSmears(dt);
      this.drawAir(view);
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
    this.drawScene(view);
    this.drawIris(view, mine, dt);
    this.light(view, dt);
    const u = this.film.uniforms;
    u.uFade = lerp(u.uFade, view.wipe > 0 ? 0.85 : 0, 1 - Math.exp(-dt * 3));
    const { keeper } = zoneOf(view);
    u.uDull = lerp(u.uDull, !view.scene && keeper && !view.flags.includes(`boss:${keeper}`) ? 1 : 0, 1 - Math.exp(-dt * 1.2));
    this.project(dt);
  }

  private project(dt: number): void {
    const u = this.film.uniforms;
    u.uFrame = Math.floor(this.clock / (settings.calm ? 8 : 2.5)) % 100000;
    u.uGrain = settings.grain ? 1 : 0;
    u.uPunch *= Math.exp(-dt * 8);
    this.app.renderer.render(this.app.stage);
  }

  private clearActors(): void {
    for (const a of this.actors.values()) {
      a.sprite.destroy();
      a.label?.destroy();
    }
    this.actors.clear();
    for (const f of this.fx) f.sprite.destroy();
    this.fx = [];
    this.smears = [];
  }

  /** Forget the last game. */
  reset(): void {
    this.clearActors();
    this.world.visible = false;
    this.unhang();
    this.iris.clear();
    this.ground.clear();
    this.zone = '';
    this.cam.ready = false;
    dropCels('boss:', 'mob:');
  }
}
