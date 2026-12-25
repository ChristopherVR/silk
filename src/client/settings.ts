import { recall, remember } from './store.ts';

export interface Settings {
  music: number;
  voice: number;
  effects: number;
  subtitles: boolean;
  /** 0 = none, 1 = full. */
  shake: number;
  calm: boolean;
  grain: boolean;
}
/** `calm` starts from the system's reduced-motion preference. */
const DEFAULTS: Settings = {
  music: 0.6, voice: 0.9, effects: 0.7, subtitles: true, shake: 1, grain: true,
  calm: matchMedia('(prefers-reduced-motion: reduce)').matches,
};
const KEY = 'silk:settings';

function load(): Settings {
  const s = { ...DEFAULTS };
  try {
    const raw = JSON.parse(recall(KEY) ?? '{}') as Record<string, unknown>;
    for (const k of Object.keys(s) as (keyof Settings)[]) if (typeof raw[k] === typeof s[k]) Object.assign(s, { [k]: raw[k] });
  } catch { /* A damaged save just means defaults. */ }
  return s;
}
export const settings = load();
const listeners: (() => void)[] = [];
export const onSettings = (fn: () => void) => void listeners.push(fn);
export function change(patch: Partial<Settings>): void {
  Object.assign(settings, patch);
  remember(KEY, JSON.stringify(settings));
  for (const fn of listeners) fn();
}
