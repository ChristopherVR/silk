import { BOSSES } from './enemies/bosses/index.ts';
import { puzzleFlag, type Puzzle } from './puzzles.ts';
import { CURIOS, RIDDLES } from './story.ts';
import type { BossKind } from './types.ts';
import { ZONES, stands, type Zone } from './zone.ts';

/** One thing the scrapbook has a space for, whether or not you have found it yet. */
export interface Entry {
  id: string;
  found: boolean;
  name: string;
  /** What is written under it. */
  says: string;
  boss?: BossKind;
  /** Drawing in art/props.ts, for things that are not bosses. */
  look?: string;
}
export type Page = 'Keepers' | 'Secrets' | 'Curios';
export const PAGES: Page[] = ['Keepers', 'Secrets', 'Curios'];

const beaten = (id: string, flags: string[]) => flags.includes(`book:${id}`) || flags.includes(`boss:${id}`);
/** Who a puzzle is hiding, if anybody. */
const behind = (z: Zone, p: Puzzle) => z.arenas.find((a) => a.needs === puzzleFlag(p))?.id;

function entriesIn(z: Zone, page: Page, flags: string[]): Entry[] {
  const been = z.id === 'box' || z.lamps.some((l) => flags.includes(`lamp:${l.id}`));
  const where = been ? z.name : 'Somewhere you have not been yet';
  if (page === 'Keepers') {
    return z.arenas.filter((a) => !BOSSES[a.id].mini).map(({ id }) => {
      const found = beaten(id, flags);
      return { id, boss: id, found, name: found ? BOSSES[id].name : '?', says: found ? `${BOSSES[id].title}. ${z.name}.` : `${where}.` };
    });
  }
  if (page === 'Secrets') {
    // Those with a wall in front of them and nothing to work out: only that they are there somewhere.
    const walled = z.arenas.filter((a) => BOSSES[a.id].mini && !a.needs?.startsWith('puzzle:') && (!BOSSES[a.id].egg || beaten(a.id, flags))).map(({ id }) => {
      const found = beaten(id, flags);
      return { id, boss: id, found, name: found ? BOSSES[id].name : '?', says: found ? `${BOSSES[id].title}. ${z.name}.` : been ? `${z.name}. ${RIDDLES[id] ?? 'Somewhere off the path.'}` : `${where}.` };
    });
    return [...walled, ...(z.puzzles ?? []).map((p) => {
      const boss = behind(z, p);
      const found = boss ? beaten(boss, flags) : flags.includes(puzzleFlag(p));
      const open = flags.includes(puzzleFlag(p));
      return {
        id: p.id, found, ...(boss ? { boss } : { look: p.look }), name: found ? (boss ? BOSSES[boss].name : z.name) : '?',
        says: found ? `${boss ? `${BOSSES[boss].title}. ` : ''}${z.name}.` : open ? `${z.name}. The way in is open. ${boss ? 'Somebody is waiting.' : 'Go and look.'}` : been ? `${z.name}. ${RIDDLES[p.id] ?? ''}` : `${where}.`,
      };
    })];
  }
  return (z.curios ?? []).map((c) => {
    const found = flags.includes(`curio:${c.id}`);
    return { id: c.id, look: c.look ?? c.id, found, name: found ? CURIOS[c.id]!.name : '?', says: found ? CURIOS[c.id]!.text : `${where}.` };
  });
}

/** Everything there is to find, in the parts of the house this party has. */
export const scrapbook = (page: Page, flags: string[]): Entry[] =>
  Object.values(ZONES).filter((z) => stands(z, flags)).flatMap((z) => entriesIn(z, page, flags));
