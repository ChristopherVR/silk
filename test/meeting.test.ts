import { expect, test } from 'vitest';
import { px } from '../src/client/iso.ts';
import { intervenes, meet } from '../src/client/meeting.ts';
import { principal } from '../src/client/stage/plan.ts';
import { confine, openMask, ZONES } from '../src/sim/zone.ts';

for (const z of [ZONES.box!, ZONES.quilt!]) {
  const open = openMask(z, ['boss:baron', 'boss:mangle', 'boss:kettle']);
  for (const host of z.npcs) test(host.id + ' makes room on solid ground from any side of the visitor', () => {
    const faults = [];
    for (let i = 0; i < 72; i++) for (let d = 0; d < 100; d += 11) {
      const angle = i * Math.PI / 36;
      const [x, y] = confine(z, host.x + d * Math.cos(angle), host.y + d * Math.sin(angle), 22, open, null);
      if (Math.hypot(x - host.x, y - host.y) >= 100) continue;
      const side = px(x - host.x, y - host.y);
      for (const face of Math.abs(side) > 16 ? [Math.sign(side)] : [1, -1]) {
        const step = meet(z, open, host, { x, y }, face, principal(host.id) ? 177 : 149);
        const a = host.x + step.x, b = host.y + step.y;
        const gap = px(x - a, y - b) * step.face;
        const [u, v] = confine(z, a, b, 24, open, null);
        if (gap <= 125 || Math.hypot(a - u, b - v) > 1) faults.push({ x, y, gap, step });
      }
    }
    expect(faults).toEqual([]);
  });
}

test('clear the foreground on either side and keep the scenery behind a conversation', () => {
  const pair = [{ x: 0, y: 72 }, { x: 157, y: 120 }];
  const chest = (x: number, y: number) => intervenes(pair, { x, y }, 104, 90);
  expect(chest(4, 110)).toBe(true);
  expect(chest(218, 180)).toBe(true);
  expect(chest(0, 70)).toBe(false);
  expect(chest(152, 240)).toBe(false);
  expect(chest(-206, 120)).toBe(false);
});
