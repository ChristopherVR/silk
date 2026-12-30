import { fx } from './audio.ts';
import type { Nav } from './controls/input.ts';

/** Names come from other players, so text only ever goes in through textContent. */
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '', ...kids: Node[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  e.append(...kids);
  return e;
}
export function button(text: string, cls: string, run: () => void, ...kids: Node[]): HTMLButtonElement {
  const b = el('button', `btn ${cls}`.trim(), text, ...kids);
  b.type = 'button';
  b.onclick = () => {
    fx('ok');
    run();
  };
  return b;
}

interface Screen {
  root: HTMLElement;
  /** Back button, Escape, or B. Null means there is nowhere to go back to. */
  back: (() => void) | null;
}
/** Open menus, topmost last. Whatever is on top owns the keyboard and the pads. */
const stack: Screen[] = [];
const watchers: ((open: boolean) => void)[] = [];
export const onScreens = (fn: (open: boolean) => void) => void watchers.push(fn);
export const anyScreen = () => stack.length > 0;
export const topScreen = () => stack.at(-1)?.root;

const reachable = (root: HTMLElement) =>
  [...root.querySelectorAll<HTMLElement>('button, input, select')].filter((e) => !(e as HTMLButtonElement).disabled && e.offsetParent !== null);

export function openScreen(root: HTMLElement, back: Screen['back'], first?: HTMLElement): void {
  root.hidden = false;
  stack.push({ root, back });
  (first ?? reachable(root)[0])?.focus({ preventScroll: true });
  watchers.forEach((fn) => fn(true));
}
export function closeScreen(root: HTMLElement): void {
  const i = stack.findIndex((s) => s.root === root);
  if (i < 0) return;
  stack.splice(i, 1);
  root.hidden = true;
  const top = stack.at(-1);
  if (top) (reachable(top.root)[0])?.focus({ preventScroll: true });
  else (document.activeElement as HTMLElement | null)?.blur();
  watchers.forEach((fn) => fn(stack.length > 0));
}

const arrow: Record<string, Nav> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Escape: 'back', Tab: 'back' };
addEventListener('keydown', (e) => {
  const nav = arrow[e.code];
  if (!stack.length || !nav) return;
  if (e.code === 'Tab' && !stack.at(-1)!.root.classList.contains('veil')) return;
  const typing = e.target instanceof HTMLInputElement && e.target.type !== 'range';
  if (typing && (nav === 'left' || nav === 'right')) return;
  if (navigate(nav)) e.preventDefault();
});

/** Put the cursor back after a page has been redrawn under it. */
export function refocus(e: HTMLElement): void {
  e.focus({ preventScroll: true });
  e.scrollIntoView({ block: 'nearest' });
}

/** Move between controls by where they are on the page. Returns whether a menu took the press. */
export function navigate(nav: Nav): boolean {
  const top = stack.at(-1);
  if (!top) return false;
  const all = reachable(top.root);
  const now = all.find((e) => e === document.activeElement);
  if (nav === 'back' || nav === 'pause') {
    if (top.back) fx('back');
    top.back?.();
    return true;
  }
  if (nav === 'ok') {
    now?.click();
    return true;
  }
  if (nav === 'kit' || nav === 'extra') return true;
  if (!now) {
    all[0]?.focus();
    return true;
  }
  const side = nav === 'left' || nav === 'right';
  if (side && now instanceof HTMLInputElement && now.type === 'range') {
    if (nav === 'left') now.stepDown();
    else now.stepUp();
    now.dispatchEvent(new Event('input'));
    fx('move');
    return true;
  }
  const a = now.getBoundingClientRect();
  const sign = nav === 'up' || nav === 'left' ? -1 : 1;
  let best: HTMLElement | null = null;
  let bestD = Infinity;
  for (const e of all) {
    if (e === now) continue;
    const b = e.getBoundingClientRect();
    const dx = b.x + b.width / 2 - (a.x + a.width / 2);
    const dy = b.y + b.height / 2 - (a.y + a.height / 2);
    const ahead = (side ? dx : dy) * sign;
    if (ahead < 6) continue;
    const d = ahead + Math.abs(side ? dy : dx) * (side ? 4 : 0.6);
    if (d < bestD) {
      bestD = d;
      best = e;
    }
  }
  if (best) fx('move');
  best?.focus();
  best?.scrollIntoView({ block: 'nearest' });
  return true;
}
