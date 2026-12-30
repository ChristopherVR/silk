import { store } from './store.ts';

export interface Settings {
  music: number;
  voice: number;
  effects: number;
  subtitles: boolean;
  /** 0 = none, 1 = full. */
  shake: number;
  calm: boolean;
  grain: boolean;
  /** Online, play by way of the server only, so that nobody in the party can see this machine's address. */
  hidden: boolean;
  minimap: boolean;
  guide: boolean;
  /** How far a stick moves before it counts. */
  deadzone: number;
  rumble: boolean;
  /** Buttons on the glass: how big, how solid, and whether they are on the left. */
  thumbSize: number;
  thumbInk: number;
  lefty: boolean;
}
/** `calm` starts from the system's reduced-motion preference. */
const DEFAULTS: Settings = {
  music: 0.6, voice: 0.9, effects: 0.7, subtitles: true, shake: 1, grain: true, hidden: false,
  minimap: true, guide: true, deadzone: 0.2, rumble: true, thumbSize: 1, thumbInk: 0.85, lefty: false,
  calm: globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
};
const KEY = 'silk:settings';

function load(): Settings {
  const s = { ...DEFAULTS };
  try {
    const raw = JSON.parse(store.get(KEY) ?? '{}') as Record<string, unknown>;
    for (const k of Object.keys(s) as (keyof Settings)[]) if (typeof raw[k] === typeof s[k]) Object.assign(s, { [k]: raw[k] });
  } catch { /* A damaged save just means defaults. */ }
  return s;
}
export const settings = load();
const listeners: (() => void)[] = [];
export const onSettings = (fn: () => void) => void listeners.push(fn);
export function change(patch: Partial<Settings>): void {
  Object.assign(settings, patch);
  store.set(KEY, JSON.stringify(settings));
  for (const fn of listeners) fn();
}
