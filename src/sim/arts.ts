import type { Swing, WeaponType } from './items.ts';

/**
 * Everything a weapon does beyond its plain string. No extra buttons: an art comes from what
 * you were doing when you pressed Attack or Heavy.
 *  dash    Attack out of a roll, a sprint or a thread pull
 *  rise    Heavy out of the same: pops regulars into the air
 *  turn    one Attack, then Heavy
 *  finale  two or more Attacks, then Heavy
 *  reply   Attack just after a parry or a last-moment roll
 *  lasso   Heavy with Thread held (the same for every weapon)
 */
export const ART_IDS = ['dash', 'rise', 'turn', 'finale', 'reply', 'lasso'] as const;
export type ArtId = (typeof ART_IDS)[number];

export interface Art extends Swing {
  name: string;
  says: string;
}

type Frames = [windup: number, active: number, recover: number, damage: number, poise: number, stamina: number, range: number, half: number, lunge: number];
const art = (name: string, says: string, [windup, active, recover, damage, poise, stamina, range, half, lunge]: Frames, more: Partial<Swing> = {}): Art =>
  ({ name, says, windup, active, recover, damage, poise, stamina, range, half, lunge, ...more });

const ROUND = Math.PI;
const LASSO = art('Lasso', 'Whirl your thread. Regulars it catches can barely move.', [12, 8, 22, 10, 16, 24, 185, ROUND, 0], { bind: 80 });

/** Damage and poise are for each hit. */
export const ARTS: Record<WeaponType, Record<ArtId, Art>> = {
  needle: {
    dash: art('Running Stitch', 'A long skewering lunge.', [5, 6, 16, 20, 10, 12, 120, 0.45, 420]),
    rise: art('Upstitch', 'Flicks regulars into the air.', [10, 4, 20, 24, 18, 20, 115, 0.8, 160], { launch: 480 }),
    turn: art('Cross-Stitch', 'Two wide slashes, for when you are surrounded.', [9, 8, 18, 14, 10, 20, 125, 1.1, 200], { hits: 2 }),
    finale: art('Hemstitch', 'Five stabs too fast to count.', [8, 15, 22, 10, 6, 28, 135, 0.4, 90], { hits: 5 }),
    reply: art('Needlepoint', 'Straight through the gap they left.', [4, 5, 20, 44, 30, 8, 165, 0.4, 700]),
    lasso: LASSO,
  },
  mallet: {
    dash: art('Steamroller', 'Shoulder first. Bowls regulars into each other.', [9, 8, 24, 28, 24, 20, 110, 1.2, 380], { shove: 620 }),
    rise: art('Croquet', 'Tees a regular up, high.', [15, 5, 26, 34, 30, 26, 115, 1, 120], { launch: 580 }),
    turn: art('Roundabout', 'Right round, twice.', [14, 14, 24, 17, 18, 28, 130, ROUND, 60], { hits: 2 }),
    finale: art('Big Drum', 'One enormous beat that sends them flying.', [22, 6, 34, 62, 60, 34, 150, 1.2, 200], { shove: 900 }),
    reply: art('Gong', 'Rings their bell. Nothing breaks poise faster.', [9, 6, 26, 60, 55, 12, 135, 1, 420]),
    lasso: LASSO,
  },
  snips: {
    dash: art('Paper Cut', 'Two cuts in passing.', [3, 9, 12, 9, 5, 9, 92, 0.9, 620], { hits: 2 }),
    rise: art('Snip Up', 'A quick flick upward.', [6, 4, 14, 17, 12, 15, 92, 0.9, 200], { launch: 430 }),
    turn: art('Scissor Step', 'Cut and hop back out of reach.', [4, 5, 10, 20, 9, 14, 105, 1.2, -420]),
    finale: art('Ribbon Dance', 'A spinning flurry of six cuts.', [6, 20, 16, 8, 4, 26, 110, ROUND, 160], { hits: 6 }),
    reply: art('Cut Short', 'In, snip, done.', [3, 5, 14, 34, 20, 6, 105, 1.2, 640]),
    lasso: LASSO,
  },
  hook: {
    dash: art('Long Cast', 'The longest poke in the house.', [8, 5, 20, 25, 14, 16, 190, 0.25, 300]),
    rise: art('Hook Up', 'Catches them under the chin.', [13, 5, 22, 28, 22, 22, 170, 0.5, 60], { launch: 520 }),
    turn: art('Reel In', 'Drags regulars right to your feet.', [11, 5, 20, 22, 14, 20, 210, 0.5, 0], { shove: -1 }),
    finale: art('Ferris Wheel', 'Three great turns that keep everyone away.', [14, 16, 24, 15, 12, 32, 190, ROUND, 40], { hits: 3 }),
    reply: art('Barb', 'A sting from well out of reach.', [6, 5, 22, 46, 34, 10, 225, 0.3, 420]),
    lasso: LASSO,
  },
  sling: {
    dash: art('Skipping Stone', 'Two buttons on the run.', [5, 2, 12, 10, 4, 11, 0, 0, 60], { shot: 700, fan: 2, spread: 0.16 }),
    rise: art('Boot', 'A kick that sends them up and you back.', [8, 4, 18, 18, 16, 18, 92, 1, -260], { launch: 460 }),
    turn: art('Scattershot', 'A whole handful at once. Best up close.', [10, 2, 18, 8, 4, 20, 0, 0, -120], { shot: 640, fan: 5, spread: 0.7 }),
    finale: art('Drumroll', 'Four big ones, one after another.', [12, 20, 20, 13, 6, 28, 0, 0, -30], { shot: 820, hits: 4 }),
    reply: art('Bullseye', 'One perfect shot.', [5, 2, 20, 42, 20, 8, 0, 0, -160], { shot: 1050 }),
    lasso: LASSO,
  },
};

/** How to do each, as button names the client can translate for whoever is asking. */
export type Press = 'attack' | 'heavy' | 'dodge' | 'parry' | 'thread' | 'special';
export const HOW: { id: ArtId; how: Press[]; note?: string }[] = [
  { id: 'turn', how: ['attack', 'heavy'] },
  { id: 'finale', how: ['attack', 'attack', 'heavy'] },
  { id: 'dash', how: ['dodge', 'attack'] },
  { id: 'rise', how: ['dodge', 'heavy'] },
  { id: 'reply', how: ['parry', 'attack'], note: 'Or roll at the very last moment, then attack.' },
  { id: 'lasso', how: ['thread', 'heavy'], note: 'Hold the first.' },
];

/** The big one: all your meter, with Thread held. */
export const GRANDS = {
  bobbin: { name: 'The Whole Nine Yards', says: 'Nine needles in a fan.' },
  thimble: { name: 'Curtain Call', says: 'Three claps, each wider than the last.' },
  zip: { name: 'Zip, Zip, Zip', says: 'Three dashes. Steer between them.' },
  patch: { name: 'House Quilt', says: 'A huge healing quilt that stitches up the fallen and shoves enemies off.' },
} as const;

/** Verve: play with variety and without being hit, and the band gets hotter. */
export const RANKS = [
  { at: 20, name: 'Swing' }, { at: 45, name: 'Jive' }, { at: 70, name: 'Red Hot' }, { at: 92, name: 'Showstopper' },
] as const;
/** 0 (cold) to 4. */
export const rankOf = (verve: number) => RANKS.filter((r) => verve >= r.at).length;
