import type { StrayKind } from '../types.ts';
import {
  blasts, burst, carom, charge, curtain, fan, gale, grab, hands, hose, leap, meteors, noose, rings, rite, seams, spiral, spokes, stitches, summon, sweep, thrust, whirl, type BossDef,
} from './boss.ts';

/** The bosses nobody has to fight. Smaller rings and shorter fights than a keeper, and each has one idea of its own. */
export const STRAYS: Record<StrayKind, BossDef> = {
  // ================================================================ out on the Patchwork
  // The floor is a clock face and she is the works.
  cuckoo: {
    name: 'Granny Quarter-Past', title: 'Shouting the Hour Since Winter', hp: 1200, poise: 95, radius: 66, speed: 120, power: 1.12, keep: 140, buttons: 220, wake: 90,
    phases: [0.5], enter: ['overtime'], mini: true, prize: { charm: 'chime', wax: 2 },
    moves: {
      pendulum: sweep(225, 1.3, 18, { windup: 40, chain: { to: 'swingback', phase: 1, odds: 0.5 } }),
      swingback: sweep(235, 1.3, 24, { pink: true, weight: 0 }),
      cuckoo: thrust(400, 23, { windup: 34, dash: 0, width: 0.13, cooldown: 150 }),
      chimes: rings(3, 13, 42, { cooldown: 420 }),
      tick: hands(2, 26, 17),
      springs: fan('spark', 3, 0.4, 330, { bounce: 2, r: 16, life: 260, damage: 13, cooldown: 280 }),
      overtime: hands(3, 26, 17, { phase: 2, gap: 7, cooldown: 620 }),
    },
  },
  // One rule: everything on this table bounces.
  eight: {
    name: 'The Black Ball', title: 'Not Until Last', hp: 1200, poise: 105, radius: 64, speed: 150, power: 1.18, keep: 150, buttons: 220, wake: 80,
    phases: [0.5], enter: ['breakoff'], mini: true, prize: { charm: 'chalk', wax: 2 },
    moves: {
      carom: carom(700, 21, 2),
      cue: thrust(360, 25, { pink: true, windup: 42 }),
      barge: sweep(200, 1.2, 18, { windup: 38 }),
      rack: fan('ball', 3, 0.36, 380, { bounce: 3, r: 19, life: 300, damage: 14, cooldown: 300 }),
      hop: leap(150, 24, { ring: 13 }),
      breakoff: burst('ball', 10, 2, 270, { bounce: 1, r: 17, life: 240, damage: 13, gap: 44 }),
      trickshot: carom(820, 21, 4, { phase: 2, cooldown: 520 }),
    },
  },
  // He is only looking for somebody.
  oddsock: {
    name: 'The Odd Sock', title: 'Last Seen in the Wash', hp: 1200, poise: 95, radius: 62, speed: 170, power: 1.05, keep: 140, buttons: 240, wake: 90,
    phases: [0.5], enter: ['tumble'], mini: true, prize: { wax: 3 },
    moves: {
      slap: sweep(220, 1.2, 18, { windup: 34, chain: { to: 'heel', phase: 1, odds: 0.5 } }),
      heel: sweep(235, 1.2, 25, { pink: true, weight: 0 }),
      stretch: thrust(430, 23, { windup: 40, dash: 2, width: 0.13 }),
      under: leap(140, 23, { under: true, rings: 0, windup: 30, cooldown: 320, chain: { to: 'under', phase: 2, odds: 0.45 } }),
      swallow: grab(600, 11),
      lint: fan('dust', 6, 0.3, 240, { r: 16, damage: 12 }),
      tumble: whirl(330, 20, 150, { cooldown: 520 }),
      others: summon('sock', 1, { phase: 2, cooldown: 1000 }),
    },
  },
  // The floor is the fight: she leaves herself all over it.
  wobble: {
    name: 'Lady Blancmange', title: 'Has Not Set', hp: 1300, poise: 120, radius: 72, speed: 105, power: 1.08, keep: 140, buttons: 240, wake: 90,
    phases: [0.5], enter: ['trifle'], mini: true, prize: { charm: 'cherry', wax: 2 },
    moves: {
      jiggle: sweep(220, Math.PI, 18, { windup: 44, recover: 60 }),
      spoon: thrust(330, 26, { pink: true }),
      flop: leap(175, 27, { cooldown: 220 }),
      quiver: rings(3, 13, 34, { cooldown: 380 }),
      cherries: fan('ball', 4, 0.4, 300, { bounce: 2, r: 18, life: 280, damage: 13, cooldown: 300 }),
      dollop: blasts(6, 78, 10, { kind: 'puddle', life: 420, cooldown: 640 }),
      trifle: noose(66, 18, { phase: 2 }),
      slide: charge(620, 22, { trail: 'puddle', phase: 2, bonk: false }),
    },
  },
  // Mostly not there. Then, very much there.
  underbed: {
    name: 'The Thing Under the Bed', title: 'You Looked', hp: 1560, poise: 105, radius: 72, speed: 165, power: 1.1, keep: 160, buttons: 340, wake: 110,
    phases: [0.6, 0.28], enter: ['lightsout', 'lightsout'], mini: true, prize: { charm: 'nightlight', wax: 3 },
    moves: {
      swat: sweep(240, 1.2, 20, { windup: 36, chain: { to: 'paw', phase: 1, odds: 0.5 } }),
      paw: sweep(250, 1.3, 26, { pink: true, weight: 0 }),
      ankles: leap(145, 25, { under: true, rings: 0, windup: 26, cooldown: 240, weight: 4, chain: { to: 'ankles', phase: 2, odds: 0.5 } }),
      dragdown: thrust(320, 9, { pin: true, weight: 2, cooldown: 600, windup: 50 }),
      dustbunnies: summon('lint', 2, { cooldown: 1000 }),
      eyes: spokes(6, 28, 19, { cooldown: 520 }),
      drawnin: gale(120, 12, 140, { pull: true, kind: 'dust' }),
      lightsout: spiral('dust', 3, 150, 220, { r: 14, gap: 9, damage: 12 }),
    },
  },
  // Everything she does, she tells you first.
  fortune: {
    name: 'Madame Perhaps', title: 'Saw You Coming', hp: 1220, poise: 95, radius: 66, speed: 130, power: 1.05, keep: 190, buttons: 260, wake: 100,
    phases: [0.5], enter: ['fate'], mini: true, prize: { charm: 'tealeaf', wax: 2 },
    moves: {
      shawl: sweep(225, 1.2, 18, { chain: { to: 'reversed', phase: 1, odds: 0.45 } }),
      reversed: sweep(240, 1.2, 25, { pink: true, weight: 0 }),
      cards: fan('card', 5, 0.22, 430, { volleys: 3, gap: 20, odd: 1, damage: 13 }),
      foretold: meteors(5, 70, 19, { ripple: 10 }),
      lifeline: seams(4, 34, 19, { gap: 16 }),
      crossed: rite('tether', 54, 260, { weight: 2 }),
      moths: fan('star', 3, 0.5, 210, { home: 0.013, r: 17, life: 300, damage: 13, cooldown: 340 }),
      fate: curtain('card', 14, { phase: 2, waves: 3, gap: 80 }),
    },
  },
  // It is a goose.
  goose: {
    name: 'Goose', title: 'It Is a Goose', hp: 1950, poise: 90, radius: 58, speed: 215, power: 1.45, keep: 120, buttons: 420, wake: 70,
    phases: [0.5], enter: ['honk'], mini: true, prize: { weapon: 'quill', wax: 3 },
    moves: {
      peck: thrust(250, 20, { min: 0, windup: 28, recover: 40, cooldown: 70, chain: { to: 'peck', phase: 1, odds: 0.45 } }),
      wing: sweep(215, 1.3, 25, { pink: true, weight: 3, windup: 42 }),
      flap: gale(150, 13, 110, { kind: 'egg', cooldown: 560 }),
      charge: charge(860, 23, { windup: 34, bonk: false, cooldown: 200, chain: { to: 'charge', phase: 2, odds: 0.55 } }),
      egg: fan('egg', 3, 0.3, 360, { bounce: 2, r: 19, life: 260, damage: 15, cooldown: 240 }),
      honk: rings(4, 13, 30, { min: 0, cooldown: 420 }),
      flyby: leap(150, 25, { rings: 2, ring: 12, cooldown: 300 }),
    },
  },
  // Thirty years beside the front door.
  brolly: {
    name: 'Major Downpour', title: 'Nobody Goes Out in This', hp: 1450, poise: 110, radius: 66, speed: 140, power: 1.05, keep: 150, buttons: 320, wake: 100,
    phases: [0.5], enter: ['cloudburst'], mini: true, prize: { weapon: 'brolly', wax: 2 },
    moves: {
      furled: thrust(390, 26, { pink: true, windup: 40, chain: { to: 'about', phase: 1, odds: 0.4 } }),
      about: sweep(240, 1.2, 20, { windup: 30, weight: 4 }),
      unfurl: hose(270, 0.7, 11, 70, { cooldown: 460 }),
      gust: gale(145, 12, 150, { kind: 'drop' }),
      puddles: blasts(7, 76, 9, { kind: 'puddle', life: 420, cooldown: 640 }),
      twirl: whirl(310, 20, 140, { phase: 1 }),
      cloudburst: meteors(8, 66, 18, { ripple: 9, phase: 2 }),
      sheets: curtain('drop', 14, { phase: 2, r: 13, speed: 330 }),
    },
  },

  // ================================================================ behind the cracks
  // Reach. Nothing but reach.
  tape: {
    name: 'Long Measure', title: 'Will Take You In', hp: 1080, poise: 90, radius: 60, speed: 130, power: 1.12, keep: 210, buttons: 200, wake: 80,
    phases: [], enter: [], mini: true, prize: { charm: 'inch', wax: 1 },
    moves: {
      snap: thrust(520, 22, { windup: 38, dash: 0, width: 0.1, cooldown: 90, chain: { to: 'recoil', phase: 1, odds: 0.45 } }),
      recoil: sweep(290, 1.1, 24, { pink: true, weight: 0, windup: 44 }),
      yard: sweep(300, 0.9, 18, { windup: 46 }),
      marks: stitches(9, 52, 18, { lanes: 2 }),
      cut: seams(4, 34, 18, { parallel: true, gap: 16 }),
      reel: whirl(280, 17, 110, { phase: 1 }),
    },
  },
  soak: {
    name: 'Old Soak', title: 'Has Mopped Up Worse', hp: 1320, poise: 115, radius: 68, speed: 120, power: 1.18, keep: 140, buttons: 220, wake: 80,
    phases: [], enter: [], mini: true, prize: { charm: 'sponge', wax: 2 },
    moves: {
      swab: sweep(225, 1.3, 20, { windup: 42 }),
      squeeze: burst('drop', 12, 3, 260, { phase: 1, damage: 12, gap: 32, cooldown: 420, recover: 90 }),
      squirt: hose(360, 0.2, 10, 90),
      splat: leap(165, 25),
      spill: charge(600, 21, { trail: 'puddle' }),
      wring: thrust(290, 25, { pink: true, min: 0 }),
    },
  },
  cheese: {
    name: 'The Big Cheese', title: 'Runs This Shelf', hp: 1200, poise: 125, radius: 72, speed: 105, power: 1.12, keep: 140, buttons: 240, wake: 90,
    phases: [], enter: [], mini: true, prize: { charm: 'rind', wax: 2 },
    moves: {
      cleaver: sweep(225, 1.0, 23, { windup: 46, chain: { to: 'offer', phase: 1, odds: 0.45 } }),
      offer: sweep(235, 1.2, 27, { pink: true, weight: 0 }),
      wheel: carom(620, 23, 1),
      mould: blasts(6, 76, 10, { kind: 'puddle', life: 400, cooldown: 620 }),
      holes: noose(60, 18, { rings: 2 }),
      boys: summon('popper', 2, { cooldown: 1000 }),
      stamp: rings(2, 15, 36),
    },
  },
  dapple: {
    name: 'Dapple', title: 'Ten Thousand Miles, One Room', hp: 1950, poise: 105, radius: 66, speed: 190, power: 1.28, keep: 160, buttons: 320, wake: 90,
    phases: [0.5], enter: ['gallop'], mini: true, prize: { charm: 'horseshoe', wax: 3 },
    moves: {
      rock: sweep(225, 1.2, 20, { windup: 36, chain: { to: 'rear', phase: 1, odds: 0.45 } }),
      rear: leap(150, 24, { min: 0, ring: 13, cooldown: 180 }),
      canter: charge(780, 23, { cooldown: 260 }),
      lance: thrust(340, 26, { pink: true, min: 0 }),
      buck: sweep(210, Math.PI, 21, { windup: 40, cooldown: 160, recover: 60 }),
      gallop: charge(900, 22, { phase: 2, windup: 32, bonk: false, cooldown: 220, chain: { to: 'gallop', phase: 2, odds: 0.6 } }),
      parade: stitches(8, 52, 20, { lanes: 3 }),
    },
  },

  // ================================================================ Easter eggs
  // Very small. Would you like to pat it?
  bunny: {
    name: 'A Perfectly Ordinary Bunny', title: 'Nothing to See Here', hp: 2050, poise: 80, radius: 44, speed: 230, power: 1.6, keep: 110, buttons: 500, wake: 130,
    phases: [0.85], enter: ['zoomies'], mini: true, egg: true, prize: { charm: 'tuft', wax: 4 },
    moves: {
      hop: leap(110, 18, { ring: 9, rings: 1, min: 0, windup: 22, recover: 46, cooldown: 90, weight: 4 }),
      nibble: thrust(230, 19, { min: 0, windup: 26, recover: 38, cooldown: 80, phase: 2, chain: { to: 'nibble', phase: 2, odds: 0.5 } }),
      zoomies: charge(980, 22, { phase: 2, windup: 28, bonk: false, cooldown: 200, chain: { to: 'zoomies', phase: 2, odds: 0.6 } }),
      ears: sweep(200, 1.4, 25, { pink: true, phase: 2, windup: 40 }),
      relatives: summon('lint', 3, { phase: 2, cooldown: 900 }),
      down: leap(130, 22, { phase: 2, under: true, rings: 0, windup: 22, cooldown: 260 }),
      fluff: burst('dust', 12, 3, 250, { gap: 28, damage: 12, r: 14 }),
    },
  },
  // Has been watching how you do it.
  enough: {
    name: 'The Practice Dummy', title: 'Has Had Enough', hp: 1750, poise: 110, radius: 58, speed: 175, power: 1.22, keep: 120, buttons: 340, wake: 100,
    phases: [0.5], enter: ['special'], mini: true, egg: true, prize: { charm: 'rosette', wax: 2 },
    moves: {
      one: sweep(200, 0.9, 15, { windup: 28, recover: 34, chain: { to: 'two', phase: 1, odds: 0.7 } }),
      two: sweep(205, 0.9, 16, { windup: 20, weight: 0, recover: 38, chain: { to: 'three', phase: 1, odds: 0.6 } }),
      three: thrust(280, 24, { pink: true, weight: 0, windup: 34, min: 0 }),
      heavy: sweep(230, 1.2, 28, { windup: 60, weight: 3 }),
      roll: charge(720, 19, { windup: 26, bonk: false, cooldown: 240, chain: { to: 'heavy', phase: 2, odds: 0.5 } }),
      sling: fan('button', 3, 0.2, 480, { volleys: 2, gap: 18, damage: 13 }),
      spin: whirl(300, 18, 120, { phase: 1 }),
      special: spokes(8, 28, 20, { phase: 2, waves: 3 }),
    },
  },
};
