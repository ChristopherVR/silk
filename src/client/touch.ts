import { PLAYER } from '../sim/data.ts';
import { Btn } from '../sim/types.ts';
import { joinRing, spotNear, zoneOf } from '../sim/world.ts';
import type { View } from './session.ts';
import { onSettings, settings } from './settings.ts';
import { el } from './ui.ts';
import { thumbScale } from './viewport.ts';

/** What the thumbs on the glass are doing. `input.ts` reads this like any other device. */
export const thumbs = {
  /** The stick, up is up the screen. */
  x: 0, y: 0,
  held: 0,
  /** Presses since the last tick, so a quick tap still counts. */
  tapped: 0,
  /** The Lock button was tapped. */
  lock: false,
  drop(): void {
    this.x = this.y = this.held = this.tapped = 0;
  },
};

const THROW = 52;
/** A press this short on Thread keeps hold of it, so the same thumb can go on to Attack. */
const TAP_MS = 300;
const KEYS: [cls: string, name: string, bit: number][] = [
  ['attack', 'Attack', Btn.Attack], ['heavy', 'Heavy', Btn.Heavy], ['roll', 'Roll', Btn.Dodge], ['parry', 'Parry', Btn.Parry],
  ['special', 'Special', Btn.Special], ['oil', 'Oil', Btn.Heal], ['item', 'Item', Btn.Item], ['thread', 'Thread', Btn.Thread], ['use', 'Use', Btn.Interact],
];
/** What two of them are called on a stage, where they do something else. */
const ON_STAGE: Record<number, string> = { [Btn.Dodge]: 'Jump', [Btn.Thread]: 'Dash' };

/** The buttons and stick on a touch screen. */
export class TouchPad {
  private readonly root = el('div', 'thumbs');
  private readonly knob = el('i');
  private readonly ring = el('div', 'ring', '', this.knob);
  private readonly keys = new Map<number, HTMLElement>();
  private readonly kit: HTMLElement;
  private readonly map: HTMLElement;
  private readonly eye: HTMLElement;
  private threadAt = 0;
  private stage = false;

  constructor(host: HTMLElement, on: { pause: () => void; kit: () => void; map: () => void }) {
    const field = el('div', 'field', '', this.ring);
    this.stick(field);
    this.root.append(field);
    for (const [cls, name, bit] of KEYS) {
      const b = el('div', `key ${cls}`, name);
      b.addEventListener('pointerdown', (e) => {
        b.setPointerCapture(e.pointerId);
        this.press(bit);
      });
      for (const end of ['pointerup', 'pointercancel']) b.addEventListener(end, () => this.release(bit));
      this.keys.set(bit, b);
      this.root.append(b);
    }
    const menu = el('div', 'key small menu', 'Menu');
    menu.onclick = on.pause;
    this.kit = el('div', 'key small bag', 'Kit');
    this.kit.onclick = on.kit;
    this.map = el('div', 'key small atlas', 'Map');
    this.map.onclick = on.map;
    this.eye = el('div', 'key eye', 'Lock');
    this.eye.addEventListener('pointerdown', () => void (thumbs.lock = true));
    this.root.append(menu, this.kit, this.map, this.eye);
    const fit = () => {
      const size = thumbScale(innerWidth, innerHeight, settings.thumbSize);
      this.root.style.setProperty('--k', String(size));
      document.documentElement.style.setProperty('--thumb-size', String(size));
      this.root.style.setProperty('--solid', String(settings.thumbInk));
      this.root.classList.toggle('lefty', settings.lefty);
    };
    onSettings(fit);
    addEventListener('resize', fit);
    fit();
    this.root.hidden = true;
    this.root.addEventListener('contextmenu', (e) => e.preventDefault());
    host.append(this.root);
  }

  private press(bit: number): void {
    if (bit === Btn.Thread && !this.stage) {
      if (thumbs.held & bit) {
        thumbs.held &= ~bit;
        return;
      }
      this.threadAt = performance.now();
    }
    thumbs.held |= bit;
    thumbs.tapped |= bit;
  }

  private release(bit: number): void {
    if (bit === Btn.Thread && !this.stage) {
      if (performance.now() - this.threadAt > TAP_MS) thumbs.held &= ~bit;
      return;
    }
    thumbs.held &= ~bit;
    if (thumbs.held & Btn.Thread && bit & (Btn.Attack | Btn.Heavy | Btn.Special | Btn.Dodge)) {
      thumbs.held &= ~Btn.Thread;
      // If the whole tap fell between two ticks, the thread still has to be there for it.
      if (thumbs.tapped & bit) thumbs.tapped |= Btn.Thread;
    }
  }

  /** The stick appears under the thumb, and follows if the thumb wanders off. */
  private stick(field: HTMLElement): void {
    let id = -1;
    let [ox, oy] = [0, 0];
    const show = (dx: number, dy: number) => {
      this.ring.style.transform = `translate(${ox}px, ${oy}px)`;
      this.knob.style.transform = `translate(${dx}px, ${dy}px)`;
    };
    field.addEventListener('pointerdown', (e) => {
      if (id >= 0) return;
      id = e.pointerId;
      field.setPointerCapture(id);
      [ox, oy] = [e.clientX, e.clientY];
      this.ring.classList.add('on');
      show(0, 0);
    });
    field.addEventListener('pointermove', (e) => {
      if (e.pointerId !== id) return;
      let [dx, dy] = [e.clientX - ox, e.clientY - oy];
      const d = Math.hypot(dx, dy);
      if (d > THROW) {
        const k = THROW / d;
        [ox, oy] = [ox + dx * (1 - k), oy + dy * (1 - k)];
        [dx, dy] = [dx * k, dy * k];
      }
      const live = d > THROW * 0.18;
      thumbs.x = live ? dx / THROW : 0;
      thumbs.y = live ? dy / THROW : 0;
      show(dx, dy);
    });
    const end = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      id = -1;
      thumbs.x = thumbs.y = 0;
      this.ring.classList.remove('on');
      this.ring.style.transform = '';
      this.knob.style.transform = '';
    };
    field.addEventListener('pointerup', end);
    field.addEventListener('pointercancel', end);
  }

  /** Show what can be pressed right now. A null view puts the buttons away. */
  update(view: View | null, pid: number, locked = false, foes = false): void {
    const p = view?.players.find((o) => o.id === pid);
    const on = !!p && !view!.scene;
    if (this.root.hidden === on) {
      this.root.hidden = !on;
      if (!on) thumbs.drop();
    }
    if (!on) return;
    const stage = !!zoneOf(view!).stage;
    if (stage !== this.stage) {
      this.stage = stage;
      for (const [, name, bit] of KEYS) if (ON_STAGE[bit]) this.keys.get(bit)!.textContent = stage ? ON_STAGE[bit]! : name;
      thumbs.held &= ~(Btn.Thread | Btn.Dodge);
    }
    this.eye.hidden = !foes && !locked;
    this.eye.classList.toggle('lit', locked);
    const set = (bit: number, cls: string, yes: boolean) => this.keys.get(bit)!.classList.toggle(cls, yes);
    set(Btn.Special, 'dim', p.meter < p.mods.specialCost);
    set(Btn.Special, 'lit', p.meter >= PLAYER.grand.meter);
    set(Btn.Heal, 'dim', p.flasks <= 0);
    set(Btn.Attack, 'lit', p.counter > 0);
    set(Btn.Thread, 'lit', !!(thumbs.held & Btn.Thread));
    this.keys.get(Btn.Item)!.hidden = !p.item || !p.itemCount;
    const pal = view!.players.some((o) => (o.state === 'down' || o.state === 'pinned') && o.id !== pid && Math.hypot(o.x - p.x, o.y - p.y) < PLAYER.revive.range);
    // Never take it from under a thumb that is on it.
    this.keys.get(Btn.Interact)!.hidden = !pal && !joinRing(view!, p) && !spotNear(view!, p) && !(thumbs.held & Btn.Interact);
    this.kit.hidden = view!.fight === 'active';
    this.map.hidden = this.kit.hidden || stage;
  }
}
