import type { StrayKind } from './types.ts';

/**
 * Strays: things that wandered off when the Seamstress left, and bosses nobody has to fight.
 * None of them holds a thread, a friend or a door. `where` is all the game says until one is beaten;
 * those without a `where` are Easter eggs, and are not mentioned until somebody has found them.
 */
export const STRAY_AT: Record<StrayKind, { zone: string; where?: string }> = {
  cuckoo: { zone: 'quilt', where: 'Something chimes north-east of the Middle Patch.' },
  eight: { zone: 'quilt', where: 'Something is rolling about below Baize Hill.' },
  brolly: { zone: 'quilt', where: 'It never stops raining past the Doorstep.' },
  oddsock: { zone: 'quilt', where: 'Somebody is crying south of Washday Green.' },
  wobble: { zone: 'quilt', where: 'The ground shakes, gently, beyond Crumb Corner.' },
  underbed: { zone: 'quilt', where: 'The dark is looking back, behind the Moonlit Patch.' },
  fortune: { zone: 'quilt', where: 'Your future is waiting, west of Keepsake Cove.' },
  goose: { zone: 'quilt', where: 'Honking. Out past Thimble Rock.' },
  tape: { zone: 'drawer', where: 'Behind a cracked wall in the Haberdashery Drawer.' },
  soak: { zone: 'laundry', where: 'Behind a cracked wall on the Washing Line.' },
  cheese: { zone: 'pantry', where: 'Behind a cracked wall in the Pantry. You can smell it.' },
  dapple: { zone: 'attic', where: 'Behind a cracked wall in the Attic.' },
  bunny: { zone: 'jar' },
  enough: { zone: 'box' },
};
export const STRAY_KINDS = Object.keys(STRAY_AT) as StrayKind[];
/** How many blows the practice dummy will put up with in one visit: a warning, then the last straw. */
export const PATIENCE = [20, 50] as const;
