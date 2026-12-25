import { Btn, type PlayerInput } from '../sim/types.ts';
import { SQUASH, steer } from './iso.ts';
import { thumbs } from './touch.ts';

export type Device = 'keys' | 'keys2' | 'touch' | `pad${0 | 1 | 2 | 3}`;

type Raw = Omit<PlayerInput, 'seq'>;
export const NEUTRAL: Raw = { mx: 0, my: 0, ax: 0, ay: 0, buttons: 0 };

/** Keyboard one: WASD + mouse. Keyboard two: arrows + number pad, for couch play without a pad. */
const KEYS: Record<string, number> = {
  KeyJ: Btn.Attack, KeyK: Btn.Heavy, Space: Btn.Dodge, KeyQ: Btn.Parry, KeyR: Btn.Heal, KeyE: Btn.Interact,
  ShiftLeft: Btn.Thread, KeyF: Btn.Special, KeyG: Btn.Item,
};
const KEYS2: Record<string, number> = {
  Numpad1: Btn.Attack, Numpad2: Btn.Heavy, Numpad0: Btn.Dodge, Numpad3: Btn.Parry, Numpad4: Btn.Heal, Numpad5: Btn.Interact,
  NumpadDecimal: Btn.Thread, Numpad6: Btn.Special, Numpad7: Btn.Item,
};
/** Standard gamepad mapping. */
const PAD: Record<number, number> = {
  0: Btn.Dodge, 1: Btn.Heal, 2: Btn.Attack, 3: Btn.Heavy, 4: Btn.Thread, 5: Btn.Parry, 6: Btn.Interact, 7: Btn.Special,
  12: Btn.Item, 13: Btn.Interact,
};

type Named = 'move' | 'attack' | 'heavy' | 'dodge' | 'parry' | 'heal' | 'item' | 'special' | 'interact' | 'thread' | 'kit' | 'pause';
/** The one list of controls: the help screen and every prompt read from it. */
export const CONTROLS: Record<Named, { does: string; keys: string; keys2: string; pad: string; touch: string }> = {
  move: { does: 'Move', keys: 'W A S D', keys2: 'Arrows', pad: 'Left stick', touch: 'Left thumb' },
  attack: { does: 'Attack', keys: 'Click or J', keys2: 'Num 1', pad: 'X', touch: 'Attack' },
  heavy: { does: 'Heavy attack (hold to wind it up)', keys: 'Right click or K', keys2: 'Num 2', pad: 'Y', touch: 'Heavy' },
  dodge: { does: 'Roll (keep holding to sprint)', keys: 'Space', keys2: 'Num 0', pad: 'A', touch: 'Roll' },
  parry: { does: 'Parry anything pink', keys: 'Q', keys2: 'Num 3', pad: 'RB', touch: 'Parry' },
  heal: { does: 'Drink oil', keys: 'R', keys2: 'Num 4', pad: 'B', touch: 'Oil' },
  special: { does: 'Special', keys: 'F', keys2: 'Num 6', pad: 'RT', touch: 'Special' },
  item: { does: 'Use item', keys: 'G', keys2: 'Num 7', pad: 'D-pad up', touch: 'Item' },
  interact: { does: 'Rest, talk, open, help a friend', keys: 'E', keys2: 'Num 5', pad: 'LT', touch: 'Use' },
  thread: { does: 'Thread: pull tight with a friend, or throw it with Attack', keys: 'Shift', keys2: 'Num .', pad: 'LB', touch: 'Thread' },
  kit: { does: 'Kit', keys: 'Tab', keys2: 'Num 9', pad: 'View', touch: 'Kit' },
  pause: { does: 'Pause and settings', keys: 'Esc', keys2: 'Esc', pad: 'Menu', touch: 'Menu' },
};
export const family = (d: Device) => (d === 'keys' || d === 'keys2' || d === 'touch' ? d : 'pad');
export const keyFor = (d: Device, what: Named) => CONTROLS[what][family(d)];

const down = new Set<string>();
/** Presses since the last read, so a tap shorter than a tick still counts. */
const tapped = new Set<string>();
const mouse = { x: 0, y: 0, seen: false };
let menus = false;
/** While a menu has the keyboard, the game hears nothing. */
export function setMenus(on: boolean): void {
  if (on !== menus) {
    thumbs.drop();
    down.clear();
    tapped.clear();
  }
  menus = on;
}

export function startInput(surface: HTMLElement): void {
  const press = (code: string) => {
    if (menus) return;
    if (!down.has(code)) tapped.add(code);
    down.add(code);
  };
  addEventListener('keydown', (e) => {
    if (menus || e.target instanceof HTMLInputElement) return;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault();
    if (!e.repeat) press(e.code);
  });
  addEventListener('keyup', (e) => down.delete(e.code));
  addEventListener('blur', () => {
    down.clear();
  });
  surface.addEventListener('mousemove', (e) => Object.assign(mouse, { x: e.clientX, y: e.clientY, seen: true }));
  surface.addEventListener('mousedown', (e) => press(`Mouse${e.button}`));
  addEventListener('mouseup', (e) => down.delete(`Mouse${e.button}`));
  surface.addEventListener('contextmenu', (e) => e.preventDefault());
}

const held = (code: string) => down.has(code) || tapped.has(code);
const axis = (neg: string, pos: string) => (held(pos) ? 1 : 0) - (held(neg) ? 1 : 0);
const bits = (map: Record<string, number>) => Object.entries(map).reduce((b, [k, v]) => (held(k) ? b | v : b), 0);

export const pads = () => [...navigator.getGamepads()].filter((p): p is Gamepad => !!p?.connected && p.index < 4);

/** Read a device, in floor directions. `origin` is where that player stands on screen, for mouse aim. */
export function read(device: Device, origin: { x: number; y: number }): Raw {
  const raw = readScreen(device, origin);
  const [mx, my] = steer(raw.mx, raw.my);
  const [ax, ay] = steer(raw.ax, raw.ay);
  // The server clips each axis on its own, which would bend a diagonal.
  const over = Math.max(1, Math.abs(mx), Math.abs(my));
  return { mx: mx / over, my: my / over, ax, ay, buttons: raw.buttons };
}

/** The same, still as the hand made it: up is up the screen. */
function readScreen(device: Device, origin: { x: number; y: number }): Raw {
  if (device === 'keys') {
    let buttons = bits(KEYS);
    if (held('Mouse0')) buttons |= Btn.Attack;
    if (held('Mouse2')) buttons |= Btn.Heavy;
    const dx = mouse.x - origin.x;
    const dy = (mouse.y - origin.y) / SQUASH;
    const l = Math.hypot(dx, dy);
    const aim = mouse.seen && l > 8;
    return { mx: axis('KeyA', 'KeyD'), my: axis('KeyW', 'KeyS'), ax: aim ? dx / l : 0, ay: aim ? dy / l : 0, buttons };
  }
  if (device === 'keys2') {
    return { mx: axis('ArrowLeft', 'ArrowRight'), my: axis('ArrowUp', 'ArrowDown'), ax: 0, ay: 0, buttons: bits(KEYS2) };
  }
  if (device === 'touch') return { mx: thumbs.x, my: thumbs.y, ax: 0, ay: 0, buttons: thumbs.held | thumbs.tapped };
  const pad = navigator.getGamepads()[Number(device.slice(3))];
  if (!pad) return NEUTRAL;
  const stick = (i: number): [number, number] => {
    const x = pad.axes[i] ?? 0;
    const y = pad.axes[i + 1] ?? 0;
    return Math.hypot(x, y) < 0.22 ? [0, 0] : [x, y];
  };
  const [mx, my] = stick(0);
  const [ax, ay] = stick(2);
  let buttons = 0;
  for (const [i, bit] of Object.entries(PAD)) if (pad.buttons[Number(i)]?.pressed) buttons |= bit;
  return { mx, my, ax, ay, buttons };
}

/** Call once per sim tick, after every device has been read. */
export const endInputTick = () => {
  tapped.clear();
  thumbs.tapped = 0;
};

/** Devices nobody is using whose join button is being pressed. */
export function joiners(used: Device[]): Device[] {
  const out: Device[] = [];
  if (!used.includes('keys2') && held('NumpadEnter')) out.push('keys2');
  if (!used.includes('keys') && !used.includes('touch') && held('Enter')) out.push('keys');
  for (const p of pads()) {
    const d = `pad${p.index}` as Device;
    if (!used.includes(d) && (p.buttons[9]?.pressed || p.buttons[0]?.pressed)) out.push(d);
  }
  return out;
}

export type Nav = 'up' | 'down' | 'left' | 'right' | 'ok' | 'back' | 'pause' | 'kit';
const NAV: [Nav, (p: Gamepad) => boolean | undefined][] = [
  ['up', (p) => p.buttons[12]?.pressed || (p.axes[1] ?? 0) < -0.6],
  ['down', (p) => p.buttons[13]?.pressed || (p.axes[1] ?? 0) > 0.6],
  ['left', (p) => p.buttons[14]?.pressed || (p.axes[0] ?? 0) < -0.6],
  ['right', (p) => p.buttons[15]?.pressed || (p.axes[0] ?? 0) > 0.6],
  ['ok', (p) => p.buttons[0]?.pressed],
  ['back', (p) => p.buttons[1]?.pressed],
  ['pause', (p) => p.buttons[9]?.pressed],
  ['kit', (p) => p.buttons[8]?.pressed],
];
const since = new Map<string, number>();
/** Menu presses from every pad, with the directions repeating while held. */
export function padNav(now: number): { nav: Nav; device: Device }[] {
  const out: { nav: Nav; device: Device }[] = [];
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
      out.push({ nav, device: `pad${p.index}` as Device });
    }
  }
  return out;
}
