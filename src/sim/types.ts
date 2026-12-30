import type { AllyId } from './allies.ts';
import type { ArtId } from './arts.ts';
import type { Bag, CharmId, ItemId, Mods, TrimId, WeaponId } from './items.ts';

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
  /** Only on a stage: see stage.ts. */
  Jump: 512,
} as const;
export const ALL_BUTTONS = 1023;

/** One tick of intent from one player. */
export interface PlayerInput {
  seq: number;
  mx: number;
  my: number;
  /** Aim direction. (0,0) means "face where I walk". */
  ax: number;
  ay: number;
  buttons: number;
  /** Playing from far away: the newest tick that had been drawn when this was pressed. See threats.ts. */
  seen?: number;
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
  | 'free' | 'sprint' | 'cast' | 'attack' | 'heavy' | 'dodge' | 'parry' | 'heal' | 'special' | 'item' | 'thread' | 'hurt' | 'pinned' | 'fly' | 'zip' | 'fall' | 'down' | 'dead';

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
  /** Burning floors and the like: rolling through one is no feat. */
  dull?: boolean;
  /** From along a line, which does not push anyone in particular. */
  seam?: boolean;
  /** Takes hold, if it still has a hand free. */
  hold?: boolean;
}

/** The ground a blow covers for one tick: a slice of pie, the edge of a wave, or a fat line. */
export type Shape =
  | { k: 'arc'; x: number; y: number; a: number; range: number; half: number }
  | { k: 'ring'; x: number; y: number; r: number }
  | { k: 'line'; x: number; y: number; x2: number; y2: number; r: number };

/** Something that hurt whoever stood there, from one tick to another. Kept for those who have not seen it yet. */
export interface Threat {
  id: number;
  from: number;
  to: number;
  /** All the threats that are one blow. It connects once. 0 for things that go on hurting. */
  group: number;
  /** The projectile it is, if it is one. */
  shot: number;
  /** Where it was at `from`, and how far it has gone each tick since. `vr` is for waves, which only grow. */
  shape: Shape;
  vx: number;
  vy: number;
  vr: number;
  hit: Hit;
}
/** Where an enemy was at some tick. */
export type Ghost = Pick<Enemy, 'x' | 'y' | 'z' | 'dx' | 'dy' | 'state' | 't'> & { tick: number };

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
  /** Trimmings sewn on during this voyage, oldest first. Repeats stack. */
  trims: TrimId[];
  /** Trimmings to choose one of, after a boss falls on a voyage. */
  offer: TrimId[];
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
  /** On a stage: ticks since their feet were on anything, and ticks a pressed jump is still remembered. */
  air: number;
  leap: number;
  /** The last good solid floor they stood on. */
  safeX: number;
  safeY: number;
  state: PlayerState;
  /** Ticks spent in the current state. */
  t: number;
  combo: number;
  /** Which art this attack is, if it is not part of the plain string. See arts.ts. */
  art: ArtId | 'grand' | '';
  /** Ticks a held heavy has been winding up. */
  charge: number;
  /** Ticks left to: carry on a string, attack out of a roll, answer a parry or slipstitch. */
  linger: number;
  rush: number;
  counter: number;
  /** Where a thrown thread caught, while it pulls you there. */
  hook: { x: number; y: number } | null;
  /** This move has already hit something. */
  landed: boolean;
  /** Style, 0 to 100, and how long until it starts to fade. */
  verve: number;
  verveRest: number;
  /** The last few moves landed. */
  recent: string[];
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
  seen: number;
  /** The last few blows that connected: see Threat.group. */
  marks: number[];
}

// These list what ships with the game. Packs add more ids at run time (packs.ts), so anything looked
// up by a kind has to come from the tables they add to.
export type MobKind = 'lint' | 'moth' | 'peg' | 'soldier' | 'sock' | 'popper' | 'cog' | 'dummy' | 'mouse' | 'bee'
  | 'duck' | 'ant' | 'car' | 'snip' | 'spark' | 'spider' | 'dancer' | 'snowman' | 'robin' | 'flake'
  | 'waddle' | 'scarab' | 'puffer' | 'sprout' | 'twinkle';
/** Bosses nobody has to fight. */
export type StrayKind =
  | 'cuckoo' | 'eight' | 'oddsock' | 'wobble' | 'underbed' | 'fortune' | 'goose' | 'brolly'
  | 'tape' | 'soak' | 'cheese' | 'dapple' | 'bunny' | 'enough';
/** Bosses fought side-on, on a stage. */
export type StageKind = 'panto' | 'undertow' | 'rumble';
export type BossKind =
  | 'baron' | 'mangle' | 'kettle' | 'jack' | 'stitcher' | 'mothking' | 'prima' | 'vane'
  | 'biglint' | 'snapper' | 'marshal' | 'crackjaw'
  | 'measure' | 'crust' | 'roly' | 'unpicker' | 'metronome' | 'cactus'
  | 'tusk' | 'cayenne' | 'octavo' | 'flora' | 'lune'
  | 'slump' | 'humps' | 'pinch' | 'stag' | 'comet'
  | StageKind
  | StrayKind;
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
    /** Where it has been lately, while anyone is far enough away to need it. */
    trail?: Ghost[];
    swings: Record<number, number>;
    struck: number[];
    cooldowns: Record<string, number>;
    threat: Record<number, number>;
    /** Hits taken from bleeding weapons since the last burst. */
    cuts: number;
    /** Player held by a grab. */
    held: number;
    last: string;
    /** Thrown about by players: rising speed, sliding speed, and the damage a spike lands with. */
    vz: number;
    sx: number;
    sy: number;
    spike: number;
    /** Blows the practice dummy has put up with. */
    fed: number;
    /** Summoned: worth nothing, gone when the fight ends. */
    minion: boolean;
    /** Called in by a snag. Can see from one edge of the encounter to the other. */
    guard?: boolean;
    /** Where it goes on its rounds, and whether it is on the way out. */
    walk?: { x: number; y: number; out: boolean };
  };
}

export type ShotKind = 'pin' | 'needle' | 'button' | 'bubble' | 'lid' | 'ball' | 'card' | 'shot' | 'dust' | 'spark' | 'bomb' | 'note' | 'feather' | 'snow'
  | 'ice' | 'seed' | 'ink' | 'star' | 'egg' | 'drop';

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
  /** The move that sent it, for verve. */
  move?: string;
  /** From someone far away: the input that sent it, and how many ticks behind they see everything. */
  seq?: number;
  late?: number;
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
  | { a: 'tier'; id: Difficulty }
  | { a: 'trim'; id: TrimId };

export type Fight = 'none' | 'active';

/** A road encounter in progress. Only a finished one is kept in the story. */
export interface SnagState {
  /** Bits for the cut stitches or collected buttons, in map order. */
  mask: number;
  /** How many waves have arrived, and who is still standing. */
  wave: number;
  foes: number[];
  /** Ticks until a wave arrives, a seam strikes again, or the speed bonus runs out. */
  left: number;
}

/** `own` and `seq` say whose doing it was and what they pressed, if they are far away and will have seen it already. */
export type GameEvent = Happening & { own?: number; seq?: number };
export type Happening =
  | { e: 'swing'; x: number; y: number; a: number; range: number; half: number; big: boolean; who: number }
  /** A move with a name landed. */
  | { e: 'art'; x: number; y: number; who: number; id: string }
  /** A thread was thrown, and where its end is. */
  | { e: 'cast'; x: number; y: number; x2: number; y2: number; who: number; caught: boolean }
  | { e: 'hit'; x: number; y: number; n: number; big: boolean; id: number }
  | { e: 'ouch'; x: number; y: number; n: number; who: number }
  | { e: 'parry'; x: number; y: number; who: number }
  | { e: 'evade'; x: number; y: number; who: number }
  | { e: 'slip' | 'wound' | 'grand' | 'dodge' | 'heal' | 'special' | 'down' | 'revived' | 'levelup' | 'shoot' | 'use' | 'freed' | 'pinned' | 'hop' | 'land'; x: number; y: number; who: number }
  /** `id` is whoever it was that went. */
  | { e: 'poof'; x: number; y: number; id?: number }
  | { e: 'launch' | 'splat' | 'slam' | 'bonk' | 'roar' | 'pins' | 'snare' | 'break' | 'whoosh' | 'clank' | 'boom' | 'snap' | 'pop' | 'lever' | 'chest' | 'reveal' | 'boing' | 'lit' | 'honk'; x: number; y: number }
  | { e: 'pickup'; x: number; y: number; who: number; n: number }
  /** Something was gained by one player. */
  | { e: 'loot'; who: number; what: 'weapon' | 'charm' | 'item' | 'wax'; id: string; n: number }
  | { e: 'talk'; who: number; npc: string }
  /** Somebody looked closely at something odd. */
  | { e: 'curio'; x: number; y: number; who: number; id: string; first: boolean }
  /** Part of a puzzle answered. `n` climbs as it goes right. */
  | { e: 'chime'; x: number; y: number; n: number }
  | { e: 'snag'; x: number; y: number; index: number; buttons: number; swift: boolean }
  | { e: 'solved'; x: number; y: number }
  /** One of the Seamstress's helpers was cut loose. */
  | { e: 'rescue'; x: number; y: number; ally: AllyId }
  | { e: 'rest'; who: number }
  | { e: 'line'; id: string }
  | { e: 'fight' | 'victory'; boss: BossKind }
  /** A voyage began, was finished, or was cut short. */
  | { e: 'voyage'; how: 'out' | 'home' | 'lost' }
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
  snags: SnagState[];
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
  /** A rescue during the victory call gets its own turn after the keeper. */
  replies: string[];
  /** Counts up once everyone is down. */
  wipe: number;
  /** Events since the last drain. */
  events: GameEvent[];
  /** For players who are far away: see threats.ts. */
  threats: Threat[];
  nextThreat: number;
  /** Whose doing everything is at the moment, if it is one of theirs. */
  by: { own: number; seq: number } | null;
}
