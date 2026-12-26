import { beforeEach, expect, test, vi } from 'vitest';
import { Visit, loadHero, loadStory, mergeStory, resetStory, saveHero, saveStory } from '../src/client/saves.ts';
import { newBag } from '../src/sim/data.ts';
import { LINES, SCENES, TALK, cardTicks, sceneAt, sceneTicks } from '../src/sim/story.ts';
import { newCampaign } from '../src/sim/world.ts';
import { party } from './helpers.ts';

beforeEach(() => {
  const store = new Map<string, string>();
  vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) });
});

test('a new hero starts with their own weapon, and a saved one comes back whole', () => {
  expect(loadHero(1, 'thimble', 'Ann').bag.weapon).toBe('mallet');
  const { ps } = party(['zip']);
  Object.assign(ps[0]!, { buttons: 321, stats: { vigor: 3, grit: 1, edge: 2 } });
  saveHero(0, ps[0]!, { ...newBag('zip'), wax: 4 });
  const back = loadHero(0, 'zip', 'Zed');
  expect(back).toMatchObject({ name: 'Zed', hero: 'zip', buttons: 321, stats: { vigor: 3, grit: 1, edge: 2 }, bag: { wax: 4 } });
  expect(loadHero(1, 'zip', 'Other').buttons).toBe(0);
});

test('a damaged save is a fresh start, not a crash', () => {
  localStorage.setItem('silk:story', '{nope');
  expect(loadStory()).toEqual(newCampaign());
});

test('starting over keeps nothing but the difficulty', () => {
  saveStory({ ...newCampaign(), flags: ['boss:baron'], loop: 2 });
  resetStory('tight');
  expect(loadStory()).toEqual({ ...newCampaign(), difficulty: 'tight' });
});

test('guests take home what they saw, and no more', () => {
  const mine = { ...newCampaign(), flags: ['seen:intro', 'boss:baron'], lamp: 'drawer' };
  const theirs = { ...newCampaign(), flags: ['seen:intro', 'boss:mangle'], difficulty: 'knotted' as const };
  expect(mergeStory(mine, theirs)).toEqual({ ...mine, flags: ['seen:intro', 'boss:baron', 'boss:mangle'] });
  // Visiting someone further along does not skip your own story...
  expect(mergeStory(mine, { ...theirs, loop: 1 })).toEqual(mine);
  // ...unless you finished this telling together.
  expect(mergeStory({ ...mine, flags: ['ended'] }, { ...theirs, loop: 1 })).toMatchObject({ loop: 1, flags: ['ended', ...theirs.flags] });
  // However many endings a host claims, one visit is worth one.
  const out = new Visit({ ...mine, flags: [...mine.flags, 'curio:desk'] });
  for (let loop = 0; loop < 50; loop++) out.hear({ ...theirs, loop, flags: ['ended'] });
  expect(out.hear({ ...theirs, loop: 50, flags: [] })).toMatchObject({ loop: 1, flags: expect.arrayContaining(['seen:intro', 'curio:desk']) });
});

test('every line that is asked for exists, and scenes speak each of theirs once', () => {
  for (const t of TALK) for (const l of t.lines) expect(LINES[l], l).toBeTruthy();
  for (const [id, s] of Object.entries(SCENES)) {
    const said: string[] = [];
    for (let t = 0; t < sceneTicks(id); t++) {
      const { line, t: into, ticks } = sceneAt(id, t);
      expect(into).toBeLessThan(ticks);
      if (line && line !== said.at(-1)) said.push(line);
    }
    expect(said).toEqual(s.cards.flatMap((c) => c.lines));
    for (const c of s.cards) expect(cardTicks(c)).toBeGreaterThan(100);
  }
});
