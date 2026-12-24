/** The arranger: chord charts and rhythm sections as Strudel mini-notation, one cycle to the bar. */
// @ts-ignore: Strudel ships no types.
import { mini } from '@strudel/mini';

const PITCH: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const QUALITY: Record<string, number[]> = {
  '': [0, 4, 7], '6': [0, 4, 7, 9], '7': [0, 4, 7, 10], maj7: [0, 4, 7, 11], m: [0, 3, 7], m6: [0, 3, 7, 9], m7: [0, 3, 7, 10], dim: [0, 3, 6, 9], '9': [0, 4, 10, 14],
};
export interface Chord {
  root: number;
  tones: number[];
}
export function chord(name: string): Chord {
  const m = /^([A-G])([b#]?)(.*)$/.exec(name)!;
  const root = (PITCH[m[1]!.toLowerCase()]! + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12) % 12;
  const q = QUALITY[m[3]!];
  if (!q) throw new Error(`Unknown chord ${name}`);
  return { root, tones: q.map((n) => (root + n) % 12) };
}
/** "C | Am | Dm7 G7 | C": bars of one or two chords. */
export const chart = (s: string): Chord[][] => s.split('|').map((b) => b.trim().split(/\s+/).map(chord));
/** Bars of melody. */
export const tune = (s: string): string[] => s.split('|').map((b) => b.trim());

const near = (pc: number, center: number) => center + ((((pc - center) % 12) + 18) % 12) - 6;
const voice = (c: Chord, center: number) => c.tones.map((t) => near(t, center)).sort((a, b) => a - b);
const stack = (notes: number[]) => `[${notes.join(',')}]`;
/** Spread a bar's chords over its beats. */
const per = (bar: Chord[], beats: number, i: number) => bar[Math.min(bar.length - 1, Math.floor((i / beats) * bar.length))]!;

/** Any rhythm: x is the chord. comp(chart, '~ x ~ x', 60) */
export const comp = (ch: Chord[][], rhythm: string, center: number): string[] => ch.map((bar) => {
  const steps = rhythm.split(/\s+/);
  return steps.map((s, i) => s.replace('x', stack(voice(per(bar, steps.length, i), center)))).join(' ');
});
/** Root and fifth on the strong beats. */
export const oompah = (ch: Chord[][], beats = 4, low = 40): string[] => ch.map((bar) => {
  if (beats === 3) return `${near(bar[0]!.root, low)} ~ ~`;
  return Array.from({ length: beats }, (_, i) => {
    if (i % 2) return '~';
    const c = per(bar, beats, i);
    return i === 0 || bar.length > 1 ? near(c.root, low) : near(c.tones[2]!, low - 4);
  }).join(' ');
});
/** Four to the bar, stepping towards whatever comes next. */
export const walk = (ch: Chord[][], low = 40): string[] => ch.map((bar, b) => {
  const next = ch[(b + 1) % ch.length]![0]!;
  const out: number[] = [];
  for (let i = 0; i < 4; i++) {
    const c = per(bar, 4, i);
    if (i === 0 || (i === 2 && bar.length > 1)) out.push(near(c.root, low));
    else if (i === 3) out.push(near(next.root, low) + (b % 2 ? 1 : -1));
    else out.push(near(c.tones[i === 1 ? (b % 2 ? 2 : 1) : 2]!, out.at(-1)! + (b % 2 ? -3 : 3)));
  }
  return out.join(' ');
});
export const pad = (ch: Chord[][], center: number): string[] => ch.map((bar) => bar.map((c) => stack(voice(c, center))).join(' '));
/** Broken chords, n notes to the bar, up and down. */
export const arp = (ch: Chord[][], n: number, center: number): string[] => ch.map((bar) => Array.from({ length: n }, (_, i) => {
  const v = voice(per(bar, n, i), center);
  const wide = [...v, v[0]! + 12];
  const k = i % (wide.length * 2 - 2);
  return wide[k < wide.length ? k : wide.length * 2 - 2 - k]!;
}).join(' '));

/** A made-up chorus: chord tones on the beat, a neighbour leaning into the next one between. */
export function solo(ch: Chord[][], seed: number, steps = 8, lo = 67, hi = 88): string[] {
  let s = seed;
  const rnd = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  let at = (lo + hi) / 2;
  let dir = 1;
  const beats: number[] = [];
  const n = ch.length * (steps / 2);
  for (let i = 0; i < n; i++) {
    const bar = ch[Math.floor(i / (steps / 2))]!;
    const c = per(bar, steps / 2, i % (steps / 2));
    if (at > hi - 4) dir = -1;
    else if (at < lo + 4) dir = 1;
    else if (rnd() < 0.28) dir = -dir;
    const want = at + dir * (2 + rnd() * 4);
    at = c.tones.map((t) => near(t, Math.round(want))).sort((a, b) => Math.abs(a - want) - Math.abs(b - want))[0]!;
    beats.push(at);
  }
  return ch.map((_, b) => Array.from({ length: steps }, (_, k) => {
    const i = b * (steps / 2) + (k >> 1);
    if (k % 2 === 0) return b % 4 === 3 && k >= steps - 2 ? '~' : `${beats[i]}`;
    if (rnd() < 0.2) return '_';
    if (b % 4 === 3 && k >= steps - 3) return '~';
    const to = beats[i + 1] ?? beats[i]!;
    return `${to + (to > beats[i]! ? -1 : to < beats[i]! ? 1 : rnd() < 0.5 ? 2 : -1)}`;
  }).join(' '));
}
/** One long note to a chord, always the third or seventh, moving as little as it can: the line inside the harmony. */
export function inner(ch: Chord[][], center: number): string[] {
  let at = center;
  return ch.map((bar) => bar.map((c) => {
    const choices = [c.tones[1]!, c.tones[3] ?? c.tones[2]!].map((t) => near(t, at));
    at = choices.sort((a, b) => Math.abs(a - at) + Math.abs(a - center) / 3 - Math.abs(b - at) - Math.abs(b - center) / 3)[0]!;
    return at;
  }).join(' '));
}
/** A second voice under a tune: the nearest note of the chord that is at least a third below. */
export const under = (bars: string[], ch: Chord[][]): string[] => bars.map((bar, b) => {
  const steps = bar.split(/\s+/);
  return steps.map((s, i) => {
    if (!/^([a-g][#b]?\d|\d+)$/.test(s)) return s;
    const top = midi(s);
    const c = per(ch[b]!, steps.length, i);
    return Math.max(...c.tones.map((t) => near(t, top - 6)).flatMap((n) => [n, n - 12, n + 12]).filter((n) => n <= top - 3));
  }).join(' ');
});
export const every = (bars: string[], times: number): string[] => Array.from({ length: times }, () => bars).flat();
/** The same bar(s) for a whole section. */
export const loop = (n: number, ...bars: string[]): string[] => Array.from({ length: n }, (_, i) => bars[i % bars.length]!);

const DRUM: Record<string, number> = { bd: 36, sd: 38, rim: 37, clap: 39, brush: 40, hh: 42, oh: 46, ride: 51, crash: 49, tom: 45, htom: 48, bell: 56, wood: 76, block: 77, tri: 81, tamb: 54, cast: 85, shake: 82 };
const midi = (v: unknown): number => {
  const s = String(v);
  if (/^\d+$/.test(s)) return Number(s);
  if (s in DRUM) return DRUM[s]!;
  const m = /^([a-g])([#b]?)(\d)$/.exec(s);
  if (!m) throw new Error(`Not a note: ${s}`);
  return PITCH[m[1]!]! + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (Number(m[3]) + 1) * 12;
};
/** Ask Strudel what happens in one bar: [start, end, note], in bars. */
export function play(bar: string): [number, number, number][] {
  return mini(bar).queryArc(0, 1).filter((h: any) => h.hasOnset()).map((h: any) => [Number(h.whole.begin), Number(h.whole.end), midi(h.value)]);
}
