// What hurts: damage per fight by attack, with the test bot playing. Usage: node scripts/probe.ts kettle [runs]
import type { BossKind } from '../src/sim/types.ts';
import { MET_AT, bot, duel, run } from '../test/helpers.ts';

const runs = Number(process.argv[3] ?? 12);
for (const kind of (process.argv[2] ?? 'kettle').split(',') as BossKind[]) {
  const by: Record<string, number> = {};
  let wins = 0;
  let left = 0;
  for (let s = 0; s < runs; s++) {
    const [level, sharp] = MET_AT[kind]!;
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
