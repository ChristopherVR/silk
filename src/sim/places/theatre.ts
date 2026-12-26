import type { Act } from './acts/act.ts';
import { CELLAR, ROOF } from './acts/act.ts';
import { CastleAct } from './acts/castle.ts';
import { Foyer } from './acts/foyer.ts';
import { SeaAct } from './acts/sea.ts';
import { SkyAct } from './acts/sky.ts';
import { Place, type Part } from './place.ts';

/** In the order they are played. To add an act, write its class and put it here. */
const BILL: Act[] = [new Foyer(), new CastleAct(), new SeaAct(), new SkyAct()];
const placed = () => {
  let x = 0;
  return BILL.map((act) => {
    const at = act.at(x);
    x += act.wide;
    return at;
  });
};
const flat = <T>(all: T[][]): T[] => all.flat();

/** A toy theatre somebody left on the Doorstep. Inside, you are on the stage and seen from the front row. */
export class PennyTheatre extends Place {
  id = 'theatre';
  name = 'The Penny Theatre';
  theme: Part<'theme'> = 'theatre';
  says = 'Three acts. No refunds.';
  private readonly acts = placed();
  floor: Part<'floor'> = this.acts.map((a) => a.floor);
  stage = { top: ROOF, pit: CELLAR, ledges: flat(this.acts.map((a) => a.ledges)), sets: this.acts.map((a) => a.set) };
  override arenas: Part<'arenas'> = flat(this.acts.map((a) => a.arenas));
  override lamps = flat(this.acts.map((a) => a.lamps));
  override chests: Part<'chests'> = flat(this.acts.map((a) => a.chests));
  override exits: Part<'exits'> = flat(this.acts.map((a) => a.exits));
  curios: Part<'curios'> = flat(this.acts.map((a) => a.curios));

  override plan() {
    const { acts: _acts, ...rest } = super.plan() as ReturnType<Place['plan']> & { acts?: unknown };
    return rest;
  }
}
