import type { Bag, CharmId, ItemId, Mods, WeaponId } from './items.ts';

export const TICK_RATE = 60;
export const DT = 1 / TICK_RATE;
export const MAX_PLAYERS = 4;

/** Button bits in PlayerInput.buttons. */
export const Btn = {
  Attack: 1,
  Heavy: 2,
  Dodge: 4,
  Parry: 8,
  Heal: 16,
  Interact: 32,
  Thread: 64,
  Special: 128,
  Item: 256,
} as const;
export const ALL_BUTTONS = 511;

/** One tick of intent from one player. */
export interface PlayerInput {
  seq: number;
  mx: number;
  my: number;
  /** Aim direction. (0,0) means "face where I walk". */
  ax: number;
  ay: number;
  buttons: number;
}

export type HeroId = 'bobbin' | 'thimble' | 'zip' | 'patch';
export type Stat = 'vigor' | 'grit' | 'edge';
export type Stats = Record<Stat, number>;
export type Difficulty = 'loose' | 'snug' | 'tight' | 'knotted';

/** What a player carries between sessions. Sent by the client, so always sanitised. */
export interface Profile {
  name: string;
  hero: HeroId;
  stats: Stats;
  buttons: number;
  bag: Bag;
}

/** Story progress. The room's creator brings theirs; everyone keeps what they witness. */
export interface Campaign {
  flags: string[];
  loop: number;
  difficulty: Difficulty;
  lamp: string;
}

export type PlayerState =
  | 'free' | 'attack' | 'heavy' | 'dodge' | 'parry' | 'heal' | 'special' | 'item' | 'thread' | 'hurt' | 'pinned' | 'fly' | 'zip' | 'fall' | 'down' | 'dead';

export interface Hit {
  damage: number;
  /** Where the blow came from, for knockback. */
  x: number;
  y: number;
  knock: number;
  parryable: boolean;
  /** Attacking enemy, if it was a melee blow. */
  enemy: number;
  /** On landing, stitches the victim to the floor. */
  pin?: boolean;
}

export interface Player {
  id: number;
  slot: number;
  name: string;
  hero: HeroId;
  stats: Stats;
  /** Currency. Dropped when the party is wiped. */
  buttons: number;
  weapon: WeaponId;
  item: ItemId | '';
  itemCount: number;
  /** Totals from hero, stats, weapon and charms. Worked out by the server when gear changes. */
  mods: Mods;
  charms: CharmId[];
  x: number;
  y: number;
  dx: number;
  dy: number;
  /** Knockback velocity. */
  kx: number;
  ky: number;
  /** Where a spring or a ribbon is about to put them down. */
  tx: number;
  ty: number;
  /** How fast they are really going, on ice. */
  sx: number;
  sy: number;
  /** The last good solid floor they stood on. */
  safeX: number;
  safeY: number;
  state: PlayerState;
  /** Ticks spent in the current state. */
  t: number;
  combo: number;
  /** Increments per swing so one swing hits each enemy once. */
  swing: number;
  hp: number;
  stamina: number;
  staminaDelay: number;
  flasks: number;
  meter: number;
  iframes: number;
  /** Ticks left on consumables. */
  starch: number;
  sugar: number;
  /** Progress toward tearing free while pinned. */
  struggle: number;
  /** Walking right now (drives the run cycle). */
  moving: boolean;
  /** Buffered action and how long it stays valid. */
  queued: number;
  queuedT: number;
  prevButtons: number;
  lastSeq: number;
  inArena: boolean;
  bleed: number;
  revive: number;
  /** Latency allowance: ticks in which a dodge still cancels a blow that already landed. */
  grace: number;
  pending: (Hit & { t: number }) | null;
}

// These list what ships with the game. Packs add more ids at run time (packs.ts), so anything looked
// up by a kind has to come from the tables they add to.
export type MobKind = 'lint' | 'moth' | 'peg' | 'soldier' | 'sock' | 'popper' | 'cog' | 'mouse' | 'bee'
  | 'duck' | 'ant' | 'car' | 'snip' | 'spark' | 'spider' | 'dancer' | 'snowman' | 'robin' | 'flake';
export type BossKind =
  | 'baron' | 'mangle' | 'kettle' | 'jack' | 'stitcher' | 'mothking' | 'prima' | 'vane'
  | 'biglint' | 'snapper' | 'marshal' | 'crackjaw'
  | 'measure' | 'oddsock' | 'crust' | 'roly' | 'unpicker' | 'metronome' | 'cactus';
export type EnemyKind = MobKind | BossKind;
export type EnemyState =
  | 'sleep' | 'roam' | 'wake' | 'stalk' | 'windup' | 'active' | 'recover' | 'stagger' | 'roar' | 'dead';

export interface Enemy {
  id: number;
  kind: EnemyKind;
  x: number;
  y: number;
  z: number;
  dx: number;
  dy: number;
  hp: number;
  maxHp: number;
  poise: number;
  maxPoise: number;
  poiseDelay: number;
  state: EnemyState;
  t: number;
  /** How long this stagger lasts. */
  stun: number;
  move: string;
  phase: number;
  target: number;
  /** Ticks left being held by a taut thread. */
  bound: number;
  radius: number;
  homeX: number;
  homeY: number;
  /** Move scratch space: landing spot, charge direction. */
  tx: number;
  ty: number;
  pause: number;
  /** Damage multiplier from difficulty and loop. */
  power: number;
  /** Server only: never sent. */
  mem: {
    swings: Record<number, number>;
    struck: number[];
    cooldowns: Record<string, number>;
    threat: Record<number, number>;
    /** Hits taken from bleeding weapons since the last burst. */
    cuts: number;
    /** Player held by a grab. */
    held: number;
    last: string;
    /** Summoned: worth nothing, gone when the fight ends. */
    minion: boolean;
    /** Where it goes on its rounds, and whether it is on the way out. */
    walk?: { x: number; y: number; out: boolean };
  };
}

export type ShotKind = 'pin' | 'needle' | 'button' | 'bubble' | 'lid' | 'ball' | 'card' | 'shot' | 'dust' | 'spark' | 'bomb' | 'note' | 'feather' | 'snow';

export interface Projectile {
  id: number;
  kind: ShotKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  damage: number;
  /** Pink: can be parried. */
  pink: boolean;
  /** 0 = enemy, otherwise the player who threw it. */
  owner: number;
  life: number;
  /** Bounces left off the arena rim. */
  bounce: number;
  /** Homing strength, radians per tick. */
  home: number;
  hit: number[];
}

/** Expanding shockwave on the floor. */
export interface Ring {
  id: number;
  x: number;
  y: number;
  r: number;
  speed: number;
  max: number;
  damage: number;
  delay: number;
  struck: number[];
}

/** A patch of floor that hurts (or helps) for a while, after a warning. */
export interface Hazard {
  id: number;
  kind: 'blast' | 'fire' | 'puddle' | 'seam' | 'steam' | 'mend' | 'ember';
  x: number;
  y: number;
  /** Far end, for seams (a thick line). Same as x,y for circles. */
  x2: number;
  y2: number;
  r: number;
  /** Warning ticks left. */
  delay: number;
  /** Total warning, so the client can show progress. */
  warn: number;
  life: number;
  damage: number;
  struck: number[];
  /** Part of the place and not of a fight: it hurts whoever is there, whichever side they are on. */
  trap?: 'press' | 'burner' | 'steam' | 'icicle';
}

/** Boss mechanics that ask the party to cooperate. Solo, each has a one-person answer. */
export interface Rite {
  id: number;
  /** soak: share the blow. pads: stand on every pad at once. tether: pull apart until it snaps. */
  kind: 'soak' | 'pads' | 'tether';
  pts: { x: number; y: number }[];
  r: number;
  who: number[];
  t: number;
  life: number;
  damage: number;
}

/** A dead player's dropped buttons. */
export interface Grave {
  id: number;
  player: number;
  zone: string;
  x: number;
  y: number;
  amount: number;
}

/** Things done from menus rather than by pressing a button in the world. */
export type Act =
  | { a: 'level'; id: Stat }
  | { a: 'wield'; id: WeaponId }
  | { a: 'wear'; id: CharmId }
  | { a: 'item'; id: ItemId }
  | { a: 'sharpen'; id: WeaponId }
  | { a: 'buy'; id: string }
  | { a: 'travel'; id: string }
  | { a: 'tier'; id: Difficulty };

export type Fight = 'none' | 'active';

export type GameEvent =
  | { e: 'swing'; x: number; y: number; a: number; range: number; half: number; big: boolean; who: number }
  | { e: 'hit'; x: number; y: number; n: number; big: boolean; id: number }
  | { e: 'ouch'; x: number; y: number; n: number; who: number }
  | { e: 'parry'; x: number; y: number; who: number }
  | { e: 'evade'; x: number; y: number; who: number }
  | { e: 'dodge' | 'heal' | 'special' | 'down' | 'revived' | 'levelup' | 'shoot' | 'use' | 'freed' | 'pinned'; x: number; y: number; who: number }
  | { e: 'poof' | 'slam' | 'bonk' | 'roar' | 'pins' | 'snare' | 'pickup' | 'break' | 'whoosh' | 'clank' | 'boom' | 'snap' | 'pop' | 'lever' | 'chest' | 'reveal' | 'boing' | 'lit' | 'honk'; x: number; y: number }
  /** Something was gained by one player. */
  | { e: 'loot'; who: number; what: 'weapon' | 'charm' | 'item' | 'wax'; id: string; n: number }
  | { e: 'talk'; who: number; npc: string }
  | { e: 'curio'; who: number; id: string; first: boolean }
  /** Part of a puzzle answered. `n` climbs as it goes right. */
  | { e: 'chime'; x: number; y: number; n: number }
  | { e: 'solved'; x: number; y: number }
  | { e: 'rest'; who: number }
  | { e: 'line'; id: string }
  | { e: 'fight' | 'victory'; boss: BossKind }
  | { e: 'zone' | 'wipe' };

export interface World {
  tick: number;
  rng: number;
  nextId: number;
  zone: string;
  players: Player[];
  bags: Map<number, { bag: Bag; rev: number }>;
  enemies: Enemy[];
  projectiles: Projectile[];
  rings: Ring[];
  hazards: Hazard[];
  rites: Rite[];
  graves: Grave[];
  /** Arrow keys against the washing-line wind. */
  wind: { x: number; y: number };
  fight: Fight;
  /** Which arena the party is in a fight in. */
  arena: string;
  flags: string[];
  /** How far along each of this zone's puzzles is: see puzzles.ts. */
  puzzles: number[][];
  /** Bitmask over zone.floor: which conditional floors exist right now. */
  open: number;
  /** Times the story has been finished. Each one makes everything harder. */
  loop: number;
  difficulty: Difficulty;
  /** Last lamp rested at: where a wipe sends everyone. */
  lamp: string;
  scene: { id: string; t: number; votes: number[] } | null;
  /** A scene waiting for the dust to settle. */
  next: { id: string; in: number } | null;
  /** Counts up once everyone is down. */
  wipe: number;
  /** Events since the last drain. */
  events: GameEvent[];
}
