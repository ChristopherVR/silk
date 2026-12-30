import { Container, Matrix, Sprite, type Graphics } from 'pixi.js';
import type { FxKind } from './art/props.ts';
import { TAU, clamp } from '../sim/math.ts';
import { Echo, Whack, puzzleFlag, type Puzzle } from '../sim/puzzles.ts';
import { blinkLeft, rideAt } from '../sim/terrain.ts';
import { SPRING_R, curioAt, type Zone } from '../sim/zone.ts';
import { cel, dropCels } from './art/cels.ts';
import { LIVELY } from './art/found.ts';
import { drawDisc } from './art/ground.ts';
import { lookOf } from './art/looks/index.ts';
import type { Air } from './art/looks/look.ts';
import { drawProp } from './art/props.ts';
import { ONTO_FLOOR, SQUASH, isFront, px, py } from './iso.ts';
import type { View } from './session.ts';
import { settings } from './settings.ts';
import { drawSnags } from './snags.ts';
import type { Shadows } from './shadows.ts';
import { POST, SAG } from './ribbon.ts';

const INK = 0x1d1410;
const CREAM = 0xfff3d2;
const PINK = 0xff7fb0;
/** Pictures of things seen from above were drawn for a floor this flat. */
const DRAWN_FLAT = 0.72;

/** The parts of the renderer that a fixture may draw with. */
export interface Easel {
  readonly shadows: Pick<Shadows, 'raft'>;
  readonly floor: Graphics;
  readonly air: Graphics;
  readonly clock: number;
  prop(key: string, kind: string, i: number, x: number, y: number, shadow?: number): { sprite: Sprite };
  ring(x: number, y: number, r: number): Graphics;
  sees(o: { x: number; y: number }, m?: number): boolean;
  spark(kind: FxKind, x: number, y: number, scale?: number, hold?: number): void;
}

const loop = (t: number, hold: number, n: number) => Math.floor(Math.max(0, t) / hold) % n;
const [A, B, C, D] = ONTO_FLOOR;

/** Whatever a place is fitted with that moves, turns, or wants solving. */
export class Fixtures {
  /** Turning floors. Each is lying on the floor with a spinning picture in it. */
  readonly discs = new Container();
  /** Boats, trucks and the floors that come and go: under everyone's feet, over everything else. */
  readonly rafts = new Container();
  /** Springs that have just gone off, by roughly where they are. */
  private readonly sprung: { x: number; y: number; tick: number }[] = [];
  private readonly on: Easel;

  constructor(on: Easel) {
    this.on = on;
  }

  /** A spring has gone off here. */
  sprang(x: number, y: number): void {
    this.sprung.push({ x, y, tick: this.on.clock });
  }

  /** Put everything away. The rafts' pictures are about to be let go of, so the rafts go too. */
  clear(): void {
    for (const old of [...this.discs.removeChildren(), ...this.rafts.removeChildren()]) old.destroy({ children: true });
    this.sprung.length = 0;
  }

  /** Somewhere new: put the old place's things away and hang this one's. */
  hang(z: Zone): void {
    this.clear();
    this.rafts.visible = this.discs.visible = !isFront();
    dropCels('disc:');
    for (const d of z.discs ?? []) {
      const box = new Container();
      box.setFromMatrix(new Matrix(A, B, C, D, px(d.x, d.y), py(d.x, d.y)));
      const spin = box.addChild(new Container());
      if (d.r0) {
        // Far too big for one picture. Stars let into the floor go round instead, all the way along it.
        const c = cel('disc:inlay', { l: -40, t: -40, r: 40, b: 40 }, 1.4, (g) => drawProp(g, 'inlay', 0));
        for (const [rad, size] of [[d.r - 40, 0.55], [(d.r + d.r0) / 2, 1.1], [d.r0 + 40, 0.55]] as const) {
          const n = Math.round((rad * TAU) / 330);
          for (let i = 0; i < n; i++) spin.addChild(new Sprite({ texture: c.texture, anchor: 0.5, scale: c.scale * size, alpha: 0.85, position: { x: Math.cos((i / n) * TAU) * rad, y: Math.sin((i / n) * TAU) * rad } }));
        }
      } else {
        const c = cel(`disc:${d.r}`, { l: -d.r, t: -d.r, r: d.r, b: d.r }, Math.min(1, 700 / d.r), (g) => drawDisc(g, d.r));
        spin.addChild(new Sprite({ texture: c.texture, anchor: 0.5, scale: c.scale }));
      }
      this.discs.addChild(box);
    }
  }

  draw(z: Zone, view: View): void {
    this.drawFloors(z, view.now);
    this.drawBelts(z, view.now);
    this.drawSprings(z);
    this.drawRibbons(z);
    this.drawCurios(z, view);
    drawSnags(this.on, z, view);
    z.puzzles?.forEach((p, i) => this.drawPuzzle(p, view.puzzles[i] ?? [], view.flags.includes(puzzleFlag(p))));
  }

  private drawFloors(z: Zone, now: number): void {
    const { on } = this;
    z.discs?.forEach((d, i) => {
      const box = this.discs.children[i];
      if (box?.children[0]) box.children[0].rotation = (d.spin * now) / 60;
    });
    let n = 0;
    const raft = (look: string, x: number, y: number, r: number, alpha = 1, bob = 0): void => {
      on.shadows.raft(x, y, r, bob);
      const s = (this.rafts.children[n++] as Sprite | undefined) ?? this.rafts.addChild(new Sprite());
      const c = cel(`prop:${look}`, { l: -125, t: -100, r: 125, b: 100 }, 1.4 * Math.min(2, r / 97), (g) => drawProp(g, look, 0));
      s.texture = c.texture;
      s.anchor.set(c.anchor.x, c.anchor.y);
      const k = (c.scale * r) / 97;
      s.scale.set(k, (k * SQUASH) / DRAWN_FLAT);
      s.position.set(px(x, y), py(x, y) + bob);
      s.alpha = alpha;
      s.visible = true;
    };
    z.blinks?.forEach((b) => {
      if (b.at.kind !== 'circle' || !on.sees(b.at, b.at.r)) return;
      const { x, y, r } = b.at;
      const left = blinkLeft(b, now);
      on.ring(x, y, r - 16).stroke({ color: CREAM, width: 5, alpha: 0.3 });
      if (!left) {
        // Nearly back: it draws itself in.
        const due = b.every - ((((now + b.from) % b.every) + b.every) % b.every);
        if (due < 60) on.ring(x, y, (r - 16) * (1 - due / 60)).fill({ color: PINK, alpha: 0.35 });
        return;
      }
      const going = left < 60;
      const tremble = going && !settings.calm ? Math.sin(now * 1.7) * 3 : 0;
      raft('petal', x + tremble, y - tremble, r * Math.min(1, left / 14, (b.on - left) / 10 + 0.3), going ? 0.6 + Math.sin(now * 0.5) * 0.25 : 1);
    });
    z.rides?.forEach((q, i) => {
      const at = rideAt(q, now);
      if (!on.sees(at, q.r)) return;
      if (q.hits) {
        const next = rideAt(q, now + 4);
        const { sprite } = on.prop(`ride${i}`, 'engine', loop(on.clock, 4, 4), at.x + 17, at.y + 17, 96);
        sprite.scale.x *= px(next.x - at.x, next.y - at.y) < -1 ? -1.25 : 1.25;
        sprite.scale.y *= 1.25;
        return;
      }
      if (!q.loop) {
        const was = rideAt(q, now - 3);
        const dx = at.x - was.x, dy = at.y - was.y;
        const d = Math.hypot(dx, dy), speed = Math.min(1, d / 23);
        for (let k = 0; k < 2; k++) {
          const out = (now * 0.42 + k * 29) % 58;
          on.ring(at.x, at.y, q.r + 6 + out).stroke({ color: 0xffffff, width: 4, alpha: (0.42 - speed * 0.32) * (1 - out / 58) });
        }
        // Foam streams down the sides towards the stern, then breaks into bubbles.
        if (d > 1) for (const side of [-1, 1]) {
          const wake = (back: number, out: number) => {
            const x = at.x - (dx * back + side * dy * out) / d;
            const y = at.y + (side * dx * out - dy * back) / d;
            return [px(x, y), py(x, y)] as const;
          };
          for (const [w, color] of [[13, 0x87dae2], [5, 0xffffff]] as const) {
            on.floor.moveTo(...wake(-66, q.r - 11)).quadraticCurveTo(...wake(52, q.r + 9), ...wake(174, q.r + 68))
              .stroke({ width: w, color, alpha: 0.66 * speed, cap: 'round' });
          }
          for (let j = 0; j < 6; j++) {
            const phase = (now * 0.022 + j * 0.167) % 1;
            const [x, y] = wake(72 + phase * 275, q.r + 15 + 76 * phase + Math.sin(i + j * 9) * 24);
            on.floor.circle(x, y, 3 + (j * 7) % 9).stroke({ width: 3, color: 0xffffff, alpha: 0.77 * (1 - phase) * speed });
          }
        }
      }
      raft(q.look === 'soap' ? 'soapraft' : q.look, at.x, at.y, q.r, 1, q.loop ? 0 : Math.sin(now * 0.05 + i) * 4);
    });
    for (let k = n; k < this.rafts.children.length; k++) this.rafts.children[k]!.visible = false;
  }

  private drawBelts(z: Zone, now: number): void {
    const { floor } = this.on;
    const flat = (pts: number[][]) => pts.flatMap(([x, y]) => [px(x!, y!), py(x!, y!)]);
    z.belts?.forEach((b) => {
      const [w, h] = [b.x1 - b.x0, b.y1 - b.y0];
      if (!this.on.sees({ x: b.x0 + w / 2, y: b.y0 + h / 2 }, Math.max(w, h))) return;
      floor.poly(flat([[b.x0, b.y0], [b.x1, b.y0], [b.x1, b.y1], [b.x0, b.y1]])).fill({ color: 0x3b2430, alpha: 0.42 });
      const sideways = Math.abs(b.vx) > Math.abs(b.vy);
      const [long, wide, v] = sideways ? [w, h, b.vx] : [h, w, b.vy];
      const way = Math.sign(v);
      // Chevrons, moving exactly as fast as the floor does.
      for (let k = 0; k * 70 < long; k++) {
        const at = (((k * 70 + (now / 60) * v) % long) + long) % long;
        const [tip, back] = [clamp(at + way * 14, 0, long), clamp(at - way * 14, 0, long)];
        const pts = [[back, wide * 0.24], [tip, wide * 0.5], [back, wide * 0.76]].map(([l, s]) => (sideways ? [b.x0 + l!, b.y0 + s!] : [b.x0 + s!, b.y0 + l!]));
        floor.poly(flat(pts), false).stroke({ color: CREAM, width: 8, alpha: 0.5, cap: 'round', join: 'round' });
      }
    });
  }

  private drawSprings(z: Zone): void {
    const { on } = this;
    const tick = on.clock;
    while (this.sprung.length && tick - this.sprung[0]!.tick >= 30) this.sprung.shift();
    z.springs?.forEach((s, i) => {
      if (!on.sees(s, Math.hypot(s.tx - s.x, s.ty - s.y))) return;
      const hit = this.sprung.findLast(p => Math.hypot(p.x - s.x, p.y - s.y) < SPRING_R + 1);
      const beat = hit ? Math.floor((tick - hit.tick) / 3) + 1 : 0;
      on.prop(`spring${i}`, 'boinger', beat, s.x + 4, s.y + 4, 38).sprite.zIndex = s.x + s.y - 60;
      // A dotted line through the air to where it will put you down.
      const [x0, y0, dx, dy] = [px(s.x, s.y), py(s.x, s.y), px(s.tx - s.x, s.ty - s.y), py(s.tx - s.x, s.ty - s.y)];
      for (let k = 1; k < 12; k++) {
        const f = (k + (tick / 26) % 1) / 12.5;
        on.floor.ellipse(x0 + dx * f, y0 + dy * f - 420 * f * (1 - f), 6, 5).fill({ color: CREAM, alpha: 0.6 });
      }
      on.ring(s.tx, s.ty, 46).stroke({ color: CREAM, width: 5, alpha: 0.5 });
    });
  }

  private drawRibbons(z: Zone): void {
    const { on } = this;
    z.zips?.forEach((l, i) => {
      if (!on.sees({ x: (l.x + l.tx) / 2, y: (l.y + l.ty) / 2 }, Math.hypot(l.tx - l.x, l.ty - l.y) / 2)) return;
      for (const [k, x, y] of [[0, l.x, l.y], [1, l.tx, l.ty]] as const) {
        const { sprite } = on.prop(`zip${i}.${k}`, 'bollard', 0, x, y, 42);
        sprite.scale.set(sprite.scale.x * 1.25, sprite.scale.y * 1.51);
        sprite.zIndex -= 24;
        on.ring(x, y, 44).stroke({ color: CREAM, width: 5, alpha: 0.4 + Math.sin(on.clock * 0.08) * 0.2 });
      }
      const top = (x: number, y: number) => [px(x, y), py(x, y) - POST] as const;
      const [[ax, ay], [bx, by]] = [top(l.x, l.y), top(l.tx, l.ty)];
      for (const [w, color, offset] of [[14, INK, 0], [9, 0xa31b28, 0], [5, 0xeb4027, -1], [1.8, 0xffba76, -3]] as const) {
        on.air.moveTo(ax, ay + offset).quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 + 2 * SAG + offset, bx, by + offset).stroke({ color, width: w, cap: 'round' });
      }
      for (const [x, y] of [[ax, ay], [bx, by]] as const) {
        on.air.circle(x, y, 11).fill(0xd89532).stroke({ color: INK, width: 3 });
        on.air.circle(x, y, 6).fill(0x853d23).stroke({ color: 0xffdc7a, width: 2 });
        on.air.circle(x - 2, y - 3, 2.5).fill(CREAM);
      }
    });
  }

  private drawCurios(z: Zone, view: View): void {
    const { on } = this;
    const has = (f: string) => view.flags.includes(f);
    z.curios?.forEach((c) => {
      // Whoever is looked for goes home once found. Things stay where they are.
      if ((c.needs && !has(c.needs)) || (c.takes && has(`curio:${c.id}`))) return;
      const look = c.look ?? c.id;
      const [n, hold] = LIVELY[look] ?? [1, 1];
      const at = curioAt(c, view.flags);
      if (!on.sees(at)) return;
      on.prop(`curio${c.id}`, look, loop(on.clock, hold, n), at.x, at.y, 46);
      // A glint now and then, until somebody has had a look.
      if (!has(`curio:${c.id}`) && Math.random() < 0.012) on.spark('star', px(at.x, at.y) + (Math.random() - 0.5) * 50, py(at.x, at.y) - 40 - Math.random() * 40, 0.4, 5);
    });
  }

  private drawPuzzle(p: Puzzle, at: number[], solved: boolean): void {
    const { on } = this;
    if (!solved && on.sees(p.gate)) on.prop(`gate${p.id}`, 'patch', 0, p.gate.x, p.gate.y, 0);
    p.parts.forEach((o, i) => {
      if (!on.sees(o)) return;
      const v = at[i] ?? 0;
      let frame = 0;
      if (p.kind === 'order') frame = i * 2 + Number(solved || v > 0);
      else if (p.kind === 'turn') frame = p.faces![i]!.charCodeAt(solved ? 0 : v);
      else if (p.kind === 'lure') frame = Math.min(6, solved ? p.need! : v);
      else if (p.kind === 'echo') frame = i * 2 + Number(solved || (at[Echo.lit] === i + 1 && (at[Echo.mode] === 2 || at[Echo.wait]! > 6)));
      else if (p.kind === 'whack') frame = Number(!solved && at[Whack.up] === i + 1);
      else if (p.kind === 'path') {
        // Each one points at the next, as it looks from here; the last points at the way out.
        const to = p.parts[i + 1] ?? p.gate;
        const a = Math.atan2(py(to.x - o.x, to.y - o.y), px(to.x - o.x, to.y - o.y));
        frame = (Math.round((a / TAU) * 16) + 16) % 16 + (solved || v > 0 ? 16 : 0) + (i ? 0 : 32);
      } else frame = Number(solved || v > 0);
      const flat = p.kind === 'step' || p.kind === 'lure' || p.kind === 'path';
      // Things you stand on sort beneath anyone standing on them.
      const { sprite } = on.prop(`${p.id}${i}`, p.look, frame, o.x, o.y, flat ? 0 : 42);
      if (flat) sprite.zIndex = o.x + o.y - 130;
      if (p.kind === 'step' && v > 0 && !solved) on.ring(o.x, o.y, 58 * (v / p.need!) + 14).stroke({ color: CREAM, width: 6, alpha: 0.9 });
      if (p.kind === 'lure' && !solved) on.ring(o.x, o.y, p.r!).stroke({ color: CREAM, width: 5, alpha: 0.35 + Math.sin(on.clock * 0.08) * 0.15 });
    });
    // How far along you are, over the top of the lot.
    const pips = solved ? 0 : p.kind === 'whack' ? (p.need ?? 5) : p.kind === 'echo' && at[Echo.mode] ? p.start!.length : 0;
    const got = p.kind === 'whack' ? at[Whack.score]! : at[Echo.length]! - 1;
    const mx = p.parts.reduce((s, o) => s + px(o.x, o.y), 0) / p.parts.length;
    const my = Math.min(...p.parts.map((o) => py(o.x, o.y))) - 190;
    for (let k = 0; k < pips; k++) on.air.circle(mx + (k - (pips - 1) / 2) * 30, my, 10).fill(k < got ? 0xf2c230 : CREAM).stroke({ color: INK, width: 5 });
  }

  /** What hangs in the air here. Worked out from the clock alone, so there is nothing to keep. */
  drawAir(view: View, z: Zone, cam: { x: number; y: number; zoom: number }, width: number, height: number): void {
    const kind = lookOf(z).air;
    if (!kind || settings.calm) return;
    const { air, clock: t } = this.on;
    const [w, h] = [width / cam.zoom + 160, height / cam.zoom + 160];
    const [many, vx, vy] = AIR[kind];
    const wind = px(view.wind.x, view.wind.y) * 0.05;
    const wrap = (v: number, n: number) => ((v % n) + n) % n;
    for (let i = 0; i < many; i++) {
      const deep = 0.6 + ((i * 37) % 50) / 50;
      const sway = Math.sin(t * 0.02 + i * 2.1) * 30;
      const x = cam.x - w / 2 + wrap(i * 397.3 + t * (vx + wind) * deep + sway - cam.x * (deep - 0.4) * 0.4, w);
      const y = cam.y - h / 2 + wrap(i * 263.7 + t * vy * deep - cam.y * (deep - 0.4) * 0.4, h);
      const near = 0.5 + 0.5 * Math.sin(t * 0.06 + i * 1.7);
      if (kind === 'snow') air.circle(x, y, 3 + deep * 3.4).fill({ color: 0xffffff, alpha: 0.9 });
      else if (kind === 'bubbles') air.circle(x, y, 7 + deep * 11).fill({ color: 0xffffff, alpha: 0.14 }).stroke({ color: 0xffffff, width: 3, alpha: 0.75 }).circle(x - 4 * deep, y - 5 * deep, 3).fill({ color: 0xffffff, alpha: 0.9 });
      else if (kind === 'sparks') air.moveTo(x, y).lineTo(x + 4, y + 13 * deep).stroke({ color: i % 3 ? 0xffa53a : 0xffe08a, width: 4, alpha: near });
      else if (kind === 'embers') air.circle(x, y, 3 + deep * 2).fill({ color: 0xbfe8a0, alpha: near * 0.8 });
      else if (kind === 'glitter') air.star(x, y, 4, 9 * deep * near + 1, 2.4).fill({ color: 0xfff0b8, alpha: near });
      else air.circle(x, y, 2.4 + deep * 2.4).fill({ color: 0xf4e2b8, alpha: 0.18 + near * 0.4 });
    }
  }
}

/** How many, and how they drift. */
const AIR: Record<Air, [number, number, number]> = { bubbles: [26, 0.2, -1.1], crumbs: [18, 0.3, 0.3], sparks: [26, 0.5, -1.9], embers: [20, 0.2, -0.25], glitter: [26, 0, 0.7], snow: [90, -1.5, 2.5] };
