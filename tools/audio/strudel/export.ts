/** Turn the patterns into plain note lists: pnpm export score.json. Also flags likely wrong notes. */
import { writeFileSync } from 'node:fs';
import { play } from './band.ts';
import { SONGS, programOf, type Part } from './songs.ts';

interface Stem { program: number; kit: number; vel: number; pan: number; notes: number[][] }
const out: Record<string, unknown> = {};
let trouble = 0;
for (const [id, s] of Object.entries(SONGS)) {
  const spb = 60 / s.bpm;
  /** Push the off-beat late, and stretch what is around it to match. */
  const swung = (beat: number) => {
    const n = Math.floor(beat + 1e-9);
    const f = beat - n;
    return n + (f < 0.5 ? f * 2 * s.swing : s.swing + (f - 0.5) * 2 * (1 - s.swing));
  };
  const write = (sections: Part[][]): { parts: Stem[]; bars: number } => {
    const parts: Stem[] = [];
    let start = 0;
    for (const [k, section] of sections.entries()) {
      // The hot layer is laid over the plain one, so it has to be the same shape.
      const bars = s.sections[k]?.[0]!.bars.length ?? 0;
      for (const p of section) {
        if (p.bars.length !== bars) {
          console.error(`${id}: section ${k + 1} has ${bars} bars but ${p.inst} plays ${p.bars.length}`);
          trouble++;
        }
        const notes = p.bars.flatMap((bar, b) => play(bar).map(([a, z, n]) => {
          const on = swung((start + b + a) * s.beats) * spb;
          const off = swung((start + b + z) * s.beats) * spb;
          return [on, (off - on) * (p.gate ?? 0.92), n + (programOf(p) < 0 ? 0 : (p.oct ?? 0) * 12)];
        }));
        for (const [, , n] of notes) if (n! < 21 || n! > 108) trouble++, console.error(`${id}: ${p.inst} plays ${n}, off the keyboard`);
        parts.push({ program: programOf(p), kit: p.inst === 'brushes' ? 40 : 0, vel: p.vel, pan: p.pan ?? 0, notes });
      }
      start += bars;
    }
    return { parts, bars: start };
  };
  const { parts, bars: start } = write(s.sections);
  const heat = s.heat ? write(s.heat) : null;
  if (heat && heat.bars !== start) trouble++, console.error(`${id}: the hot layer is ${heat.bars} bars, not ${start}`);
  out[id] = { seconds: start * s.beats * spb, wet: s.wet ?? 0.35, beat: spb, beats: s.beats, sting: !!s.sting, marks: s.sections.reduce<number[]>((m, x) => [...m, m.at(-1)! + x[0]!.bars.length * s.beats * spb], [0]), parts, ...(heat ? { heat: heat.parts } : {}) };
  console.error(`${id.padEnd(10)} ${String(start).padStart(3)} bars ${(start * s.beats * spb).toFixed(0).padStart(4)}s ${parts.reduce((n, p) => n + p.notes.length, 0)} notes`);
}
writeFileSync(process.argv[2] ?? 'score.json', JSON.stringify(out));
if (trouble) process.exitCode = 1;
