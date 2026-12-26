import type { Place } from './place.ts';
import { Attic } from './attic.ts';
import { SewingBox } from './box.ts';
import { HaberdasheryDrawer } from './drawer.ts';
import { UnderTheFloorboards } from './floor.ts';
import { ButtonJar } from './jar.ts';
import { WashingLine } from './laundry.ts';
import { Machine } from './machine.ts';
import { MusicBox } from './musicbox.ts';
import { Pantry } from './pantry.ts';
import { Patchwork } from './quilt.ts';
import { Windowsill } from './sill.ts';
import { PennyTheatre } from './theatre.ts';

/** The house. To add a place, write its class and put it here. */
export const PLACES: Place[] = [
  new SewingBox(), new Patchwork(), new HaberdasheryDrawer(), new WashingLine(), new Pantry(), new Attic(),
  new Machine(), new ButtonJar(), new UnderTheFloorboards(), new MusicBox(), new Windowsill(), new PennyTheatre(),
];
