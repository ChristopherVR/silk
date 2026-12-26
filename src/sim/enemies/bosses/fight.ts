import { damagePoise, emit, isTargetable, random, setEnemy } from '../../combat.ts';
import { DIFFICULTY, PLAYER, SCALE } from '../../data.ts';
import { dist, normalize } from '../../math.ts';
import { isStanding } from '../../player.ts';
import { slack } from '../../threats.ts';
import { DT, type Enemy, type Player, type Rite, type World } from '../../types.ts';
import type { Arena } from '../../zone.ts';
import type { BossDef } from './boss.ts';
import { alive, turnTo } from './moves.ts';

// ---------------------------------------------------------------- the brain every boss shares

/** Mostly whoever is hurting it, sometimes anyone: nobody gets to relax. */
function pickTarget(w: World, e: Enemy): Player | undefined {
  const inside = alive(w);
  if (!inside.length) return undefined;
  if (random(w) < 0.35) return inside[Math.floor(random(w) * inside.length)];
  return inside.reduce((a, b) => ((e.mem.threat[b.id] ?? 0) > (e.mem.threat[a.id] ?? 0) ? b : a));
}

function pickMove(w: World, e: Enemy, def: BossDef, d: number): string {
  const options = Object.entries(def.moves)
    .filter(([id, m]) => m.weight > 0 && m.phase <= e.phase && d >= m.min && d <= m.max && !((e.mem.cooldowns[id] ?? 0) > w.tick))
    // The same thing twice running is dull.
    .map(([id, m]) => [id, id === e.mem.last ? m.weight * 0.35 : m.weight] as const);
  let roll = random(w) * options.reduce((s, [, k]) => s + k, 0);
  for (const [id, k] of options) if ((roll -= k) <= 0) return id;
  return '';
}

function begin(w: World, e: Enemy, def: BossDef, id: string, target: Player | undefined): void {
  e.mem.struck = [];
  e.mem.last = id;
  setEnemy(e, 'windup', id);
  def.moves[id]!.start?.(w, e, target);
}

export function stepBoss(w: World, e: Enemy, def: BossDef, arena: Arena): void {
  e.t++;
  if (e.state === 'sleep' || e.state === 'dead') return;
  if (e.poiseDelay > 0) e.poiseDelay--;
  else e.poise = Math.min(e.maxPoise, e.poise + 0.25);
  const target = w.players.find((p) => p.id === e.target && isStanding(p) && p.inArena);
  const quick = e.phase > 1 ? 0.86 : 1;
  const rest = quick / (1 + SCALE.tempo * (w.players.length - 1)) / DIFFICULTY[w.difficulty].tempo;

  if (e.hp > 0 && e.z === 0 && e.state !== 'stagger' && e.state !== 'wake' && e.phase <= def.phases.length && e.hp <= e.maxHp * def.phases[e.phase - 1]!) {
    e.phase++;
    e.poise = e.maxPoise;
    release(w, e);
    setEnemy(e, 'roar');
    emit(w, { e: 'roar', x: e.x, y: e.y });
    emit(w, { e: 'line', id: `${e.kind}_phase${e.phase}` });
  }

  switch (e.state) {
    case 'wake':
      if (e.t >= def.wake) setEnemy(e, 'stalk', '');
      break;
    case 'roar':
      if (e.t === 30) {
        for (const p of w.players) {
          if (dist(p.x, p.y, e.x, e.y) > 260 || p.state === 'pinned') continue;
          const [nx, ny] = normalize(p.x - e.x, p.y - e.y);
          p.kx = nx * 900;
          p.ky = ny * 900;
        }
      }
      if (e.t >= 100) begin(w, e, def, def.enter[e.phase - 2]!, target);
      break;
    case 'stagger':
      release(w, e);
      def.sag?.(e, arena);
      if (e.t >= e.stun) setEnemy(e, 'stalk', '');
      break;
    case 'stalk': {
      if (!target || e.t === 1) e.target = pickTarget(w, e)?.id ?? 0;
      const goal = w.players.find((p) => p.id === e.target);
      if (!goal) break;
      const d = dist(e.x, e.y, goal.x, goal.y);
      if (def.roam) def.roam(w, e, goal, arena);
      else turnTo(e, goal.x, goal.y, 0.09);
      if (!def.roam && d > def.keep) {
        const v = def.speed * (e.phase > 1 ? 1.3 : 1) * (e.bound > 0 ? 0.3 : 1) * DT;
        e.x += e.dx * v;
        e.y += e.dy * v;
      }
      if (e.t >= e.pause) {
        const id = pickMove(w, e, def, d);
        if (id) begin(w, e, def, id, goal);
      }
      break;
    }
    case 'windup': {
      const m = def.moves[e.move]!;
      const ticks = Math.round(m.windup * quick);
      if (target && e.t < ticks - 10) turnTo(e, target.x, target.y, m.turn);
      if (e.t >= ticks) setEnemy(e, 'active');
      break;
    }
    case 'active': {
      const m = def.moves[e.move]!;
      m.tick(w, e, e.t - 1, target, arena);
      if (e.state !== 'active' || e.t < m.active) break;
      release(w, e);
      e.z = 0;
      e.mem.cooldowns[e.move] = w.tick + m.cooldown * rest;
      if (m.chain && e.phase >= m.chain.phase && random(w) < m.chain.odds) begin(w, e, def, m.chain.to, target);
      else setEnemy(e, 'recover');
      break;
    }
    case 'recover':
      if (e.t >= def.moves[e.move]!.recover * rest) {
        setEnemy(e, 'stalk', '');
        e.pause = Math.round((14 + random(w) * 34) * rest);
      }
      break;
  }

  // Keep it inside the arena.
  if (def.keepIn) return def.keepIn(e, arena);
  const d = dist(e.x, e.y, arena.x, arena.y);
  const max = arena.r - e.radius;
  if (d > max) {
    e.x = arena.x + ((e.x - arena.x) / d) * max;
    e.y = arena.y + ((e.y - arena.y) / d) * max;
  }
}

function release(w: World, e: Enemy): void {
  if (!e.mem.held) return;
  const p = w.players.find((o) => o.id === e.mem.held && o.state === 'pinned');
  // Only grabs carry their victim. Someone pinned to the floor stays pinned.
  if (p && dist(p.x, p.y, e.x, e.y) < e.radius + 40) {
    p.state = 'free';
    p.t = 0;
    p.iframes = 40;
  }
  e.mem.held = 0;
}

/** Called for each tick a taut thread crosses it. */
export function snareBoss(w: World, e: Enemy, def: BossDef, poise: number): void {
  if (!isTargetable(e) || e.state === 'stagger') return;
  if (e.bound === 0) emit(w, { e: 'snare', x: e.x, y: e.y });
  e.bound = 8;
  damagePoise(w, e, poise);
  // A charge into the thread is the big payoff: clothesline.
  if (e.state === 'active' && ['roll', 'spin'].includes(def.moves[e.move]?.pose ?? '')) damagePoise(w, e, 999);
}

/** Count down a co-op mechanic. Returns false when it is over. */
export function stepRite(w: World, r: Rite): boolean {
  r.t++;
  const team = alive(w);
  if (!team.length) return false;
  const hurt = (p: Player, n: number) => {
    // Rites are promises, not swings: rolling does not get you out of one.
    p.hp = Math.max(1, p.hp - Math.round(n * (1 - p.mods.armor) * (p.starch > 0 ? 0.67 : 1)));
    emit(w, { e: 'ouch', x: p.x, y: p.y, n: Math.round(n), who: p.id });
  };
  // The clock stops at nothing for those who have yet to see it run out.
  const done = r.t >= r.life + slack(w);

  if (r.kind === 'soak') {
    const mark = team.find((p) => p.id === r.who[0]);
    const c = r.pts[0]!;
    if (mark && r.t < r.life * 0.6) {
      c.x = mark.x;
      c.y = mark.y;
    }
    if (!done) return true;
    emit(w, { e: 'boom', x: c.x, y: c.y });
    const inside = team.filter((p) => dist(p.x, p.y, c.x, c.y) < r.r);
    if (!inside.length) team.forEach((p) => hurt(p, r.damage * 0.45));
    else inside.forEach((p) => hurt(p, team.length === 1 ? r.damage * 0.32 : r.damage / (inside.length * 1.25)));
    return false;
  }
  if (r.kind === 'pads') {
    r.who = r.pts.flatMap((c, i) => (team.some((p) => dist(p.x, p.y, c.x, c.y) < r.r) ? [i] : []));
    if (r.who.length === Math.min(r.pts.length, team.length)) {
      const boss = w.enemies.find((e) => e.target && e.maxPoise >= 80 && e.state !== 'dead');
      if (boss) damagePoise(w, boss, boss.maxPoise * 0.5);
      emit(w, { e: 'reveal', x: r.pts[0]!.x, y: r.pts[0]!.y });
      return false;
    }
    if (done) team.forEach((p) => hurt(p, r.damage));
    return !done;
  }
  const [a, b] = r.who.map((id) => team.find((p) => p.id === id));
  const end = b ?? r.pts[0];
  if (!a || !end) return false;
  if (dist(a.x, a.y, end.x, end.y) > r.r) {
    emit(w, { e: 'snap', x: (a.x + end.x) / 2, y: (a.y + end.y) / 2 });
    return false;
  }
  if (done) [a, b].forEach((p) => p && hurt(p, r.damage));
  return !done;
}

export const pinDamage = (w: World) => PLAYER.struggle.bleed * DIFFICULTY[w.difficulty].damage;
