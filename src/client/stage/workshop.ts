import { lerp } from '../../sim/math.ts';
import { cycle, beat, ease, hop, sat, Shot } from './plan.ts';
import { px, py } from '../iso.ts';

/** The table top, needle, caster and the line coming out of the needle have
 * fixed marks on the Sewing Box floor. All the shots share those marks. */
export function furniture(s: Shot, opened = 0, rocking = 0): void {
  s.locate('box', 'room');
  s.prop('casement', opened && s.id !== 'intro' ? 'springlight' : 'casement', -78, -136, { size: 1.13, cast: false, glow: .66 });
  s.prop('back', 'threadcase', 234, -110, { size: 1.08, shadow: 98 });
  s.prop('far', 'threadcase', -578, -44, { size: 1.2, shadow: 95, flip: true });
  if (opened > 0) s.motif('day', 'open', -352, -115, { glow: opened, alpha: opened });
  s.prop('door', 'oakdoor', -352, -114, { shadow: 93, cast: false, alpha: 1 - opened });
  s.prop('chair', 'readingchair', -195, -61, { size: 1.07, lean: rocking, shadow: 81 });
  const curtain = !s.first;
  const left = s.first === 'end3' ? s.spread : curtain ? s.spread / 2 : 0;
  const right = s.first === 'end2' || s.first === 'true5' ? s.spread : curtain ? 74 + s.spread / 2 : 0;
  s.prop('left', 'teal', -430 - left, 97, { size: .86, shadow: 66 });
  s.prop('right', 'red', 366 + right, 47, { size: .89, shadow: 61 });
  s.prop('basket', 'lace', 288 + right, 87, { size: .84, shadow: 57 });
  s.prop('yarn', 'amber', 343 + right, 126, { size: .72, shadow: 36 });
  s.prop('thimble', 'thimble', -351 - left, 155, { size: .93, shadow: 64 });
  s.prop('bench', 'worktable', 94, 0, { shadow: 108 });
  s.prop('flame', 'candle', 239, -31, { size: .94, shadow: 32, cast: false }, cycle(s.tick, 6, 4));
}

/** Tabletop incarnation of the same mechanical boss. */
export function machine(s: Shot, face: number, running: boolean, sound = true, lean = 0, frame = cycle(s.tick, 4, 8)): void {
  s.boss('stitcher', 94, 2, running ? 'sew' : 'read', face, {
    size: .78, lift: 181, shadow: 0, flip: true, glow: running ? .39 : .16,
    stretch: 1 + (sound && s.voice === 'stitcher' ? s.mouth * .019 : 0), lean,
  }, frame);
}

export function workshop(s: Shot): void {
  const { first, t, p } = s;
  const before = s.since(0);
  const villain = first === 'intro7' || first === 'intro8';
  const leaving = first === 'intro4';
  const open = leaving ? beat(t, 108, 45) - beat(t, 208, 31) : 0;
  furniture(s, open, leaving ? .045 * Math.sin(t / 16) : 0);
  if (villain) {
    s.power = .46;
    s.ambience = .84;
    s.light = 0xf9cec0;
  }
  if (first === 'intro1' || first === 'intro2' || first === 'intro3') {
    const fixing = first === 'intro1';
    const snap = first === 'intro2';
    const plink = snap ? beat(t, 4, 25) : 0;
    const startle = snap ? hop(t, 1, 34) : 0;
    const laugh = first === 'intro3' ? hop(t, 42, 41) : 0;
    machine(s, snap ? 4 : fixing ? 3 : 0, fixing, false, Math.sin(t * .41) * (fixing ? .012 : 0));
    s.friend('seamstress', -132, 24, fixing ? 'sew' : snap ? 'protest' : 'welcome', snap ? 4 : 0, {
      lean: -.09 * startle + .048 * laugh, lift: 26 * startle, stretch: 1 + .06 * startle - .04 * laugh,
    });
    s.prop('cup', 'cup', -228, 43, { size: .56, lift: 182 });
    if (snap && t < 30) s.motif('rim', 'lens', -159 - plink * 69, 59,
      { lift: 293 - 62 * plink + 43 * hop(t, 0, 30), lean: plink * 5 });
    if (snap) s.burst(-228, -183, t - 29, .48, 'shine');
    if (fixing) s.track([-32, -131, 1020], [-23, -128, 864]);
    else if (snap) s.track([-131, -204, 662], [-96, -187, 771], beat(t, 32, 104));
    else s.track([-59, -160, 813], [-102, -199, 689]);
    return;
  }

  if (leaving) {
    const walk = beat(t, 24, 144);
    const waving = t > 107;
    machine(s, 3, false, false, 0, 0);
    s.friend('seamstress', lerp(-103, -339, walk), lerp(47, -97, walk), waving ? 'wave' : 'run', waving ? 1 : 0, {
      flip: !waving, alpha: 1 - beat(t, 180, 36), lift: t < 149 ? 6 * Math.abs(Math.sin(t / 6)) : 0,
      size: 1 - .19 * walk, lean: waving ? -.06 : .05 * Math.sin(t / 6),
    });
    s.motif('letter', 'whole', 4, 14, { lift: 192, size: .51, lean: -.32 }, 1);
    if (s.calm) s.look(-106, -149, 1050);
    else s.track([-165, -162, 998], [-22, -196, 720], beat(t, 184, 118));
    return;
  }

  if (first === 'intro5') {
    // A clean tear just under "home by". The moth holds the missing
    // strip by one corner all the way out of shot.
    const steal = s.since(1);
    const enter = beat(steal, -116, 106);
    const away = beat(steal, -4, 169);
    const fly = hop(steal, -4, 177);
    machine(s, steal < 17 ? 3 : 4, false, false, 0, 0);
    const size = 1.14, lean = -.085, paperX = -51, paperY = -242;
    const flutterY = 14 * Math.sin(t / 10);
    s.motif('letter', 'letter', paperX, 36, { lift: 36 - paperY, size, lean: lean - .05 * hop(steal, 5, 32), glow: .33 });
    const corner = lean - (.37 + .079 * Math.sin(steal / 8)) * fly;
    const dx = 29 * Math.cos(lean) - 48 * Math.sin(lean);
    const dy = 29 * Math.sin(lean) + 48 * Math.cos(lean);
    const x = paperX + size * dx + 351 * away;
    const y = paperY + size * dy - away * 124 - fly * 22 + away * flutterY;
    s.motif('strip', 'strip', x, 40, { lift: 40 - y, size, lean: corner }, 1);
    if (enter > 0) {
      const flutter = [0, 1, 2, 3, 4, 5, 2, 1][cycle(t, 3, 8)]!;
      const tilt = -.11 + Math.sin(t / 11) * .15;
      // The legs are a little higher on the lower row of the wing cycle.
      // Rotate both registration marks first, then join them in world space.
      const footY = flutter < 3 ? 32 : 39;
      const toeX = x + size * (77 * Math.cos(corner) - 5 * Math.sin(corner));
      const toeY = y + size * (77 * Math.sin(corner) + 5 * Math.cos(corner));
      const bodyX = toeX + 18 * Math.cos(tilt) - footY * Math.sin(tilt) + (1 - enter) * 119;
      const bodyY = toeY + 18 * Math.sin(tilt) + footY * Math.cos(tilt) + (1 - enter) * (flutterY - 109);
      s.prop('pilferer', 'flutter_' + flutter, bodyX, 48, { size: .6, lift: 48 - bodyY, lean: tilt, alpha: sat(enter * 3), glow: .33 });
    }
    s.burst(74, -203, steal, .6, 'shine');
    if (s.calm) s.look(9, -205, 698);
    else s.track([-5, -210, 616], [96, -229, 770], beat(steal, 9, 108));
    return;
  }

  const fret = first === 'intro8';
  const turn = fret ? hop(before, 52, 45) : hop(t, 65, 167);
  machine(s, fret ? (before < 92 ? 4 : before < 152 ? 2 : 5) : (t < 45 ? 0 : t > 220 ? 5 : 4), fret && turn > .4, true,
    fret ? -.12 * turn + .035 * Math.sin(t / 8) : Math.sin(t / 13) * .042 * turn, fret ? s.frame % 8 : 1);
  const flip = [87, 131, 165, 192, 210].reduce((v, start) => v + hop(t, start, 17), 0);
  s.motif('letter', 'letter', -69, 19, { size: fret ? .52 : .79, lean: -.213 + .32 * flip, lift: 213 + (fret ? 0 : 46 + 26 * flip), glow: .3 });
  if (fret) {
    s.track([27, -222, 561], [58, -229, 501], beat(before, 0, 116));
    s.burst(-4, -229, before - 66, .52, 'shine');
    s.jolt = 3 * hop(before, 66, 22);
  } else s.track([47, -175, 743], [9, -199, 646], ease(p));
}

export function waking(s: Shot): void {
  s.locate('drawer', 'lamp');
  s.dress = true;
  const title = s.at.card.art === 'title';
  const time = title ? 270 + s.t : s.since(1);
  const weather = beat(s.t, 4, 27);
  s.power = title ? .5 : .24 + .2 * weather;
  s.ambience = title ? .58 * (1 - beat(s.t, 88, 72)) : .61;
  const [baseX, baseY] = [s.origin.x, s.origin.y];
  const seats = Math.max(0, s.count - 1);
  const wide = 554 + seats * 95;
  const wideTitle = 889 + seats * 84;
  const above = -144 - seats * 14;
  s.players.forEach((player, i) => {
    // Use the exact spawn points in play, even if seats were reassigned.
    const x = px(player.x - baseX, player.y - baseY);
    const y = py(player.x - baseX, player.y - baseY);
    const when = time - 89 - (i % 2) * 7 - (i > 1 ? 12 : 0);
    const a = hop(when, 0, 38);
    const up = when >= 38;
    const doze = when < 0;
    const ready = title && s.t >= 112 + 3 * i;
    s.hero(player, x, y, doze ? 'down' : up ? (ready ? 'idle' : 'listen') : 'jump',
      doze ? cycle(s.tick + i * 5, 10, 6) : up ? cycle(s.tick + i * 5, 7, ready ? 8 : 12) : Math.floor(4 * when / 38), {
      flip: ready ? x < 0 : x > 0, lift: a * 70, stretch: 1 - .11 * hop(when, -18, 18) - .12 * hop(when, 38, 14),
    });
    if (doze && !s.calm) s.motif('sleep' + i, 'sleep', x + 20, y, { lift: 116 + Math.sin(s.tick / 18 + i) * 7, size: .76, alpha: 1 - beat(when, -34, 31) }, cycle(s.tick, 17, 3));
    s.burst(x, y + 9, when - 38, .6, 'poof');
  });
  if (!title) {
    if (s.calm) s.look(0, above, wideTitle);
    else if (time < 26) s.track([0, -41, wide + 306], [-26, -74, wide + 38], beat(s.t, 0, 172));
    else s.track([-26, -74, wide + 38], [0, above, wideTitle], beat(time, 26, 107));
  } else {
    s.look(0, above, wideTitle);
    const enter = beat(s.t, 0, 22);
    const gone = beat(s.t, 100, 44);
    s.follow = s.calm ? Number(s.t >= 145) : beat(s.t, 58, 103);
    s.motif('title', 'title', 0, 160, {
      lift: 409 + 19 * seats + (s.calm ? 0 : (1 - enter) * 36 + gone * 45),
      size: (.73 + seats * .046 + .19 * s.follow) * (1 + (s.calm ? 0 : .13 * hop(s.t, 2, 23))),
      alpha: enter - gone,
    });
  }
}
