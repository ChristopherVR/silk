// What hurts: damage per fight by attack, with the test bot playing. Usage: node scripts/probe.ts kettle [runs]
import type { BossKind } from '../src/sim/types.ts';
import { bot, duel, run } from '../test/helpers.ts';

const LEVEL: Record<string, [number, number]> = { biglint: [1, 0], baron: [3, 0], snapper: [6, 1], marshal: [6, 1], mangle: [8, 1], kettle: [8, 1], crackjaw: [12, 2], jack: [15, 2], stitcher: [22, 3], mothking: [22, 3],
  tape: [6, 1], cuckoo: [6, 1], eight: [6, 1], fortune: [10, 2], brolly: [12, 2], enough: [12, 2], underbed: [13, 2], dapple: [13, 2], goose: [15, 2], bunny: [15, 2] };
const AWAY: [number, number] = [8, 1];
const runs = Number(process.argv[3] ?? 12);
for (const kind of (process.argv[2] ?? 'kettle').split(',') as BossKind[]) {
  const by: Record<string, number> = {};
  let wins = 0;
  let left = 0;
  for (let s = 0; s < runs; s++) {
    const [level, sharp] = LEVEL[kind] ?? AWAY;
    const { w, e } = duel(kind, ['bobbin'], { level, sharp });
    w.rng = s * 7919 + 1;
    const brain = bot(w, 0.95, s + 1);
    let last = '';
    for (let t = 0; t < 60 * 200 && w.fight === 'active' && !w.wipe; t++) {
      const [hz, rt] = [w.hazards.filter((h) => h.delay <= 1).map((h) => h.kind).join(), w.rites.length];
      w.events = [];
      run(w, 1, brain);
      if (e.move) last = e.move;
      for (const v of w.events) if (v.e === 'ouch') by[`${last}${hz ? `+${hz.slice(0, 9)}` : ''}${rt ? '*rite' : ''}`] = (by[`${last}${hz ? `+${hz.slice(0, 9)}` : ''}${rt ? '*rite' : ''}`] ?? 0) + v.n / runs;
    }
    if (w.flags.includes(`boss:${kind}`)) wins++;
    left += e.hp / e.maxHp / runs;
  }
  console.log(kind, `${wins}/${runs} wins, boss hp left ${Math.round(left * 100)}%`);
  console.log('  ' + Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, v]) => `${k} ${Math.round(v)}`).join('  '));
}
