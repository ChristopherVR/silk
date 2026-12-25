import { Container, Graphics, Sprite, Texture } from 'pixi.js';
import { cardTicks, lineStart, type Card, type Framing } from '../sim/story.ts';
import { cel, dropCels } from './art/cels.ts';
import { BLEED, CARD, drawSheet, sheetsOf, type Beat, type Sheet } from './art/cards.ts';
import { clamp, lerp } from '../sim/math.ts';
import { settings } from './settings.ts';

const DRIFT_FROM: Framing = [800, 450, 1.02];
const DRIFT_TO: Framing = [800, 450, 1.1];
/** Slow in, slow out, but never quite still: a camera on a crank. */
const crank = (p: number) => lerp(p, p * p * (3 - 2 * p), 0.7);
const speck = (k: number) => {
  const s = Math.sin(k * 127.1) * 43758.5453;
  return s - Math.floor(s);
};

/** Puts the storybook plates on screen: a camera, sheets of glass at different depths, weather and a frame. */
export class Stage extends Container {
  /** 0 = shut, 1 = wide open. The iris is the renderer's, shared with the game. */
  hole = 1;
  private readonly glass = new Container();
  private readonly weather = new Graphics();
  private readonly dark = new Graphics();
  private readonly bars = new Graphics();
  private sheets: { sheet: Sheet; node: Sprite | Graphics; live: Graphics | null }[] = [];
  private key = '';
  /** Whether this shot goes to black at its end. False when the next one is a plain cut. */
  closes = true;

  constructor() {
    super();
    this.addChild(this.glass, this.weather, this.dark, this.bars);
    this.visible = false;
  }

  /**
   * Show `card` as it is `t` ticks in. `clock` runs the weather and the lamps, which carry on when
   * the menu's camera turns back. `key` names the shot; `bars` closes the frame to widescreen.
   */
  show(key: string, card: Card, t: number, clock: number, width: number, height: number, bars: boolean): void {
    if (key !== this.key) this.hang(key, card);
    this.visible = true;
    const ticks = cardTicks(card);
    const p = clamp(t / ticks, 0, 1);
    const calm = settings.calm;
    const beat: Beat = { t: clock, p, since: (n) => t - lineStart(card, n) };
    const [a, b] = [card.from ?? DRIFT_FROM, card.to ?? DRIFT_TO];
    // A calm picture holds still where the shot was going to end up.
    const k = calm ? 1 : crank(p);
    // On an upright phone the picture is a strip across the middle, not a sliver blown up to fill it.
    const upright = bars && width < height;
    const fit = upright ? (width / CARD.w) * 1.3 : Math.max(width / CARD.w, height / CARD.h);
    const breath = calm ? 0 : 1;
    const look = { x: lerp(a[0], b[0], k) + Math.sin(t / 97) * 3 * breath, y: lerp(a[1], b[1], k) + Math.sin(t / 71) * 2.4 * breath, zoom: lerp(a[2], b[2], k) };
    for (const [at, { sheet, node, live }] of this.sheets.entries()) {
      const d = sheet.depth;
      const scale = fit * (1 + (look.zoom - 1) * Math.min(1.25, 0.55 + d * 0.45));
      const [sx, sy] = sheet.shift?.(beat) ?? [0, 0];
      // Zooming about the middle of the frame, plus the slide of each sheet past the lens.
      const slide = scale * Math.min(1.3, d);
      node.scale.set(scale);
      node.position.set(width / 2 - 800 * scale - (look.x - 800) * slide + sx * scale, height / 2 - 450 * scale - (look.y - 450) * slide + sy * scale);
      node.alpha = clamp(sheet.alpha?.(beat) ?? 1, 0, 1);
      if (live) {
        live.clear();
        sheet.live!(live, beat, card);
      } else if (sheet.draw) {
        const n = sheet.frames ?? 1;
        const i = sheet.pose ? sheet.pose(beat) : calm ? 0 : Math.floor(clock / 9) % n;
        const c = cel(`card:${key}:${at}:${i}`, BLEED, 1, (g) => drawSheet(g, sheet, card, i));
        (node as Sprite).texture = c.texture;
      }
    }
    this.blow(card, clock, width, height);
    // The iris closes on one shot and opens on the next; a fade is the lights; a cut is a cut.
    const open = card.open ?? 'iris';
    const [inn, out] = [clamp(t / 30, 0, 1), clamp((ticks - t) / 26, 0, 1)];
    this.hole = open === 'iris' ? inn : 1;
    this.dark.clear();
    const black = Math.max(open === 'fade' ? 1 - inn : 0, this.closes ? 1 - out : 0);
    if (black > 0) this.dark.rect(0, 0, width, height).fill({ color: 0x0d080b, alpha: black });
    this.bars.clear();
    if (bars) {
      const h = Math.max(0, (height - width / (upright ? 1.4 : 2.2)) / 2);
      if (h > 1) this.bars.rect(0, 0, width, h).rect(0, height - h, width, h).fill(0x0d080b);
    }
  }

  hide(): void {
    this.visible = false;
    if (!this.key) return;
    this.clear();
    this.key = '';
  }

  private clear(): void {
    for (const { node } of this.sheets) node.destroy();
    this.sheets = [];
    dropCels(`card:${this.key}:`);
  }

  private hang(key: string, card: Card): void {
    // A plate is a stack of big paintings, so only one is ever up.
    this.clear();
    this.key = key;
    this.sheets = sheetsOf(card).map((sheet) => {
      const live = sheet.live ? new Graphics() : null;
      const node = live ?? new Sprite(Texture.EMPTY);
      if (node instanceof Sprite) node.anchor.set(-BLEED.l / (BLEED.r - BLEED.l), -BLEED.t / (BLEED.b - BLEED.t));
      if (sheet.add) node.blendMode = 'add';
      this.glass.addChild(node);
      return { sheet, node, live };
    });
  }

  private blow(card: Card, t: number, w: number, h: number): void {
    const g = this.weather.clear();
    if (!card.weather || settings.calm) return;
    const kind = card.weather;
    const n = { snow: 170, dust: 46, embers: 54, petals: 40 }[kind];
    const k = h / 900;
    for (let i = 0; i < n; i++) {
      const [a, b, c] = [speck(i), speck(i + 500), speck(i + 900)];
      // Nearer flakes are bigger and faster.
      const near = 0.4 + c * c * 1.8;
      const wrap = (v: number) => v - Math.floor(v);
      const sway = Math.sin(t / 40 + i) * 0.012;
      if (kind === 'snow') {
        const [x, y] = [wrap(a - (t / 1500) * near + sway), wrap(b + (t / 560) * near)];
        g.circle(x * w, y * h, 3.4 * near * k).fill({ color: 0xf2f5ff, alpha: near > 1.5 ? 0.5 : 0.85 });
      } else if (kind === 'dust') {
        const [x, y] = [wrap(a + t / 5200 + sway), wrap(b - t / 6400 + Math.cos(t / 60 + i) * 0.01)];
        g.circle(x * w, y * h, 2.2 * near * k).fill({ color: 0xffeec4, alpha: 0.12 + 0.3 * Math.abs(Math.sin(t / 50 + i * 2)) });
      } else if (kind === 'embers') {
        const [x, y] = [wrap(a + sway * 2), wrap(b - (t / 700) * near)];
        g.circle(x * w, y * h, 2.6 * near * k).fill({ color: i % 3 ? 0xff7a3c : 0xffd27a, alpha: 0.75 * y });
      } else {
        const [x, y] = [wrap(a + (t / 1300) * near + sway * 2), wrap(b + (t / 1500) * near)];
        const turn = t / 24 + i;
        g.ellipse(x * w, y * h, 7 * near * k * (0.4 + Math.abs(Math.sin(turn))), 4 * near * k).fill({ color: i % 2 ? 0xffd3dc : 0xfff3df, alpha: 0.9 });
      }
    }
  }
}
