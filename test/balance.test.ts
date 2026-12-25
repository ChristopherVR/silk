import { describe, expect, test } from 'vitest';
import type { AllyId } from '../src/sim/allies.ts';
import type { BossKind, Difficulty, HeroId } from '../src/sim/types.ts';
import { bot, duel, run } from './helpers.ts';

/** Level and sharpening a party has roughly reached by the time it meets each boss. */
const MET_AT: Record<BossKind, [level: number, sharp: number]> = {
  biglint: [1, 0], baron: [3, 0], snapper: [6, 1], marshal: [6, 1], mangle: [8, 1], kettle: [8, 1],
  crackjaw: [12, 2], jack: [15, 2], stitcher: [22, 3], mothking: [22, 3],
  slump: [8, 1], humps: [8, 1], pinch: [8, 1], stag: [8, 1], comet: [8, 1],
  tusk: [8, 1], cayenne: [8, 1], octavo: [8, 1], flora: [8, 1], lune: [8, 1],
  // Strays: whatever the island or the level they are beside expects.
  tape: [6, 1], cuckoo: [6, 1], eight: [6, 1], oddsock: [8, 1], wobble: [8, 1], soak: [8, 1], cheese: [8, 1], fortune: [10, 2],
  brolly: [12, 2], enough: [12, 2], underbed: [13, 2], dapple: [13, 2], goose: [15, 2], bunny: [15, 2],
};
/** Whoever has usually been cut loose by then, helping. */
const HELPED: Partial<Record<BossKind, AllyId[]>> = {
  crackjaw: ['lather', 'dolly', 'crumb', 'cosy'], jack: ['lather', 'dolly', 'crumb', 'cosy', 'tuppence'],
  stitcher: ['lather', 'dolly', 'crumb', 'cosy', 'tuppence', 'colette'], mothking: ['lather', 'dolly', 'crumb', 'cosy', 'tuppence', 'colette'],
};
const RUNS = 14;

function rate(kind: BossKind, heroes: HeroId[], skill: number, difficulty: Difficulty = 'snug') {
  let wins = 0;
  let ticks = 0;
  const [level, sharp] = MET_AT[kind];
  for (let s = 0; s < RUNS; s++) {
    const { w } = duel(kind, heroes, { level, sharp, difficulty, flags: ['seen:quilt', ...(HELPED[kind] ?? []).map((id) => `ally:${id}`)] });
    w.rng = s * 7919 + 1;
    const brain = bot(w, skill, s + 1);
    let t = 0;
    while (t++ < 60 * 240 && w.fight === 'active' && !w.wipe) run(w, 1, brain);
    if (w.flags.includes(`boss:${kind}`)) wins++;
    ticks += t;
  }
  return { rate: wins / RUNS, seconds: Math.round(ticks / RUNS / 60) };
}
const show = (o: { rate: number; seconds: number }) => `${Math.round(o.rate * 100)}%/${o.seconds}s`;

/** Guard rails, not targets: nothing may be a wall or a doormat for a player who has learnt the grammar. */
describe.each(Object.keys(MET_AT) as BossKind[])('%s', (kind) => {
  test.concurrent('is beatable but bites', () => {
    const clumsy = rate(kind, ['bobbin'], 0.35);
    const solo = rate(kind, ['bobbin'], 0.95);
    const other = rate(kind, ['thimble'], 0.95);
    const duo = rate(kind, ['zip', 'patch'], 0.95);
    const easy = rate(kind, ['bobbin'], 0.6, 'loose');
    const cruel = rate(kind, ['bobbin'], 0.6, 'knotted');
    console.log(kind.padEnd(9), `clumsy ${show(clumsy)}  solo ${show(solo)}  thimble ${show(other)}  duo ${show(duo)}  loose ${show(easy)}  knotted ${show(cruel)}`);
    expect(solo.rate + other.rate).toBeGreaterThan(0.4);
    expect(duo.rate).toBeGreaterThan(0.25);
    expect(clumsy.rate).toBeLessThanOrEqual(solo.rate + 0.15);
    expect(easy.rate).toBeGreaterThan(cruel.rate - 0.01);
  });
});
