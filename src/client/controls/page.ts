import { sheet, slider, toggle } from '../menus.ts';
import { button, el, refocus } from '../ui.ts';
import { ACTIONS, ACTION_IDS, LAYOUTS, SLOTS, bind, clear, codesFor, missing, reset, type ActionId, type Layout } from './bindings.ts';
import { deviceName, glyph, nameOf, write, type Style } from './glyphs.ts';
import { listen, padPresses, quietPads } from './input.ts';
import { isTaught, pads, unlearn } from './pads.ts';
import { teach } from './teach.ts';

const GROUPS = ['Moving', 'Fighting', 'Helping', 'Looking', 'Menus'] as const;
type Tab = Layout | 'touch';
/** How long to wait for somebody to press something before giving up. */
const PATIENCE = 6000;

/** The page where every key and button can be changed. */
export function openControls(host: HTMLElement): void {
  const touch = document.body.classList.contains('touch');
  let tab: Tab = touch ? 'touch' : pads().length ? 'pad' : 'keys';
  const body = el('div', 'controls');
  const note = el('p', 'note');
  note.setAttribute('role', 'status');
  let cancel: (() => void) | null = null;
  const names: Record<Tab, string> = { ...(Object.fromEntries(LAYOUTS.map((l) => [l.id, l.name])) as Record<Layout, string>), touch: 'Touch' };
  const tabs = el('div', 'tabs', '', ...([...LAYOUTS.map((l) => l.id), 'touch'] as Tab[]).map((id) => {
    const b = button(names[id], 'tab', () => {
      cancel?.();
      tab = id;
      note.textContent = '';
      draw();
    });
    b.dataset.tab = id;
    return b;
  }));

  /** Wait for the next key, or the next button, and put it here. */
  const ask = (layout: Layout, id: ActionId, slot: number, cell: HTMLElement) => {
    cancel?.();
    cell.classList.add('asking');
    cell.replaceChildren(document.createTextNode(layout === 'pad' ? 'Press a button' : 'Press a key'));
    let timer = 0;
    let frame = 0;
    const stop = (says = '') => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      listen(null);
      quietPads(false);
      cancel = null;
      write(note, says);
      draw(`${id}:${slot}`);
    };
    cancel = () => stop();
    const take = (code: string) => {
      const moved = bind(layout, id, slot, code);
      stop(moved.length ? `That was “${ACTIONS[moved[0]!].does}”, which has taken the old one instead.` : '');
    };
    timer = window.setTimeout(() => stop('Nothing pressed, so nothing changed.'), PATIENCE);
    // Escape always means never mind, and Delete always means none at all.
    listen((code) => {
      if (code === 'Escape' && id !== 'pause') return stop();
      if (code === 'Delete' || code === 'Backspace') {
        clear(layout, id, slot);
        return stop();
      }
      if (layout !== 'pad') take(code);
    });
    if (layout !== 'pad') return;
    quietPads(true);
    padPresses();
    const look = () => {
      const got = padPresses()[0];
      if (got && got.button < 16) return take(`b${got.button}`);
      frame = requestAnimationFrame(look);
    };
    frame = requestAnimationFrame(look);
  };

  const rows = (layout: Layout): Node[] => {
    const style: Style = layout === 'pad' ? (pads()[0]?.brand ?? 'xbox') : 'key';
    const out: Node[] = [];
    for (const group of GROUPS) {
      const ids = ACTION_IDS.filter((id) => ACTIONS[id].group === group && !(layout === 'pad' && 'stick' in ACTIONS[id]) && !(layout === 'pad' && id === 'mute') && !(layout === 'keys2' && (id === 'mute' || id === 'pause')));
      if (!ids.length) continue;
      out.push(el('h3', '', group));
      if (layout === 'pad' && group === 'Moving') out.push(el('div', 'bindrow fixed', '', el('span', 'does', 'Move'), glyph(style, 'move')));
      for (const id of ids) {
        const { does } = ACTIONS[id];
        const where = 'where' in ACTIONS[id] ? (ACTIONS[id] as { where: string }).where : 'both';
        const label = el('span', 'does', does, ...(where === 'stage' ? [el('small', '', 'On a stage')] : []));
        const cells = Array.from({ length: SLOTS }, (_, slot) => {
          const code = codesFor(layout, id)[slot];
          const b = button('', 'bind', () => ask(layout, id, slot, b), code === undefined ? el('span', 'none', slot ? 'or' : 'None') : glyph(style, code));
          b.dataset.at = `${id}:${slot}`;
          b.setAttribute('aria-label', `${does}: ${code === undefined ? 'nothing' : nameOf(style, code)}. Press to change.`);
          return b;
        });
        out.push(el('div', 'bindrow', '', label, ...cells));
      }
    }
    return out;
  };

  function draw(focus = ''): void {
    [...tabs.children].forEach((b) => b.setAttribute('aria-pressed', String((b as HTMLElement).dataset.tab === tab)));
    const scroll = body.scrollTop;
    if (tab === 'touch') {
      body.replaceChildren(
        el('p', 'hint', 'Put your left thumb down anywhere on the left side to walk. Tap Thread to hold it, then tap Attack, Heavy or Special. Blows find the nearest enemy, or whoever you have locked on to.'),
        slider('Button size', 'thumbSize', 0.7, 1.4), slider('How solid the buttons are', 'thumbInk', 0.25, 1),
        toggle('Left-handed', 'Stick on the right, buttons on the left', 'lefty'));
    } else {
      const lost = missing(tab);
      const extras: Node[] = [];
      if (tab === 'pad') {
        const here = pads();
        extras.push(el('h3', '', here.length ? 'Plugged in' : 'No controller yet'));
        if (!here.length) extras.push(el('p', 'hint', 'Plug one in, or pair it, and press any button on it. Xbox, PlayStation, Nintendo and most others work straight away.'));
        for (const p of here) {
          extras.push(el('div', 'bindrow', '', el('span', 'does', deviceName(`pad${p.index}`), el('small', '', p.known ? `Player slot ${p.index + 1}` : 'I have not met this one. Set it up once and I will remember it.')),
            button(p.known ? 'Set up again' : 'Set it up', p.known ? '' : 'main', () => teach(host, p.index, () => draw())),
            ...(isTaught(p.id) ? [button('Forget', '', () => {
              unlearn(p.id);
              draw();
            })] : [])));
        }
        extras.push(slider('Stick dead zone', 'deadzone', 0.05, 0.5, 0.05), toggle('Rumble', 'Shake with every blow, if the controller can', 'rumble'));
        extras.push(el('p', 'hint', 'While locked on, flick the right stick to change who you are looking at. In menus the bottom button is always yes, and the right one is always no.'));
      }
      body.replaceChildren(
        el('p', 'hint', tab === 'pad' ? 'Choose one, then press the button you want. Escape leaves it as it was.' : 'Choose one, then press the key or mouse button you want. Escape leaves it as it was, and Delete takes it off.'),
        ...(lost.length ? [el('p', 'note', `Nothing does this now: ${lost.map((id) => ACTIONS[id].does.toLowerCase()).join(', ')}.`)] : []),
        ...rows(tab), ...extras,
        button('Put these back how they were', 'plain', () => {
          reset(tab as Layout);
          note.textContent = 'Back to how they came.';
          draw();
        }));
    }
    body.scrollTop = scroll;
    const back = focus && body.querySelector<HTMLElement>(`[data-at="${focus}"]`);
    if (back) refocus(back);
  }
  draw();
  // Something plugged in while this is open should turn up in it.
  const news = () => !cancel && draw();
  addEventListener('gamepadconnected', news);
  addEventListener('gamepaddisconnected', news);
  sheet(host, 'Controls', [tabs, body, note], 'Done', () => {
    cancel?.();
    removeEventListener('gamepadconnected', news);
    removeEventListener('gamepaddisconnected', news);
  });
}
