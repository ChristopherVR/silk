import { Container, Graphics, Sprite } from 'pixi.js';
import { ledgeAt, type Ledge } from '../sim/stage.ts';
import type { Arena, Zone } from '../sim/zone.ts';
import { cel, dropCels } from './art/cels.ts';
import { pen } from './art/ink.ts';
import { HUNG, STEPS, drawBoards, drawFootlight, drawHouse } from './art/sets/ledges.ts';
import { SHEET_FOOT, SHEET_TOP, setOf } from './art/sets/index.ts';
import type { SetPiece } from './art/sets/set.ts';
import { settings } from './settings.ts';

/** What the camera can see, in the stage's own units. */
export interface Seen { x: number; y: number; w: number; h: number }
interface Hung { id: string; x0: number; x1: number; box: Container; sheets: { sprite: Sprite; at: number; piece: SetPiece }[] }

/**
 * A place seen from the front row: painted sets sliding past one another, the boards, whatever hangs
 * over them, and the heads of the people in front. Everybody else is drawn by the renderer as usual.
 */
export class FrontRow {
  /** Behind everybody. */
  readonly back = new Container();
  /** In front of everybody. */
  readonly fore = new Container();
  private readonly cloths = new Container();
  private readonly steps = new Container();
  private readonly lights = new Container();
  private readonly house = new Container();
  private readonly curtain = new Graphics();
  private sets: Hung[] = [];
  private ledges: { l: Ledge; sprite: Sprite; name: string }[] = [];

  constructor() {
    this.back.addChild(this.cloths, this.steps);
    this.fore.addChild(this.lights, this.curtain, this.house);
    this.back.visible = this.fore.visible = false;
  }

  strike(): void {
    this.back.visible = this.fore.visible = false;
    for (const s of this.sets) s.box.destroy({ children: true });
    for (const box of [this.steps, this.lights, this.house]) for (const c of box.removeChildren()) c.destroy();
    this.sets = [];
    this.ledges = [];
    this.curtain.clear();
    dropCels('set:', 'step:');
  }

  hang(z: Zone): void {
    this.strike();
    if (!z.stage) return;
    this.back.visible = this.fore.visible = true;
    this.sets = z.stage.sets.map(({ id, x0, x1 }) => {
      const box = this.cloths.addChild(new Container());
      const mask = new Graphics().rect(x0, SHEET_TOP - 900, x1 - x0, 2400).fill(0xffffff);
      box.addChild(new Graphics().rect(x0, SHEET_TOP - 900, x1 - x0, 1600 - SHEET_TOP).fill(setOf(id).sky), mask);
      box.mask = mask;
      return { id, x0, x1, box, sheets: [] };
    });
    this.ledges = z.stage.ledges.map((l) => ({ l, sprite: this.steps.addChild(new Sprite()), name: l.solid ? '' : (l.look ?? 'shelf') }));
    for (const { l } of this.ledges) if (l.solid) for (let x = l.x0 + 90; x < l.x1 - 40; x += 210) {
      const c = cel('step:footlight', { l: -34, t: -34, r: 34, b: 6 }, 1.4, drawFootlight);
      this.lights.addChild(new Sprite({ texture: c.texture, anchor: c.anchor, scale: c.scale, position: { x, y: 34 } }));
    }
    const c = cel('step:house', { l: 0, t: -70, r: 1600, b: 380 }, 0.8, (g) => drawHouse(g, 1600));
    const wide = Math.max(...z.stage.sets.map((s) => s.x1));
    for (let x = -1600; x < wide * 1.3 + 1600; x += 1600) this.house.addChild(new Sprite({ texture: c.texture, scale: c.scale, position: { x, y: 0 } }));
  }

  /** The set somebody at x is standing in front of. */
  at(x: number): SetPiece {
    return setOf((this.sets.find((s) => x < s.x1) ?? this.sets.at(-1))?.id ?? '');
  }

  draw(tick: number, clock: number, cam: Seen, shut: Arena | null): void {
    const on = (x0: number, x1: number, m = 60) => x1 > cam.x - cam.w / 2 - m && x0 < cam.x + cam.w / 2 + m;
    for (const s of this.sets) {
      s.box.visible = on(s.x0, s.x1);
      if (s.box.visible) this.paint(s);
      if (!s.box.visible) continue;
      const mid = (s.x0 + s.x1) / 2;
      for (const { sprite, at, piece } of s.sheets) {
        const { depth, slide } = piece.flats[at]!;
        const q = slide && !settings.calm ? Math.sin((clock / slide.every) * Math.PI * 2) : 0;
        sprite.position.set(s.x0 + (cam.x - mid) * (1 - depth) + q * (slide?.by ?? 0), SHEET_TOP + Math.abs(q) * (slide?.dip ?? 0));
      }
    }
    this.ledges.forEach(({ l, sprite, name }, i) => {
      const at = ledgeAt(l, tick);
      sprite.visible = on(at.x0, at.x1, 200);
      if (!sprite.visible) return;
      const w = l.x1 - l.x0;
      if (!sprite.label || sprite.label === 'Sprite') {
        sprite.label = 'cut';
        const top = HUNG.has(name) || name === 'battlement' ? SHEET_TOP - 240 : -40;
        const butts = (x: number) => this.ledges.some((o) => o.l !== l && o.l.solid && (Math.abs(o.l.x0 - x) < 2 || Math.abs(o.l.x1 - x) < 2));
        // The ropes are a long thin picture, so they are painted a little coarser.
        const c = name
          ? cel(`step:${name}:${w}`, { l: -30, t: top, r: w + 30, b: name === 'boat' ? 300 : 130 }, 1.2, (g) => (STEPS[name] ?? STEPS.shelf!)(g, w, pen(w)))
          : cel(`step:boards:${i}`, { l: -6, t: -20, r: w + 6, b: 700 }, 1, (g) => drawBoards(g, w, 700, !butts(l.x0), !butts(l.x1)));
        sprite.texture = c.texture;
        sprite.anchor.copyFrom(c.anchor);
        sprite.scale.set(c.scale);
      }
      sprite.position.set(at.x0, at.y);
    });
    // Nearer than the stage, so they slide past faster; and low, so nobody has to look round a hat.
    this.house.position.set(-(cam.x * 0.3), 104);
    this.curtain.clear();
    if (shut) this.close(shut, clock);
  }

  private paint(s: Hung): void {
    if (s.sheets.length) return;
    const piece = setOf(s.id);
    const w = s.x1 - s.x0;
    s.sheets = piece.flats.map((f, at) => {
      const spare = f.slide ? Math.abs(f.slide.by) + 60 : 0;
      const c = cel(`set:${s.id}:${at}`, { l: -spare, t: SHEET_TOP, r: w + spare, b: SHEET_FOOT }, f.depth < 0.5 ? 0.6 : 0.8, (g) => f.paint(g, w, pen(at * 13 + w)));
      const sprite = s.box.addChild(new Sprite({ texture: c.texture, scale: c.scale, anchor: { x: c.anchor.x, y: 0 } }));
      return { sprite, at, piece };
    });
  }

  /** The house curtains, drawn in as far as the fight goes. */
  private close(a: Arena, clock: number): void {
    const g = this.curtain;
    for (const s of [-1, 1]) {
      const x = a.x + s * (a.r + 6);
      for (let k = 2; k >= 0; k--) {
        const [near, far] = [x + s * k * 46, x + s * (k * 46 + 60)];
        const w = Math.sin(clock / 40 + k * 1.4) * 5;
        g.moveTo(near, -1500).bezierCurveTo(near + w, -700, near - w, -300, near + w, 16).lineTo(far, 16).lineTo(far, -1500).closePath()
          .fill(k % 2 ? 0xa82c30 : 0xc23a34).stroke({ color: 0x1d1410, width: 6 });
        g.moveTo(near + w, 6).lineTo(far, 6).stroke({ color: 0xe8bd4a, width: 11 });
      }
    }
  }
}
