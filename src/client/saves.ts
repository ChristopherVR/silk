import { cleanCampaign, cleanProfile } from '../net/protocol.ts';
import { STATS, type Bag, type WeaponId } from '../sim/data.ts';
import type { Campaign, HeroId, Player, Profile } from '../sim/types.ts';
import { PACKS } from '../sim/packs.ts';
import { withPatches } from '../sim/patches.ts';
import { LASTING, newCampaign } from '../sim/world.ts';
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
  // Nor does it take back a level or an edge. A host who says otherwise is not to be believed.
  const old = loadHero(seat, p.hero, '');
  const stats = Object.fromEntries(STATS.map((s) => [s, Math.max(p.stats[s], old.stats[s])]));
  if (kept) for (const [id, n] of Object.entries(old.bag.weapons)) kept.weapons[id as WeaponId] = Math.max(kept.weapons[id as WeaponId] ?? 0, n);
  store.set(key, JSON.stringify({ hero: p.hero, stats, buttons: p.buttons, ...(kept ? { bag: kept } : was ? { bag: was } : {}) }));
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
  const raw = read(STORY);
  const c = cleanCampaign(raw);
  // Older copies called both the Attic gallery and Act Three 'gallery'.
  // When both rooms were possible, keep the old landing and offer both
  // travel destinations. A later loop can already have both lamps lit.
  const legacy = !raw || typeof raw !== 'object' || !('format' in raw);
  if (legacy && (c.lamp === 'gallery' || c.flags.includes('lamp:gallery')) &&
      (c.flags.includes('boss:undertow') || c.flags.includes('book:undertow'))) {
    const attic = c.loop > 0 || (c.flags.includes('boss:mangle') && c.flags.includes('boss:kettle'));
    if (!attic) {
      if (c.lamp === 'gallery') c.lamp = 'skybox';
      c.flags = c.flags.filter(f => f !== 'lamp:gallery');
    }
    if (!c.flags.includes('lamp:skybox')) c.flags.push('lamp:skybox');
  }
  return { ...c, flags: [...noPacks(c.flags), ...packsOn().map((id) => `pack:${id}`)] };
}
/** Seconds spent in this story. */
const TIME = 'silk:time';
export const playTime = (): number => Math.max(0, Number(store.get(TIME)) || 0);
export const addTime = (seconds: number) => store.set(TIME, String(Math.round(playTime() + seconds)));
export const saveStory = (c: Campaign) => store.set(STORY, JSON.stringify({ ...c, format: 2, flags: noPacks(c.flags) }));
export function resetStory(difficulty: Campaign['difficulty']): void {
  saveStory({ ...newCampaign(), difficulty });
  store.drop(TIME);
}

/**
 * What a guest takes home. Same telling of the story: everything either of you has seen.
 * A later telling only counts if you were there for the end of yours.
 */
export function mergeStory(mine: Campaign, theirs: Campaign): Campaign {
  if (mine.loop === theirs.loop) return { ...mine, flags: withPatches([...mine.flags, ...theirs.flags]) };
  if (theirs.loop === mine.loop + 1 && mine.flags.includes('ended')) {
    const kept = withPatches(mine.flags).filter(f => LASTING.test(f));
    return { ...mine, flags: withPatches([...kept, ...theirs.flags]), loop: theirs.loop, lamp: 'box' };
  }
  return mine;
}

/**
 * A guest's own story, while they are out visiting. Hosts are strangers, so the most any one visit
 * can do is finish the telling you are in. However many endings they claim, you come home from one.
 */
export class Visit {
  private story: Campaign;
  private readonly loop: number;
  constructor(mine: Campaign) {
    this.story = mine;
    this.loop = mine.loop;
  }
  hear(theirs: Campaign): Campaign {
    if (theirs.loop <= this.loop + 1) this.story = mergeStory(this.story, theirs);
    return this.story;
  }
}
