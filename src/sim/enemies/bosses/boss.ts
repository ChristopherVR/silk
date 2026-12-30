import type { BossKind, Enemy, Player, World } from '../../types.ts';
import type { Arena, Loot } from '../../zone.ts';
import type { Move } from './moves.ts';

/** What the game needs to know about a boss. The classes below fill it in; a pack's bosses come as plain data. */
export interface BossDef {
  name: string;
  title: string;
  hp: number;
  poise: number;
  radius: number;
  speed: number;
  /** Damage multiplier for where this boss sits in the story. */
  power: number;
  /** Distance it likes to stalk to. */
  keep: number;
  buttons: number;
  wake: number;
  /** Health fractions at which the next phase begins. */
  phases: number[];
  /** Move that opens phase 2, 3... */
  enter: string[];
  /** One short fight: no scene, no last words, and the mini-boss song. */
  mini?: true;
  /** Behind a puzzle. The scrapbook only hints at it. */
  secret?: true;
  /** Not so much as hinted at until somebody has beaten it. */
  egg?: true;
  /** What everyone gets the first time, on top of buttons. */
  prize?: Loot;
  /** Beating it sets this flag, and is worth this line if nothing had set it before. */
  opens?: { flag: string; line?: string };
  /** A keeper of the story: what beating it gives everyone, and the scene that follows. */
  spoils?: (flags: readonly string[]) => { flag: string; scene: string };
  /** Packs: borrow another boss's body, turned this far round the colour wheel, and a song. */
  looks?: BossKind;
  hue?: number;
  song?: string;
  /** Packs: a picture for a body. `whole`: it comes with its own arms and legs. */
  art?: string;
  whole?: true;
  /** The body picture is a sheet of six acting poses in two rows. */
  expressions?: true;
  moves: Record<string, Move>;
  /** How it gets about between attacks, if not by walking up to people. */
  roam?(w: World, e: Enemy, goal: Player, arena: Arena): void;
  /** Knocked silly: every tick of it. */
  sag?(e: Enemy, arena: Arena): void;
  /** Keep it where it belongs, if that is not a ring. */
  keepIn?(e: Enemy, arena: Arena): void;
}
export type BossTable = Record<BossKind, BossDef>;

/**
 * Every boss is a class in a file of its own, built on one of these. The file says who it is, how
 * tough it is and what it does; the pose, tell, sound and bot tests all follow from the moves.
 * How a fight is run is in fight.ts, and is the same for everybody.
 */
export abstract class Boss implements BossDef {
  abstract id: BossKind;
  abstract name: string;
  abstract title: string;
  abstract hp: number;
  abstract poise: number;
  abstract radius: number;
  abstract speed: number;
  abstract power: number;
  abstract keep: number;
  abstract buttons: number;
  abstract wake: number;
  abstract moves: Record<string, Move>;
  phases: number[] = [];
  enter: string[] = [];
}

/** The boss of a whole place, with a scene, last words and a song. */
export abstract class Keeper extends Boss {}

/** One short fight, somewhere out of the way. */
export abstract class MiniBoss extends Boss {
  mini = true as const;
  wake = 80;
}

/** Behind a puzzle. */
export abstract class SecretBoss extends MiniBoss {
  secret = true as const;
}

/** A boss nobody has to fight, a long way from anywhere. Smaller rings and shorter fights than a keeper, and each has one idea of its own. */
export abstract class Stray extends MiniBoss {}

/** Not so much as hinted at until somebody has beaten it. */
export abstract class Egg extends Stray {
  egg = true as const;
}
