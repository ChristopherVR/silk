import { PLAYER, WEAPONS, derive, movesetOf, specialTicks, swingOf } from './data.ts';
import { normalize } from './math.ts';
import { Btn, DT, type Player, type PlayerInput, type PlayerState, type Profile } from './types.ts';
import { carriedAt, spillAt, zipAt } from './terrain.ts';
import { onStage, tread } from './stage.ts';
import { confine, driftAt, springAt, type Arena, type Zone } from './zone.ts';

export interface PlayerEnv {
  /** The tick this step belongs to. Boats and the like go by it. */
  tick: number;
  zone: Zone;
  /** Which conditional floors exist. */
  open: number;
  /** The way out is stitched shut: anyone in this arena stays in it. */
  sealed: Arena | null;
  wind: { x: number; y: number };
  /** Presses needed to tear free of a pin. */
  struggle: number;
}

/** Actions that can be buffered, in priority order. */
const ACTIONS = [Btn.Dodge, Btn.Parry, Btn.Special, Btn.Heavy, Btn.Attack, Btn.Heal, Btn.Item];
const ANY = ACTIONS.reduce((a: number, b) => a | b, 0);

export function createPlayer(id: number, slot: number, profile: Profile, x: number, y: number): Player {
  const mods = derive(profile.hero, profile.stats, profile.bag);
  return {
    id, slot, name: profile.name, hero: profile.hero, stats: { ...profile.stats }, buttons: profile.buttons,
    weapon: profile.bag.weapon, item: profile.bag.item, itemCount: profile.bag.item ? (profile.bag.items[profile.bag.item] ?? 0) : 0,
    mods, charms: [...profile.bag.worn], trims: [], offer: [],
    x, y, dx: 0, dy: 1, kx: 0, ky: 0, tx: x, ty: y, sx: 0, sy: 0, air: 0, leap: 0, safeX: x, safeY: y,
    state: 'free', t: 0, combo: 0, swing: 0, art: '', charge: 0, linger: 0, rush: 0, counter: 0, hook: null, landed: false,
    verve: 0, verveRest: 0, recent: [],
    hp: mods.hp, stamina: mods.stamina, staminaDelay: 0,
    flasks: mods.flasks, meter: 0, iframes: 0, starch: 0, sugar: 0, struggle: 0, moving: false,
    queued: 0, queuedT: 0, prevButtons: 0, lastSeq: 0, inArena: false,
    bleed: 0, revive: 0, grace: 0, pending: null,
  };
}

export function setState(p: Player, state: PlayerState): void {
  p.state = state;
  p.t = 0;
  p.art = '';
  p.charge = 0;
  p.hook = null;
  p.landed = false;
}

export const isInvulnerable = (p: Player) =>
  p.iframes > 0 || p.state === 'fly' || p.state === 'zip' || p.state === 'fall' || (p.state === 'dodge' && p.t <= p.mods.iframes) || p.state === 'down' || p.state === 'dead';

export const isParrying = (p: Player) =>
  p.state === 'parry' && p.t >= PLAYER.parry.from && p.t <= p.mods.parryTo;

export const isStanding = (p: Player) => p.state !== 'down' && p.state !== 'dead';

function spend(p: Player, amount: number): void {
  p.stamina -= amount;
  p.staminaDelay = p.stamina <= 0 ? PLAYER.exhaustDelay : PLAYER.staminaDelay;
  if (p.stamina < 0) p.stamina = 0;
}

/** Which of Zip's dashes this is, and whether it is under way. */
export function zipLeg(p: Player): { n: number; into: number; on: boolean } {
  const since = p.t - PLAYER.special.at;
  const n = p.art === 'grand' ? Math.min(2, Math.floor(since / PLAYER.grand.beat)) : 0;
  const into = since - n * PLAYER.grand.beat;
  return { n, into, on: since >= 0 && into < 11 };
}

/** Try to start the buffered action. Souls rule: any stamina at all is enough to act. */
function startQueued(p: Player, input: PlayerInput, allowed: number, stage = false): boolean {
  const q = p.queued & allowed;
  if (!q) return false;
  const [mx, my] = normalize(input.mx, input.my);
  const [ax, ay] = normalize(input.ax, input.ay);
  const string = p.state === 'attack' || p.linger > 0;
  const chain = string ? p.combo + 1 : 0;
  const rushing = p.state === 'dodge' || p.state === 'sprint' || p.rush > 0;
  const thread = !!(input.buttons & Btn.Thread);

  if (q === Btn.Heal) {
    if (p.flasks <= 0 || p.hp >= p.mods.hp) return false;
    setState(p, 'heal');
  } else if (q === Btn.Item) {
    if (!p.item || p.itemCount <= 0) return false;
    p.itemCount--;
    setState(p, 'item');
  } else if (q === Btn.Special) {
    // Nobody has a hand free for thread on a stage, so a full meter is spent whole.
    const grand = (thread || stage) && p.meter >= PLAYER.grand.meter;
    if (p.meter < p.mods.specialCost) return false;
    p.meter -= grand ? PLAYER.grand.meter : p.mods.specialCost;
    setState(p, 'special');
    if (grand) p.art = 'grand';
  } else {
    if (p.stamina <= 0) return false;
    if (q === Btn.Dodge) {
      if (mx || my) {
        p.dx = mx;
        p.dy = my;
      }
      spend(p, p.mods.dodgeCost);
      setState(p, 'dodge');
    } else if (q === Btn.Parry) {
      spend(p, PLAYER.parry.stamina);
      setState(p, 'parry');
    } else if (thread && q === Btn.Attack) {
      spend(p, PLAYER.cast.stamina);
      setState(p, 'cast');
    } else {
      const heavy = q === Btn.Heavy;
      const answer = p.counter > 0 && !thread;
      const art = thread ? 'lasso' : answer ? (heavy ? '' : 'reply') : rushing ? (heavy ? 'rise' : 'dash') : heavy && string ? (p.combo === 0 ? 'turn' : 'finale') : '';
      setState(p, heavy ? 'heavy' : 'attack');
      p.art = art;
      // An answering heavy needs no winding up.
      if (answer && heavy) p.charge = PLAYER.charge.ticks;
      if (answer) p.counter = 0;
      // An art out of a roll counts as the first hit of a string.
      p.combo = heavy || art ? 0 : chain % movesetOf(p).light.length;
      p.swing++;
      p.linger = p.rush = 0;
      spend(p, swingOf(p).stamina);
    }
  }
  if (p.state !== 'dodge' && (ax || ay)) {
    p.dx = ax;
    p.dy = ay;
  }
  p.queued = 0;
  p.queuedT = 0;
  return true;
}

/** While a cinematic plays, inputs are acknowledged but nobody moves. Returns fresh presses. */
export function idlePlayer(p: Player, input: PlayerInput): number {
  const pressed = input.buttons & ~p.prevButtons;
  p.prevButtons = input.buttons;
  p.lastSeq = input.seq;
  p.moving = false;
  return pressed;
}

/**
 * Advance one player by one input. Touches nothing but `p`, so the client can run the
 * very same function to predict its own players. Anything that affects others belongs in world.ts.
 */
export function stepPlayer(p: Player, raw: PlayerInput, env: PlayerEnv): void {
  const stage = !!env.zone.stage;
  const input = stage ? onStage(p, raw) : raw;
  const pressed = raw.buttons & ~p.prevButtons;
  p.prevButtons = raw.buttons;
  p.lastSeq = raw.seq;
  p.t++;
  if (p.iframes > 0) p.iframes--;
  if (p.starch > 0) p.starch--;
  if (p.sugar > 0) p.sugar--;
  if (p.linger > 0) p.linger--;
  if (p.rush > 0) p.rush--;
  if (p.counter > 0) p.counter--;
  if (p.verveRest > 0) p.verveRest--;
  else p.verve = Math.max(0, p.verve - PLAYER.verve.fade * DT);

  const action = ACTIONS.find((b) => pressed & b);
  if (action) {
    p.queued = action;
    p.queuedT = PLAYER.queue;
  } else if (p.queuedT > 0 && --p.queuedT === 0) {
    p.queued = 0;
  }

  if (p.staminaDelay > 0) p.staminaDelay--;
  else if (p.state !== 'thread') p.stamina = Math.min(p.mods.stamina, p.stamina + p.mods.regen * (p.sugar > 0 ? 1.8 : 1) * DT);

  const [mx, my] = normalize(input.mx, input.my);
  const throttle = Math.min(1, Math.hypot(input.mx, input.my));
  const [ax, ay] = normalize(input.ax, input.ay);
  let vx = 0;
  let vy = 0;
  let walk = 0;

  const at = (r = PLAYER.radius, tick?: number) => {
    const q = confine(env.zone, p.x, p.y, r, env.open, null, tick);
    return Math.hypot(q[0] - p.x, q[1] - p.y);
  };
  // Floor that has stopped being there takes whoever was on it along.
  if (env.zone.blinks && !p.inArena && p.state !== 'fly' && p.state !== 'zip' && p.state !== 'fall' && isStanding(p) && at(PLAYER.radius, env.tick) > 10) {
    setState(p, 'fall');
    p.queued = 0;
    p.sx = p.sy = p.kx = p.ky = 0;
  }

  switch (p.state) {
    case 'free':
      if (startQueued(p, input, ANY, stage)) break;
      if (input.buttons & Btn.Thread && p.stamina > 0) {
        setState(p, 'thread');
        break;
      }
      walk = input.buttons & Btn.Interact ? 0.25 : 1;
      if (ax || ay) {
        p.dx = ax;
        p.dy = ay;
      } else if (mx || my) {
        p.dx = mx;
        p.dy = my;
      }
      break;
    case 'attack':
    case 'heavy': {
      const s = swingOf(p);
      const end = s.windup + s.active;
      // Hold a plain heavy at the top of its swing to wind it up. You can still turn, or roll away.
      if (p.state === 'heavy' && !p.art && p.t === s.windup - 3 && input.buttons & Btn.Heavy && p.charge < PLAYER.charge.ticks) {
        if (startQueued(p, input, Btn.Dodge | Btn.Parry)) break;
        p.t--;
        p.charge = Math.min(PLAYER.charge.ticks, p.charge + p.mods.wind);
        if (ax || ay) {
          p.dx = ax;
          p.dy = ay;
        }
        break;
      }
      if (p.t >= s.windup - 3 && p.t < end) {
        vx = p.dx * s.lunge;
        vy = p.dy * s.lunge;
      }
      if (p.t >= end + s.recover) {
        if (p.state === 'attack') p.linger = PLAYER.window.linger;
        setState(p, 'free');
      } else if (p.t >= end + s.recover * 0.45) startQueued(p, input, ANY & ~(Btn.Heal | Btn.Item), stage);
      break;
    }
    case 'dodge': {
      const k = 1 - p.t / PLAYER.dodge.ticks;
      vx = p.dx * PLAYER.dodge.speed * (0.25 + 0.75 * k);
      vy = p.dy * PLAYER.dodge.speed * (0.25 + 0.75 * k);
      if (p.t >= PLAYER.dodge.cancel && startQueued(p, input, Btn.Attack | Btn.Heavy)) break;
      if (p.t >= PLAYER.dodge.ticks) {
        const on = input.buttons & Btn.Dodge && (mx || my) && p.stamina > 0;
        setState(p, on ? 'sprint' : 'free');
        p.rush = PLAYER.window.rush;
      }
      break;
    }
    case 'sprint':
      if (startQueued(p, input, ANY, stage)) break;
      walk = PLAYER.sprint.speed;
      // Free on the road: these are long roads. In a fight it costs breath.
      if (p.inArena) {
        p.stamina = Math.max(0, p.stamina - PLAYER.sprint.drain * DT);
        p.staminaDelay = PLAYER.staminaDelay;
      }
      if (mx || my) {
        p.dx = mx;
        p.dy = my;
      }
      if (!(input.buttons & Btn.Dodge) || !(mx || my) || p.stamina <= 0) {
        setState(p, 'free');
        p.rush = PLAYER.window.rush;
      }
      break;
    case 'cast':
      if (p.hook) {
        const [hx, hy] = normalize(p.hook.x - p.x, p.hook.y - p.y);
        const far = Math.hypot(p.hook.x - p.x, p.hook.y - p.y);
        const step = Math.min(PLAYER.cast.speed, far / DT);
        vx = hx * step;
        vy = hy * step;
        if (far < 12 || p.t >= PLAYER.cast.ticks + 8) {
          setState(p, 'free');
          p.rush = PLAYER.window.rush + 6;
        } else startQueued(p, input, Btn.Dodge | Btn.Parry);
      } else if (p.t >= PLAYER.cast.ticks) setState(p, 'free');
      else if (p.t >= PLAYER.cast.at + 9) startQueued(p, input, ANY & ~(Btn.Heal | Btn.Item), stage);
      break;
    case 'parry':
      if (p.t >= PLAYER.parry.ticks) setState(p, 'free');
      break;
    case 'heal':
      walk = 0.35;
      if (p.t === PLAYER.heal.at) {
        p.flasks--;
        p.hp = Math.min(p.mods.hp, p.hp + p.mods.heal);
      }
      if (p.t >= PLAYER.heal.ticks) setState(p, 'free');
      break;
    case 'item':
      walk = 0.45;
      if (p.t >= PLAYER.item.ticks) setState(p, 'free');
      break;
    case 'special':
      // Zip's special is a dash that ignores everything in the way.
      if (p.hero === 'zip' && p.t >= PLAYER.special.at) {
        const leg = zipLeg(p);
        if (leg.into === 0 && leg.n > 0 && (ax || ay || mx || my)) [p.dx, p.dy] = ax || ay ? [ax, ay] : [mx, my];
        if (leg.on) {
          vx = p.dx * 1750;
          vy = p.dy * 1750;
          p.iframes = 6;
        }
      }
      if (p.t >= specialTicks(p)) setState(p, 'free');
      break;
    case 'thread':
      walk = PLAYER.thread.slow;
      p.stamina = Math.max(0, p.stamina - PLAYER.thread.drain * DT);
      p.staminaDelay = PLAYER.staminaDelay;
      if (mx || my) {
        p.dx = mx;
        p.dy = my;
      }
      if (!(input.buttons & Btn.Thread) || p.stamina <= 0) setState(p, 'free');
      startQueued(p, input, ANY, stage);
      break;
    case 'hurt':
      if (p.t >= PLAYER.hurt.ticks) setState(p, 'free');
      break;
    case 'pinned':
      p.queued = 0;
      if (pressed) p.struggle++;
      if (p.struggle >= env.struggle) {
        setState(p, 'free');
        p.iframes = 40;
      }
      break;
    case 'fly': {
      // A spring has them: nothing to do but land, and nothing in the air to bump into.
      p.queued = 0;
      const left = PLAYER.fly - p.t + 1;
      p.x += (p.tx - p.x) / left;
      p.y += (p.ty - p.y) / left;
      p.moving = false;
      if (p.t >= PLAYER.fly) {
        setState(p, 'free');
        p.iframes = 12;
      }
      return;
    }
    case 'zip': {
      p.queued = 0;
      p.moving = false;
      const d = Math.hypot(p.tx - p.x, p.ty - p.y);
      const step = PLAYER.zip * DT;
      if (d > step) {
        p.x += ((p.tx - p.x) / d) * step;
        p.y += ((p.ty - p.y) / d) * step;
        return;
      }
      [p.x, p.y] = [p.tx, p.ty];
      setState(p, 'free');
      p.iframes = 12;
      return;
    }
    case 'fall':
      // Never the end of anybody, only a long way down and an embarrassing climb.
      p.queued = 0;
      p.moving = false;
      if (p.t < PLAYER.fall.ticks) return;
      [p.x, p.y] = [p.safeX, p.safeY];
      p.hp = Math.max(1, p.hp - PLAYER.fall.damage);
      p.iframes = 60;
      setState(p, 'free');
      return;
    case 'down':
      walk = 0.16;
      break;
    case 'dead':
      return;
  }

  if (walk) {
    vx = mx * throttle * p.mods.speed * walk;
    vy = my * throttle * p.mods.speed * walk;
  }
  if (stage) return tread(p, raw, pressed, vx, vy, walk, env);
  const { grip, pace } = (!p.inArena && spillAt(env.zone, p.x, p.y)) || { grip: 1, pace: 1 };
  // Feet answer late on ice. Anything more than walking still has some say.
  const hold = grip === 1 ? 1 : walk || p.state === 'free' ? grip : Math.min(1, grip * 6);
  p.sx += (vx * pace - p.sx) * hold;
  p.sy += (vy * pace - p.sy) * hold;
  [vx, vy] = [p.sx, p.sy];
  if (p.state !== 'dodge' && p.state !== 'pinned') {
    vx += env.wind.x;
    vy += env.wind.y;
  }
  // Turning floors and moving belts carry whoever is on them, whatever they are doing.
  const [cx, cy] = driftAt(env.zone, p.x, p.y);
  vx += cx;
  vy += cy;
  p.moving = walk > 0 && throttle > 0.1;
  const [rx, ry] = p.inArena ? [0, 0] : carriedAt(env.zone, p.x, p.y, env.tick);
  p.kx *= 0.86;
  p.ky *= 0.86;
  if (p.state === 'pinned') return;
  [p.x, p.y] = confine(env.zone, p.x + (vx + p.kx) * DT + rx, p.y + (vy + p.ky) * DT + ry, PLAYER.radius, env.open, p.inArena ? env.sealed : null, env.tick);
  if (env.zone.blinks && at() < 1) [p.safeX, p.safeY] = [p.x, p.y];
  // Crossing the gate is one-way while a fight is on.
  const a = env.sealed;
  p.inArena = !!a && (p.inArena || Math.hypot(p.x - a.x, p.y - a.y) < a.r - 50);
  const spring = !p.inArena && isStanding(p) && p.state !== 'dodge' ? springAt(env.zone, p.x, p.y) : undefined;
  if (spring) {
    setState(p, 'fly');
    [p.tx, p.ty] = [spring.tx, spring.ty];
    p.kx = p.ky = p.sx = p.sy = 0;
  }
  const zip = !p.inArena && (p.state === 'free' || p.state === 'sprint') && p.moving ? zipAt(env.zone, p.x, p.y) : undefined;
  if (zip) {
    setState(p, 'zip');
    [p.tx, p.ty] = [zip.x, zip.y];
    p.kx = p.ky = p.sx = p.sy = 0;
    [p.dx, p.dy] = normalize(zip.x - p.x, zip.y - p.y);
  }
}

export const weaponType = (p: { weapon: Player['weapon'] }) => WEAPONS[p.weapon].type;
