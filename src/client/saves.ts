import { cleanCampaign, cleanProfile } from '../net/protocol.ts';
import type { Bag } from '../sim/data.ts';
import type { Campaign, HeroId, Player, Profile } from '../sim/types.ts';
import { newCampaign } from '../sim/world.ts';
import { recall, remember } from './store.ts';

/** One character per hero and couch seat, plus one story, kept in this browser. */
const heroKey = (seat: number, hero: HeroId) => `silk:${seat}:${hero}`;
const STORY = 'silk:story';

function read(key: string): unknown {
  try {
    return JSON.parse(recall(key) ?? '{}');
  } catch {
    return {};
  }
}
export const loadHero = (seat: number, hero: HeroId, name: string): Profile =>
  cleanProfile({ ...(read(heroKey(seat, hero)) as object), hero, name });
export const saveHero = (seat: number, p: Player, bag: Bag | null) =>
  remember(heroKey(seat, p.hero), JSON.stringify({ hero: p.hero, stats: p.stats, buttons: p.buttons, ...(bag ? { bag } : {}) }));

export const loadStory = (): Campaign => cleanCampaign(read(STORY));
export const saveStory = (c: Campaign) => remember(STORY, JSON.stringify(c));
export const resetStory = (difficulty: Campaign['difficulty']) => saveStory({ ...newCampaign(), difficulty });

/**
 * What a guest takes home. Same telling of the story: everything either of you has seen.
 * A later telling only counts if you were there for the end of yours.
 */
export function mergeStory(mine: Campaign, theirs: Campaign): Campaign {
  if (mine.loop === theirs.loop) return { ...mine, flags: [...new Set([...mine.flags, ...theirs.flags])] };
  if (theirs.loop === mine.loop + 1 && mine.flags.includes('ended')) return { ...mine, flags: [...theirs.flags], loop: theirs.loop, lamp: 'box' };
  return mine;
}
