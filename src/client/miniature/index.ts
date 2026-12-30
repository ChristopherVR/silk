import { Container, RenderTexture, Sprite, Texture, type WebGLRenderer as Pixi } from 'pixi.js';
import { cardTicks, SCENES } from '../../sim/story.ts';
import { beat, Shot } from '../stage/plan.ts';
import { Auditorium } from './auditorium.ts';
import { Advice } from './advice.ts';
import { Awakening } from './awakening.ts';
import { Prologue } from './prologue.ts';
import { Lens } from './lens.ts';
import { Finale } from './finale.ts';
import { Plates } from './plates.ts';
import { Release, keeperFor } from './release.ts';

/** A second camera for the existing renderer. It shares the canvas, GPU
 * context, final colour pass, HUD and story clock with the playing field. */
export class Miniatures {
  readonly lens: Lens;
  readonly models: Plates;
  readonly layer = new Container();
  // Rotation changes the underlying texture dimensions. Keep Pixi's cached
  // sprite vertices in sync with both the size and the new camera aspect.
  readonly plate = RenderTexture.create({ width: 1, height: 1, dynamic: true });
  readonly sprite = new Sprite(this.plate);
  private readonly matte = new Sprite(Texture.WHITE);
  private prologue?: Prologue;
  private audience?: Auditorium;
  private lamp?: Awakening;
  private returnHome?: Finale;
  private released?: Release;
  private advice?: Advice;
  private last = '';
  constructor(pixi: Pixi) {
    this.lens = new Lens(pixi);
    this.models = new Plates(this.lens);
    pixi.canvas.addEventListener('webglcontextlost', () => {
      this.last = '';
      this.models.reset();
    });
    pixi.canvas.addEventListener('webglcontextrestored', () => {
      this.last = '';
    });
    this.matte.tint = 0x0e080d;
    this.layer.addChild(this.matte, this.sprite);
    this.layer.visible = false;
  }

  private shop() {
    return (this.prologue ??= new Prologue(this.lens, this.lens.root));
  }
  private theatre() {
    return (this.audience ??= new Auditorium(this.lens, this.lens.root));
  }
  private drawer() {
    return (this.lamp ??= new Awakening(this.lens, this.lens.root));
  }
  private finale() {
    return (this.returnHome ??= new Finale(this.lens, this.shop()));
  }

  hide() {
    if (this.layer.visible) this.lens.close();
    this.layer.visible = false;
    this.last = '';
  }

  /** Construct and upload the three sets before we start a voice or a
   * session clock. Yield between sets so loading feedback can paint. */
  async prepare(progress: (fraction: number) => void) {
    const pick = new Set(['lane', 'letter', 'oath', 'lamp']);
    let tick = 0,
      completed = 0;
    for (const card of SCENES.intro!.cards) {
      if (pick.has(card.art)) {
        await new Promise((resolve) => setTimeout(resolve, 0));
        this.perform(new Shot('intro', tick + 28, [], true), 640, 360);
        progress(++completed / pick.size);
      }
      tick += cardTicks(card);
    }
    this.hide();
    this.models.keeper('baron', 'stalk', 0, 1, false);
    this.finale().hide();
  }

  /** True while the set covers the field. At the lamp, reveal the
   * playable floor from the centre out as the camera rises. */
  perform(shot: Shot, width: number, height: number) {
    const art = shot.at.card.art;
    const shop = shot.id === 'intro' && art !== 'oath' && art !== 'lamp' && art !== 'title';
    const court = art === 'oath' || (shot.id === 'audience' && !shot.dress) || shot.first === 'wake2' || shot.id === 'red';
    const wake = shot.id === 'intro' && art === 'lamp';
    const ending = shot.id === 'door' || shot.id === 'ending' || shot.id === 'truth';
    const keeper = keeperFor(shot.id);
    const advice = shot.id === 'advice' && shot.first !== 'wake2';
    if (!advice && !shop && !court && !wake && !ending && !keeper) {
      this.hide();
      return false;
    }
    this.layer.visible = true;
    const mix = wake && !shot.calm ? 1 - beat(shot.t, shot.at.ticks - 22, 21) : 1;
    this.matte.visible = mix === 1;
    const key = [
      shot.id,
      shot.tick,
      shot.calm,
      width,
      height,
      ...shot.players.map((p) => [p.id, p.slot, p.hero, p.weapon]),
      shot.actors.some((a) => a.role.kind === 'friend' && a.role.who === 'penny'),
    ].join('/');
    if (this.last === key) return mix === 1;
    const { lens, matte, sprite, plate } = this;
    const aspect = Math.min(2.14, Math.max(1, width / height));
    const w = Math.min(width, height * aspect),
      h = w / aspect;
    const scale = Math.min(
      lens.small ? 1.32 : 1.5,
      lens.pixi.resolution,
      (lens.small ? 1024 : 1536) / w,
      (lens.small ? 676 : 952) / h,
    );
    const renderWidth = Math.max(2, Math.round(w * scale)),
      renderHeight = Math.max(2, Math.round(h * scale));
    if (renderWidth !== plate.width || renderHeight !== plate.height) plate.resize(renderWidth, renderHeight);
    matte.width = width;
    matte.height = height;
    sprite.position.set((width - w) / 2, (height - h) / 2);
    sprite.width = w;
    sprite.height = h;
    lens.camera.aspect = aspect;
    lens.light.uniforms.strength.value = 1;
    this.models.company.clearStage();
    lens.veil = 0;
    if (this.prologue) this.prologue.root.visible = false;
    if (this.audience) this.audience.root.visible = false;
    if (this.lamp) this.lamp.root.visible = false;
    this.returnHome?.hide();
    if (this.released) this.released.root.visible = false;
    if (this.advice) this.advice.root.visible = false;
    if (keeper) {
      this.released ??= new Release(lens, this.shop().letter);
      this.released.perform(lens, shot, this.models, keeper);
    } else if (ending) {
      this.shop().root.visible = true;
      this.finale().perform(lens, shot, this.models.company);
    } else {
      const set = advice ? (this.advice ??= new Advice(lens, lens.root)) : shop ? this.shop() : wake ? this.drawer() : this.theatre();
      set.root.visible = true;
      set.perform(lens, shot, this.models.company);
    }
    lens.expose(plate, lens.camera, lens.root, 1 - mix);
    this.last = key;
    return mix === 1;
  }
}
