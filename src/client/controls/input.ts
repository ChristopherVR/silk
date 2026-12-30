import { Btn, type PlayerInput } from '../../sim/types.ts';
import { isFront, squash, steer } from '../iso.ts';
import { settings } from '../settings.ts';
import { thumbs } from '../touch.ts';
import { ACTION_IDS, actionOf, codesFor, type ActionId, type Layout } from './bindings.ts';
import { padAt, pads, type Pad } from './pads.ts';

export type Device = 'keys' | 'keys2' | 'touch' | `pad${number}`;
export type Raw = Omit<PlayerInput, 'seq'>;
export const NEUTRAL: Raw = { mx: 0, my: 0, ax: 0, ay: 0, buttons: 0 };
export const layoutOf = (d: Device): Layout => (d === 'keys' || d === 'keys2' ? d : 'pad');
export const isPad = (d: Device): d is `pad${number}` => d.startsWith('pad');
export const padOf = (d: Device): Pad | undefined => (isPad(d) ? padAt(Number(d.slice(3))) : undefined);

const down = new Set<string>();
/** Presses since the last read, so a tap shorter than a tick still counts. */
const tapped = new Set<string>();
const mouse = { x: 0, y: 0, seen: false };
let menus = false;
/** Pad buttons a menu has used, `pad:button`. The press that closed it is not also a roll or a drink. */
const spent = new Set<string>();
const live = (p: Pad, n: number): boolean => !!p.down[n] && !spent.has(`${p.index}:${n}`);

/** While a menu has the keyboard, the game hears nothing. */
export function setMenus(on: boolean): void {
  if (on !== menus) {
    thumbs.drop();
    mouse.seen = false;
    down.clear();
    tapped.clear();
    if (!on) for (const p of pads()) p.down.forEach((yes, n) => void (yes && spent.add(`${p.index}:${n}`)));
  }
  menus = on;
}

/** Somebody waiting to be told which key to use. While they are, nothing else hears it. */
let listener: ((code: string) => void) | null = null;
export function listen(to: ((code: string) => void) | null): void {
  listener = to;
}
export const isListening = () => !!listener;
const overheard = (code: string, e: Event): void => {
  // The press that asked the question may still be held down.
  if (!listener || (e instanceof KeyboardEvent && e.repeat)) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  if (code.startsWith('Mouse')) {
    // Letting go again would click whatever is under the pointer.
    const swallow = (c: Event) => {
      c.preventDefault();
      c.stopImmediatePropagation();
    };
    addEventListener('click', swallow, { capture: true, once: true });
    addEventListener('mouseup', () => setTimeout(() => removeEventListener('click', swallow, true), 50), { once: true });
  }
  listener(code);
};

export function startInput(surface: HTMLElement): void {
  const press = (code: string) => {
    if (menus) return;
    if (!down.has(code)) tapped.add(code);
    down.add(code);
  };
  // First of all, and before the menus: whoever asked for a key gets it.
  addEventListener('keydown', (e) => overheard(e.code, e), true);
  addEventListener('mousedown', (e) => overheard(`Mouse${e.button}`, e), true);
  addEventListener('wheel', (e) => {
    if (e.deltaY) overheard(e.deltaY > 0 ? 'WheelDown' : 'WheelUp', e);
  }, { capture: true, passive: false });
  addEventListener('contextmenu', (e) => void (listener && e.preventDefault()), true);
  addEventListener('keydown', (e) => {
    // Prevented already: a menu has just used it, perhaps to close.
    if (menus || e.defaultPrevented || e.target instanceof HTMLInputElement) return;
    // Keys the page would otherwise scroll, tab or search with.
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab', 'Slash', 'Quote', 'NumpadDivide', 'AltLeft'].includes(e.code)) e.preventDefault();
    if (!e.repeat) press(e.code);
  });
  addEventListener('keyup', (e) => down.delete(e.code));
  addEventListener('blur', () => { down.clear(); mouse.seen = false; });
  const point = (e: MouseEvent) => {
    if (!menus) Object.assign(mouse, { x: e.clientX, y: e.clientY, seen: true });
  };
  surface.addEventListener('mousemove', (e) => {
    // Closing a menu can put the canvas under a stationary pointer.
    if (e.movementX || e.movementY) point(e);
  });
  surface.addEventListener('mousedown', (e) => {
    point(e);
    // The middle button would otherwise start the page scrolling.
    if (e.button === 1) e.preventDefault();
    press(`Mouse${e.button}`);
  });
  addEventListener('mouseup', (e) => down.delete(`Mouse${e.button}`));
  // A turn of the wheel is a press with no letting go.
  surface.addEventListener('wheel', (e) => {
    if (!menus && e.deltaY) tapped.add(e.deltaY > 0 ? 'WheelDown' : 'WheelUp');
  }, { passive: true });
  surface.addEventListener('contextmenu', (e) => e.preventDefault());
}

const heard = (code: string) => down.has(code) || tapped.has(code);
/** Is this action's key down, on this device? */
export function held(d: Device, id: ActionId, pad = padOf(d)): boolean {
  if (d === 'touch') return false;
  const codes = codesFor(layoutOf(d), id);
  return isPad(d) ? !!pad && codes.some((c) => live(pad, Number(c.slice(1)))) : codes.some(heard);
}

/** Read a device, in floor directions. `origin` is where that player stands on screen, for mouse aim. */
export function read(device: Device, origin: { x: number; y: number }): Raw {
  const raw = readScreen(device, origin);
  const [mx, my] = steer(raw.mx, raw.my);
  const [ax, ay] = steer(raw.ax, raw.ay);
  // The server clips each axis on its own, which would bend a diagonal.
  const over = Math.max(1, Math.abs(mx), Math.abs(my));
  return { mx: mx / over, my: my / over, ax, ay, buttons: raw.buttons };
}

const TOLD = ACTION_IDS.filter((id) => actionOf(id).bit);
function bits(d: Device, pad?: Pad): number {
  let b = 0;
  for (const id of TOLD) {
    const { bit, where } = actionOf(id);
    if (where && (where === 'stage') !== isFront()) continue;
    if (held(d, id, pad)) b |= bit!;
  }
  return b;
}
const stick = (x: number, y: number): [number, number] => {
  const l = Math.hypot(x, y);
  if (l < settings.deadzone) return [0, 0];
  // Start from nothing at the edge of the dead zone, so that a gentle push is a gentle walk.
  const k = Math.min(1, (l - settings.deadzone) / (0.95 - settings.deadzone)) / l;
  return [x * k, y * k];
};

/** The same, still as the hand made it: up is up the screen. */
function readScreen(device: Device, origin: { x: number; y: number }): Raw {
  if (device === 'touch') {
    // On a stage the Roll button jumps and the Thread button dashes, as on a pad.
    const b = thumbs.held | thumbs.tapped;
    const swapped = isFront() ? (b & ~(Btn.Dodge | Btn.Thread)) | (b & Btn.Dodge ? Btn.Jump : 0) | (b & Btn.Thread ? Btn.Dodge : 0) : b;
    return { mx: thumbs.x, my: thumbs.y, ax: 0, ay: 0, buttons: swapped };
  }
  if (!isPad(device)) {
    const axis = (neg: ActionId, pos: ActionId) => Number(held(device, pos)) - Number(held(device, neg));
    const raw: Raw = { mx: axis('left', 'right'), my: axis('up', 'down'), ax: 0, ay: 0, buttons: bits(device) };
    if (device !== 'keys') return raw;
    const dx = mouse.x - origin.x;
    const dy = (mouse.y - origin.y) / squash();
    const l = Math.hypot(dx, dy);
    return mouse.seen && l > 8 ? { ...raw, ax: dx / l, ay: dy / l } : raw;
  }
  const pad = padOf(device);
  if (!pad) return NEUTRAL;
  const [mx, my] = stick(pad.axes[0], pad.axes[1]);
  const [ax, ay] = stick(pad.axes[2], pad.axes[3]);
  return { mx, my, ax, ay, buttons: bits(device, pad) };
}

// ---------------------------------------------------------------- things the server is not told about

export type Tap = 'lock' | 'next' | 'prev' | 'map' | 'kit' | 'pause' | 'mute';
const TAPS: Tap[] = ['lock', 'next', 'prev', 'map', 'kit', 'pause', 'mute'];
const was = new Map<Device, Set<Tap>>();
const flicked = new Map<Device, boolean>();
/** What has just been pressed on a device. Call it once a tick. `aiming`: a flick of the right stick means the next one along. */
export function taps(device: Device, aiming: boolean): Set<Tap> {
  const pad = padOf(device);
  const now = new Set(TAPS.filter((id) => held(device, id, pad)));
  // Escape is a way out whatever else has been changed, unless it has been given another job.
  if (device === 'keys' && heard('Escape') && !ACTION_IDS.some((id) => codesFor('keys', id).includes('Escape'))) now.add('pause');
  const before = was.get(device) ?? new Set();
  was.set(device, now);
  const out = new Set([...now].filter((id) => !before.has(id)));
  if (device === 'touch' && thumbs.lock) {
    thumbs.lock = false;
    out.add('lock');
  }
  if (pad) {
    const x = pad.axes[2];
    const over = flicked.get(device) ? Math.abs(x) > 0.35 : Math.abs(x) > 0.7;
    if (over && !flicked.get(device) && aiming) out.add(x > 0 ? 'next' : 'prev');
    flicked.set(device, over);
  }
  return out;
}

/** Call once per sim tick, after every device has been read. */
export const endInputTick = () => {
  tapped.clear();
  thumbs.tapped = 0;
  if (!spent.size) return;
  const all = pads();
  for (const key of spent) {
    const [index, n] = key.split(':').map(Number);
    if (!all.find((p) => p.index === index)?.down[n!]) spent.delete(key);
  }
};

/** Devices nobody is using whose join button is being pressed. */
export function joiners(used: Device[]): Device[] {
  const out: Device[] = [];
  if (!used.includes('keys2') && (heard('NumpadEnter') || held('keys2', 'interact'))) out.push('keys2');
  if (!used.includes('keys') && !used.includes('touch') && heard('Enter')) out.push('keys');
  for (const p of pads()) {
    const d: Device = `pad${p.index}`;
    if (!used.includes(d) && (live(p, 9) || live(p, 0))) out.push(d);
  }
  return out;
}

// ---------------------------------------------------------------- menus

export type Nav = 'up' | 'down' | 'left' | 'right' | 'ok' | 'back' | 'pause' | 'kit' | 'extra';
const NAV: [Nav, (p: Pad) => boolean | undefined][] = [
  ['up', (p) => p.down[12] || p.axes[1] < -0.6],
  ['down', (p) => p.down[13] || p.axes[1] > 0.6],
  ['left', (p) => p.down[14] || p.axes[0] < -0.6],
  ['right', (p) => p.down[15] || p.axes[0] > 0.6],
  ['ok', (p) => p.down[0]],
  ['back', (p) => p.down[1]],
  ['pause', (p) => p.down[9]],
  ['kit', (p) => p.down[8]],
  ['extra', (p) => p.down[3]],
];
const since = new Map<string, number>();
let quiet = false;
/** While somebody is choosing a button, pads do not move the menus. Nor does whatever is still held when they have finished. */
export const quietPads = (on: boolean): void => {
  if (!on) for (const p of pads()) for (const [nav, is] of NAV) if (is(p)) since.set(`${p.index}${nav}`, Infinity);
  quiet = on;
};
/** Menu presses from every pad, with the directions repeating while held. These stay where they are however the game's own buttons are laid out. */
export function padNav(now: number): { nav: Nav; device: Device }[] {
  const out: { nav: Nav; device: Device }[] = [];
  if (quiet) return out;
  for (const p of pads()) {
    for (const [nav, on] of NAV) {
      const key = `${p.index}${nav}`;
      if (!on(p)) {
        since.delete(key);
        continue;
      }
      const next = since.get(key);
      const directional = ['up', 'down', 'left', 'right'].includes(nav);
      if (next !== undefined && (!directional || now < next)) continue;
      since.set(key, now + (next === undefined ? 380 : 120));
      out.push({ nav, device: `pad${p.index}` });
    }
  }
  return out;
}
/** Which standard button has just gone down on any pad, for changing the controls. */
const pushing = new Set<string>();
export function padPresses(): { pad: Pad; button: number }[] {
  const out: { pad: Pad; button: number }[] = [];
  for (const pad of pads()) {
    pad.down.forEach((on, button) => {
      const key = `${pad.index}:${button}`;
      if (on && !pushing.has(key)) out.push({ pad, button });
      if (on) pushing.add(key);
      else pushing.delete(key);
    });
  }
  return out;
}
