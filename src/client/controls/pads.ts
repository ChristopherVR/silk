import { store } from '../store.ts';

/**
 * Every controller, made to look like the same one. Browsers put most pads into a standard order by
 * themselves; the rest are taught once (see teach.ts) and remembered by name. The rest of the game
 * only ever sees `Pad`: b0 is always the lowest of the four face buttons, whatever is printed on it.
 */
export type Brand = 'xbox' | 'playstation' | 'nintendo' | 'plain';
export interface Pad {
  index: number;
  id: string;
  brand: Brand;
  /** False for one the browser cannot place and nobody has taught us yet. */
  known: boolean;
  /** Standard order, 0 to 16. */
  down: boolean[];
  /** Left stick x, y; right stick x, y. */
  axes: [number, number, number, number];
  raw: Gamepad;
}
export const PAD_BUTTONS = 17;
/** Where one standard button really is on a taught pad: button 3 is `3`, axis 9 pushed negative is `-10`, positive `a10`. */
export type Spot = { b: number } | { a: number; sign: 1 | -1; rest: number };
export interface Lesson {
  buttons: (Spot | null)[];
  axes: ({ a: number; sign: 1 | -1 } | null)[];
}

const KEY = 'silk:pads';
const lessons: Record<string, Lesson> = (() => {
  try {
    const raw = JSON.parse(store.get(KEY) ?? '{}') as Record<string, Lesson>;
    return Object.fromEntries(Object.entries(raw).filter(([, l]) => Array.isArray(l?.buttons) && Array.isArray(l?.axes)));
  } catch {
    return {};
  }
})();
export function learn(id: string, lesson: Lesson): void {
  lessons[id] = lesson;
  store.set(KEY, JSON.stringify(lessons));
}
export function unlearn(id: string): void {
  delete lessons[id];
  store.set(KEY, JSON.stringify(lessons));
}
export const isTaught = (id: string) => id in lessons;

/** Whose symbols to show, from the maker's number or the name the browser gives. */
export function brandOf(id: string): Brand {
  const s = id.toLowerCase();
  if (/054c|playstation|dualshock|dualsense|sony|ps[345]\b/.test(s)) return 'playstation';
  if (/057e|nintendo|switch|joy-?con|pro controller/.test(s)) return 'nintendo';
  if (/045e|xbox|xinput|28de|steam|microsoft/.test(s)) return 'xbox';
  // What Chrome calls a DualShock on some systems, with no maker's number at all.
  if (/^wireless controller/.test(s)) return 'playstation';
  return 'plain';
}

/** A trigger that only goes part of the way down still counts. */
const pressed = (b: GamepadButton | undefined) => !!b && (b.pressed || b.value > 0.4);
/** Pushed most of the way from where it rests. Some triggers and hats are axes that rest at one end. */
const pushed = (v: number | undefined, s: { sign: 1 | -1; rest: number }) => v !== undefined && (v - s.rest) * s.sign > 0.5;

export function normalise(g: Gamepad): Pad {
  const lesson = lessons[g.id];
  const down = lesson
    ? Array.from({ length: PAD_BUTTONS }, (_, i) => {
      const s = lesson.buttons[i];
      return !!s && ('b' in s ? pressed(g.buttons[s.b]) : pushed(g.axes[s.a], s));
    })
    : Array.from({ length: PAD_BUTTONS }, (_, i) => pressed(g.buttons[i]));
  const axis = (i: number) => {
    const s = lesson ? lesson.axes[i] : { a: i, sign: 1 as const };
    return s ? (g.axes[s.a] ?? 0) * s.sign : 0;
  };
  return { index: g.index, id: g.id, brand: brandOf(g.id), known: !!lesson || g.mapping === 'standard', down, axes: [axis(0), axis(1), axis(2), axis(3)], raw: g };
}

const all = () => (typeof navigator !== 'undefined' && navigator.getGamepads ? [...navigator.getGamepads()] : []);
export const pads = (): Pad[] => all().filter((p): p is Gamepad => !!p?.connected).map(normalise);
export const padAt = (index: number): Pad | undefined => {
  const g = all().find((p) => p?.connected && p.index === index);
  return g ? normalise(g) : undefined;
};

/** Shake it, if it can. `low` is the slow heavy motor, `high` the light quick one. */
export function rumble(index: number, low: number, high: number, ms: number): void {
  const motor = padAt(index)?.raw.vibrationActuator;
  void motor?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: Math.min(1, low), weakMagnitude: Math.min(1, high) }).catch(() => {});
}
