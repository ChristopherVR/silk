import { BlurFilter, Container, Graphics, Sprite, type Texture } from 'pixi.js';
import type { Shape } from '../sim/shape.ts';
import type { Ledge } from '../sim/stage.ts';
import { clamp } from '../sim/math.ts';
import { px, py, SQUASH } from './iso.ts';
import { CORNER } from './art/rim.ts';
import type { Pt } from './art/ink.ts';
import { contact, shadowRay, turnedShadow, type Source } from './shadow.ts';

/** The stencil follows the actual cloth. Keep the hole in a ring local to that ring,
 * so another path across it still catches shadows. */
function surface(g: Graphics, f: Shape): void {
  switch (f.kind) {
    case 'rect':
      g.roundRect(f.x0, f.y0, f.x1 - f.x0, f.y1 - f.y0, CORNER).fill(0xffffff);
      break;
    case 'circle':
      g.circle(f.x, f.y, f.r).fill(0xffffff);
      break;
    case 'ring':
      g.circle(f.x, f.y, f.r).fill(0xffffff).circle(f.x, f.y, f.r0).cut();
      break;
    case 'lane':
      g.moveTo(f.x, f.y).lineTo(f.x2, f.y2).stroke({ color: 0xffffff, width: 2 * f.r, cap: 'round' });
      break;
  }
}

interface Caster {
  x: number;
  y: number;
  sprite: Sprite;
  r: number;
  cast: boolean;
  soles?: readonly Pt[];
}

/** Shadows are all laid flat first. The parent tilts them towards the camera once.
 * Only the silhouettes share a blur pass. Contact is a separate soft spot at the feet. */
export class Shadows {
  readonly layer = new Container();
  private readonly shade = new Container();
  private readonly pools = new Container();
  private readonly silhouettes = new Container();
  private readonly feet = new Container();
  private readonly stencil = new Container();
  private readonly cloth = new Graphics();
  private readonly boats = new Graphics();
  private readonly glow: Texture;
  private readonly casters: Caster[] = [];
  private used = 0;
  private front = false;

  constructor(glow: Texture) {
    this.glow = glow;
    this.silhouettes.filters = [new BlurFilter({ strength: 2.15, resolution: 0.5, quality: 1, kernelSize: 5 })];
    this.cloth.rotation = Math.PI / 4;
    this.stencil.addChild(this.cloth, this.boats);
    this.shade.addChild(this.pools, this.silhouettes, this.feet);
    this.layer.addChild(this.stencil, this.shade);
    this.shade.mask = this.stencil;
    this.layer.scale.y = SQUASH;
  }

  dress(floor: Shape[]): void {
    this.cloth.clear();
    for (const f of floor) surface(this.cloth, f);
  }

  begin(front: boolean): void {
    if (this.front !== front) {
      this.front = front;
      this.shade.mask = front ? null : this.stencil;
      this.stencil.visible = !front;
      this.layer.scale.y = front ? 1 : SQUASH;
    }
    this.boats.clear();
    this.used = 0;
    this.casters.length = 0;
  }

  /** A platform at its actual visible radius, including a petal as it folds away. */
  raft(x: number, y: number, r: number, bob: number): void {
    this.boats.circle(px(x, y), (py(x, y) + bob) / SQUASH, r).fill(0xffffff);
  }

  /** Defer until flips, scale, hops and fading have been applied to this pose. */
  add(sprite: Sprite, x: number, y: number, r: number, cast = true, soles?: readonly Pt[]): void {
    if (!this.front && r > 0) this.casters.push({ sprite, x, y, r, cast, soles });
  }

  private spot(x: number, y: number, rx: number, ry: number, alpha: number): void {
    if (alpha < 0.012) return;
    const spot = (this.feet.children[this.used++] as Sprite | undefined)
      ?? this.feet.addChild(new Sprite({ texture: this.glow, tint: 0x190d22, anchor: 0.5 }));
    spot.visible = true;
    spot.position.set(x, y);
    spot.setSize(rx * 2, ry * 2);
    spot.alpha = alpha;
  }

  /** A front-facing stage has only the narrow strip along the top of the board. */
  below(board: Ledge, x: number, feet: number, r: number): void {
    const lift = Math.max(0, board.y - feet);
    const w = Math.min(r * 1.6 + lift * 0.04, (board.x1 - board.x0) / 2);
    const cx = clamp(x, board.x0 + w, board.x1 - w);
    const falloff = Math.max(0, 1 - Math.abs(cx - x) / w);
    this.spot(cx, board.y + 3, w, r * 0.29, 0.74 * falloff / (1 + lift / 130));
  }

  finish(lights: readonly Source[], dark: number): void {
    // Reflected light belongs on the boards, behind the cast and its contact.
    // It follows the same cloth mask, so a window cannot light thin air.
    this.pools.visible = !this.front;
    if (!this.front) {
      lights.forEach(({ x, y, radius, kind, gain }, i) => {
        const light = (this.pools.children[i] as Sprite | undefined)
          ?? this.pools.addChild(new Sprite({ texture: this.glow, blendMode: 'add', anchor: 0.5 }));
        light.visible = true;
        light.position.set(px(x, y), py(x, y) / SQUASH);
        const w = kind === 'door' ? 310 : kind === 'lamp' ? 660 : Math.min(550, radius);
        light.setSize(w, w);
        light.tint = kind === 'door' ? 0xffdc99 : 0xff9c39;
        light.alpha = gain * ((kind === 'lamp' ? 0.23 : 0.13) + dark * 0.06);
      });
      for (let i = lights.length; i < this.pools.children.length; i++) this.pools.children[i]!.visible = false;
    }
    let n = 0;
    for (const { x, y, sprite, r, cast, soles } of this.casters) {
      const u = px(x, y), v = py(x, y) / SQUASH;
      const lift = Math.max(0, v * SQUASH - sprite.y);
      const { size, alpha } = contact(r, lift);
      const weight = alpha * sprite.alpha;
      this.spot(u, v, size, size * (soles?.length ? .48 : .77), weight);
      if (soles) for (const [x, y] of soles) {
        const dx = x * Math.sign(sprite.scale.x);
        const a = sprite.rotation;
        const across = a ? dx * Math.cos(a) - y * Math.sin(a) : dx;
        const down = a ? dx * Math.sin(a) + y * Math.cos(a) : y;
        const planted = 1 - Math.min(1, Math.max(0, lift - down) / 18);
        this.spot(u + across, v, r * .75, r * .28, planted * weight * 1.15);
      }
      if (!cast) continue;
      const ray = shadowRay(lights, x, y, dark);
      const opacity = ray.alpha * sprite.alpha / (1 + lift / 135);
      if (opacity < 0.016) continue;
      // At grazing angles the projected card is edge-on. Keep the depth of
      // the object as a soft penumbra under the centre of its mass.
      const side = Math.max(0, 1 - Math.abs(ray.v) / .52);
      const mid = lift + (r > 78 ? r * 1.3 : r * 1.85);
      if (side) this.spot(u + mid * ray.u, v + mid * ray.v, r * 2.2, r, opacity * side);
      const s = (this.silhouettes.children[n++] as Sprite | undefined)
        ?? this.silhouettes.addChild(new Sprite({ tint: 0x0c0615 }));
      s.visible = true;
      s.texture = sprite.texture;
      s.anchor.copyFrom(sprite.anchor);
      s.position.set(u + lift * ray.u, v + lift * ray.v);
      if (sprite.rotation) {
        const axes = turnedShadow(sprite.rotation, ray);
        s.rotation = axes.rotation;
        s.skew.y = axes.tilt - axes.rotation;
        s.scale.set(sprite.scale.x * axes.width, sprite.scale.y * axes.height);
      } else {
        // Upright cels share the original foot line.
        s.rotation = Math.atan2(ray.u, -ray.v);
        s.skew.y = -s.rotation;
        s.scale.set(sprite.scale.x, sprite.scale.y * ray.reach);
      }
      s.alpha = opacity;
    }
    this.silhouettes.visible = n > 0;
    for (let i = n; i < this.silhouettes.children.length; i++) this.silhouettes.children[i]!.visible = false;
    for (let i = this.used; i < this.feet.children.length; i++) this.feet.children[i]!.visible = false;
  }
}
