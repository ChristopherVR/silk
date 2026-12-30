import { ALLIES } from './allies.ts';
import { BOSSES } from './enemies/bosses/index.ts';
import { PACKS } from './packs.ts';
import { patchOf } from './patches.ts';
import { puzzleFlag } from './puzzles.ts';
import { CURIOS, SCENES } from './story.ts';
import { ZONES } from './zone.ts';

const zones = () => Object.values(ZONES);
const isOne = (table: object) => (id: string) => Object.hasOwn(table, id);

/** Which `<kind>:<id>` flags there can be. Looked up each time, because packs add to all of it. */
const KINDS: Record<string, (id: string) => boolean> = {
  boss: isOne(BOSSES), book: isOne(BOSSES), ally: isOne(ALLIES), curio: isOne(CURIOS),
  seen: (id) => id === 'quilt' || id === 'specs' || Object.hasOwn(SCENES, id),
  lamp: (id) => zones().some((z) => z.lamps.some((l) => l.id === id)),
  chest: (id) => zones().some((z) => z.chests.some((c) => c.id === id)),
  puzzle: (id) => zones().some((z) => z.puzzles?.some((p) => puzzleFlag(p) === `puzzle:${id}`)),
  snag: (id) => zones().some((z) => z.snags?.some((q) => q.id === id)),
  patch: (id) => !!patchOf(id),
  pack: (id) => PACKS.some((p) => p.id === id),
  egg: (id) => id === 'dummy' || id === 'warned',
  trunk: (id) => id === 'done',
  thread: (id) => ['red', 'blue', 'gold', 'green', 'silver'].includes(id),
};
const PLAIN = ['out', 'home', 'outside', 'ended', 'truth'];

/**
 * Could the game itself have set this flag? A guest keeps what they saw in somebody else's story,
 * and a story has room for only so many flags, so made-up ones must not get in.
 */
export function isFlag(flag: string): boolean {
  const [kind = '', id, extra] = flag.split(':');
  if (id === undefined) return PLAIN.includes(flag);
  if (extra !== undefined) return false;
  return (Object.hasOwn(KINDS, kind) && KINDS[kind]!(id)) || zones().some((z) => z.switches.some((s) => s.sets === flag));
}
