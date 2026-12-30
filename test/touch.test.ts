import { describe, expect, it } from 'vitest';
import { Btn } from '../src/sim/types.ts';
import { autoAim } from '../src/client/aim.ts';

const me = { x: 0, y: 0 };
const at = (x: number, y: number, hp = 10) => ({ x, y, hp });

describe('aiming with touch or keys alone', () => {
  it('turns a blow to the nearest living enemy', () => {
    const aim = autoAim(me, [at(200, 0), at(0, 90, 0), at(0, -120)], { mx: 0, my: 0, buttons: Btn.Attack });
    expect(aim.ax).toBeCloseTo(0);
    expect(aim.ay).toBeCloseTo(-1);
  });
  it('leaves walking and rolling alone', () => {
    expect(autoAim(me, [at(100, 0)], { mx: 1, my: 0, buttons: Btn.Dodge })).toEqual({ ax: 0, ay: 0 });
  });
  it('turns after a flanking enemy and still lets a player cut a nearby bow', () => {
    const input = { mx: 0, my: 0, buttons: Btn.Attack };
    const bow = { x: 0, y: 130 };
    expect(autoAim(me, [at(-87, 0)], input, [bow])).toEqual({ ax: -1, ay: 0 });
    expect(autoAim(me, [at(-87, 0, 0)], input, [bow])).toEqual({ ax: 0, ay: 1 });
  });
  it('prefers the enemy the stick leans towards, and never turns a retreat around', () => {
    expect(autoAim(me, [at(-90, 0), at(200, 0)], { mx: 1, my: 0, buttons: Btn.Heavy }).ax).toBeCloseTo(1);
    expect(autoAim(me, [at(-90, 0)], { mx: 1, my: 0, buttons: Btn.Heavy })).toEqual({ ax: 0, ay: 0 });
  });
  it('ignores what is out of reach, but a thrown thread goes further', () => {
    expect(autoAim(me, [at(450, 0)], { mx: 0, my: 0, buttons: Btn.Attack }).ax).toBe(0);
    expect(autoAim(me, [at(450, 0)], { mx: 0, my: 0, buttons: Btn.Attack | Btn.Thread }).ax).toBeCloseTo(1);
  });
});
