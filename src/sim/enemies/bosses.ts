import {
  blasts, burst, charge, curtain, fan, gale, grab, hose, leap, meteors, noose, rings, rite, seams, spiral, spokes, stitches, summon, sweep, thrust, whirl, type BossTable,
} from './boss.ts';
import { STRAYS } from './strays.ts';

/**
 * The cast. To add an attack, add an entry built from the kit in boss.ts: the pose, tell, sound
 * and bot tests all follow from the move itself. Pink always means parryable.
 */
export const BOSSES: BossTable = {
  ...STRAYS,
  // ---------------------------------------------------------------- the Drawer
  baron: {
    name: 'Baron Pincushion', title: 'Keeper of the Red Thread', hp: 1150, poise: 100, radius: 78, speed: 135, power: 1, keep: 150, buttons: 260, wake: 110,
    phases: [0.5], enter: ['burst'],
    moves: {
      swipe: sweep(235, 1.15, 20, { chain: { to: 'backhand', phase: 2, odds: 0.65 } }),
      backhand: sweep(250, 1.3, 28, { pink: true, weight: 0 }),
      thrust: thrust(340, 30, { pink: true }),
      skewer: thrust(300, 10, { pin: true, weight: 2, cooldown: 620, windup: 52 }),
      fan: fan('pin', 5, 0.23, 400, { volleys: 2, odd: 1 }),
      slam: leap(165, 34),
      roll: charge(660, 26),
      burst: burst('pin', 15, 3, 290),
    },
  },
  // ---------------------------------------------------------------- the Washing Line
  mangle: {
    name: 'Madame Mangle', title: 'Wringer of the Blue Thread', hp: 1500, poise: 110, radius: 84, speed: 125, power: 1.12, keep: 160, buttons: 420, wake: 110,
    phases: [0.55], enter: ['flood'],
    moves: {
      paddle: sweep(240, 1.05, 21, { chain: { to: 'slap', phase: 1, odds: 0.4 } }),
      slap: sweep(255, 1.25, 27, { pink: true, weight: 0 }),
      crack: thrust(430, 24, { windup: 36, dash: 0, width: 0.12, cooldown: 110 }),
      suds: fan('bubble', 7, 0.42, 165, { home: 0.011, r: 21, life: 340, damage: 13, cooldown: 300 }),
      sheets: seams(5, 46, 24, { parallel: true, gap: 15 }),
      gust: gale(135, 14, 170, { kind: 'card' }),
      wring: grab(640, 14),
      flood: blasts(9, 74, 10, { kind: 'puddle', life: 560, phase: 2, cooldown: 800 }),
      cycle: whirl(320, 24, 160),
    },
  },
  // ---------------------------------------------------------------- the Pantry
  kettle: {
    name: 'Chef Kettleblack', title: 'Stoker of the Gold Thread', hp: 1480, poise: 110, radius: 86, speed: 115, power: 1.04, keep: 165, buttons: 420, wake: 110,
    phases: [0.55], enter: ['spill'],
    moves: {
      ladle: sweep(235, 1.1, 22, { chain: { to: 'pan', phase: 1, odds: 0.45 } }),
      pan: sweep(250, 1.2, 29, { pink: true, weight: 0 }),
      spout: hose(400, 0.25, 12, 90),
      burners: blasts(8, 92, 24, { waves: 2 }),
      lid: fan('lid', 1, 0, 460, { bounce: 4, r: 32, life: 330, damage: 24, cooldown: 240 }),
      whistle: rings(2, 17, 36),
      boil: rite('soak', 100, 230, { weight: 4 }),
      hop: leap(180, 32),
      spill: charge(600, 25, { trail: 'fire', phase: 2, bonk: false }),
      roast: blasts(7, 86, 12, { kind: 'fire', life: 420, phase: 2, cooldown: 700 }),
    },
  },
  // ---------------------------------------------------------------- the Attic
  jack: {
    name: 'Jolly Jack', title: 'Springer of the Green Thread', hp: 2100, poise: 120, radius: 74, speed: 160, power: 1.3, keep: 170, buttons: 640, wake: 120,
    phases: [0.55], enter: ['confetti'],
    moves: {
      slapstick: sweep(225, 1.2, 20, { windup: 30, chain: { to: 'encore', phase: 1, odds: 0.5 } }),
      encore: sweep(245, 1.3, 27, { pink: true, weight: 0, windup: 60 }),
      boing: thrust(450, 28, { pink: true, windup: 38, dash: 4 }),
      popup: leap(140, 26, { under: true, rings: 0, windup: 30, cooldown: 300, weight: 3, chain: { to: 'popup', phase: 2, odds: 0.35 } }),
      juggle: fan('ball', 4, 0.5, 330, { bounce: 4, r: 20, life: 420, cooldown: 360 }),
      cards: fan('card', 5, 0.2, 470, { volleys: 3, gap: 20, odd: 1, damage: 14 }),
      cymbals: rings(2, 18, 40),
      boxes: rite('pads', 62, 420, { weight: 4 }),
      confetti: spiral('card', 3, 170, 270),
      presents: blasts(7, 104, 30, { delay: 74, phase: 2 }),
    },
  },
  // ---------------------------------------------------------------- the Machine
  stitcher: {
    name: 'The Great Stitcher', title: 'She Who Cannot Stop', hp: 2900, poise: 150, radius: 104, speed: 105, power: 1.5, keep: 200, buttons: 1200, wake: 130,
    phases: [0.68, 0.34], enter: ['feed', 'overlock'],
    moves: {
      arm: sweep(280, 1.05, 21, { chain: { to: 'return', phase: 1, odds: 0.5 } }),
      return: sweep(295, 1.25, 28, { pink: true, weight: 0 }),
      stitchline: stitches(10, 58, 24, {}),
      presser: leap(200, 32),
      shears: thrust(420, 28, { pink: true, chain: { to: 'shears2', phase: 2, odds: 0.7 } }),
      shears2: thrust(430, 26, { pink: true, weight: 0, windup: 30 }),
      seam: seams(4, 40, 24),
      tether: rite('tether', 58, 260, { weight: 4 }),
      bobbins: spiral('pin', 2, 150, 300, { phase: 1 }),
      feed: charge(700, 26, { phase: 2 }),
      zigzag: stitches(9, 54, 22, { lanes: 3, phase: 2 }),
      treadles: rite('pads', 60, 420, { phase: 3, weight: 4 }),
      overlock: burst('pin', 18, 4, 280, { phase: 3, gap: 30 }),
    },
  },
  // ---------------------------------------------------------------- Under the Floorboards
  mothking: {
    name: 'The Moth King', title: 'He Who Ate the Ending', hp: 2200, poise: 105, radius: 76, speed: 195, power: 1.15, keep: 210, buttons: 1500, wake: 120,
    phases: [0.6, 0.28], enter: ['eclipse', 'eclipse'],
    moves: {
      wing: sweep(250, 1.2, 20, { windup: 37, chain: { to: 'wingback', phase: 1, odds: 0.55 } }),
      wingback: sweep(265, 1.3, 27, { pink: true, weight: 0, windup: 46 }),
      dive: charge(820, 26, { windup: 38, bonk: false, cooldown: 200, chain: { to: 'dive', phase: 2, odds: 0.5 } }),
      dust: fan('dust', 9, 0.17, 240, { r: 17, volleys: 2, gap: 24, damage: 15 }),
      flutter: rings(2, 17, 38),
      cocoon: thrust(330, 9, { pin: true, weight: 3, cooldown: 560 }),
      moonbeam: rite('soak', 92, 220, { weight: 3 }),
      lanterns: rite('pads', 46, 400, { phase: 2, weight: 3 }),
      swarm: summon('moth', 2),
      gale: gale(120, 14, 150, { pull: true, kind: 'dust', phase: 2 }),
      eclipse: spiral('dust', 3, 170, 225, { r: 14, gap: 9, damage: 13 }),
    },
  },
  // ---------------------------------------------------------------- mini-bosses
  biglint: {
    name: 'Big Lint', title: 'What the Drawer Forgot', hp: 640, poise: 75, radius: 62, speed: 165, power: 1, keep: 120, buttons: 120, wake: 80,
    phases: [], enter: [], mini: true,
    moves: {
      pounce: leap(140, 24, { ring: 13 }),
      tumble: charge(600, 20),
      shed: fan('dust', 6, 0.3, 230, { r: 16, damage: 12 }),
      litter: summon('lint', 2),
      cuff: sweep(180, 1.2, 16, { windup: 40 }),
    },
  },
  snapper: {
    name: 'Snapper', title: 'Terror of the Peg Basket', hp: 1050, poise: 90, radius: 60, speed: 175, power: 1.3, keep: 130, buttons: 180, wake: 80,
    phases: [], enter: [], mini: true,
    moves: {
      bite: thrust(290, 24, { pink: true, windup: 36, chain: { to: 'tail', phase: 1, odds: 0.5 } }),
      tail: sweep(210, Math.PI, 18, { windup: 40, recover: 58 }),
      rush: charge(740, 22),
      spit: fan('shot', 5, 0.2, 420, {}),
    },
  },
  marshal: {
    name: 'The Mousetrap Marshal', title: 'Baited, and Waiting', hp: 1100, poise: 100, radius: 62, speed: 140, power: 1.3, keep: 130, buttons: 180, wake: 80,
    phases: [], enter: [], mini: true,
    moves: {
      snap: sweep(215, 1.5, 30, { windup: 54 }),
      latch: sweep(225, 0.9, 24, { pink: true, windup: 40, weight: 3 }),
      bait: blasts(6, 80, 22, { delay: 66 }),
      hop: leap(140, 26, { ring: 14 }),
      clamp: grab(600, 12, { weight: 2 }),
    },
  },
  crackjaw: {
    name: 'Sergeant Crackjaw', title: 'Late of the Toy Box Guard', hp: 1350, poise: 100, radius: 62, speed: 150, power: 1.12, keep: 140, buttons: 260, wake: 80,
    phases: [], enter: [], mini: true,
    moves: {
      sabre: sweep(220, 1.1, 20, { windup: 36, chain: { to: 'riposte', phase: 1, odds: 0.6 } }),
      riposte: sweep(230, 1.2, 25, { pink: true, weight: 0, windup: 42 }),
      crunch: thrust(330, 27, { pink: true }),
      volley: fan('shot', 6, 0.14, 520, { volleys: 2, gap: 24 }),
      stamp: rings(2, 16, 34),
      reveille: summon('soldier', 2),
    },
  },

  // ================================================================ out of the steamer trunk
  // ---------------------------------------------------------------- the Snow Globe
  tusk: {
    name: 'Commodore Tusk', title: 'Last Ship Out of the Ice', hp: 1500, poise: 125, radius: 88, speed: 115, power: 1.05, keep: 165, buttons: 420, wake: 120,
    phases: [0.55], enter: ['icebreaker'],
    moves: {
      cutlass: sweep(245, 1.1, 21, { chain: { to: 'salute', phase: 1, odds: 0.45 } }),
      salute: sweep(260, 1.25, 28, { pink: true, weight: 0 }),
      tusks: thrust(380, 27, { pink: true }),
      bellyflop: leap(195, 32),
      slide: charge(780, 25, { trail: 'puddle', cooldown: 460 }),
      snowballs: fan('ice', 3, 0.34, 360, { r: 22, volleys: 3, gap: 20, odd: 1, damage: 16 }),
      broadside: curtain('ice', 17),
      whiteout: gale(140, 13, 170, { kind: 'ice' }),
      allhands: rite('soak', 96, 230, { weight: 3 }),
      icebreaker: spokes(7, 30, 23, { phase: 2, waves: 3 }),
    },
  },
  // ---------------------------------------------------------------- the Spice Desert
  cayenne: {
    name: 'Duchess Cayenne', title: 'The Hottest Thing in the Jar', hp: 1350, poise: 100, radius: 76, speed: 185, power: 1.02, keep: 175, buttons: 420, wake: 110,
    phases: [0.55], enter: ['flambe'],
    moves: {
      pincer: sweep(215, 1.15, 18, { windup: 32, chain: { to: 'nip', phase: 1, odds: 0.55 } }),
      nip: sweep(235, 1.3, 25, { pink: true, weight: 0, windup: 46 }),
      sting: thrust(450, 27, { windup: 40, dash: 3, chain: { to: 'sting', phase: 2, odds: 0.4 } }),
      stitchup: thrust(310, 9, { pin: true, weight: 2, cooldown: 620, windup: 50 }),
      burrow: leap(150, 25, { under: true, rings: 0, windup: 30, cooldown: 300, chain: { to: 'burrow', phase: 2, odds: 0.4 } }),
      peppercorns: fan('seed', 9, 0.16, 380, { volleys: 2, gap: 22, damage: 13 }),
      sizzle: blasts(7, 82, 11, { kind: 'fire', life: 360, cooldown: 620 }),
      sinkhole: gale(125, 12, 150, { pull: true, kind: 'seed' }),
      dishes: rite('pads', 56, 410, { weight: 3 }),
      flambe: charge(700, 24, { trail: 'fire', phase: 2, bonk: false, cooldown: 380 }),
    },
  },
  // ---------------------------------------------------------------- the Fish Tank
  octavo: {
    name: 'Professor Octavo', title: 'Doctor of Deep Water', hp: 1600, poise: 115, radius: 86, speed: 110, power: 1.05, keep: 185, buttons: 420, wake: 120,
    phases: [0.55], enter: ['eightfold'],
    moves: {
      ruler: sweep(260, 1.1, 21, { chain: { to: 'correction', phase: 1, odds: 0.45 } }),
      correction: sweep(270, 1.3, 27, { pink: true, weight: 0 }),
      pointer: thrust(420, 25, { pink: true, windup: 42, dash: 3 }),
      ink: fan('ink', 6, 0.34, 215, { r: 22, home: 0.009, life: 300, damage: 14, cooldown: 260 }),
      eightfold: stitches(8, 56, 20, { lanes: 8, weight: 3, cooldown: 420, min: 0 }),
      hug: grab(620, 12),
      bubbles: curtain('bubble', 15, { r: 21, speed: 235, gap: 92 }),
      footnotes: noose(62, 19),
      whirlpool: gale(130, 13, 160, { pull: true, kind: 'bubble', phase: 2 }),
      quiz: rite('pads', 58, 420, { weight: 3 }),
      diving: whirl(290, 22, 150),
    },
  },
  // ---------------------------------------------------------------- the Glasshouse
  flora: {
    name: 'Dame Floribunda', title: 'Twelve Encores and a Light Supper', hp: 1450, poise: 110, radius: 84, speed: 90, power: 1.05, keep: 200, buttons: 420, wake: 130,
    phases: [0.55], enter: ['finale'],
    moves: {
      whip: sweep(285, 1.0, 19, { chain: { to: 'bow', phase: 1, odds: 0.45 } }),
      bow: sweep(290, 1.25, 27, { pink: true, weight: 0 }),
      bite: thrust(470, 27, { pink: true, windup: 42, dash: 2 }),
      highnote: rings(3, 12, 40, { weight: 2, cooldown: 480 }),
      scales: fan('seed', 5, 0.26, 330, { volleys: 3, gap: 18, odd: 1, damage: 12 }),
      brambles: seams(5, 40, 21, { gap: 14 }),
      chorus: summon('sprout', 2),
      pollen: blasts(8, 80, 9, { kind: 'puddle', life: 460, cooldown: 700 }),
      aria: noose(64, 19),
      duet: rite('tether', 56, 270, { weight: 3 }),
      finale: burst('seed', 12, 2, 265, { gap: 36, damage: 12 }),
    },
  },
  // ---------------------------------------------------------------- the Paper Moon
  lune: {
    name: 'Monsieur Lune', title: 'The Man in the Paper Moon', hp: 1420, poise: 105, radius: 78, speed: 165, power: 1.05, keep: 200, buttons: 420, wake: 130,
    phases: [0.6, 0.25], enter: ['moonbeams', 'orbit'],
    moves: {
      waxing: sweep(245, 1.2, 20, { chain: { to: 'waning', phase: 1, odds: 0.5 } }),
      waning: sweep(260, 1.3, 26, { pink: true, weight: 0 }),
      crook: thrust(400, 26, { pink: true }),
      swoon: leap(170, 29),
      starfall: meteors(6, 74, 22),
      moonbeams: spokes(6, 32, 21, { cooldown: 520 }),
      lullaby: rite('soak', 92, 230, { weight: 3 }),
      hightide: gale(130, 13, 150, { pull: true, kind: 'star', phase: 2 }),
      curtaincall: curtain('star', 16, { phase: 2, waves: 3 }),
      eclipse: charge(840, 24, { phase: 2, bonk: false, cooldown: 280 }),
      orbit: spiral('star', 3, 170, 215, { gap: 9, damage: 13, r: 15 }),
    },
  },
  // ---------------------------------------------------------------- their doorkeepers
  slump: {
    name: 'Mister Slump', title: 'He Did Not Melt', hp: 980, poise: 95, radius: 64, speed: 130, power: 1.05, keep: 130, buttons: 170, wake: 80,
    phases: [], enter: [], mini: true,
    moves: {
      broom: sweep(210, 1.2, 19, { windup: 40, chain: { to: 'carrot', phase: 1, odds: 0.4 } }),
      carrot: thrust(290, 25, { pink: true, min: 0 }),
      snowball: fan('ice', 3, 0.3, 380, { r: 20, damage: 15 }),
      rollup: charge(640, 22),
      splat: leap(150, 25, { ring: 13 }),
    },
  },
  humps: {
    name: 'Old Humps', title: 'Will Not Be Hurried', hp: 1060, poise: 105, radius: 68, speed: 120, power: 1.05, keep: 140, buttons: 170, wake: 80,
    phases: [], enter: [], mini: true,
    moves: {
      kick: sweep(215, 1.3, 22, { windup: 44 }),
      pour: hose(330, 0.26, 10, 80),
      spit: fan('seed', 4, 0.22, 400, { volleys: 2, gap: 26, odd: 1, damage: 13 }),
      bolt: charge(700, 23, { cooldown: 340 }),
      stamp: rings(2, 14, 36, { cooldown: 420 }),
      butt: thrust(280, 26, { pink: true, min: 0 }),
    },
  },
  pinch: {
    name: 'Pinch', title: 'Tenant of the Third Teacup', hp: 960, poise: 90, radius: 62, speed: 165, power: 1.05, keep: 130, buttons: 170, wake: 80,
    phases: [], enter: [], mini: true,
    moves: {
      claw: sweep(205, 1.1, 18, { windup: 34, chain: { to: 'snip', phase: 1, odds: 0.55 } }),
      snip: thrust(280, 25, { pink: true, weight: 2, min: 0, windup: 40 }),
      scuttle: charge(760, 21, { cooldown: 320 }),
      teacup: whirl(260, 18, 120, { phase: 1, cooldown: 620 }),
      froth: fan('bubble', 5, 0.4, 175, { home: 0.01, r: 20, life: 280, damage: 12, cooldown: 300 }),
    },
  },
  stag: {
    name: 'Sir Stag', title: 'Champion of the Compost', hp: 900, poise: 100, radius: 64, speed: 155, power: 1.05, keep: 140, buttons: 170, wake: 80,
    phases: [], enter: [], mini: true,
    moves: {
      horns: sweep(225, 1.0, 20, { windup: 38 }),
      toss: thrust(320, 26, { pink: true, windup: 42 }),
      joust: charge(860, 24, { windup: 50, cooldown: 260 }),
      challenge: rings(2, 14, 34),
      squires: summon('sprout', 1, { cooldown: 1100 }),
      lances: stitches(8, 52, 20, { lanes: 2 }),
    },
  },
  comet: {
    name: 'Little Comet', title: 'Runs Rings Round You', hp: 880, poise: 80, radius: 54, speed: 215, power: 1, keep: 170, buttons: 170, wake: 80,
    phases: [], enter: [], mini: true,
    moves: {
      dash: charge(880, 20, { windup: 36, bonk: false, cooldown: 170, chain: { to: 'dash', phase: 1, odds: 0.45 } }),
      crash: charge(760, 22, { windup: 48, cooldown: 480 }),
      cartwheel: sweep(190, 1.4, 18, { windup: 38 }),
      tag: thrust(270, 23, { pink: true, min: 0 }),
      sparkle: burst('star', 11, 2, 260, { phase: 1, windup: 48, recover: 70, cooldown: 420, damage: 12 }),
      wish: meteors(4, 64, 18, { ripple: 9 }),
    },
  },
};
