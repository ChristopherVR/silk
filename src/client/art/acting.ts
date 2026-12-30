import { CanvasSource, Texture } from 'pixi.js';
import type { Actor, Motif } from '../stage/plan.ts';
import { rigOf } from './bodies.ts';
import { drawBoss } from './boss.ts';
import { cel, type Cel } from './cels.ts';
import { drawHero, heroBox } from './hero.ts';
import type { Ctx, Pt } from './ink.ts';
import { drawMotif } from './motifs.ts';
import { drawFriend } from './performance.ts';
import { paintKey, propExtent } from './paint.ts';
import { drawProp } from './props.ts';

type Bounds = [left: number, top: number, right: number, bottom: number];
const bounds: Partial<Record<Motif, Bounds>> = {
  open: [-130, -330, 130, 7], title: [-225, -128, 225, 128], end: [-262, -95, 262, 28],
  letter: [-120, -104, 120, 104], whole: [-120, -104, 120, 104], strip: [-150, -14, 118, 55],
  lens: [-23, -23, 23, 23], crown: [-161, -80, 161, 80], trail: [-202, -44, 202, 42],
  lock: [-124, -118, 124, 127], blanket: [-152, -111, 152, 135],
  bubble: [-33, -33, 33, 33], steam: [-28, -48, 28, 5],
  sleep: [-52, -37, 52, 12], spool: [-41, -54, 41, 54], prints: [-78, -30, 79, 37],
};
const small = matchMedia('(pointer: coarse)').matches;

interface Drawing {
  ctx: Ctx;
  cel: Cel;
  tag: string;
}

/** Keep one reusable drawing surface per performer. A performance has thousands
 * of possible mouth / expression / hand combinations, but only one per actor is
 * visible at once. A pause or a repeated cel requires no repaint or upload. */
export class Performers {
  private readonly live = new Map<string, Drawing>();

  private frame(name: string, tag: string, box: Bounds, quality: number, paint: (c: Ctx) => void, soles?: readonly Pt[]): Cel {
    let seat = this.live.get(name);
    const [l, t, r, b] = box;
    if (!seat) {
      const res = small ? Math.min(1.48, quality * .65) : quality;
      const canvas = document.createElement('canvas');
      canvas.width = Math.ceil((r - l) * res);
      canvas.height = Math.ceil((b - t) * res);
      const ctx = canvas.getContext('2d')!;
      const texture = new Texture({ source: new CanvasSource({ resource: canvas }) });
      const anchor = { x: -l * res / canvas.width, y: -t * res / canvas.height };
      seat = { ctx, tag: '', cel: { texture, anchor, scale: 1 / res, soles } };
      this.live.set(name, seat);
      ctx.scale(res, res);
      ctx.translate(-l, -t);
      ctx.imageSmoothingQuality = 'high';
    }
    if (seat.tag !== tag) {
      seat.ctx.clearRect(l - 1, t - 1, r - l + 2, b - t + 2);
      seat.ctx.save();
      paint(seat.ctx);
      seat.ctx.restore();
      seat.tag = tag;
      seat.cel.texture.source.update();
    }
    return seat.cel;
  }

  drawing(actor: Actor): Cel {
    const role = actor.role;
    switch (role.kind) {
      case 'boss': {
        const { boss, acting } = role;
        const tabletop = boss === 'stitcher' && (acting.gesture === 'read' || acting.gesture === 'sew');
        const k = rigOf(boss).size;
        const top = boss === 'jack' ? -490 : -416;
        const limits: Bounds = tabletop ? [-169, -271, 164, 12] : [-260 * k, top * k, 406 * k, 68 * k];
        const feet: Pt[] | undefined = rigOf(boss).shoes ? [[-48 * k, 0], [48 * k, 0]] : undefined;
        return this.frame(boss + (tabletop ? ':top' : ''), JSON.stringify(role), limits, tabletop ? 2.3 : 1.72,
          c => drawBoss(c, boss, 'stalk', acting.frame % 8, 1, false, acting), feet);
      }
      case 'friend': {
        const { who, acting, captive } = role;
        const limits: Bounds = who === 'seamstress' ? [-188, -376, 188, 9] : [-122, -194, 122, 9];
        return this.frame(who, JSON.stringify(role), limits, who === 'seamstress' ? 2.3 : 3,
          c => drawFriend(c, who, acting, captive), [[-29, 0], [29, 0]]);
      }
      case 'player': {
        const { anim, player, frame } = role;
        const { slot, hero, weapon } = player;
        return cel(`hero:cinema:${hero}:${slot}:${weapon}:${anim}:${frame}`, heroBox(anim, frame, weapon), 2.5,
          c => drawHero(c, hero, slot, anim, frame, false, weapon));
      }
      case 'motif': {
        const { name, frame, colour } = role;
        const limits = bounds[name] ?? [-108, -108, 108, 108];
        const draw = (c: Ctx) => drawMotif(c, name, frame, colour);
        const res = name === 'title' || name === 'letter' || name === 'whole' || name === 'strip' ? 3 : 2;
        if (name === 'lock' || name === 'trail') return this.frame(name, String(frame), limits, res, draw);
        const [l, t, r, b] = limits;
        return cel(`prop:story:${name}:${frame}:${colour}`, { l, t, r, b }, res, draw);
      }
      case 'prop': {
        const { name, frame } = role;
        const art = propExtent(name, frame);
        const w = Math.ceil(art.width * .5) + 12;
        const box = { l: -w, r: w, t: -Math.ceil(art.top) - 5, b: 84 };
        return cel('prop:stage:' + paintKey(name, frame), box, w > 180 ? 1.3 : 2, c => drawProp(c, name, frame));
      }
    }
  }

  clear(): void {
    for (const { cel } of this.live.values()) cel.texture.destroy(true);
    this.live.clear();
  }
}
