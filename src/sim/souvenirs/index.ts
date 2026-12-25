import { SnowGlobe } from './globe.ts';
import { Glasshouse } from './jungle.ts';
import { PaperMoon } from './moon.ts';
import { FishTank } from './reef.ts';
import type { Place, Souvenir } from './souvenir.ts';
import { SpiceDesert } from './spice.ts';

/** What is in the trunk. Everyone else gets it from voyage.ts. To add a place, write its class and put it here. */
export const PLACES: Record<Place, Souvenir> = { globe: new SnowGlobe(), spice: new SpiceDesert(), reef: new FishTank(), jungle: new Glasshouse(), moon: new PaperMoon() };
