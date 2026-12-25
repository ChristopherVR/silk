import type { Loot } from '../../../zone.ts';
import { MiniBoss } from '../boss.ts';
import { charge, fan, leap, summon, sweep } from '../moves.ts';

/** In the drawer, behind a wall with a thread loose. */
export class BigLint extends MiniBoss {
  id = 'biglint' as const;
  name = 'Big Lint';
  title = 'What the Drawer Forgot';
  hp = 640; poise = 75; radius = 62; speed = 165; power = 1; keep = 120; buttons = 120;
  prize: Loot = { charm: 'beeswax' };
  /** Nobody has to find him to get out of the drawer: the Baron's word will do. */
  opens = { flag: 'out', line: 'wake3' };
  moves = {
    pounce: leap(140, 24, { ring: 13 }),
    tumble: charge(600, 20),
    shed: fan('dust', 6, 0.3, 230, { r: 16, damage: 12 }),
    litter: summon('lint', 2),
    cuff: sweep(180, 1.2, 16, { windup: 40 }),
  };
}
