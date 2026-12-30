import { expect, test } from 'vitest';
import { cleanProfile } from '../src/net/protocol.ts';
import { HERO_IDS } from '../src/sim/items.ts';
import { LINES, SCENES, cardTicks, cuesBetween, lineStart, lineTicks, sceneAt, sceneRecovery, sceneTicks } from '../src/sim/story.ts';
import { ZONES } from '../src/sim/zone.ts';
import { addPlayer, createWorld, newCampaign } from '../src/sim/world.ts';
import { px, py } from '../src/client/iso.ts';
import { MOUTHS } from '../src/client/mouths.gen.ts';
import { FILMS } from '../src/client/programme.ts';
import { direct, exposure } from '../src/client/stage.ts';
import { articulation, delivery, neighbourPose, type CastMember, type Shot } from '../src/client/stage/plan.ts';

function cast(): CastMember[] {
  const w = createWorld(3, newCampaign());
  for (const hero of HERO_IDS) addPlayer(w, cleanProfile({ hero, name: hero }));
  return w.players.map(({ id, slot, hero, weapon, x, y }) => Object.freeze({ id, slot, hero, weapon, x, y }));
}
const players = cast();

function time(id: string, line: string): number {
  let t = 0;
  for (const card of SCENES[id]!.cards) {
    const i = card.lines.indexOf(line);
    if (i >= 0) return t + lineStart(card, i);
    t += cardTicks(card);
  }
  throw new Error(line);
}

function party(shot: Shot) {
  return shot.actors.filter(a => a.role.kind === 'player');
}

test.each(FILMS)('$title plays on an actual floor and can be sampled out of order', ({ id }) => {
  let start = 0;
  for (const card of SCENES[id]!.cards) {
    const duration = cardTicks(card);
    const cue = { id, t: start + Math.floor(duration / 2) };
    const middle = direct(cue, players, false);
    expect(middle.at.card).toBe(card);
    expect(ZONES[middle.zone]).toBeDefined();
    expect(middle.actors.some(a => ['player', 'boss', 'friend'].includes(a.role.kind))).toBe(true);
    for (const t of [start, cue.t, start + duration - 1]) {
      for (const calm of [false, true]) {
        const frame = direct({ id, t }, players, calm);
        expect(frame.camera.width).toBeGreaterThan(0);
        expect(frame.camera.height).toBeGreaterThan(0);
        expect(new Set(frame.actors.map(a => a.key)).size).toBe(frame.actors.length);
        expect(frame.actors.every(a => [a.x, a.y, a.lift ?? 0, a.size ?? 1, a.lean ?? 0].every(Number.isFinite))).toBe(true);
        const seated = party(frame);
        if (seated.length) expect(seated.map(a => a.role.kind === 'player' && a.role.player)).toEqual(players);
      }
    }
    expect(direct(cue, players, false)).toEqual(middle);
    start += duration;
  }
  expect(start).toBe(sceneTicks(id));
});

test('film exposes 24 poses a second without delaying a cut or the handover to play', () => {
  const poses = new Set(Array.from({ length: 60 }, (_, t) => exposure({ id: 'intro', t }).t));
  expect(poses.size).toBe(24);
  for (const { id } of FILMS) {
    let t = 0;
    for (const card of SCENES[id]!.cards) {
      expect(exposure({ id, t })).toEqual({ id, t });
      t += cardTicks(card);
      const last = exposure({ id, t: t - 1 }).t;
      expect(sceneAt(id, last).card).toBe(card);
      expect(last).toBeGreaterThanOrEqual(t - 3);
    }
  }
  for (const id of ['intro', 'audience']) {
    for (let t = sceneTicks(id) - 51; t < sceneTicks(id); t++) expect(exposure({ id, t }).t).toBe(t);
  }
});

test('the last title frame is the party at the real lamp, ready for the follow camera', () => {
  const shot = direct({ id: 'intro', t: sceneTicks('intro') - 1 }, players, false);
  expect(shot.follow).toBe(1);
  expect(shot.dress).toBe(true);
  expect(shot.origin).toBe(ZONES.drawer!.lamps[0]);
  expect(party(shot)).toHaveLength(players.length);
  for (const [i, actor] of party(shot).entries()) {
    const p = players[i]!;
    expect(actor.x).toBe(px(p.x - shot.origin.x, p.y - shot.origin.y));
    expect(actor.y).toBe(py(p.x - shot.origin.x, p.y - shot.origin.y));
    expect(actor.role).toMatchObject({ anim: 'idle', player: p });
    expect(actor.flip).toBe(actor.x < 0);
  }
});

test('one hero rolls clear of the Baron and counters while the other seats have their own marks', () => {
  const start = time('audience', 'warning');
  const acts = new Set<string>();
  for (let t = 0; t < lineTicks('warning'); t += 3) {
    const at = direct({ id: 'audience', t: start + t }, players, false);
    const line = party(at);
    expect(line).toHaveLength(4);
    for (const [i, a] of line.entries()) {
      if (i === 0 && a.role.kind === 'player') acts.add(a.role.anim);
      for (const b of line.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(104);
    }
  }
  expect(acts.has('dodge') && acts.has('attack1')).toBe(true);
  const arena = ZONES.drawer!.arenas.find(a => a.id === 'baron')!;
  const live = players.map((p, i) => ({ ...p, x: arena.x + i * 90, y: arena.y + 640 }));
  const end = direct({ id: 'audience', t: sceneTicks('audience') - 1 }, live, false);
  expect(end.origin).toBe(arena);
  expect(end.follow).toBe(1);
  expect(end.actors.find(a => a.key === 'baron')).toMatchObject({ x: 0, y: 0 });
  expect(party(end).map(a => a.x)).toEqual(live.map(p => px(p.x - arena.x, p.y - arena.y)));
});

test('a hero checks their shoes without drawing a weapon and throws up their hands', () => {
  const start = time('audience', 'velvet');
  const hero = (offset: number) => party(direct({ id: 'audience', t: start + offset }, players, false))[0]!.role;
  expect(hero(99)).toMatchObject({ anim: 'sheepish', frame: 0 });
  expect(hero(184)).toMatchObject({ anim: 'sheepish', frame: 9 });
});

test('the red thread scene respects a quick rescue and lets the whole party celebrate', () => {
  const cue = { id: 'red', t: time('red', 'red1') + 101 };
  const penny = (flags: string[]) => direct(cue, players, false, flags).actors.find(a => a.key === 'penny');
  expect(penny([])?.role).toMatchObject({ kind: 'friend', captive: 4 });
  expect(penny(['ally:penny'])).toBeUndefined();
  const cheering = new Set<number>();
  for (let t = 120; t < 215; t += 5) {
    const shot = direct({ id: 'red', t: time('red', 'red3') + t }, players, false);
    for (const { role } of party(shot)) if (role.kind === 'player' && role.anim === 'cheer') cheering.add(role.player.id);
  }
  expect(cheering.size).toBe(players.length);
});

test('every base recording has a full track of mouth shapes and falls silent at the end', () => {
  expect(Object.keys(MOUTHS).sort()).toEqual(Object.keys(LINES).sort());
  for (const [id, track] of Object.entries(MOUTHS)) {
    expect(track, id).toMatch(/^[0-3]*[123][0-3]*$/);
    expect(Math.abs(track.length * 4 - lineTicks(id)), id).toBeLessThanOrEqual(4);
    expect(articulation(id, track.length * 4)).toBe(0);
  }
  expect(articulation('add-on', 0)).toBe(0);
  expect(delivery('', 0)).toBeUndefined();
});

test('hand changes follow the phrase while the lips follow each syllable', () => {
  const poses = [0, 1, 2, 3].map(mouth => ({ gesture: 'wave', frame: 7, face: 1, mouth } as const));
  expect(poses.map(a => neighbourPose(a, true, false).hand)).toEqual([1, 1, 1, 1]);
  expect(poses.map(a => neighbourPose(a, true, true).mouth)).toEqual([0, 1, 2, 3]);
  expect(neighbourPose({ ...poses[2]!, gesture: 'chest' }, true, true)).toEqual({ hand: 0, mouth: 2, lean: 0, stretch: 1 });
  expect(neighbourPose(undefined, true, false)).toEqual({ hand: 1, mouth: 0, lean: 0, stretch: 1 });
});

test('the replay keeps the party clear of the lamp and sheathes weapons on the way out', () => {
  const t = time('advice', 'wake_home');
  for (const a of party(direct({ id: 'advice', t: t + 340 }, players, false))) {
    expect(a.role).toMatchObject({ anim: 'hurry' });
    expect(a.x).toBeGreaterThan(100);
  }
});

test('all seats remain inside the frame while a keeper tells their story', () => {
  for (const id of ['red', 'blue', 'gold', 'green', 'silver']) {
    const line = id + '2';
    for (let i = 0; i < lineTicks(line); i += 25) {
      const shot = direct({ id, t: time(id, line) + i }, players, false);
      for (const a of party(shot)) {
        expect(Math.abs(a.x - shot.camera.x) + 45, line).toBeLessThan(shot.camera.width * .5);
        expect(a.y - shot.camera.y, line).toBeLessThan(shot.camera.height * .425);
      }
    }
  }
});

test('Jack springs out of the same anchored box when he hears the whispered encore', () => {
  const jack = (t: number) => direct({ id: 'green', t }, players, false).actors.find(a => a.key === 'jack')!;
  const end = sceneTicks('green');
  let beat = time('green', 'green3');
  while (beat < end && !cuesBetween('green', beat - 1, beat).includes('boing')) beat++;
  expect(beat).toBeLessThan(end - 46);
  expect(sceneAt('green', beat).line).toBe('green3');
  const low = jack(beat - 42), high = jack(beat);
  expect(low.x).toBe(high.x);
  expect(low.y).toBe(high.y);
  expect(low.lift ?? 0).toBe(high.lift ?? 0);
  expect(low.role).toMatchObject({ acting: { gesture: 'listen' } });
  expect(high.role).toMatchObject({ acting: { gesture: 'wave' } });
  if (low.role.kind === 'boss' && high.role.kind === 'boss') {
    expect(high.role.acting.spring! - low.role.acting.spring!).toBeGreaterThan(100);
  }
});

test('the live actor and the dialogue portrait follow the same syllable, including rests', () => {
  for (const [id, line] of [['intro', 'intro3'], ['intro', 'oath'], ['advice', 'wake1'], ['audience', 'warning']] as const) {
    const start = time(id, line);
    const shapes = new Set<number>();
    for (let t = 0; t < lineTicks(line); t += 4) {
      const sample = direct({ id, t: start + t }, players, false);
      const acting = sample.actors.flatMap(a => (a.role.kind === 'boss' || a.role.kind === 'friend') && a.role.acting.speaking ? [a.role.acting] : []);
      expect(acting).toHaveLength(1);
      expect(acting[0]!.mouth).toBe(delivery(line, t / lineTicks(line))!.acting.mouth);
      shapes.add(acting[0]!.mouth);
    }
    expect(shapes).toEqual(new Set([0, 1, 2, 3]));
  }
});

test('a slow frame catches up within the current line and never crosses into a reply or live play', () => {
  const id = 'audience', t = time(id, 'halt') + 35;
  expect(sceneRecovery({ id, t }, 120)).toBe(120);
  expect(sceneRecovery({ id, t: 0 }, 400)).toBe(0);
  expect(sceneRecovery({ id, t: sceneTicks(id) - 3 }, 400)).toBe(0);
  expect(sceneAt(id, t + sceneRecovery({ id, t }, 1000)).line).toBe('halt');
});
