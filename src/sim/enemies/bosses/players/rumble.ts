import type { Loot } from '../../../zone.ts';
import { fan, spiral } from '../moves.ts';
import { StageBoss, draught, drops, flats, rain, skim, strays, swoop, trapdoor } from './stagecraft.ts';

/** The sheet of tin they used to shake for thunder. He would like it known that he did all the work. */
export class SirRumbold extends StageBoss {
  id = 'rumble' as const;
  name = 'Sir Rumbold Sheet';
  title = 'Noises Off';
  hp = 2500; poise = 140; radius = 98; speed = 210; power = 1.05; keep = 240; buttons = 640;
  override hover = 210;
  override phases = [0.66, 0.33];
  override enter = ['ovation', 'finale'];
  prize: Loot = { charm: 'thundersheet', wax: 4 };
  moves = {
    dive: swoop(22, { weight: 4 }),
    bolts: drops(3, 44, 24, { weight: 4, waves: 2, delay: 48 }),
    hail: rain('ice', 13, { waves: 4, gap: 36 }),
    crackle: fan('spark', 5, 0.24, 400, { damage: 14, volleys: 2, min: 0, max: 3000, weight: 4 }),
    roll: skim('spark', 15, { both: true, count: 3, gap: 40, speed: 470 }),
    bluster: draught(165, 'drop', 14, 190),
    ovation: flats('ice', 15, { waves: 3, phase: 2 }),
    clouds: strays('dust', 5, 14, { phase: 2 }),
    earth: trapdoor(23, { phase: 2, chain: { to: 'dive', phase: 3, odds: 0.7 } }),
    finale: spiral('spark', 5, 150, 290, { damage: 14, phase: 3, max: 3000 }),
  };
}
