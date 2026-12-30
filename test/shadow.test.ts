import { expect, test } from 'vitest';
import { contact, cover, shadowRay, sources, turnedShadow, type Source } from '../src/client/shadow.ts';
import { HOOK, POST, ribbonPose, SAG } from '../src/client/ribbon.ts';
import { zipAt } from '../src/sim/terrain.ts';
import { ZONES } from '../src/sim/zone.ts';

const lamp: Source = { x: 0, y: 0, radius: 520, kind: 'lamp', gain: 1 };

test('foreground props fade for a hidden body but leave a visible light alone', () => {
  expect(cover(126, 171, 0, -30)).toBe(0);
  expect(cover(126, 171, 0, 108)).toBeLessThan(0.1);
  expect(cover(126, 171, 0, 45)).toBe(1);
  expect(cover(126, 171, 67, 45)).toBeCloseTo(0.5);
  expect(cover(126, 171, 92, 45)).toBe(0);
  expect(cover(84, 52, 0, 5)).toBe(0);
});

test('the pulley follows the visible sag in both directions and feet touch the landing', () => {
  const room = ZONES.drawer!;
  for (const l of room.zips!) for (const back of [true, false]) {
    const x = back ? l.tx : l.x, y = back ? l.ty : l.y;
    const end = zipAt(room, x, y)!;
    const pose = (x: number, y: number) => ribbonPose({ x, y, tx: end.x, ty: end.y }, room.zips!)!;
    expect(pose(x, y).lift + HOOK).toBeCloseTo(POST);
    expect(pose((l.x + l.tx) / 2, (l.y + l.ty) / 2).lift + HOOK).toBeCloseTo(POST - SAG);
    expect(pose(end.x, end.y).lift).toBeCloseTo(0);
    expect(pose(end.x, end.y).exit).toBeCloseTo(1);
  }
});

test('a lamp casts outward on all four sides after the eighth turn of the floor', () => {
  for (const sign of [-1, 1]) {
    const side = shadowRay([lamp], sign * 94, -sign * 94, 0);
    expect(side.u * sign).toBeGreaterThan(0.78);
    expect(side.v).toBeCloseTo(0);
    const ahead = shadowRay([lamp], sign * 94, sign * 94, 0);
    expect(ahead.v * sign).toBeGreaterThan(0.78);
    expect(ahead.u).toBeCloseTo(0);
  }
});

test('at the source and between equally bright lamps there is only a contact shadow', () => {
  const opposite = [{ ...lamp, x: -170 }, { ...lamp, x: 170 }];
  for (const lights of [[lamp], opposite]) {
    const center = shadowRay(lights, 0, 0, 0);
    expect(center).toEqual({ u: 0, v: 0, reach: 0, alpha: 0 });
    expect(shadowRay(lights, -1, 0, 0).reach).toBeLessThan(0.02);
    expect(shadowRay(lights, 1, 0, 0).reach).toBeLessThan(0.02);
  }
  expect(contact(30, 0).alpha).toBeGreaterThan(0.5);
});

test('the high window takes over gradually and gets dimmer with the room', () => {
  const sky = shadowRay([], 100, 20, 0);
  expect(sky.u).toBeGreaterThan(0);
  expect(sky.v).toBeGreaterThan(0);
  expect(shadowRay([], 100, 20, 1).alpha).toBeLessThan(sky.alpha * 0.2);
  expect(shadowRay([lamp], lamp.radius, 0, 0)).toEqual(sky);
  expect(shadowRay([{ ...lamp, gain: 0 }], 120, 0, 0)).toEqual(sky);
  let last = sky;
  for (let x = -lamp.radius; x <= lamp.radius; x++) {
    const next = shadowRay([lamp], x, 0, 0);
    expect(Math.hypot(last.u - next.u, last.v - next.v)).toBeLessThan(0.02);
    last = next;
  }
});

test('leaning feet, mirrored wrists and a spinning gift project their visible positions', () => {
  for (const ray of [{ u: 1, v: 0 }, { u: -.42, v: .81 }, { u: .37, v: -.6 }]) {
    for (const a of [0, .08, -.25, Math.PI / 2, Math.PI, 4.73]) {
      const { width, height, rotation, tilt } = turnedShadow(a, ray);
      for (const [x, y] of [[48, 0], [-48, 0], [135, -166], [-135, -166], [0, -270]] as const) {
        const across = x * Math.cos(a) - y * Math.sin(a);
        const high = -x * Math.sin(a) - y * Math.cos(a);
        expect(x * width * Math.cos(tilt) - y * height * Math.sin(rotation)).toBeCloseTo(across + high * ray.u);
        expect(x * width * Math.sin(tilt) + y * height * Math.cos(rotation)).toBeCloseTo(high * ray.v);
      }
    }
  }
});

test('a raised foot casts a wider, much fainter contact while the ink never changes at rest', () => {
  const base = contact(35, 0), high = contact(35, 150);
  expect(high.alpha).toBeLessThan(base.alpha * 0.15);
  expect(high.size).toBeGreaterThan(base.size);
  expect(contact(35, -1)).toEqual(base);
});

test('unlit wicks, locked doors, hidden returns and secret gates cannot light the floor', () => {
  const room = ZONES.drawer!;
  const l = room.lamps[0]!;
  const at = (flags: string[]) => sources(room, flags).filter(s => s.kind === 'lamp');
  expect(at([])).toEqual([]);
  expect(at([`lamp:${l.id}`])).toMatchObject([{ x: l.x, y: l.y }]);
  const doors = { ...room, exits: [{ ...room.exits[0]!, after: 'baron' as const, needs: ['key'], secret: 'known' }] };
  const glows = (flags: string[]) => sources(doors, flags).some(s => s.kind === 'door');
  expect(glows(['key', 'known'])).toBe(false);
  expect(glows(['boss:baron', 'known'])).toBe(false);
  expect(glows(['boss:baron', 'key'])).toBe(false);
  expect(glows(['boss:baron', 'known', 'key'])).toBe(true);
  const boats = ZONES.quilt!.exits.filter(o => o.art === 'boat');
  expect(boats.length).toBeGreaterThan(0);
  expect(sources({ ...ZONES.quilt!, exits: boats }, []).some(s => s.kind === 'door')).toBe(false);
  const wick = Object.values(ZONES).find(z => z.switches.some(s => s.kind === 'wick'))!;
  const flag = wick.switches.find(s => s.kind === 'wick')!.sets;
  expect(sources(wick, []).some(s => s.kind === 'wick')).toBe(false);
  expect(sources(wick, [flag]).some(s => s.kind === 'wick')).toBe(true);
});
