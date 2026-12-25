import { ITEMS } from '../sim/data.ts';
import { Btn, type Player } from '../sim/types.ts';
import { el } from './ui.ts';

/**
 * Thumbs. The left half of the screen is a stick that appears wherever you put your thumb down; the
 * right half has the buttons. main.ts works out where a swing should go, since a thumb cannot point.
 */
const stick = { id: -1, x0: 0, y0: 0, mx: 0, my: 0 };
const REACH = 52;
const held = new Map<number, number>();
let tapped = 0;

const base = el('i', 'base');
const knob = el('i', 'knob');
const field = el('div', 'field', '', base, knob);
const root = el('div', 'thumbs', '', field);
root.hidden = true;

const KEYS: [cls: string, says: string, bit: number][] = [
  ['hit', 'Hit', Btn.Attack], ['heavy', 'Heavy', Btn.Heavy], ['roll', 'Roll', Btn.Dodge], ['parry', 'Parry', Btn.Parry],
  ['oil', 'Oil', Btn.Heal], ['special', 'Special', Btn.Special], ['item', 'Item', Btn.Item], ['thread', 'Thread', Btn.Thread], ['hand', 'Use', Btn.Interact],
];
const keys = new Map(KEYS.map(([cls, says, bit]) => {
  const b = el('button', `thumb ${cls}`, says);
  b.type = 'button';
  b.tabIndex = -1;
  const lift = (e: PointerEvent) => {
    if (held.delete(e.pointerId)) b.classList.remove('in');
  };
  b.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    b.setPointerCapture(e.pointerId);
    held.set(e.pointerId, bit);
    tapped |= bit;
    b.classList.add('in');
  });
  b.addEventListener('pointerup', lift);
  b.addEventListener('pointercancel', lift);
  b.addEventListener('contextmenu', (e) => e.preventDefault());
  root.append(b);
  return [cls, b] as const;
}));

const place = (e: HTMLElement, x: number, y: number) => void (e.style.transform = `translate(${x}px, ${y}px)`);
field.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  if (stick.id >= 0) return;
  field.setPointerCapture(e.pointerId);
  Object.assign(stick, { id: e.pointerId, x0: e.clientX, y0: e.clientY, mx: 0, my: 0 });
  field.classList.add('in');
  place(base, e.clientX, e.clientY);
  place(knob, e.clientX, e.clientY);
});
field.addEventListener('pointermove', (e) => {
  if (e.pointerId !== stick.id) return;
  const [dx, dy] = [e.clientX - stick.x0, e.clientY - stick.y0];
  const l = Math.hypot(dx, dy);
  const k = Math.min(1, l / REACH);
  Object.assign(stick, l < 9 ? { mx: 0, my: 0 } : { mx: (dx / l) * k, my: (dy / l) * k });
  // The stick follows a thumb that slides away, so it never runs out.
  if (l > REACH * 1.5) {
    stick.x0 += dx * (1 - (REACH * 1.5) / l);
    stick.y0 += dy * (1 - (REACH * 1.5) / l);
    place(base, stick.x0, stick.y0);
  }
  place(knob, stick.x0 + stick.mx * REACH, stick.y0 + stick.my * REACH);
});
const letGo = (e: PointerEvent) => {
  if (e.pointerId !== stick.id) return;
  Object.assign(stick, { id: -1, mx: 0, my: 0 });
  field.classList.remove('in');
};
field.addEventListener('pointerup', letGo);
field.addEventListener('pointercancel', letGo);

/** Let go of everything, as when a menu opens over the top. */
export function releaseTouch(): void {
  held.clear();
  tapped = 0;
  Object.assign(stick, { id: -1, mx: 0, my: 0 });
  field.classList.remove('in');
  for (const b of keys.values()) b.classList.remove('in');
}
export const touchInput = (): { mx: number; my: number; buttons: number } => ({ mx: stick.mx, my: stick.my, buttons: [...held.values()].reduce((a, b) => a | b, tapped) });
export const endTouchTick = (): void => void (tapped = 0);
/** For the skip button, which is not one of the nine. */
export const tapTouch = (bit: number): void => void (tapped |= bit);

const tabs = el('div', 'corners');
export function mountTouch(host: HTMLElement, on: { kit: () => void; pause: () => void }): void {
  for (const [says, run] of [['Kit', on.kit], ['Menu', on.pause]] as const) {
    const b = el('button', 'thumb small', says);
    b.type = 'button';
    b.onclick = run;
    tabs.append(b);
  }
  root.append(tabs);
  host.append(root);
}

/** Show the buttons, with what each would do right now. */
export function updateTouch(p: Player | undefined, on: { show: boolean; near: boolean; pals: boolean; fighting: boolean }): void {
  if (root.hidden === on.show) {
    root.hidden = !on.show;
    if (!on.show) releaseTouch();
  }
  if (!p || !on.show) return;
  const set = (cls: string, says: string, cls2 = '', hidden = false) => {
    const b = keys.get(cls)!;
    if (b.textContent !== says) b.textContent = says;
    b.classList.toggle('ready', cls2 === 'ready');
    b.classList.toggle('dim', cls2 === 'dim');
    b.hidden = hidden;
  };
  set('oil', `Oil ${p.flasks}`, p.flasks ? '' : 'dim');
  set('special', 'Special', p.meter >= p.mods.specialCost ? 'ready' : 'dim');
  set('item', p.item ? `${ITEMS[p.item].name.split(' ')[0]} ${p.itemCount}` : '', '', !p.item || !p.itemCount);
  set('thread', 'Thread', '', !on.pals);
  set('hand', 'Use', 'ready', !on.near);
  (tabs.firstElementChild as HTMLElement).hidden = on.fighting;
}
