import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Walked } from '../src/client/atlas.ts';
import { ACTION_IDS, ACTIONS, LAYOUTS, bind, clear, codesFor, defaults, missing, readBoards, reset } from '../src/client/controls/bindings.ts';
import { brandOf, learn, normalise, unlearn } from '../src/client/controls/pads.ts';
import { LockOn, towards } from '../src/client/lock.ts';
import { px } from '../src/client/iso.ts';
import { ZONES } from '../src/sim/zone.ts';

// The sound desk listens for the page being hidden, and there is no page here.
vi.stubGlobal('document', { addEventListener: () => {} });
vi.stubGlobal('addEventListener', () => {});
const { keyFor, nameOf } = await import('../src/client/controls/glyphs.ts');
const { endInputTick, held, read, setMenus, startInput } = await import('../src/client/controls/input.ts');

const pad = (o: Partial<{ id: string; mapping: string; buttons: number[]; axes: number[] }> = {}) => ({
  index: 0, connected: true, id: o.id ?? 'Xbox 360 Controller', mapping: o.mapping ?? 'standard', axes: o.axes ?? [0, 0, 0, 0],
  buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: (o.buttons ?? []).includes(i), value: Number((o.buttons ?? []).includes(i)), touched: false })),
}) as unknown as Gamepad;

describe('keys', () => {
  beforeEach(() => LAYOUTS.forEach((l) => reset(l.id)));

  it('has no two things on one key to start with, on any layout', () => {
    for (const { id: l } of LAYOUTS) {
      for (const where of ['floor', 'stage']) {
        const codes = ACTION_IDS.filter((id) => [undefined, 'both', where].includes((ACTIONS[id] as { where?: string }).where)).flatMap((id) => codesFor(l, id));
        expect(new Set(codes).size, `${l} on a ${where}`).toBe(codes.length);
      }
      expect(missing(l)).toEqual([]);
    }
  });
  it('keeps the two halves of one keyboard apart', () => {
    const one = ACTION_IDS.flatMap((id) => codesFor('keys', id));
    expect(ACTION_IDS.flatMap((id) => codesFor('keys2', id)).filter((c) => one.includes(c))).toEqual([]);
  });
  it('swaps when a key is already taken, so nothing is left without one', () => {
    expect(bind('keys', 'dodge', 0, 'KeyQ')).toEqual(['parry']);
    expect(codesFor('keys', 'dodge')).toEqual(['KeyQ']);
    expect(codesFor('keys', 'parry')).toEqual(['Space']);
    expect(missing('keys')).toEqual([]);
  });
  it('lets a roll and a jump share, since they never meet', () => {
    expect(bind('keys', 'jump', 0, 'KeyV')).toEqual([]);
    expect(bind('keys', 'dodge', 0, 'KeyV')).toEqual([]);
    expect(codesFor('keys', 'jump')).toEqual(['KeyV']);
  });
  it('says so when something has lost its last key', () => {
    clear('pad', 'attack', 0);
    expect(missing('pad')).toEqual(['attack']);
  });
  it('believes nothing it finds in storage', () => {
    const got = readBoards({ keys: { attack: ['KeyP', 7, '<img src=x>', 'KeyP'], nonsense: ['KeyA'] }, pad: 'no' });
    expect(got.keys.attack).toEqual(['KeyP']);
    expect(got.keys.heavy).toEqual(defaults('keys').heavy);
    expect(got.pad).toEqual(defaults('pad'));
    expect(readBoards('junk').keys).toEqual(defaults('keys'));
  });
  it('draws the key that is bound now', () => {
    expect(keyFor('keys', 'attack', true)).toMatch(/Mouse0.* or .*KeyJ/);
    expect(keyFor('keys2', 'attack', true)).not.toContain('Mouse0');
    bind('keys', 'interact', 0, 'KeyP');
    expect(keyFor('keys', 'interact')).toContain('key|KeyP');
    clear('keys', 'interact', 0);
    expect(keyFor('keys', 'interact')).toContain('no key');
  });
  it('uses a deliberate pointer, never the position of a menu button or the other keyboard player', () => {
    const field = new EventTarget() as HTMLElement;
    startInput(field);
    const point = (name: string, movementX: number) => field.dispatchEvent(Object.assign(new Event(name), {
      clientX: 400, clientY: 200, movementX, movementY: 0, button: 0,
    }));
    const origin = { x: 200, y: 200 };
    setMenus(true);
    point('mousemove', 7);
    setMenus(false);
    point('mousemove', 0);
    expect(read('keys', origin).ax).toBe(0);
    point('mousemove', 1);
    expect(read('keys', origin).ax).toBeGreaterThan(0);
    expect(read('keys2', origin).ax).toBe(0);
    setMenus(true);
    setMenus(false);
    expect(read('keys', origin).ax).toBe(0);
    point('mousedown', 0);
    expect(read('keys', origin).ax).toBeGreaterThan(0);
    setMenus(true);
    setMenus(false);
  });
});

describe('controllers', () => {
  it('knows whose it is by maker or by name', () => {
    expect(brandOf('Xbox 360 Controller (XInput STANDARD GAMEPAD)')).toBe('xbox');
    expect(brandOf('DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)')).toBe('playstation');
    expect(brandOf('Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)')).toBe('nintendo');
    expect(brandOf('USB Gamepad (Vendor: 0079 Product: 0011)')).toBe('plain');
  });
  it('names the same button the way each maker prints it', () => {
    expect(['xbox', 'playstation', 'nintendo', 'plain'].map((b) => nameOf(b as 'xbox', 'b0'))).toEqual(['A', 'Cross', 'B', 'Button 1']);
  });
  it('does not let the press that closed a menu do anything else', () => {
    const with_ = (buttons: number[]) => vi.stubGlobal('navigator', { getGamepads: () => [pad({ buttons })] });
    with_([1]);
    setMenus(true);
    setMenus(false);
    expect(held('pad0', 'heal')).toBe(false);
    endInputTick();
    expect(held('pad0', 'heal')).toBe(false);
    with_([]);
    endInputTick();
    with_([1]);
    expect(held('pad0', 'heal')).toBe(true);
    vi.unstubAllGlobals();
  });
  it('asks to be taught a pad the browser cannot place, and remembers', () => {
    const id = 'Odd Pad';
    expect(normalise(pad({ id, mapping: '' })).known).toBe(false);
    // Its bottom button is number 2, its trigger is an axis resting at -1, and its stick is upside down.
    learn(id, { buttons: [{ b: 2 }, null, null, null, null, null, null, { a: 4, sign: 1, rest: -1 }], axes: [{ a: 0, sign: 1 }, { a: 1, sign: -1 }, null, null] });
    const p = normalise(pad({ id, mapping: '', buttons: [2], axes: [0.5, 1, 0, 0, 1] }));
    expect([p.known, p.down[0], p.down[2], p.down[7]]).toEqual([true, true, false, true]);
    expect(p.axes).toEqual([0.5, -1, 0, 0]);
    expect(normalise(pad({ id, mapping: '', axes: [0, 0, 0, 0, -1] })).down[7]).toBe(false);
    unlearn(id);
    expect(normalise(pad({ id, mapping: '' })).known).toBe(false);
  });
});

describe('locking on', () => {
  const me = { x: 0, y: 0, dx: 1, dy: 0 };
  const foe = (id: number, x: number, y: number, o = {}) => ({ id, kind: 'lint' as const, x, y, z: 0, hp: 10, state: 'stalk' as const, ...o });
  const lock = () => new LockOn();

  it('takes whoever you are looking at over somebody behind you', () => {
    const l = lock();
    l.toggle(me, [foe(1, -200, 0), foe(2, 260, 0)]);
    expect(l.id).toBe(2);
    l.toggle(me, [foe(1, -200, 0), foe(2, 260, 0)]);
    expect(l.id).toBe(null);
  });
  it('steps across the page, left or right, and round again', () => {
    const foes = [foe(1, -300, 0), foe(2, 200, 0), foe(3, 100, 300)];
    const row = [...foes].sort((a, b) => px(a.x, a.y) - px(b.x, b.y)).map((e) => e.id);
    const l = lock();
    l.id = row[0]!;
    const seen = row.map(() => (l.swap(me, foes, 1), l.id));
    expect(seen).toEqual([row[1], row[2], row[0]]);
    l.swap(me, foes, -1);
    expect(l.id).toBe(row[2]);
  });
  it('moves on to the next one when they fall, and lets go when nobody is left', () => {
    const l = lock();
    l.id = 1;
    expect(l.target(me, [foe(1, 100, 0, { hp: 0, state: 'dead' }), foe(2, 200, 0)])?.id).toBe(2);
    expect(l.target(me, [foe(2, 200, 0, { hp: 0, state: 'dead' })])).toBe(null);
    expect(l.id).toBe(null);
  });
  it('never gives away a boss that has not woken', () => {
    const l = lock();
    l.toggle(me, [foe(1, 200, 0, { kind: 'goose', state: 'sleep' })]);
    expect(l.id).toBe(null);
  });
  it('goes through everybody and then lets go, for one thumb', () => {
    const l = lock();
    const foes = [foe(1, 100, 0), foe(2, 200, 0)];
    const seen = [0, 1, 2].map(() => (l.cycle(me, foes), l.id));
    expect(seen.slice(0, 2).sort()).toEqual([1, 2]);
    expect(seen[2]).toBe(null);
  });
  it('points straight at them', () => {
    expect(towards({ x: 0, y: 0 }, { x: 0, y: 5 })).toEqual({ ax: 0, ay: 1 });
    expect(towards({ x: 3, y: 3 }, { x: 3, y: 3 })).toEqual({ ax: 0, ay: 0 });
  });
});

describe('the map', () => {
  const z = ZONES.drawer!;
  const [far, near] = [z.lamps.at(-1)!, z.lamps[0]!];
  it('shows only where you have walked, and remembers it', () => {
    const w = new Walked(null);
    w.see(z, near.x, near.y);
    expect(w.has(z, near.x, near.y)).toBe(true);
    expect(w.has(z, far.x, far.y)).toBe(false);
    const again = new Walked(w.save());
    expect(again.has(z, near.x, near.y)).toBe(true);
    expect(again.cells(z)).toEqual(w.cells(z));
  });
  it('starts afresh when what was saved is rubbish or a different shape', () => {
    expect(new Walked('{"drawer":"!!"}').has(z, near.x, near.y)).toBe(false);
    expect(new Walked('{"drawer":"AAAA"}').cells(z)).toEqual([]);
  });
});
