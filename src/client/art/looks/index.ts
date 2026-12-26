import type { Theme, Zone } from '../../../sim/zone.ts';
import { AtticLook } from './attic.ts';
import { BoxLook } from './box.ts';
import { DrawerLook } from './drawer.ts';
import { FloorLook } from './floor.ts';
import { GlobeLook } from './globe.ts';
import { JarLook } from './jar.ts';
import { JungleLook } from './jungle.ts';
import { LaundryLook } from './laundry.ts';
import { MachineLook } from './machine.ts';
import { MoonLook } from './moon.ts';
import { MusicboxLook } from './musicbox.ts';
import { PantryLook } from './pantry.ts';
import { QuiltLook } from './quilt.ts';
import { ReefLook } from './reef.ts';
import { SillLook } from './sill.ts';
import { SpiceLook } from './spice.ts';
import { TheatreLook } from './theatre.ts';
import type { Look } from './look.ts';

/** Every look there is. A place, or a pack, picks one by name. */
export const LOOKS: Record<Theme, Look> = {
  box: new BoxLook(),
  drawer: new DrawerLook(),
  laundry: new LaundryLook(),
  pantry: new PantryLook(),
  attic: new AtticLook(),
  machine: new MachineLook(),
  jar: new JarLook(),
  floor: new FloorLook(),
  musicbox: new MusicboxLook(),
  sill: new SillLook(),
  quilt: new QuiltLook(),
  globe: new GlobeLook(),
  spice: new SpiceLook(),
  reef: new ReefLook(),
  jungle: new JungleLook(),
  moon: new MoonLook(),
  theatre: new TheatreLook(),
};
export const lookOf = (z: Zone): Look => LOOKS[z.theme];
