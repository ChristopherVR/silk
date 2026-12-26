import { sheet } from '../menus.ts';
import { button, el } from '../ui.ts';
import { quietPads } from './input.ts';
import { PAD_BUTTONS, learn, padAt, type Lesson, type Spot } from './pads.ts';

/** In the order they are asked for: standard button number, and how to ask. */
const BUTTONS: [n: number, says: string][] = [
  [0, 'Press the bottom one of the four round buttons'], [1, 'Now the right one'], [2, 'The left one'], [3, 'And the top one'],
  [4, 'Left shoulder button'], [5, 'Right shoulder button'], [6, 'Left trigger, underneath'], [7, 'Right trigger, underneath'],
  [8, 'The small button left of the middle (Select, Share, View or −)'], [9, 'The small one on the right (Start, Options, Menu or +)'],
  [10, 'Click the left stick in'], [11, 'Click the right stick in'],
  [12, 'Up on the d-pad'], [13, 'Down on the d-pad'], [14, 'Left on the d-pad'], [15, 'Right on the d-pad'],
];
const AXES = ['Push the left stick to the right and hold it', 'Push the left stick down and hold it', 'Push the right stick to the right and hold it', 'Push the right stick down and hold it'];

/** Learn a controller that the browser has never heard of, one button at a time. Anything it has not got can be skipped. */
export function teach(host: HTMLElement, index: number, after: () => void): void {
  const first = padAt(index);
  if (!first) return after();
  const { id } = first;
  const lesson: Lesson = { buttons: Array.from({ length: PAD_BUTTONS }, () => null), axes: [null, null, null, null] };
  const rest = first.raw.axes.slice();
  const says = el('p', 'ask');
  const count = el('p', 'hint');
  let step = 0;
  let waiting = true;
  let frame = 0;
  let done = false;
  const total = BUTTONS.length + AXES.length;
  const show = () => {
    says.textContent = step < BUTTONS.length ? BUTTONS[step]![1] : AXES[step - BUTTONS.length]!;
    count.textContent = `${step + 1} of ${total}`;
  };
  const next = () => {
    waiting = true;
    if (++step < total) return show();
    done = true;
    learn(id, lesson);
    shut();
  };
  const look = () => {
    if (done) return;
    frame = requestAnimationFrame(look);
    const raw = padAt(index)?.raw;
    if (!raw) return void (says.textContent = 'It has gone. Plug it back in to carry on.');
    const button = raw.buttons.findIndex((b) => b.pressed || b.value > 0.5);
    const axis = raw.axes.findIndex((v, i) => Math.abs(v - (rest[i] ?? 0)) > 0.55);
    if (waiting) {
      // Let go of the last one first.
      if (button < 0 && axis < 0) waiting = false;
      return;
    }
    if (step < BUTTONS.length) {
      const spot: Spot | null = button >= 0 ? { b: button } : axis >= 0 ? { a: axis, sign: raw.axes[axis]! > (rest[axis] ?? 0) ? 1 : -1, rest: rest[axis] ?? 0 } : null;
      if (!spot) return;
      lesson.buttons[BUTTONS[step]![0]] = spot;
      next();
    } else if (axis >= 0) {
      lesson.axes[step - BUTTONS.length] = { a: axis, sign: raw.axes[axis]! > (rest[axis] ?? 0) ? 1 : -1 };
      next();
    }
  };
  quietPads(true);
  const shut = sheet(host, 'Set up this controller', [el('p', 'hint', 'Put it down flat for a moment, then do each thing as it is asked.'), says, count, button('It has not got one', '', () => next())], 'Never mind', () => {
    done = true;
    cancelAnimationFrame(frame);
    quietPads(false);
    after();
  });
  show();
  look();
}
