import { Container, RenderTexture, Sprite, Texture, type Renderer } from 'pixi.js';

/** Light is soft, so it is worked out on a much smaller picture and stretched. */
const SMALL = 4;

/** A round glow, bright in the middle. */
function glowTexture(): Texture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const c = canvas.getContext('2d')!;
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [at, a] of [[0, 1], [0.25, 0.78], [0.5, 0.38], [0.75, 0.1], [1, 0]] as const) g.addColorStop(at, `rgba(255,255,255,${a})`);
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
  return Texture.from(canvas);
}
/** A beam from a high window, foot at the bottom middle. */
function beamTexture(): Texture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const c = canvas.getContext('2d')!;
  c.filter = 'blur(9px)';
  const g = c.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, 'rgba(255,255,255,0)');
  g.addColorStop(0.35, 'rgba(255,255,255,.7)');
  g.addColorStop(0.8, 'rgba(255,255,255,.35)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g;
  for (const [x, w] of [[70, 34], [124, 58], [196, 20]] as const) {
    c.beginPath();
    c.moveTo(x + 12, -20);
    c.lineTo(x + 12 + w * 0.6, -20);
    c.lineTo(x + w, 250);
    c.lineTo(x - 12, 250);
    c.closePath();
    c.fill();
  }
  return Texture.from(canvas);
}

/** Colours between two, for easing the light of a room. */
export function blend(a: number, b: number, k: number): number {
  const at = (s: number) => Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * k);
  return (at(16) << 16) | (at(8) << 8) | at(0);
}

/**
 * The light in a room. Everything under `shade` is multiplied by a picture that starts at the
 * room's ambient colour and has lights added to it, so a light can only ever show the paint as it is.
 */
export class Lights {
  readonly glow = glowTexture();
  readonly beam = beamTexture();
  readonly shade = new Sprite({ blendMode: 'multiply', scale: SMALL });
  private readonly pool: Sprite[] = [];
  private readonly scene = new Container();
  private target: RenderTexture | null = null;
  private used = 0;

  begin(width: number, height: number): void {
    const [w, h] = [Math.ceil(width / SMALL), Math.ceil(height / SMALL)];
    if (!this.target) this.shade.texture = this.target = RenderTexture.create({ width: w, height: h, scaleMode: 'linear' });
    else if (this.target.width !== w || this.target.height !== h) {
      this.target.resize(w, h);
      this.shade.texture = this.target;
    }
    this.used = 0;
  }

  /** A light at a place on the page. `rx` and `ry` are how far it reaches. */
  add(x: number, y: number, rx: number, ry: number, color: number, power: number): void {
    let s = this.pool[this.used++];
    if (!s) {
      s = new Sprite({ texture: this.glow, anchor: 0.5, blendMode: 'add' });
      this.pool.push(s);
      this.scene.addChild(s);
    }
    s.visible = true;
    s.position.set(x / SMALL, y / SMALL);
    s.width = (rx * 2) / SMALL;
    s.height = (ry * 2) / SMALL;
    s.tint = color;
    s.alpha = Math.min(1, power);
  }

  render(renderer: Renderer, ambient: number): void {
    for (let i = this.used; i < this.pool.length; i++) this.pool[i]!.visible = false;
    if (this.target) renderer.render({ container: this.scene, target: this.target, clear: true, clearColor: ambient });
  }
}
