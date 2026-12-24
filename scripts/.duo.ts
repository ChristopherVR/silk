import type { BossKind } from '/home/user/silk/src/sim/types.ts';
import { bot, duel, run } from '/home/user/silk/test/helpers.ts';
for (const kind of (process.argv[2]!).split(',') as BossKind[]) {
  const by: Record<string, number> = {}; let wins = 0; const N = Number(process.argv[3] ?? 24);
  for (let s = 0; s < N; s++) {
    const { w, e } = duel(kind, ['zip', 'patch'], { level: 8, sharp: 1 });
    w.rng = s * 7919 + 1; const brain = bot(w, 0.95, s + 1);
    for (let t = 0; t < 60 * 240 && w.fight === 'active' && !w.wipe; t++) {
      const k = `${e.move}${w.hazards.some((h) => h.delay <= 1) ? '+' + w.hazards.find((h) => h.delay <= 1)!.kind : ''}`; w.events = []; run(w, 1, brain);
      for (const v of w.events) if (v.e === 'ouch') by[k] = (by[k] ?? 0) + v.n / N;
    }
    if (w.flags.includes(`boss:${kind}`)) wins++;
  }
  console.log(kind, `${wins}/${N}`, Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, v]) => `${k} ${Math.round(v)}`).join('  '));
}
