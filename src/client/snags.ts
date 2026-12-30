import { remaining, snagFlag, SNAG_WARN } from '../sim/snags.ts';
import type { Zone } from '../sim/zone.ts';
import type { Easel } from './fixtures.ts';
import { px, py, SQUASH } from './iso.ts';
import type { View } from './session.ts';
import { settings } from './settings.ts';

const GOLD = 0xffd76d;
const HOT = 0xef4735;
const IVORY = 0xfff4cf;
const INK = 0x47191b;

/** The patch on the floor, the live needles and the coins all reflect the host's actual progress. */
export function drawSnags(on: Easel, z: Zone, v: View): void {
  const t = settings.calm ? 0 : on.clock;
  const pulse = (1 + Math.sin(t * 0.075)) / 2;
  const g = on.floor;
  z.snags?.forEach((s, i) => {
    const a = v.snags[i];
    if (!a || v.flags.includes(snagFlag(s))) return;
    const points = remaining(s, a);
    if (s.kind === 'fight') {
      const at = s.points[0]!;
      if (on.sees(at) && !a.wave && !a.left) {
        const x = px(at.x, at.y), y = py(at.x, at.y);
        // Two crossed silver pins embroidered on a scalloped scarlet badge.
        for (let j = 0; j < 12; j++) {
          const rad = j * Math.PI / 6;
          g.ellipse(x + Math.cos(rad) * 73, y + Math.sin(rad) * 73 * SQUASH, 25, 25 * SQUASH).fill({ color: INK, alpha: 0.75 });
        }
        on.ring(at.x, at.y, 84).fill(0xa32b2b).stroke({ color: GOLD, width: 4 });
        on.ring(at.x, at.y, 69).stroke({ color: INK, width: 4 });
        for (const k of [-1, 1]) {
          const ax = x + k * 44, ay = y - 19;
          g.moveTo(ax, ay).lineTo(x - k * 44, y + 25).stroke({ color: INK, width: 13, cap: 'round' });
          g.moveTo(ax, ay).lineTo(x - k * 44, y + 25).stroke({ color: IVORY, width: 7, cap: 'round' });
          g.circle(ax, ay, 11).fill(GOLD).stroke({ color: INK, width: 3 });
          g.circle(ax - 3, ay - 3, 3).fill(IVORY);
        }
        on.ring(at.x, at.y, 104 + pulse * 18).stroke({ color: IVORY, width: 3, alpha: 0.75 - pulse * 0.45 });
      }
      if (a.left) for (const q of s.waves[a.wave] ?? []) {
        if (!on.sees(q)) continue;
        const k = 1 - a.left / SNAG_WARN;
        on.ring(q.x, q.y, 74).fill({ color: INK, alpha: 0.28 + k * 0.27 }).stroke({ color: INK, width: 6 });
        on.ring(q.x, q.y, 12 + 62 * k).stroke({ color: GOLD, width: 5 });
        const x = px(q.x, q.y), y = py(q.x, q.y) - k * 16;
        g.circle(x, y + 11, 6).fill(IVORY);
        g.moveTo(x, y - 22).lineTo(x, y - 5).stroke({ width: 11, color: IVORY, cap: 'round' });
      }
      for (const foe of v.enemies) if (a.foes.includes(foe.id) && on.sees(foe)) {
        on.ring(foe.x, foe.y, foe.radius + 13).stroke({ color: GOLD, width: 3, alpha: 0.72 });
      }
      return;
    }
    if (s.kind === 'cut' && points.length > 1) {
      for (let k = 1; k < points.length; k++) {
        const from = points[k - 1]!, to = points[k]!;
        if (!on.sees(from, 460) && !on.sees(to, 460)) continue;
        const [x, y, u, w] = [px(from.x, from.y), py(from.x, from.y), px(to.x, to.y), py(to.x, to.y)];
        for (const [offset, width, color] of [[0, 12, INK], [-2, 8, HOT], [-5, 2, 0xffc183]] as const) {
          g.moveTo(x, y - 45 + offset).quadraticCurveTo((x + u) / 2, (y + w) / 2 + 18 + pulse * 12 + offset, u, w - 45 + offset).stroke({ color, width });
        }
      }
    }
    s.points.forEach((q, j) => {
      if (!on.sees(q) || a.mask & (1 << j)) return;
      const key = `snag${i}.${j}`;
      if (s.kind === 'run') {
        const frame = settings.calm ? 1 : Math.floor((t + j * 7) / 4) % 12;
        const { sprite } = on.prop(key, 'prize', frame, q.x, q.y, 25);
        sprite.y -= settings.calm ? 0 : Math.sin(t / 11 + j) * 7;
        on.ring(q.x, q.y, 35).stroke({ color: GOLD, width: 3, alpha: 0.7 });
      } else {
        on.ring(q.x, q.y, 51).fill({ color: INK, alpha: 0.46 }).stroke({ color: GOLD, width: 4 });
        on.ring(q.x, q.y, 54 + pulse * 10).stroke({ color: IVORY, width: 2, alpha: 0.8 - pulse * 0.5 });
        on.prop(key, 'snagpin', 0, q.x, q.y, 36);
      }
    });
  });
}
