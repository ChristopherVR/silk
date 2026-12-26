import { Look, mood, type Mood, type Skin } from './look.ts';
import { SKINS } from './materials.ts';

/** Seen from the front, so it is the sets that say what each part looks like: see art/sets. */
export class TheatreLook extends Look {
  readonly void = '#17101a';
  readonly trim = '#d9b252';
  readonly skin: Skin = SKINS.felt ?? Object.values(SKINS)[0]!;
  readonly mood: Mood = mood(0xf0e2e8, 0xffd890, 0xffe9b8, 3, 6, 8);
}
