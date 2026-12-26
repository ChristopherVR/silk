import { cleanCampaign, cleanProfile } from '../net/protocol.ts';
import type { Bag } from '../sim/data.ts';
import type { Campaign, HeroId, Player, Profile } from '../sim/types.ts';
import { PACKS } from '../sim/packs.ts';
import { newCampaign } from '../sim/world.ts';
import { store } from './store.ts';

/** One character per hero and couch seat, plus one story, kept in this browser. */
const heroKey = (seat: number, hero: HeroId) => `silk:${seat}:${hero}`;
const STORY = 'silk:story';

function read(key: string): unknown {
  try {
    return JSON.parse(store.get(key) ?? '{}');
  } catch {
    return {};
  }
}
export const loadHero = (seat: number, hero: HeroId, name: string): Profile =>
  cleanProfile({ ...(read(heroKey(seat, hero)) as object), hero, name });
export function saveHero(seat: number, p: Player, bag: Bag | null): void {
  const key = heroKey(seat, p.hero);
  const was = (read(key) as { bag?: Partial<Bag> }).bag;
  // Nothing in the game takes gear away, so anything missing came from a pack that is not here just
  // now. Keep it for when the pack comes back.
  const kept = bag && { ...bag, weapons: { ...was?.weapons, ...bag.weapons }, charms: [...new Set([...(Array.isArray(was?.charms) ? was.charms : []), ...bag.charms])] };
  store.set(key, JSON.stringify({ hero: p.hero, stats: p.stats, buttons: p.buttons, ...(kept ? { bag: kept } : was ? { bag: was } : {}) }));
}

/** Something for a hero's purse, from outside the game. */
export function slip(seat: number, hero: HeroId, buttons: number): void {
  const p = loadHero(seat, hero, '');
  store.set(heroKey(seat, hero), JSON.stringify({ ...(read(heroKey(seat, hero)) as object), hero, buttons: p.buttons + buttons }));
}

/** Which packs are switched on is this browser's choice, not part of the story, so it has its own key. */
const PACKS_ON = 'silk:packs';
export function packsOn(): string[] {
  const on = read(PACKS_ON);
  return Array.isArray(on) ? PACKS.map((p) => p.id).filter((id) => on.includes(id)) : [];
}
export function switchPack(id: string, on: boolean): void {
  store.set(PACKS_ON, JSON.stringify([...packsOn().filter((o) => o !== id), ...(on ? [id] : [])]));
}
const noPacks = (flags: string[]) => flags.filter((f) => !f.startsWith('pack:'));

export function loadStory(): Campaign {
  const c = cleanCampaign(read(STORY));
  return { ...c, flags: [...noPacks(c.flags), ...packsOn().map((id) => `pack:${id}`)] };
}
/** Seconds spent in this story. */
const TIME = 'silk:time';
export const playTime = (): number => Math.max(0, Number(store.get(TIME)) || 0);
export const addTime = (seconds: number) => store.set(TIME, String(Math.round(playTime() + seconds)));
export const saveStory = (c: Campaign) => store.set(STORY, JSON.stringify({ ...c, flags: noPacks(c.flags) }));
export function resetStory(difficulty: Campaign['difficulty']): void {
  saveStory({ ...newCampaign(), difficulty });
  store.drop(TIME);
}

/**
 * What a guest takes home. Same telling of the story: everything either of you has seen.
 * A later telling only counts if you were there for the end of yours.
 */
export function mergeStory(mine: Campaign, theirs: Campaign): Campaign {
  if (mine.loop === theirs.loop) return { ...mine, flags: [...new Set([...mine.flags, ...theirs.flags])] };
  if (theirs.loop === mine.loop + 1 && mine.flags.includes('ended')) return { ...mine, flags: [...theirs.flags], loop: theirs.loop, lamp: 'box' };
  return mine;
}
