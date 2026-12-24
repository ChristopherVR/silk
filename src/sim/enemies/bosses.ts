import { blasts, burst, charge, fan, gale, grab, hose, leap, rings, rite, seams, spiral, stitches, summon, sweep, thrust, whirl, type BossTable } from './boss.ts';

/**
 * The cast. To add an attack, add an entry built from the kit in boss.ts: the pose, tell, sound
 * and bot tests all follow from the move itself. Pink always means parryable.
 */
export const BOSSES: BossTable = {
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
};
