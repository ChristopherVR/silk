import { el } from '../ui.ts';
import { settings } from '../settings.ts';
import { ACTIONS, codesFor, type ActionId } from './bindings.ts';
import { isPad, layoutOf, padOf, type Device } from './input.ts';
import type { Brand } from './pads.ts';

/**
 * Pictures of keys and buttons. Anything that wants to say "press this" writes a tag into its words
 * with `keyFor`, and `write` puts the picture there when they reach the page. The tag says which
 * button, never which letter, so the picture is always the one on the pad in your hands.
 */
export type Style = 'key' | 'touch' | Brand;
const [OPEN, SHUT] = ['\uE000', '\uE001'];
const tag = (style: Style, code: string) => `${OPEN}${style}|${code}${SHUT}`;
const TAG = /\uE000(\w+)\|([^\uE001]{1,24})\uE001/g;

/** Face buttons, shoulders and the rest, as each maker prints them. Standard order. */
const FACE: Record<Brand, string[]> = {
  xbox: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'LS', 'RS'],
  playstation: ['✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', 'Create', 'Options', 'L3', 'R3'],
  nintendo: ['B', 'A', 'Y', 'X', 'L', 'R', 'ZL', 'ZR', '−', '+', 'LS', 'RS'],
  plain: ['1', '2', '3', '4', 'L1', 'R1', 'L2', 'R2', 'Select', 'Start', 'L3', 'R3'],
};
const SPOKEN = ['Cross', 'Circle', 'Square', 'Triangle'];
const DPAD = ['up', 'down', 'left', 'right'];

const KEY_NAMES: Record<string, string> = {
  Space: 'Space', ShiftLeft: 'Shift', ShiftRight: 'R Shift', ControlLeft: 'Ctrl', ControlRight: 'R Ctrl', AltLeft: 'Alt', AltRight: 'R Alt', Escape: 'Esc', Backspace: 'Backspace',
  ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Enter: 'Enter', NumpadEnter: 'Num Enter', NumpadDecimal: 'Num .', NumpadAdd: 'Num +', NumpadSubtract: 'Num −',
  NumpadMultiply: 'Num ×', NumpadDivide: 'Num ÷', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Semicolon: ';', Quote: "'", Backquote: '`', Backslash: '\\', Comma: ',', Period: '.', Slash: '/',
  Mouse0: 'Left click', Mouse1: 'Middle click', Mouse2: 'Right click', Mouse3: 'Mouse 4', Mouse4: 'Mouse 5', WheelUp: 'Wheel up', WheelDown: 'Wheel down', MetaLeft: 'Meta', CapsLock: 'Caps',
  PageUp: 'PgUp', PageDown: 'PgDn', Delete: 'Del', Insert: 'Ins',
};
/** What this keyboard prints on each key, where the browser will say: Z and W change places in France. */
let printed: Map<string, string> | undefined;
void (globalThis.navigator as (Navigator & { keyboard?: { getLayoutMap(): Promise<Map<string, string>> } }) | undefined)?.keyboard?.getLayoutMap?.().then((m) => void (printed = m)).catch(() => {});

export function keyName(code: string): string {
  const own = printed?.get(code);
  if (KEY_NAMES[code]) return own && own.length === 1 && !/^(Arrow|Mouse|Wheel)/.test(code) && code !== 'Space' ? own.toUpperCase() : KEY_NAMES[code];
  if (own) return own.toUpperCase();
  return code.replace(/^Key|^Digit/, '').replace(/^Numpad/, 'Num ');
}
/** A code in words, for screen readers and plain text. */
export function nameOf(style: Style, code: string): string {
  if (style === 'touch') return code;
  if (style === 'key') return keyName(code);
  if (code === 'move') return 'Left stick';
  const n = Number(code.slice(1));
  if (n >= 12 && n < 16) return `D-pad ${DPAD[n - 12]}`;
  if (n === 16) return 'Home';
  return style === 'playstation' && n < 4 ? SPOKEN[n]! : style === 'plain' && n < 4 ? `Button ${n + 1}` : FACE[style][n] ?? `Button ${n + 1}`;
}

/** The picture itself. */
export function glyph(style: Style, code: string): HTMLElement {
  const name = nameOf(style, code);
  // Not plain `key` or `touch`: those are the buttons under your thumbs.
  const g = el('kbd', `glyph on-${style}`);
  g.setAttribute('aria-label', name);
  g.title = name;
  if (style === 'key' || style === 'touch') {
    const mouse = /^Mouse([012])$|^Wheel/.exec(code);
    if (!mouse) g.textContent = name;
    else {
      // A mouse, with the part that matters filled in.
      g.classList.add('mouse');
      g.dataset.part = code.startsWith('Wheel') ? (code === 'WheelUp' ? 'up' : 'down') : ['left', 'middle', 'right'][Number(mouse[1])]!;
      g.append(el('i'));
    }
    return g;
  }
  const n = Number(code.slice(1));
  if (code === 'move') {
    g.classList.add('stick');
    g.textContent = 'L';
  } else if (n >= 12 && n < 16) {
    g.classList.add('dpad');
    g.dataset.way = DPAD[n - 12];
    g.append(el('i'));
  } else {
    g.classList.add(n < 4 ? 'face' : n < 6 ? 'bumper' : n < 8 ? 'trigger' : n > 9 && n < 12 ? 'stick' : 'pill');
    g.dataset.n = String(n);
    g.textContent = n >= 10 && n < 12 ? (n === 10 ? 'L' : 'R') : FACE[style][n] ?? name;
  }
  return g;
}

const TOUCH: Partial<Record<ActionId | 'move', string>> = {
  move: 'Left thumb', attack: 'Attack', heavy: 'Heavy', dodge: 'Roll', jump: 'Jump', dash: 'Dash', parry: 'Parry', heal: 'Oil', special: 'Special', item: 'Item', interact: 'Use', thread: 'Thread', lock: 'Lock', kit: 'Kit', pause: 'Menu', map: 'Map',
};
export const styleOf = (d: Device): Style => (d === 'touch' ? 'touch' : isPad(d) ? (padOf(d)?.brand ?? 'plain') : 'key');

/** Tags for the key that does something, on the device in somebody's hands. */
export function keyFor(d: Device, what: ActionId | 'move', alternatives = false): string {
  const style = styleOf(d);
  if (style === 'touch') return tag(style, what === 'move' && settings.lefty ? 'Right thumb' : TOUCH[what] ?? ACTIONS[what as ActionId].does);
  const layout = layoutOf(d);
  if (what === 'move') return style === 'key' ? (['up', 'left', 'down', 'right'] as const).map((id) => codesFor(layout, id)[0]).filter((c) => c !== undefined).map((c) => tag(style, c)).join('') : tag(style, 'move');
  const codes = codesFor(layout, what);
  if (alternatives && d === 'keys' && codes.length > 1) return codes.map(code => tag(style, code)).join(' or ');
  const code = codes[0];
  // Somebody has taken every key off it.
  return code === undefined ? `(${ACTIONS[what].does}: no key)` : tag(style, code);
}
export const deviceName = (d: Device): string => {
  if (d === 'keys') return 'Keyboard and mouse';
  if (d === 'keys2') return 'Second keyboard';
  if (d === 'touch') return 'Touch';
  return { xbox: 'Xbox controller', playstation: 'PlayStation controller', nintendo: 'Nintendo controller', plain: 'Controller' }[padOf(d)?.brand ?? 'plain'];
};

/** Words with tags in them, as text and pictures. Everything else goes in as text, wherever it came from. */
export function spell(text: string): Node[] {
  const out: Node[] = [];
  let at = 0;
  for (const m of text.matchAll(TAG)) {
    if (m.index > at) out.push(document.createTextNode(text.slice(at, m.index)));
    const [, style, code] = m;
    out.push(style! in FACE || style === 'key' || style === 'touch' ? glyph(style as Style, code!) : document.createTextNode(''));
    at = m.index + m[0].length;
  }
  if (at < text.length) out.push(document.createTextNode(text.slice(at)));
  return out;
}
const written = new WeakMap<HTMLElement, string>();
/** Put words on the page, and leave them alone if they are there already. */
export function write(e: HTMLElement, text: string): void {
  if (written.get(e) === text) return;
  written.set(e, text);
  e.replaceChildren(...spell(text));
}
