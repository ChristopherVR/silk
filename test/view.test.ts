import { describe, expect, test } from 'vitest';
import { outside, rim } from '../src/client/art/rim.ts';
import { climb, px, py, steer, toFloor } from '../src/client/iso.ts';
import { PLACES, PLACE_IDS } from '../src/sim/voyage.ts';
import { ZONES, openMask, zoneById } from '../src/sim/zone.ts';

test('the camera can be undone, so the mouse aims where it points', () => {
  for (const [x, y] of [[0, 0], [120, -40], [-900, 2300]] as const) {
    const [fx, fy] = toFloor(px(x, y), py(x, y));
    expect(fx).toBeCloseTo(x);
    expect(fy).toBeCloseTo(y);
  }
});

test('up on the stick is up the screen, at full speed', () => {
  const [x, y] = steer(0, -1);
  expect(px(x, y)).toBeCloseTo(0);
  expect(py(x, y)).toBeLessThan(0);
  expect(Math.hypot(x, y)).toBeCloseTo(1);
});

/** A few of the maps the trunk can deal, for every place. */
const dealt = PLACE_IDS.flatMap((p) => ['a1', 'b2', 'c3', 'd4'].map((seed) => zoneById(`${PLACES[p].letter}~${seed}`)!));
describe.each([...Object.values(ZONES), ...dealt])('$name', (z) => {
  test.each([['as it is found', []], ['with every door open', z.floor.flatMap((f) => f.needs ?? [])]] as const)('no wall hides anywhere you can stand, %s', (_, flags) => {
    const open = openMask(z, [...flags]);
    const floors = z.floor.filter((_, i) => open & (1 << i));
    const walls = rim(floors, 20, () => 280).filter((r) => r.wall);
    expect(walls.length).toBeGreaterThan(0);
    let hidden = 0;
    for (const p of walls.flatMap((r) => r.pts)) {
      const [x, y] = toFloor(p.x, p.y);
      for (let up = 16; up < p.h; up += 8) if (floors.some((f) => outside(f, x + climb(up), y + climb(up)) < 0)) hidden++;
    }
    expect(hidden).toBe(0);
  });
});
