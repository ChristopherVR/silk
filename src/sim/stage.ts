import { clamp } from './math.ts';
import { setState } from './player.ts';
import { Btn, DT, type Player, type PlayerInput } from './types.ts';
import type { Arena, Zone } from './zone.ts';

/**
 * Some rooms are stages, seen from the front row. The floor's x runs along the boards and its y is
 * height, with less of it further up, so everything that flies, swings or bursts works just as it
 * does anywhere else. What is different is here: weight, jumping, and boards to stand on.
 *
 * All of it goes by the tick and touches one player, so the client predicts it exactly.
 */
export interface Ledge {
  x0: number;
  x1: number;
  /** The top of it. */
  y: number;
  /** The boards themselves: nobody drops through. */
  solid?: true;
  /** It rides up and down, or to and fro. `every`: ticks there and back. `at`: how far into that it starts. */
  sway?: { x?: number; y?: number; every: number; at?: number };
  /** What it is drawn as. */
  look?: string;
}
export interface Boards {
  /** The highest anybody can go, and how far down is too far. */
  top: number;
  pit: number;
  ledges: Ledge[];
  /** What is painted behind which part of it. */
  sets: { id: string; x0: number; x1: number }[];
}

/** From the middle of somebody to the soles of their feet. */
export const BODY = 46;
/** Units and ticks. A full jump clears about 190; let go early for a small one. */
export const STAGE = { jump: 1010, weight: 2650, cut: 2.2, hang: 0.62, fall: 1150, coyote: 7, buffer: 8, step: 60, needle: { damage: 0.42, speed: 1050, life: 52 } } as const;

/** A ledge as it stands at this tick. */
export function ledgeAt(l: Ledge, tick: number): Ledge {
  if (!l.sway) return l;
  const k = Math.sin(((tick + (l.sway.at ?? 0)) / l.sway.every) * Math.PI * 2);
  const [x, y] = [(l.sway.x ?? 0) * k, (l.sway.y ?? 0) * k];
  return { ...l, x0: l.x0 + x, x1: l.x1 + x, y: l.y + y };
}
/** What is under somebody's feet, or would be if they fell. */
export function under(b: Boards, x: number, feet: number, tick: number): Ledge | undefined {
  let best: Ledge | undefined;
  for (const l of b.ledges) {
    const at = ledgeAt(l, tick);
    if (x >= at.x0 - 8 && x <= at.x1 + 8 && at.y >= feet - 3 && (!best || at.y < best.y)) best = at;
  }
  return best;
}
/** Somewhere to stand, at or near x. */
export function standAt(b: Boards, x: number, feet: number): [number, number] {
  const l = under(b, x, feet, 0) ?? b.ledges.filter((o) => o.solid).sort((p, q) => Math.max(p.x0 - x, x - p.x1) - Math.max(q.x0 - x, x - q.x1))[0]!;
  return [clamp(x, l.x0 + 30, l.x1 - 30), l.y - BODY];
}
/** Is this far enough inside the ring to count? On a stage only how far along matters. */
export const within = (z: Zone, a: Arena, p: { x: number; y: number }, margin: number) => (z.stage ? Math.abs(p.x - a.x) : Math.hypot(p.x - a.x, p.y - a.y)) < a.r - margin;

const side = (p: Player) => (p.tx < 0 ? -1 : 1);
/**
 * What a player means by their hands when they are on a stage: left and right walk, up and down
 * only aim, and nobody has any thread out. The rest of stepPlayer need not know.
 */
export function onStage(p: Player, i: PlayerInput): PlayerInput {
  const walks = Math.abs(i.mx) > 0.2;
  // `tx` is where a spring lands you, and there are no springs here: it remembers which way you face.
  if (walks) p.tx = Math.sign(i.mx);
  else if (Math.abs(i.ax) > 0.2) p.tx = Math.sign(i.ax);
  else if (Math.abs(p.tx) !== 1) p.tx = p.dx < 0 ? -1 : 1;
  let { ax, ay } = i;
  if (!ax && !ay) {
    // Down on the ground is for dropping through things, and means nothing to a sword.
    const up = i.my < -0.4 || (i.my > 0.4 && p.air > 0);
    [ax, ay] = up ? [walks ? Math.sign(i.mx) : 0, Math.sign(i.my)] : [side(p), 0];
  }
  const buttons = i.buttons & ~Btn.Thread;
  // A dash goes the way you face, even from standing still.
  const dashing = p.state !== 'dodge' && p.state !== 'sprint' && (i.buttons | p.queued) & Btn.Dodge;
  return { ...i, mx: walks ? i.mx : dashing ? side(p) * 1e-3 : 0, my: 0, ax, ay, buttons };
}

/** Where the open part of the stage begins and ends. */
export function wings(z: Zone, open: number): [number, number] {
  let [bit, x0, x1] = [0, Infinity, -Infinity];
  for (const f of z.floor) {
    if (f.kind !== 'rect' || (f.needs && !(open & (1 << bit++)))) continue;
    [x0, x1] = [Math.min(x0, f.x0), Math.max(x1, f.x1)];
  }
  return [x0, x1];
}

export interface Tread {
  zone: Zone;
  tick: number;
  open: number;
  sealed: Arena | null;
  wind: { x: number; y: number };
}
/** The part of a step that moves somebody. `vx`, `vy`: what the move they are making asks for. `walk`: they are only walking. */
export function tread(p: Player, raw: PlayerInput, fresh: number, vx: number, vy: number, walk: number, env: Tread): void {
  const b = env.zone.stage!;
  const now = b.ledges.map((l) => ledgeAt(l, env.tick));
  const was = b.ledges.map((l) => ledgeAt(l, env.tick - 1));
  const over = (l: Ledge) => p.x >= l.x0 - 8 && p.x <= l.x1 + 8;
  const at = p.air ? -1 : was.findIndex((l) => over(l) && Math.abs(l.y - p.y - BODY) < 4);
  if (at >= 0) {
    p.x += now[at]!.x0 - was[at]!.x0;
    p.y += now[at]!.y - was[at]!.y;
  }

  if (fresh & Btn.Jump) p.leap = STAGE.buffer;
  else if (p.leap > 0) p.leap--;
  const ready = p.state === 'free' || p.state === 'sprint' || (p.state === 'dodge' && p.t > 14);
  let dropped = false;
  if (p.leap && ready && p.air < STAGE.coyote) {
    p.leap = 0;
    if (p.state === 'dodge') setState(p, 'free');
    if (raw.my > 0.5 && at >= 0 && !now[at]!.solid) {
      p.y += 6;
      p.sy = 180;
      dropped = true;
    } else p.sy = -STAGE.jump;
    p.air = STAGE.coyote;
  }

  // Sideways: quick feet on the boards, a little less say in the air.
  const steady = p.state === 'dodge' || p.state === 'special' || p.state === 'sprint';
  if (!walk && !steady && p.air && p.state !== 'down') vx += raw.mx * p.mods.speed * 0.8;
  p.sx += (vx - p.sx) * (steady ? 1 : p.air ? 0.16 : 0.4);
  // Up and down. A dash hangs in the air.
  if (p.state === 'dodge') p.sy = 0;
  else if (p.state === 'special' && (vx || vy)) p.sy = vy;
  else {
    if (p.state === 'hurt' && p.t === 1) p.sy = -340;
    const g = STAGE.weight * (p.sy < 0 && p.state !== 'hurt' && !(raw.buttons & Btn.Jump) ? STAGE.cut : Math.abs(p.sy) < 130 ? STAGE.hang : 1);
    p.sy = Math.min(STAGE.fall, p.sy + g * DT);
  }
  p.kx *= 0.86;
  p.ky = 0;
  p.moving = walk > 0 && Math.abs(raw.mx) > 0.2 && !p.air;
  if (p.state === 'pinned') return;

  let [x0, x1] = wings(env.zone, env.open);
  if (env.sealed && p.inArena) [x0, x1] = [env.sealed.x - env.sealed.r, env.sealed.x + env.sealed.r];
  p.x = clamp(p.x + (p.sx + p.kx + env.wind.x) * DT, x0 + 24, x1 - 24);
  const from = p.y + BODY;
  p.y = Math.max(b.top, p.y + p.sy * DT);
  const feet = p.y + BODY;
  p.air = Math.min(200, p.air + 1);
  if (p.sy >= 0 && !dropped) {
    let on = -1;
    // Boards that rise to meet you count as much as ones you fall to.
    now.forEach((l, i) => {
      if (over(l) && from <= Math.max(l.y, was[i]!.y) + 2 && feet >= l.y && (on < 0 || l.y < now[on]!.y)) on = i;
    });
    if (on >= 0) {
      const l = now[on]!;
      p.y = l.y - BODY;
      p.sy = 0;
      p.air = 0;
      if (l.solid) [p.safeX, p.safeY] = [clamp(p.x, l.x0 + 50, l.x1 - 50), p.y];
    }
  }
  if (feet > b.pit && p.state !== 'down') {
    setState(p, 'fall');
    p.queued = p.leap = p.air = 0;
    p.sx = p.sy = p.kx = 0;
  }
  p.inArena = !!env.sealed && (p.inArena || within(env.zone, env.sealed, p, 50));
}
