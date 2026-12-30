import { snagFlag } from './snags.ts';
import { ZONES, type Zone } from './zone.ts';

/** One embroidered souvenir for each set of snags. The stitches reset on the
 * next telling, the patch stays in the book. The ninth needs all eight. */
export const PATCHES = [
  { id: 'drawer', name: 'First Stitch', note: 'The first spool to make it all the way out of the drawer.' },
  { id: 'laundry', name: 'High and Dry', note: 'A little peg for the one thing that never came out in the wash.' },
  { id: 'pantry', name: 'Tea for Four', note: 'Crumb put the kettle on. Somebody finished the biscuits.' },
  { id: 'attic', name: 'All Aboard', note: 'A return ticket, good for as many Christmases as you like.' },
  { id: 'machine', name: 'Clockwork', note: 'One small wheel out of a very large Machine.' },
  { id: 'floor', name: 'Night Light', note: 'Even under the boards, somebody kept a candle burning.' },
  { id: 'musicbox', name: 'Curtain Call', note: 'She took her bow on the very last note.' },
  { id: 'sill', name: 'Evergreen', note: 'One branch over the window kept green all winter.' },
];
export const SHEARS = { id: 'shears', name: 'Golden Shears', note: 'Eight patches, each sewn by a different friend. The Seamstress left the last space for you.' };
export const patchOf = (zone: string) => PATCHES.find(p => p.id === zone);
export const patchFlag = (zone: string) => 'patch:' + zone;
export const sewn = (z: Zone, flags: string[]) =>
  !!z.snags?.length && z.snags.every(s => flags.includes(snagFlag(s)));
export const fullBook = (flags: string[]) => PATCHES.every(p => flags.includes(patchFlag(p.id)));

/** The last two snags might come from two different hosts. Combine progress
 * before crossing a loop boundary, while the individual flags still exist. */
export function withPatches(flags: string[]): string[] {
  const next = new Set(flags);
  for (const { id } of PATCHES) if (!next.has(patchFlag(id)) && sewn(ZONES[id]!, flags)) next.add(patchFlag(id));
  return [...next];
}
