import { describe, expect, test } from 'vitest';
import type { BossKind, Difficulty, HeroId } from '../src/sim/types.ts';
import { BOSSES } from '../src/sim/enemies/bosses/index.ts';
import { HELPED, MET_AT, bot, duel, run } from './helpers.ts';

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
describe.each(Object.keys(BOSSES) as BossKind[])('%s', (kind) => {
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
    // Crackjaw is honestly about 0.12 better for a bot that trades blows, and 14 fights wander by more than that.
    expect(clumsy.rate).toBeLessThanOrEqual(solo.rate + 0.25);
    expect(easy.rate).toBeGreaterThan(cruel.rate - 0.01);
  });
});
