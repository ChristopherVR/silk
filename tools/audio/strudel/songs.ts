import { arp, chart, comp, every, loop, oompah, pad, solo, tune, walk, type Chord } from './band.ts';

/** General MIDI programs, counted from 0. */
const I = {
  piano: 0, honky: 3, celesta: 8, glock: 9, musicbox: 10, vibes: 11, marimba: 12, xylo: 13, bells: 14, reed: 20, church: 19, accordion: 21,
  nylon: 24, steel: 25, jazzgtr: 26, bass: 32, violin: 40, cello: 42, trem: 44, pizz: 45, harp: 46, timp: 47, strings: 48, choir: 52, trumpet: 56, trombone: 57, tuba: 58, mute: 59,
  brass: 61, soprano: 64, alto: 65, tenor: 66, bari: 67, oboe: 68, bassoon: 70, clarinet: 71, piccolo: 72, flute: 73, whistle: 78, calliope: 82, banjo: 105,
} as const;
export interface Part {
  inst: keyof typeof I | 'drums' | 'brushes';
  bars: string[];
  vel: number;
  pan?: number;
  /** Octaves up or down. */
  oct?: number;
  /** Fraction of the written length that sounds. */
  gate?: number;
}
export interface Song {
  bpm: number;
  beats: number;
  /** Where the off-beat falls: 0.5 is straight, 0.66 is a lazy triplet. */
  swing: number;
  sections: Part[][];
  /** Room size, 0..1. */
  wet?: number;
  /** Played once, not looped. */
  sting?: boolean;
}
export const programOf = (p: Part) => (p.inst === 'drums' || p.inst === 'brushes' ? -1 : I[p.inst]);
const p = (inst: Part['inst'], bars: string[], vel: number, pan = 0, oct = 0, gate = 0.92): Part => ({ inst, bars, vel, pan, oct, gate });

// ---- rhythm sections
const brushes = (n: number, vel = 0.5) => p('brushes', loop(n, 'brush [brush,rim] brush [brush,rim]'), vel, 0.1);
const swingKit = (n: number, vel = 0.55) => [
  p('drums', loop(n, 'ride [ride ride] ride [ride ride]'), vel * 0.75, 0.25),
  p('drums', loop(n, '[bd,hh] hh [bd,hh] hh', '[bd,hh] hh [bd,hh] hh', 'bd hh bd hh', 'bd hh bd [hh sd]'), vel, 0),
  p('drums', loop(n, '~ sd ~ sd'), vel * 0.7, -0.05),
];
const stride = (ch: Chord[][], inst: 'piano' | 'honky' = 'piano', vel = 0.5) => [p(inst, oompah(ch, 4, 41), vel * 1.05, -0.15, 0, 0.7), p(inst, comp(ch, '~ x ~ x', 60), vel * 0.8, -0.05, 0, 0.5)];
/** The hot-club chug: every beat, with the second and fourth bitten short. */
const pompe = (ch: Chord[][], vel = 0.5) => [
  p('steel', comp(ch, 'x x x x', 56), vel * 0.75, -0.35, 0, 0.45), p('jazzgtr', comp(ch, '~ x ~ x', 58), vel * 0.8, 0.35, 0, 0.3), p('bass', oompah(ch, 4, 38), vel * 1.5, 0, 0, 0.8),
];
const waltz = (ch: Chord[][], inst: Part['inst'], vel = 0.45) => [p('bass', oompah(ch, 3, 40), vel * 1.5, 0, 0, 0.8), p(inst, comp(ch, '~ x x', 60), vel * 0.75, -0.25, 0, 0.45)];

// ---- the Silk theme: a leap up, and a slow walk home. It comes back in the story, the Machine and the endings.
const T = {
  a: chart('C | Am | Dm7 | G7 | C | A7 | Dm7 G7 | C'),
  aTune: tune('g4 _ e5 _ _ _ d5 c5 | c5 _ a4 _ _ _ _ _ | a4 _ f5 _ _ _ e5 d5 | d5 _ b4 _ _ _ _ _ | g4 _ e5 _ g5 _ e5 _ | g5 _ _ f5 e5 _ c#5 _ | d5 _ f5 a4 b4 _ d5 _ | c5 _ _ _ _ _ ~ ~'),
  b: chart('F | Fm | C | A7 | D7 | D7 | G7 | G7'),
  bTune: tune('a5 _ _ g5 f5 _ a4 _ | ab5 _ _ g5 f5 _ ab4 _ | g5 _ _ e5 c5 _ g4 _ | e5 _ _ g5 c#5 _ _ _ | f#5 _ e5 _ d5 _ a4 _ | c5 _ d5 _ f#5 _ a5 _ | g5 _ f5 _ d5 _ b4 _ | d5 _ _ _ g4 _ _ _'),
  aWaltz: tune('g4 _ e5 _ d5 c5 | c5 _ a4 _ _ _ | a4 _ f5 _ e5 d5 | d5 _ b4 _ _ _ | g4 _ e5 _ g5 _ | g5 _ f5 e5 c#5 _ | d5 _ a4 b4 _ _ | c5 _ _ _ _ _'),
  bWaltz: tune('a5 _ g5 f5 a4 _ | ab5 _ g5 f5 ab4 _ | g5 _ e5 c5 g4 _ | e5 _ g5 _ c#5 _ | f#5 _ e5 d5 a4 _ | c5 _ d5 _ f#5 _ | g5 _ f5 d5 b4 _ | d5 _ _ _ g4 _'),
  minor: chart('Cm | Cm | Ab | Ab | Fm | Fm | G7 | G7'),
  minorTune: tune('g4 _ eb5 _ _ _ d5 c5 | c5 _ g4 _ _ _ _ _ | ab4 _ eb5 _ _ _ c5 _ | c5 _ ab4 _ _ _ _ _ | ab4 _ f5 _ _ _ eb5 c5 | c5 _ ab4 _ _ _ _ _ | b4 _ d5 _ f5 _ _ d5 | b4 _ g4 _ _ _ _ _'),
  minorB: chart('Eb | Bb | Cm | G | Ab | Eb | Fm | G7'),
  minorBTune: tune('g5 _ _ _ bb5 _ g5 _ | f5 _ _ _ d5 _ bb4 _ | eb5 _ _ d5 c5 _ g4 _ | d5 _ _ _ b4 _ _ _ | c5 _ _ _ eb5 _ ab5 _ | g5 _ _ _ eb5 _ bb4 _ | ab4 _ c5 _ f5 _ ab5 _ | g5 _ _ f5 d5 _ b4 _'),
};

const songs: Record<string, () => Song> = {
  title: () => {
    const rhythm = (ch: Chord[][]) => [...stride(ch, 'piano', 0.5), brushes(ch.length, 0.4)];
    return { bpm: 100, beats: 4, swing: 0.63, wet: 0.35, sections: [
      [...rhythm(T.a), p('clarinet', T.aTune, 0.72, 0.15)],
      [...rhythm(T.a), p('mute', T.aTune, 0.6, 0.15), p('vibes', pad(T.a, 64), 0.3, -0.3)],
      [...rhythm(T.b), p('violin', T.bTune, 0.6, -0.2), p('strings', pad(T.b, 60), 0.3)],
      [...rhythm(T.a), p('clarinet', T.aTune, 0.7, 0.15), p('musicbox', arp(T.a, 8, 76), 0.35, 0.35), p('bass', walk(T.a), 0.6)],
    ] };
  },
  story: () => ({ bpm: 92, beats: 3, swing: 0.5, wet: 0.6, sections: [
    [p('musicbox', T.aWaltz, 0.6, 0.1), p('harp', arp(T.a, 6, 57), 0.4, -0.3)],
    [p('musicbox', T.aWaltz, 0.5, 0.1, 1), p('harp', arp(T.a, 6, 57), 0.4, -0.3), p('strings', pad(T.a, 57), 0.34), p('cello', oompah(T.a, 3, 43), 0.4)],
    [p('oboe', T.bWaltz, 0.5, 0.15), p('harp', arp(T.b, 6, 57), 0.4, -0.3), p('strings', pad(T.b, 57), 0.36), p('cello', oompah(T.b, 3, 43), 0.4)],
    [p('celesta', T.aWaltz, 0.55, 0.1), p('strings', pad(T.a, 60), 0.3), p('harp', arp(T.a, 6, 57), 0.35, -0.3)],
  ] }),
  ending: () => {
    const base = (ch: Chord[][]) => [p('harp', arp(ch, 6, 57), 0.42, -0.35), p('strings', pad(ch, 60), 0.42), p('bass', oompah(ch, 3, 40), 0.55), p('nylon', comp(ch, '~ x x', 60), 0.35, 0.3)];
    return { bpm: 104, beats: 3, swing: 0.5, wet: 0.55, sections: [
      [p('musicbox', T.aWaltz, 0.6), p('harp', arp(T.a, 6, 57), 0.4, -0.3)],
      [...base(T.a), p('violin', T.aWaltz, 0.62, 0.1), p('flute', T.aWaltz, 0.4, 0.25, 1)],
      [...base(T.b), p('strings', T.bWaltz, 0.62, 0.1), p('clarinet', T.bWaltz, 0.5, -0.1), p('glock', loop(8, 'g6 ~ ~', '~'), 0.2, 0.4)],
      [...base(T.a), p('strings', T.aWaltz, 0.66), p('trumpet', T.aWaltz, 0.42, 0.15), p('flute', T.aWaltz, 0.45, 0.25, 1), p('glock', arp(T.a, 3, 84), 0.3, 0.4)],
    ] };
  },
  box: () => {
    const a = chart('F | D7 | Gm7 | C7 | F | D7 | Gm7 C7 | F');
    const at = tune('c5 _ a4 c5 f5 _ c5 _ | d5 _ a4 c5 d5 _ _ _ | bb4 _ d5 f5 a5 _ g5 _ | e5 _ g5 e5 c5 _ _ _ | c5 _ a4 c5 f5 _ a5 _ | f#5 _ a5 f#5 d5 _ c5 _ | bb4 _ d5 _ e5 _ g4 _ | f4 _ a4 c5 f5 _ ~ ~');
    const b = chart('Bb | Bdim | F | D7 | G7 | G7 | C7 | C7');
    const bt = tune('d5 _ bb4 d5 f5 _ _ _ | d5 _ b4 d5 ab5 _ f5 _ | c5 _ a5 _ f5 _ c5 _ | c5 _ a4 _ f#4 _ _ _ | b4 _ d5 f5 a5 _ g5 _ | f5 _ d5 _ b4 _ _ _ | c5 _ e5 g5 bb5 _ a5 _ | g5 _ e5 _ c5 _ ~ ~');
    const base = (ch: Chord[][]) => [p('nylon', comp(ch, '~ x ~ x', 58), 0.45, -0.3, 0, 0.5), p('bass', oompah(ch, 4, 40), 0.7), brushes(ch.length, 0.38)];
    return { bpm: 112, beats: 4, swing: 0.62, wet: 0.35, sections: [
      [...base(a), p('piano', at, 0.55, 0.1)], [...base(a), p('clarinet', at, 0.6, 0.15), p('piano', comp(a, '[~ x] ~ [~ x] ~', 65), 0.3, -0.1, 0, 0.4)],
      [...base(b), p('flute', bt, 0.6, 0.2), p('vibes', pad(b, 62), 0.3, -0.25)], [...base(a), p('piano', at, 0.55, 0.1), p('clarinet', arp(a, 4, 60), 0.35, 0.3)],
      [...base(a), p('vibes', solo(a, 11, 8, 65, 84), 0.45, 0.2)], [...base(b), p('clarinet', bt, 0.6, 0.15)], [...base(a), p('piano', at, 0.55, 0.1), p('flute', at, 0.35, 0.25, 1)],
    ] };
  },
  drawer: () => {
    const a = chart('Em | Em | Am | B7 | Em | C7 | B7 | Em');
    const at = tune('e3 ~ g3 ~ b3 ~ g3 ~ | e3 ~ f#3 g3 b3 ~ ~ ~ | a3 ~ c4 ~ e4 ~ c4 ~ | b3 ~ a3 f#3 d#3 ~ ~ ~ | e3 ~ g3 ~ b3 ~ e4 ~ | e4 ~ c4 bb3 g3 ~ ~ ~ | f#3 ~ a3 ~ d#4 b3 a3 f#3 | e3 ~ b3 ~ e3 ~ ~ ~');
    const b = chart('G | B7 | Em | A7 | Am | Em | F#7 | B7');
    const bt = tune('d5 _ b4 _ g4 _ b4 d5 | d#5 _ _ b4 f#4 _ _ _ | e5 _ b4 _ g4 _ b4 e5 | g5 _ _ e5 c#5 _ _ _ | c5 _ e5 _ a5 _ g5 e5 | b4 _ e5 _ g5 _ _ _ | a#4 _ c#5 e5 f#5 _ e5 _ | d#5 _ b4 _ f#4 _ ~ ~');
    const base = (ch: Chord[][]) => [p('pizz', oompah(ch, 4, 40), 0.7, -0.1, 0, 0.5), p('pizz', comp(ch, '~ x ~ x', 62), 0.42, 0.25, 0, 0.4), p('drums', loop(ch.length, 'wood ~ block ~', 'wood ~ block [wood wood]'), 0.3, 0.3)];
    return { bpm: 118, beats: 4, swing: 0.62, wet: 0.4, sections: [
      [...base(a), p('bassoon', at, 0.7, -0.05, 0, 0.6)], [...base(a), p('bassoon', at, 0.65, -0.05, 0, 0.6), p('xylo', at, 0.4, 0.25, 2, 0.6)],
      [...base(b), p('clarinet', bt, 0.6, 0.15), brushes(8, 0.3)], [...base(a), p('mute', at, 0.5, 0.1, 1, 0.6), p('bassoon', at, 0.6, -0.1, 0, 0.6), brushes(8, 0.3)],
      [...base(a), p('clarinet', solo(a, 5, 8, 60, 79), 0.5, 0.15), brushes(8, 0.3)], [...base(b), p('violin', bt, 0.5, 0.1), p('pizz', arp(b, 8, 72), 0.3, 0.35), brushes(8, 0.3)],
    ] };
  },
  laundry: () => {
    const a = chart('G | G | Am | D7 | Am | D7 | G | G | G | E7 | Am | Am | Cm | G | D7 | G');
    const at = tune('b4 _ d5 _ g5 _ | f#5 _ g5 _ d5 _ | c5 _ e5 _ a5 _ | f#5 _ _ _ d5 _ | e5 _ c5 _ a4 _ | c5 d5 c5 b4 a4 _ | b4 _ _ _ _ _ | d5 e5 d5 c5 b4 a4 | b4 _ d5 _ g5 _ | g#5 _ b5 _ g#5 _ | a5 _ _ _ e5 _ | c5 _ e5 _ a5 _ | g5 _ eb5 _ c5 _ | b4 _ d5 _ g5 _ | f#5 e5 d5 c5 a4 f#4 | g4 _ _ _ ~ ~');
    const b = chart('Em | Em | B7 | B7 | Em | C | Am | D7');
    const bt = tune('e5 _ _ _ b4 _ | g5 _ _ f#5 e5 _ | d#5 _ _ _ f#5 _ | a5 _ _ g5 f#5 _ | g5 _ e5 _ b4 _ | c5 _ e5 _ g5 _ | a5 _ g5 e5 c5 _ | d5 _ f#5 _ a5 _');
    const base = (ch: Chord[][]) => [...waltz(ch, 'nylon', 0.5), p('drums', loop(ch.length, '~ tri ~', '~'), 0.18, 0.4)];
    return { bpm: 172, beats: 3, swing: 0.5, wet: 0.4, sections: [
      [...base(a), p('accordion', at, 0.6, 0.1)], [...base(b), p('violin', bt, 0.55, -0.1), p('accordion', pad(b, 62), 0.3, 0.2)],
      [...base(a), p('flute', at, 0.6, 0.15), p('accordion', pad(a, 60), 0.28, -0.2)], [...base(b), p('accordion', bt, 0.58, 0.1), p('pizz', arp(b, 6, 72), 0.3, 0.3)],
      [...base(a), p('accordion', at, 0.55, 0.1), p('violin', at, 0.42, -0.2), p('glock', arp(a, 3, 84), 0.2, 0.4)],
    ] };
  },
  pantry: () => {
    const a = chart('Dm | Dm | Gm | Dm | A7 | A7 | Dm | A7');
    const at = tune('a4 _ d5 e5 f5 _ _ e5 | d5 _ a4 _ _ _ ~ ~ | bb4 _ d5 g5 bb5 _ _ a5 | f5 _ d5 _ a4 _ ~ ~ | c#5 _ e5 _ g5 _ _ f5 | e5 _ c#5 _ a4 _ ~ ~ | d5 e5 f5 a5 d6 _ a5 _ | g5 _ e5 _ c#5 _ a4 _');
    const b = chart('F | C7 | F | F7 | Bb | Gm | E7 | A7');
    const bt = tune('c5 _ a4 _ f5 _ _ e5 | e5 _ g5 _ bb5 _ g5 _ | a5 _ f5 _ c5 _ _ _ | eb5 _ c5 _ a4 _ c5 eb5 | d5 _ f5 _ bb5 _ a5 g5 | g5 _ d5 _ bb4 _ _ _ | b4 _ d5 e5 g#5 _ _ f5 | e5 _ c#5 _ a4 _ ~ ~');
    const base = (ch: Chord[][]) => [
      p('bass', ch.map((bar) => comp([bar], 'x', 38)[0]!.replace(/\[(\d+).*/, '$1@3 $1@3 $1@2')), 0.75), p('piano', comp(ch, 'x ~ ~ x ~ ~ x ~', 57), 0.42, -0.2, 0, 0.5),
      p('drums', loop(ch.length, 'cast ~ ~ cast ~ ~ cast ~', 'cast ~ ~ cast ~ ~ cast [cast cast]'), 0.3, 0.35),
    ];
    return { bpm: 118, beats: 4, swing: 0.5, wet: 0.35, sections: [
      [...base(a), p('clarinet', at, 0.62, 0.1)], [...base(a), p('violin', at, 0.58, -0.1), p('accordion', pad(a, 60), 0.26, 0.25)], [...base(b), p('mute', bt, 0.6, 0.1), p('strings', pad(b, 57), 0.28)],
      [...base(a), p('clarinet', at, 0.6, 0.15), p('violin', at, 0.4, -0.2, 1)], [...base(b), p('accordion', bt, 0.55, 0.1), p('pizz', arp(b, 8, 70), 0.32, 0.3)],
    ] };
  },
  attic: () => {
    const a = chart('Bb | Bb | Eb | Bb | C7 | F7 | Bb | F7');
    const at = tune('f5 ~ d5 f5 bb5 ~ f5 ~ | d5 ~ f5 d5 bb4 ~ ~ ~ | g5 ~ eb5 g5 bb5 ~ g5 ~ | f5 ~ d5 ~ bb4 ~ ~ ~ | e5 ~ g5 e5 c5 ~ e5 ~ | eb5 ~ c5 a4 f4 ~ ~ ~ | bb4 c5 d5 eb5 f5 ~ d5 ~ | c5 ~ a4 ~ f4 ~ ~ ~');
    const b = chart('Gm | D7 | Gm | D7 | Ebm | Bb | Cdim | F7');
    const bt = tune('g4 _ bb4 d5 g5 _ d5 _ | f#5 _ d5 c5 a4 _ _ _ | g5 _ d5 bb4 g4 _ bb4 _ | a4 _ c5 d5 f#5 _ _ _ | gb5 _ eb5 _ bb4 _ _ _ | f5 _ d5 _ bb4 _ _ _ | eb5 _ c5 _ gb4 _ a4 c5 | eb5 _ c5 _ a4 _ ~ ~');
    const base = (ch: Chord[][]) => [p('tuba', oompah(ch, 4, 41), 0.6, 0, 0, 0.6), p('pizz', comp(ch, '~ x ~ x', 62), 0.42, -0.25, 0, 0.4), p('drums', loop(ch.length, 'sd [~ sd] sd [sd sd]', 'sd [~ sd] [sd sd sd sd] sd'), 0.26, 0.2), p('drums', loop(ch.length, 'bd ~ bd ~'), 0.4)];
    return { bpm: 114, beats: 4, swing: 0.55, wet: 0.45, sections: [
      [...base(a), p('celesta', at, 0.62, 0.15)], [...base(a), p('piccolo', at, 0.42, 0.2), p('glock', at, 0.35, -0.2, 1)], [...base(b), p('bassoon', bt, 0.6, -0.1, -1), p('musicbox', bt, 0.45, 0.2, 1), p('trem', pad(b, 57), 0.26)],
      [...base(a), p('trumpet', at, 0.45, 0.1), p('celesta', arp(a, 8, 79), 0.3, 0.35)], [...base(b), p('clarinet', bt, 0.55, 0.1), p('musicbox', arp(b, 8, 79), 0.34, 0.3)],
    ] };
  },
  machine: () => {
    const grind = (ch: Chord[][]) => ch.map((bar) => { const r = comp([bar], 'x', 36)[0]!.match(/\d+/)![0]; const n = Number(r); return `${n} ${n + 12} ${n + 7} ${n + 12} ${n} ${n + 12} ${n + 7} ${n + 12}`; });
    const base = (ch: Chord[][]) => [p('pizz', grind(ch), 0.6, -0.15, 0, 0.5), p('bass', oompah(ch, 4, 34), 0.6), p('drums', loop(ch.length, '[wood block]*4'), 0.26, 0.35), p('drums', loop(ch.length, 'bd ~ [~ bd] ~', 'bd ~ bd clap'), 0.35)];
    return { bpm: 104, beats: 4, swing: 0.5, wet: 0.5, sections: [
      [...base(T.minor), p('strings', pad(T.minor, 55), 0.3)], [...base(T.minor), p('mute', T.minorTune, 0.6, 0.1), p('strings', pad(T.minor, 55), 0.3)],
      [...base(T.minorB), p('cello', T.minorBTune, 0.6, -0.1, -1), p('trem', pad(T.minorB, 60), 0.28)], [...base(T.minor), p('bassoon', T.minorTune, 0.6, -0.1, -1), p('celesta', arp(T.minor, 8, 79), 0.34, 0.3), p('strings', pad(T.minor, 55), 0.28)],
      [...base(T.minorB), p('violin', T.minorBTune, 0.5, 0.1), p('strings', pad(T.minorB, 57), 0.34)],
    ] };
  },
  jar: () => {
    const a = chart('C | A7 | D7 | G7 | C | A7 | D7 G7 | C');
    const at = tune('e5 g5 ~ e5 g5 ~ c6 _ | c#5 e5 ~ c#5 e5 ~ a5 _ | f#5 a5 ~ f#5 a5 ~ c6 _ | b5 _ g5 f5 d5 _ b4 _ | e5 g5 ~ e5 g5 ~ c6 _ | a5 ~ g5 e5 c#5 _ a4 _ | d5 f#5 a5 c6 b5 g5 f5 d5 | c5 _ e5 g5 c6 _ ~ ~');
    const b = chart('F | F#dim | C | A7 | D7 | G7 | C | G7');
    const bt = tune('a5 _ f5 a5 c6 _ a5 _ | a5 _ f#5 a5 c6 _ eb5 _ | g5 _ e5 g5 c6 _ g5 _ | g5 _ e5 c#5 a4 _ _ _ | d5 _ f#5 _ a5 _ c6 _ | b5 a5 g5 f5 d5 _ b4 _ | c5 _ e5 _ g5 _ e5 _ | d5 _ b4 _ g4 _ ~ ~');
    const base = (ch: Chord[][]) => [...stride(ch, 'honky', 0.52), p('drums', loop(ch.length, 'wood ~ wood [~ block]'), 0.3, 0.3)];
    return { bpm: 158, beats: 4, swing: 0.55, wet: 0.35, sections: [
      [...base(a), p('honky', at, 0.6, 0.1)], [...base(a), p('xylo', at, 0.55, 0.2), p('banjo', comp(a, 'x x x x', 62), 0.3, -0.35, 0, 0.4)], [...base(b), p('marimba', bt, 0.65, 0.15), p('clarinet', bt, 0.4, -0.15)],
      [...base(a), p('honky', at, 0.55, 0.1), p('xylo', at, 0.42, 0.25), p('banjo', comp(a, 'x x x x', 62), 0.3, -0.35, 0, 0.4)], [...base(a), p('honky', solo(a, 21, 8, 70, 91), 0.55, 0.1)], [...base(b), p('xylo', bt, 0.55, 0.2), p('banjo', comp(b, 'x x x x', 62), 0.3, -0.35, 0, 0.4)],
    ] };
  },
  floor: () => {
    const a = chart('Am | F | Dm | E7 | Am | C | Bdim | E7');
    const at = tune('e5 _ _ _ c5 _ a4 _ | a4 _ c5 _ f5 _ _ _ | f5 _ e5 d5 a4 _ _ _ | g#4 _ b4 _ e5 _ _ _ | a5 _ _ _ e5 _ c5 _ | g5 _ _ e5 c5 _ _ _ | d5 _ f5 _ b4 _ _ _ | b4 _ g#4 _ e4 _ _ _');
    return { bpm: 78, beats: 4, swing: 0.5, wet: 0.75, sections: [
      [p('reed', pad(a, 52), 0.34), p('harp', arp(a, 8, 57), 0.42, -0.3), p('bass', oompah(a, 4, 36), 0.5)],
      [p('reed', pad(a, 52), 0.32), p('harp', arp(a, 8, 57), 0.4, -0.3), p('whistle', at, 0.42, 0.15), p('bass', oompah(a, 4, 36), 0.5)],
      [p('choir', pad(a, 57), 0.36), p('celesta', arp(a, 8, 76), 0.34, 0.3), p('cello', at, 0.55, -0.1, -1), p('bass', oompah(a, 4, 36), 0.5)],
    ] };
  },

  // ---- fights
  baron: () => {
    const a = chart('Dm6 | Dm6 | Gm6 | Gm6 | A7 | A7 | Dm6 | A7');
    const at = tune('~ a4 d5 f5 e5 d5 a4 f4 | a4 _ d5 _ ~ a4 c#5 d5 | ~ d5 g5 bb5 a5 g5 d5 bb4 | d5 _ g5 _ ~ d5 f#5 g5 | a5 _ g5 e5 c#5 _ e5 g5 | bb5 _ a5 g5 e5 _ c#5 _ | d5 f5 a5 d6 a5 f5 d5 a4 | c#5 e5 g5 e5 c#5 _ a4 _');
    const b = chart('F6 | C7 | F6 | D7 | Gm6 | Dm6 | E7 | A7');
    const bt = tune('c5 _ f5 a5 c6 _ a5 _ | bb5 _ g5 e5 c5 _ e5 g5 | a5 _ f5 c5 a4 _ c5 f5 | f#5 _ a5 f#5 d5 _ c5 a4 | bb4 d5 g5 bb5 a5 g5 d5 bb4 | a4 d5 f5 a5 g5 f5 d5 a4 | b4 d5 e5 g#5 b5 g#5 e5 d5 | c#5 e5 a5 g5 e5 c#5 a4 ~');
    const base = (ch: Chord[][]) => [...pompe(ch, 0.6), p('brushes', loop(ch.length, 'brush rim brush rim'), 0.35, 0.1)];
    return { bpm: 214, beats: 4, swing: 0.6, wet: 0.3, sections: [
      [...base(a), p('violin', at, 0.68, 0.1)], [...base(a), p('violin', at, 0.62, 0.1), p('clarinet', comp(a, '~ ~ ~ [~ x]', 70), 0.4, -0.2, 0, 0.4)], [...base(b), p('clarinet', bt, 0.66, -0.1), p('strings', pad(b, 60), 0.25)], [...base(a), p('violin', at, 0.64, 0.1), p('clarinet', at, 0.44, -0.2)],
      [...base(a), p('clarinet', solo(a, 3), 0.62, -0.1)], [...base(a), p('violin', solo(a, 8, 8, 69, 91), 0.62, 0.1)], [...base(b), p('jazzgtr', solo(b, 14, 8, 62, 81), 0.75, 0.15), p('clarinet', comp(b, '[~ x] ~ [~ x] ~', 67), 0.3, -0.2, 0, 0.4)], [...base(a), p('violin', at, 0.66, 0.1), p('clarinet', at, 0.46, -0.2), p('mute', comp(a, 'x ~ ~ ~', 72), 0.34, 0.25, 0, 0.5)],
    ] };
  },
  // Electro-swing: a dance-hall band with somebody's washing machine for a drummer.
  mangle: () => {
    const a = chart('Gm | Cm | D7 | Gm | Eb7 | D7 | Gm | D7');
    const riff = tune('g4 bb4 ~ d5 ~ g4 bb4 ~ | c5 eb5 ~ g5 ~ c5 eb5 ~ | d5 f#5 ~ a5 ~ c5 a4 ~ | g4 _ ~ ~ d5 d5 ~ ~ | g5 _ eb5 ~ bb4 _ db5 ~ | f#5 _ d5 ~ a4 _ c5 ~ | bb4 d5 g5 bb5 ~ a5 g5 ~ | f#5 ~ a5 ~ c6 ~ a5 ~');
    const b = chart('Cm | Gm | D7 | Gm | Cm | Gm | A7 | D7');
    const bt = tune('eb5 _ _ d5 c5 _ g4 _ | d5 _ _ c5 bb4 _ g4 _ | c5 _ a4 c5 f#5 _ d5 _ | g5 _ _ _ d5 _ _ _ | g5 _ _ f5 eb5 _ c5 _ | d5 _ g5 _ bb5 _ _ _ | a5 _ g5 e5 c#5 _ a4 _ | d5 _ f#5 _ a5 _ c6 _');
    const floor = (n: number) => [p('drums', loop(n, 'bd*4'), 0.85), p('drums', loop(n, '~ clap ~ clap', '~ clap ~ [clap ~ ~ clap]'), 0.5), p('drums', loop(n, '[~ oh]*4'), 0.3, 0.25), p('drums', loop(n, 'shake(5,8)', 'shake(7,8)'), 0.3, -0.3)];
    const base = (ch: Chord[][]) => [...floor(ch.length), p('honky', comp(ch, '[~ x]*4'.replace('*4', ' [~ x] [~ x] [~ x]'), 62), 0.5, -0.15, 0, 0.35), p('bass', walk(ch, 38), 0.9, 0, 0, 0.7)];
    return { bpm: 128, beats: 4, swing: 0.64, wet: 0.25, sections: [
      [...floor(8), p('bass', walk(a, 38), 0.9, 0, 0, 0.7), p('mute', riff, 0.55, 0.1, 0, 0.6)], [...base(a), p('brass', riff, 0.55, 0.1, 0, 0.6), p('bari', riff, 0.45, -0.2, -1, 0.6)], [...base(b), p('clarinet', bt, 0.66, 0.1)],
      [...base(a), p('brass', riff, 0.55, 0.1, 0, 0.6), p('clarinet', solo(a, 9, 8, 72, 91), 0.45, 0.25)], [p('honky', comp(a, '[~ x] [~ x] [~ x] [~ x]', 62), 0.5, -0.15, 0, 0.35), p('bass', walk(a, 38), 0.8), p('mute', solo(a, 31, 8, 65, 82), 0.6, 0.1), p('drums', loop(8, 'hh(3,8)'), 0.3)], [...base(b), p('violin', bt, 0.55, 0.1, 0), p('brass', comp(b, 'x ~ ~ [~ x]', 65), 0.4, -0.1, 0, 0.4)],
    ] };
  },
  kettle: () => {
    const a = chart('Em | Em | C7 | B7 | Em | Em | C7 B7 | Em');
    const at = tune('b4 ~ e5 _ ~ g5 _ e5 | b4 _ bb4 a4 g4 _ e4 _ | c5 ~ e5 _ ~ g5 _ bb5 | a5 _ f#5 d#5 b4 _ _ _ | b4 ~ e5 _ ~ g5 _ e5 | g5 _ f#5 e5 b4 _ g4 _ | g4 bb4 c5 e5 d#5 _ b4 _ | e5 _ ~ b4 e5 _ ~ ~');
    const b = chart('Am6 | Am6 | Em | Em | F#7 | F#7 | B7 | B7');
    const bt = tune('a5 _ _ e5 c5 _ a4 _ | c5 e5 a5 c6 b5 a5 e5 c5 | g5 _ _ e5 b4 _ g4 _ | b4 e5 g5 b5 a5 g5 e5 b4 | a#4 c#5 e5 f#5 ~ e5 c#5 _ | a#5 _ f#5 e5 c#5 _ _ _ | b4 d#5 f#5 a5 ~ f#5 d#5 _ | a5 _ f#5 _ d#5 _ b4 _');
    const base = (ch: Chord[][]) => [p('bass', walk(ch, 40), 0.9, 0, 0, 0.75), p('piano', comp(ch, '~ x ~ x', 62), 0.42, -0.2, 0, 0.4), ...swingKit(ch.length, 0.6)];
    const stabs = (ch: Chord[][]) => p('brass', comp(ch, '[~ x] ~ ~ x', 64), 0.42, -0.15, 0, 0.35);
    return { bpm: 192, beats: 4, swing: 0.62, wet: 0.28, sections: [
      [...base(a), p('mute', at, 0.7, 0.1)], [...base(a), p('mute', at, 0.65, 0.1), p('trombone', at, 0.5, -0.15, -1), stabs(a)], [...base(b), p('alto', bt, 0.62, 0.15), stabs(b)], [...base(a), p('trumpet', at, 0.6, 0.1), p('trombone', at, 0.5, -0.15, -1), stabs(a)],
      [...base(a), p('tenor', solo(a, 17, 8, 57, 76), 0.65, 0.1)], [...base(a), p('trumpet', solo(a, 29, 8, 67, 84), 0.55, 0.1), stabs(a)], [...base(b), p('brass', bt, 0.55, 0), p('trombone', oompah(b, 4, 47), 0.45, -0.2)],
    ] };
  },
  jack: () => {
    const a = chart('C | C | G7 | C | C | D7 | G7 | C');
    const at = tune('g5 f#5 g5 e5 c5 _ e5 _ | g5 f#5 g5 a5 g5 _ e5 _ | f5 e5 f5 d5 b4 _ d5 _ | e5 d#5 e5 g5 c5 _ ~ ~ | c5 e5 g5 c6 b5 a5 g5 e5 | f#5 a5 c6 a5 f#5 _ d5 _ | g5 a5 b5 g5 f5 d5 b4 g4 | c5 _ g4 _ c5 _ ~ ~');
    const b = chart('Cm | G7 | Cm | Ab7 | Fm | Cm | D7 | G7');
    const bt = tune('c5 eb5 g5 eb5 c5 _ g4 _ | b4 d5 f5 d5 b4 _ g4 _ | c5 d5 eb5 f5 g5 _ c6 _ | ab5 gb5 eb5 c5 ab4 _ _ _ | f5 ab5 c6 ab5 f5 _ c5 _ | eb5 g5 c6 g5 eb5 _ c5 _ | d5 f#5 a5 c6 a5 f#5 d5 c5 | b4 d5 g5 f5 d5 b4 g4 ~');
    const base = (ch: Chord[][]) => [p('tuba', oompah(ch, 4, 40), 0.7, 0, 0, 0.6), p('accordion', comp(ch, '~ x ~ x', 62), 0.42, -0.2, 0, 0.35), p('drums', loop(ch.length, '[bd,sd] sd [bd,sd] [sd sd]'), 0.45, 0.1), p('drums', loop(ch.length, 'crash ~ ~ ~', '~', '~', '~'), 0.25)];
    return { bpm: 178, beats: 4, swing: 0.5, wet: 0.3, sections: [
      [...base(a), p('calliope', at, 0.5, 0.1)], [...base(a), p('xylo', at, 0.62, 0.2), p('piccolo', at, 0.36, -0.1)], [...base(b), p('clarinet', bt, 0.62, 0.1), p('trombone', oompah(b, 4, 48), 0.45, -0.2)], [...base(a), p('calliope', at, 0.46, 0.1), p('xylo', at, 0.5, 0.25)],
      [...base(b), p('trumpet', bt, 0.52, 0.1), p('xylo', arp(b, 8, 79), 0.42, 0.3)], [...base(a), p('xylo', solo(a, 41, 8, 72, 96), 0.55, 0.2), p('brass', comp(a, 'x ~ ~ [~ x]', 64), 0.35, -0.1, 0, 0.4)], [...base(a), p('calliope', at, 0.46, 0.1), p('piccolo', at, 0.36, 0.2), p('brass', pad(a, 60), 0.3)],
    ] };
  },
  stitcher: () => {
    const needle = (ch: Chord[][]) => ch.map((bar) => { const v = comp([bar], 'x', 60)[0]!.match(/\d+/g)!.map(Number); const [x, y, z] = v as [number, number, number]; return `${x} ${y} ${z} ${y} ${x + 12} ${z} ${y} ${z} ${x} ${y} ${z} ${y} ${x + 12} ${z} ${y} ${z}`; });
    const base = (ch: Chord[][]) => [p('bass', ch.map((bar) => { const r = comp([bar], 'x', 36)[0]!.match(/\d+/)![0]; return `${r} ${r} [${r} ${r}] ${r}`; }), 0.9, 0, 0, 0.6), p('piano', needle(ch), 0.46, -0.2, 0, 0.7), p('drums', loop(ch.length, 'bd [~ bd] bd ~', 'bd [~ bd] bd [bd bd]'), 0.7), p('drums', loop(ch.length, '~ sd ~ sd'), 0.5), p('drums', loop(ch.length, '[wood block]*8'), 0.24, 0.35)];
    const low = (ch: Chord[][]) => p('strings', pad(ch, 50), 0.4);
    return { bpm: 160, beats: 4, swing: 0.5, wet: 0.45, sections: [
      [...base(T.minor), low(T.minor)], [...base(T.minor), low(T.minor), p('trumpet', T.minorTune, 0.55, 0.1), p('trombone', T.minorTune, 0.55, -0.1, -1)], [...base(T.minorB), p('strings', T.minorBTune, 0.6, 0.1), p('choir', pad(T.minorB, 60), 0.4)],
      [...base(T.minor), low(T.minor), p('violin', solo(T.minor, 13, 16, 67, 88), 0.5, 0.15)], [...base(T.minor), low(T.minor), p('brass', T.minorTune, 0.6), p('choir', pad(T.minor, 63), 0.42)], [...base(T.minorB), p('strings', T.minorBTune, 0.62, 0.1), p('trumpet', T.minorBTune, 0.42, -0.1), p('choir', pad(T.minorB, 60), 0.4)],
      // Everything stops but the needle, and the lullaby shows through.
      [p('piano', needle(T.minor), 0.4, -0.2, 0, 0.7), p('musicbox', T.minorTune, 0.65, 0.1, 1), p('drums', loop(8, '[wood block]*8'), 0.24, 0.35)],
    ] };
  },
  mothking: () => {
    const a = chart('Am | Am | E7 | E7 | E7 | E7 | Am | Am | Dm | Dm | Am | Am | B7 | E7 | Am | Am');
    const at = tune('a4 _ c5 _ e5 _ | a5 _ _ g#5 a5 _ | g#5 _ e5 _ b4 _ | d5 _ _ _ _ _ | b4 _ d5 _ g#5 _ | b5 _ _ a5 g#5 _ | a5 _ e5 _ c5 _ | a4 _ _ _ ~ ~ | d5 _ f5 _ a5 _ | d6 _ _ c6 a5 _ | c6 _ a5 _ e5 _ | c5 _ _ _ _ _ | d#5 _ f#5 _ a5 _ | g#5 _ b5 _ d5 _ | c5 _ b4 _ a4 _ | a4 _ _ _ ~ ~');
    const b = chart('F | C | Dm | Am | Bb | Am | E7 | E7');
    const bt = tune('c5 _ _ _ f5 _ | e5 _ _ _ g5 _ | f5 _ _ e5 d5 _ | e5 _ _ _ c5 _ | d5 _ f5 _ bb5 _ | a5 _ e5 _ c5 _ | b4 _ e5 _ g#5 _ | b5 _ g#5 _ e5 _');
    const base = (ch: Chord[][]) => [...waltz(ch, 'pizz', 0.6), p('church', pad(ch, 53), 0.3), p('drums', loop(ch.length, 'bd [~ sd] sd'), 0.45), p('timp', oompah(ch, 3, 41), 0.45)];
    return { bpm: 196, beats: 3, swing: 0.5, wet: 0.6, sections: [
      [...base(a), p('strings', at, 0.6, 0.1)], [...base(b), p('choir', bt, 0.6), p('strings', arp(b, 6, 69), 0.36, 0.25)], [...base(a), p('violin', at, 0.55, 0.15), p('trumpet', at, 0.42, -0.1), p('celesta', arp(a, 6, 81), 0.32, 0.35)],
      [...base(b), p('trombone', bt, 0.55, -0.1, -1), p('choir', pad(b, 62), 0.42), p('violin', solo(b, 7, 6, 72, 93), 0.42, 0.2)], [...base(a), p('strings', at, 0.6, 0.1), p('brass', at, 0.44, -0.1), p('choir', pad(a, 60), 0.4), p('bells', loop(16, 'a4 ~ ~', '~', '~', '~'), 0.4)],
    ] };
  },
  mini: () => {
    const a = chart('G7 | G7 | G7 | G7 | C7 | C7 | G7 | G7 | D7 | C7 | G7 | D7');
    const at = tune('~ d5 _ b4 d5 _ e5 _ | d5 b4 g4 _ ~ ~ ~ ~ | ~ d5 _ b4 d5 _ e5 _ | f5 _ d5 b4 g4 _ _ _ | ~ e5 _ c5 e5 _ g5 _ | bb5 _ g5 e5 c5 _ _ _ | ~ d5 _ b4 d5 _ e5 _ | d5 b4 g4 _ ~ ~ ~ ~ | f#5 _ a5 f#5 d5 _ c5 _ | e5 _ g5 e5 c5 _ bb4 _ | b4 d5 g5 b4 d5 g5 d5 b4 | a4 _ c5 _ f#5 _ d5 _');
    const boogie = a.map((bar) => { const n = Number(comp([bar], 'x', 42)[0]!.match(/\d+/)![0]); const r = [n, n - 12].map((q) => q).find((q) => (q - bar[0]!.root) % 12 === 0) ?? 36 + bar[0]!.root; return [r, r + 4, r + 7, r + 9, r + 10, r + 9, r + 7, r + 4].join(' '); });
    const base = [p('honky', boogie, 0.55, -0.15, 0, 0.7), p('bass', walk(a, 40), 0.75, 0, 0, 0.75), ...swingKit(12, 0.6)];
    return { bpm: 204, beats: 4, swing: 0.64, wet: 0.25, sections: [
      [...base, p('tenor', at, 0.66, 0.1)], [...base, p('tenor', at, 0.6, 0.1), p('bari', at, 0.5, -0.15, -1), p('brass', comp(a, '~ ~ [~ x] ~', 65), 0.4, 0.2, 0, 0.35)], [...base, p('honky', solo(a, 19, 8, 70, 91), 0.6, 0.15)], [...base, p('trumpet', solo(a, 37, 8, 67, 85), 0.52, 0.1), p('bari', comp(a, 'x ~ [~ x] ~', 50), 0.4, -0.15, 0, 0.4)],
    ] };
  },

  // ---- the Music Box: one comb, turning, and a tune that never quite gets home before it starts again.
  musicbox: () => {
    const a = chart('D | A7 | Bm | F#7 | G | D | E7 | A7');
    const at = tune('f#5 _ a5 _ d6 _ | c#6 _ a5 _ g5 _ | f#5 _ d5 _ b5 _ | a#5 _ _ _ f#5 _ | g5 _ b5 _ d6 _ | a5 _ f#5 _ d5 _ | g#5 _ b5 _ e5 _ | a5 _ g5 _ e5 _');
    const b = chart('Bm | F#7 | Bm | D7 | G | Gm | D | A7');
    const bt = tune('d6 _ _ _ b5 _ | c#6 _ _ _ a#5 _ | b5 _ f#5 _ d5 _ | c6 _ _ a5 f#5 _ | b5 _ g5 _ d5 _ | bb5 _ g5 _ d5 _ | a5 _ f#5 _ d5 _ | e5 _ g5 _ c#5 _');
    const base = (ch: Chord[][]) => [p('pizz', oompah(ch, 3, 43), 0.5, -0.1, 0, 0.5), p('harp', comp(ch, '~ x x', 60), 0.3, -0.3, 0, 0.5), p('drums', loop(ch.length, '~ tri ~', '~', '~', '~'), 0.14, 0.4)];
    return { bpm: 138, beats: 3, swing: 0.5, wet: 0.6, sections: [
      [p('musicbox', at, 0.62, 0.1), p('musicbox', arp(a, 6, 64), 0.3, -0.25)], [...base(a), p('musicbox', at, 0.6, 0.1), p('celesta', arp(a, 6, 76), 0.24, 0.35)],
      [...base(b), p('flute', bt, 0.45, 0.15), p('musicbox', arp(b, 6, 76), 0.32, 0.3)], [...base(a), p('celesta', at, 0.55, 0.1), p('strings', pad(a, 57), 0.24), p('musicbox', at, 0.34, -0.2, 1)],
      [...base(b), p('clarinet', bt, 0.48, -0.1), p('celesta', arp(b, 6, 79), 0.26, 0.35), p('strings', pad(b, 57), 0.22)],
    ] };
  },
  // ---- the Windowsill: a hornpipe with the window open.
  sill: () => {
    const a = chart('G | D7 | G | C | G | Em | A7 D7 | G');
    const at = tune('g5 _ b5 g5 d5 _ b4 d5 | c5 _ d5 e5 f#5 _ a5 _ | g5 _ b5 d6 b5 _ g5 _ | e5 _ g5 e5 c5 _ _ _ | d5 _ g5 b5 a5 _ g5 _ | e5 _ g5 _ b5 _ _ _ | a5 g5 e5 c#5 d5 _ f#5 _ | g5 _ b4 d5 g4 _ ~ ~');
    const b = chart('Em | Bm | C | G | Am | Em | A7 | D7');
    const bt = tune('b5 _ _ g5 e5 _ g5 _ | d5 _ _ f#5 b4 _ _ _ | e5 _ g5 _ c6 _ b5 a5 | b5 _ g5 _ d5 _ _ _ | c6 _ _ a5 e5 _ a5 _ | g5 _ _ b5 e5 _ _ _ | c#5 _ e5 _ a5 _ g5 _ | f#5 _ a5 _ d5 _ ~ ~');
    const base = (ch: Chord[][]) => [p('bass', oompah(ch, 4, 40), 0.75, 0, 0, 0.7), p('nylon', comp(ch, '~ x ~ x', 60), 0.42, -0.3, 0, 0.4), p('drums', loop(ch.length, 'wood ~ block ~', 'wood ~ block [~ wood]'), 0.22, 0.3), brushes(ch.length, 0.3)];
    return { bpm: 132, beats: 4, swing: 0.6, wet: 0.45, sections: [
      [...base(a), p('whistle', at, 0.42, 0.15)], [...base(a), p('accordion', at, 0.52, 0.1), p('whistle', at, 0.26, 0.25)], [...base(b), p('violin', bt, 0.52, -0.1), p('accordion', pad(b, 60), 0.24, 0.25)],
      [...base(a), p('flute', at, 0.52, 0.15), p('pizz', arp(a, 8, 67), 0.28, -0.3)], [...base(b), p('accordion', bt, 0.5, 0.1), p('violin', bt, 0.34, -0.2), p('glock', loop(8, 'g6 ~ ~ ~', '~'), 0.14, 0.4)], [...base(a), p('violin', solo(a, 23, 8, 67, 86), 0.5, -0.1), p('accordion', pad(a, 60), 0.22, 0.2)],
    ] };
  },
  // ---- the ballerina: a waltz wound two turns past where it should have stopped.
  prima: () => {
    const a = chart('Dm | Dm | A7 | A7 | Gm | Dm | E7 | A7 | Dm | D7 | Gm | Gm | Dm | A7 | Dm | A7');
    const at = tune('d5 _ f5 _ a5 _ | d6 _ _ c#6 d6 _ | c#6 _ a5 _ e5 _ | g5 _ _ _ _ _ | bb5 _ g5 _ d5 _ | a5 _ f5 _ d5 _ | g#5 _ b5 _ e5 _ | a5 _ _ g5 e5 c#5 | d5 _ f5 _ a5 _ | f#5 _ a5 _ c6 _ | bb5 _ _ a5 g5 _ | d5 _ g5 _ bb5 _ | a5 _ f5 _ d5 _ | c#5 _ e5 _ g5 _ | d5 _ _ _ a4 _ | c#5 e5 g5 a5 _ _');
    const b = chart('F | C7 | F | D7 | Gm | Dm | A7 | A7');
    const bt = tune('a5 _ c6 _ f5 _ | g5 _ bb5 _ e5 _ | f5 _ a5 _ c6 _ | c6 _ a5 _ f#5 _ | d6 _ bb5 _ g5 _ | d6 _ a5 _ f5 _ | c#6 _ a5 _ e5 _ | g5 _ e5 _ c#5 _');
    const base = (ch: Chord[][]) => [...waltz(ch, 'pizz', 0.6), p('strings', pad(ch, 55), 0.28), p('drums', loop(ch.length, 'bd [~ sd] sd', 'bd sd [sd sd]'), 0.36), p('drums', loop(ch.length, 'tri ~ ~', '~'), 0.16, 0.4)];
    return { bpm: 206, beats: 3, swing: 0.5, wet: 0.45, sections: [
      [p('musicbox', at, 0.62, 0.1), p('pizz', oompah(a, 3, 43), 0.5)], [...base(a), p('violin', at, 0.6, 0.1), p('musicbox', arp(a, 6, 74), 0.28, 0.3)], [...base(b), p('strings', bt, 0.58, 0.1), p('flute', bt, 0.4, 0.25)],
      [...base(a), p('clarinet', at, 0.54, -0.1), p('celesta', arp(a, 6, 79), 0.3, 0.35)], [...base(b), p('violin', solo(b, 13, 6, 72, 93), 0.5, 0.15), p('trombone', oompah(b, 3, 48), 0.36, -0.2)],
      [...base(a), p('strings', at, 0.56, 0.1), p('trumpet', at, 0.36, -0.1), p('musicbox', at, 0.36, 0.3, 1), p('timp', oompah(a, 3, 41), 0.34)],
    ] };
  },
  // ---- the weathercock: the hornpipe again, in a gale.
  vane: () => {
    const a = chart('Em | Em | D | D | Em | C | Am B7 | Em');
    const at = tune('e5 b4 e5 g5 f#5 e5 b4 g4 | e5 _ g5 b5 e6 _ b5 _ | d5 a4 d5 f#5 a5 f#5 d5 a4 | d5 _ f#5 a5 d6 _ a5 _ | e5 b4 e5 g5 b5 a5 g5 f#5 | e5 _ g5 c6 b5 _ g5 _ | a5 c6 e6 c6 b5 a5 f#5 d#5 | e5 _ b4 _ e5 _ ~ ~');
    const b = chart('G | D7 | Em | Bm | C | G | A7 | B7');
    const bt = tune('b5 _ d6 b5 g5 _ d5 _ | a5 _ c6 a5 f#5 _ d5 _ | g5 _ b5 g5 e5 _ b4 _ | f#5 _ b5 f#5 d5 _ b4 _ | e5 g5 c6 _ b5 _ a5 _ | g5 _ b5 _ d6 _ _ _ | c#6 _ a5 _ g5 _ e5 _ | d#5 f#5 a5 b5 a5 f#5 d#5 b4');
    const base = (ch: Chord[][]) => [p('tuba', oompah(ch, 4, 40), 0.66, 0, 0, 0.6), p('accordion', comp(ch, '~ x ~ x', 62), 0.42, -0.25, 0, 0.35), p('banjo', comp(ch, 'x x x x', 60), 0.26, 0.35, 0, 0.4), p('drums', loop(ch.length, 'bd [sd sd] bd sd', 'bd [sd sd] bd [sd sd]'), 0.46), p('drums', loop(ch.length, 'crash ~ ~ ~', '~', '~', '~'), 0.2)];
    return { bpm: 188, beats: 4, swing: 0.54, wet: 0.35, sections: [
      [...base(a), p('violin', at, 0.62, 0.1)], [...base(a), p('violin', at, 0.56, 0.1), p('piccolo', at, 0.34, 0.25), p('brass', comp(a, 'x ~ ~ [~ x]', 60), 0.32, -0.1, 0, 0.4)], [...base(b), p('trumpet', bt, 0.52, 0.1), p('strings', pad(b, 57), 0.26)],
      [...base(a), p('accordion', at, 0.56, -0.05), p('whistle', at, 0.3, 0.2, 0)], [...base(b), p('violin', solo(b, 27, 8, 69, 90), 0.56, 0.1), p('timp', oompah(b, 4, 41), 0.36)], [...base(a), p('brass', at, 0.42, 0, -1), p('violin', at, 0.56, 0.1), p('piccolo', at, 0.32, 0.25)],
    ] };
  },
  // ---- whoever is behind the patch: a tango in soft shoes, with a dance beat for a heart.
  secret: () => {
    const a = chart('Cm | Cm | G7 | G7 | Fm | Cm | D7 | G7');
    const at = tune('g4 ~ c5 eb5 ~ d5 c5 ~ | g5 _ _ eb5 c5 _ ~ ~ | f5 ~ d5 b4 ~ ab4 g4 ~ | b4 _ d5 _ f5 _ ~ ~ | ab5 ~ f5 c5 ~ eb5 f5 ~ | g5 _ eb5 _ c5 _ ~ ~ | f#5 ~ a5 f#5 ~ d5 c5 ~ | b4 _ d5 f5 g5 _ ~ ~');
    const b = chart('Ab | Eb | Fm | C7 | Fm | Cm | D7 | G7');
    const bt = tune('c5 _ eb5 _ ab5 _ g5 _ | g5 _ _ _ bb4 _ eb5 _ | ab5 _ f5 _ c5 _ f5 _ | e5 _ g5 _ bb5 _ _ _ | ab5 _ _ g5 f5 _ c5 _ | eb5 _ _ d5 c5 _ g4 _ | f#5 _ a5 _ c6 _ a5 _ | g5 _ f5 _ d5 _ b4 _');
    const beat = (n: number) => [p('drums', loop(n, 'bd*4'), 0.72), p('drums', loop(n, '~ rim ~ rim', '~ rim ~ [rim ~ ~ rim]'), 0.46, 0.1), p('drums', loop(n, 'shake(5,8)'), 0.24, -0.3)];
    const base = (ch: Chord[][]) => [...beat(ch.length), p('bass', walk(ch, 38), 0.85, 0, 0, 0.6), p('accordion', comp(ch, '[x ~] [~ x] x x', 60), 0.36, -0.2, 0, 0.35)];
    return { bpm: 122, beats: 4, swing: 0.6, wet: 0.35, sections: [
      [...beat(8), p('bass', walk(a, 38), 0.85, 0, 0, 0.6), p('pizz', at, 0.6, 0.1)], [...base(a), p('clarinet', at, 0.6, 0.1), p('pizz', at, 0.34, -0.2, 1)], [...base(b), p('violin', bt, 0.56, 0.1), p('strings', pad(b, 57), 0.22)],
      [...base(a), p('mute', at, 0.56, 0.1), p('vibes', arp(a, 8, 67), 0.26, 0.35)], [p('accordion', comp(a, '[x ~] [~ x] x x', 60), 0.36, -0.2, 0, 0.35), p('bass', walk(a, 38), 0.8), p('clarinet', solo(a, 33, 8, 65, 86), 0.56, 0.1), p('drums', loop(8, 'shake(5,8)'), 0.26)], [...base(b), p('accordion', bt, 0.46, 0.05), p('violin', bt, 0.42, 0.2, 0), p('brass', comp(b, 'x ~ ~ [~ x]', 62), 0.3, -0.1, 0, 0.4)],
    ] };
  },
  // ---- the Hatbox's own song. music.py's file for this one lives in mods/hatbox, as an example of a pack that brings music.
  parade: () => {
    const a = chart('F | F | C7 | C7 | F | D7 | G7 C7 | F');
    const at = tune('f5 ~ a5 ~ c6 _ a5 ~ | f5 a5 g5 f5 d5 _ c5 ~ | e5 ~ g5 ~ bb5 _ g5 ~ | e5 g5 f5 e5 c5 _ _ ~ | f5 ~ a5 ~ c6 _ d6 ~ | c6 a5 f#5 a5 d5 _ _ ~ | b5 g5 f5 d5 bb5 g5 e5 c5 | f5 _ c5 _ f5 _ ~ ~');
    const base = (ch: Chord[][]) => [p('tuba', oompah(ch, 4, 41), 0.62, 0, 0, 0.6), p('clarinet', comp(ch, '~ x ~ x', 62), 0.34, -0.25, 0, 0.35), p('drums', loop(ch.length, '[bd,hh] sd bd [sd sd]'), 0.36)];
    return { bpm: 126, beats: 4, swing: 0.6, wet: 0.35, sections: [
      [...base(a), p('piccolo', at, 0.4, 0.15)], [...base(a), p('mute', at, 0.56, 0.1), p('glock', arp(a, 4, 77), 0.2, 0.35)],
    ] };
  },

  // ---- stings
  win: () => {
    const a = chart('F | G7 | C | C6');
    return { bpm: 176, beats: 4, swing: 0.6, wet: 0.35, sting: true, sections: [[
      p('trumpet', tune('a5 _ f5 a5 c6 _ a5 _ | b5 a5 g5 f5 d5 _ b4 _ | c5 e5 g5 e5 c6 _ g5 _ | c6 _ ~ ~ ~ ~ ~ ~'), 0.6, 0.1), p('clarinet', tune('f5 _ c5 f5 a5 _ f5 _ | g5 f5 d5 b4 g4 _ g4 _ | g4 c5 e5 c5 g5 _ e5 _ | e5 _ ~ ~ ~ ~ ~ ~'), 0.5, -0.15),
      ...stride(a, 'honky', 0.55), p('drums', tune('bd sd bd [sd sd] | bd sd bd [sd sd] | bd [sd sd] bd [sd sd sd] | [bd,crash] ~ ~ ~'), 0.6),
    ]] };
  },
  lose: () => ({ bpm: 92, beats: 4, swing: 0.6, wet: 0.5, sting: true, sections: [[
    p('trombone', tune('g4 _ gb4 _ f4 _ e4 _ | eb4 _ _ _ ~ ~ ~ ~'), 0.62), p('bassoon', tune('c4 _ b3 _ bb3 _ a3 _ | c3 _ _ _ ~ ~ ~ ~'), 0.5, 0, -1), p('timp', tune('~ | [c2 c2 c2 c2 c2 c2 c2 c2]@2 ~ ~'), 0.4),
  ]] }),
};
export const SONGS = Object.fromEntries(Object.entries(songs).map(([id, make]) => [id, make()]));
void every;
