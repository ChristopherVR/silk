import { WEAPONS } from '../../sim/items.ts';
import { lerp } from '../../sim/math.ts';
import type { BossKind } from '../../sim/types.ts';
import { px, py } from '../iso.ts';
import { beat, cycle, hop, sat, Shot, threadColours } from './plan.ts';

/** A portable set of real props at the back of the fight circle. */
export function court(s: Shot): void {
  s.locate('drawer');
  s.power = .69;
  // Leave the front row clear when there is a whole party to stage.
  const wing = s.id === 'audience' ? Math.max(0, s.count - 1) * 128 : s.id === 'red' ? s.spread : 0;
  for (const side of [-1, 1]) {
    const flip = side > 0;
    const at = (name: string, x: number, y: number, size: number, shadow: number, glow = 0) =>
      s.prop(name + side, name, side * x - (flip ? 0 : wing), y, { size, flip, shadow, glow, cast: !glow });
    at('drawerfront', 279, -171, 1, 0);
    at('teal', 370, -83, 1.57, 97);
    at('red', 275, -111, .99, 73);
    at('drape', 474, -33, 1.18, 0);
    at('chandelier', 319, -64, .94, 0, .6);
    at('stack', 446, 64, 1.15, 65);
    if (side < 0 || s.id !== 'red') at('coins', 287, 124, .9, 38);
    at('button', 394, 166, 1.22, 73);
  }
  if (wing) s.prop('panel', 'drawerfront', -228, -176);
  s.prop('royal', 'cushion', 65, -126, { size: 1.08, shadow: 69 });
  s.prop('lace', 'lace', -206 - wing * .45, -111, { size: 1.12, shadow: 65 });
}

export function engineRoom(s: Shot): void {
  s.prop('cogs', 'cogs', -415, -198);
  s.prop('gauges', 'gauges', 416, -198);
}

export function commission(s: Shot): void {
  const { t, first } = s;
  s.locate('machine');
  engineRoom(s);
  s.prop('door', 'oakdoor', 0, -113, { size: 1.18, shadow: 112, cast: false });
  s.prop('bank', 'threadcase', -385, -125, { shadow: 98, size: 1.23 });
  s.prop('wall', 'threadcase', 364, -137, { shadow: 100, size: 1.23 });
  const summoned = first === 'intro10';
  const announce = s.since(1);
  const tie = summoned ? 1 : sat((t - 12) / 176);
  s.motif('binding', 'lock', 0, -104, { lift: 174, glow: .18 }, Math.round(32 * tie));
  if (!summoned) {
    s.boss('stitcher', 255, -12, 'hold', 1, { size: .78, flip: true, glow: .37 });
    for (let i = 0; i < 4; i++) {
      s.burst(i === 0 || i === 3 ? -93 : 93, -278 + (i < 2 ? 78 : -84), t - 49 - 44 * i, .49, 'shine');
      const into = announce - 22 - i * 24;
      const boss: BossKind = (['baron', 'mangle', 'kettle', 'jack'] as const)[i]!;
      if (into < 0) continue;
      s.boss(boss, -359 + i * 220, 87 + 6 * (i % 2), 'chest', into < 35 ? 4 : 0, {
        size: .61, lift: 135 * (1 - beat(into, 0, 25)), alpha: beat(into, 0, 14), stretch: 1 - .21 * hop(into, 22, 19),
      });
      s.burst(-359 + i * 220, 96, into - 20, .71, 'poof');
    }
    if (s.calm) s.look(7, -88, 1184);
    else s.track([86, -211, 814], [0, -64, 1160], beat(announce, -48, 110));
  } else {
    const toss = beat(t, 83, 63);
    const arc = hop(t, 83, 63);
    s.boss('stitcher', 202, -23, t < 82 ? 'chest' : t < 162 ? 'offer' : 'point', t < 198 ? 1 : 2, { flip: true, size: .92, glow: .42 });
    s.boss('baron', -184, 71, t < 133 ? 'listen' : t < 238 ? 'hold' : 'chest', t < 139 ? 0 : t < 182 ? 4 : 1, { stretch: 1 - .12 * hop(t, 141, 24) });
    s.motif('red', 'spool', lerp(29, -52, toss), 79, { lift: lerp(228, 117, toss) + arc * 96, size: .74, lean: toss * Math.PI * 2 + .21, glow: .42 }, 0, threadColours[0]);
    s.burst(-52, -35, t - 145, .58, 'shine');
    s.track([14, -100, 1080], [2, -98, 912]);
  }
}

export function oath(s: Shot): void {
  court(s);
  const t = s.since(0), bait = s.since(1), trick = s.since(2), caught = s.since(3);
  const fooled = trick > 0 && trick < 56;
  const look = beat(trick, -8, 17) - beat(trick, 52, 11);
  const turn = hop(trick, -8, 17) + hop(trick, 52, 11);
  const run = beat(trick, 31, 55);
  const snag = beat(trick, 95, 21);
  const stamp = hop(t, 194, 33);
  s.boss('baron', 95 + 25 * look - 20 * snag, 0,
    fooled ? 'protest' : trick > 54 ? 'hold' : bait > 0 || t < 114 ? 'chest' : 'welcome',
    fooled ? 4 : trick > 50 ? 1 : bait > 15 ? 0 : t > 187 ? 2 : 0,
    { flip: !fooled, lift: stamp * 29 + 21 * turn, lean: -.073 * stamp, stretch: 1 + .16 * turn - .13 * hop(t, 225, 13) });
  const x = -172 - 115 * run + 113 * snag;
  s.friend('penny', x, 31, trick < 0 ? (bait > 57 ? 'point' : 'rest') : caught > 0 ? 'sigh' : 'run',
    caught > 26 ? 5 : trick > 84 ? 4 : bait > 22 ? 1 : 0,
    { size: 1.08, flip: trick > 15 && trick < 99, lift: 41 * hop(trick, 36, 37) + 51 * hop(trick, 97, 42), lean: -.12 * turn + .2 * hop(trick, 97, 45) },
    Math.round(4 * snag));
  s.motif('thread', 'spool', 228, 49, { size: .89, shadow: 30, lift: 42, glow: .31 }, 0, threadColours[0]);
  s.burst(x, -23, caught + 22, .83, 'poof');
  if (s.calm) s.look(-38, -97, 921);
  else if (bait < 0) s.track([52, -88, 853], [44, -114, 764], beat(t, 12, 211));
  else if (trick < 0) s.look(-129, -51, 462);
  else if (caught < 0) s.look(-51, -76, 881);
  else s.look(-142, -51, 463);
}

/** Cut from Penny's reaction to the arena itself. The player may have
 * approached from any side. Rejoin them before the combat clock starts. */
function returnToRing(s: Shot, tail: number): void {
  s.locate('drawer');
  s.dress = true;
  s.follow = s.calm ? 1 : beat(51 - tail, 0, 49);
  s.ambience = s.calm ? 0 : .75;
  s.look(0, -131, 876);
  const { x, y } = s.origin;
  const live = s.players.some(p => Math.hypot(p.x - x, p.y - y) < 780);
  if (!live) {
    // Films has a borrowed hero, still at the lamp in the temporary save.
    s.follow = 0;
    const extra = Math.max(0, s.count - 1) * 132;
    s.track([-extra * .5, -131, 876 + extra], [-134 - extra * .5, -60, 1128 + extra], beat(51 - tail, 0, 49));
  }
  let side = 0;
  s.players.forEach((p, i) => {
    const u = live ? px(p.x - x, p.y - y) : -278 - i * 132;
    const v = live ? py(p.x - x, p.y - y) : 84;
    side += u;
    s.hero(p, u, v, 'idle', cycle(s.tick + i * 7, 7, 8), { flip: u > 0 });
  });
  s.boss('baron', 0, 0, 'protest', 1, { flip: side <= 0 }, cycle(51 - tail, 4, 24));
}

export function audience(s: Shot): void {
  const { first, t, count } = s;
  const shout = first === 'halt';
  const lesson = first === 'warning';
  const line = s.since(1);
  const leap = s.since(2);
  const tail = s.at.ticks - t;
  if (!shout && !lesson && tail <= 51) return returnToRing(s, tail);
  court(s);
  const jump = lesson ? hop(t, 45, 71) : 0;
  const roll = lesson ? beat(t, 78, 47) : shout ? 0 : 1;
  const squish = lesson ? hop(t, 25, 20) + hop(t, 116, 30) : 0;
  const move = lesson ? beat(t, 45, 71) : shout ? 0 : 1;
  const hit = lesson ? hop(t, 196, 42) : 0;
  const speaker = shout ? line > -5 && leap < 0 : lesson || line > 0;
  const last = !shout && !lesson;
  const muddy = last && t > 56;
  const furious = last && t > 161;
  const n = Math.max(0, count - 1);

  const bx = 84 - move * 270 - hit * 65;
  const by = -20 + 30 * move;
  if (lesson && t > 24 && t < 116) {
    const radius = .74 + .12 * Math.sin(t / 6);
    s.motif('mark', 'crown', -186, 4, { size: radius, alpha: .73 });
  }
  s.boss('baron', bx, by, shout ? (leap > 0 ? 'protest' : speaker ? 'listen' : t > 102 && t < 240 ? 'chest' : 'point') :
    lesson ? (jump ? 'protest' : hit ? 'sigh' : 'listen') : furious ? 'protest' : muddy ? 'sigh' : 'chest',
    shout ? (leap > 0 ? 2 : speaker ? 4 : t < 63 ? 1 : 0) : lesson ? (jump ? 2 : hit ? 4 : squish ? 3 : 0) : furious ? 2 : muddy ? 4 : 1, {
      flip: lesson ? t < 112 : shout, stretch: 1 + .151 * jump - .34 * squish - .12 * hit + (shout && leap > 0 ? .112 : 0),
      lift: 151 * jump + 31 * hit + (shout ? 25 * hop(leap, 18, 33) : 0), lean: .13 * jump - .21 * hit + (muddy && !furious ? .16 : 0),
    });
  const px = 317 - 35 * move, py = 31 - 56 * move;
  s.friend('penny', px, py, speaker ? 'protest' : 'listen', shout ? (leap > 14 ? 4 : 5) : lesson ? (t < 41 ? 0 : t < 147 ? 2 : 1) : line > 0 ? 4 : 0,
    { flip: true, lean: .05 * Math.sin(t / 15), lift: speaker ? 14 * hop(t % 87, 11, 24) : 0 }, 4);

  s.players.forEach((player, i) => {
    // One volunteer demonstrates. The others spring back in sequence,
    // then lean in to see the muddy tracks. Keep their line of sight clear.
    if (i) {
      const delay = (i - 1) * 8;
      const recoil = lesson ? hop(t, 84 + delay, 46) : 0;
      const back = lesson ? beat(t, 89 + delay, 37) : last ? 1 : 0;
      const lean = last ? beat(t, 44 + delay, 36) : 0;
      s.hero(player, -339 - (i - 1) * 126 - 41 * back + 18 * lean, 103 + (i % 2) * 23,
        recoil ? 'jump' : 'listen', recoil ? Math.floor((t - 84 - delay) * 4 / 46) : cycle(s.tick + i * 19, 7, 12),
        { lift: recoil * 57, lean: -.14 * recoil + .09 * lean, stretch: 1 + .052 * recoil });
      return;
    }
    const go = beat(t, 60, 41);
    const lunge = lesson ? beat(t, 181, 13) - beat(t, 199, 21) : 0;
    const reach = WEAPONS[player.weapon].type;
    const stride = reach === 'hook' ? 6 : reach === 'snips' || reach === 'sling' ? 57 : 44;
    const x = -187 + 227 * roll + (last ? 55 * go : 0) - lunge * stride;
    const y = 26 + roll * 12 + (last ? go * 14 : 0);
    if (last) {
      const frame = t < 102 ? 0 : t < 156 ? Math.floor((t - 102) / 11) : Math.min(9, 5 + Math.floor((t - 156) / 4));
      const step = hop(t, 58, 22) + hop(t, 80, 21);
      const wobble = t > 172 && !s.calm ? .037 * Math.sin(t / 6) : 0;
      s.hero(player, x, y, 'sheepish', frame, { lift: 6 * step + 17 * hop(t, 158, 27), flip: true, lean: wobble - .057 * step });
      return;
    }
    const action = lesson && t >= 78 && t < 125 ? 'dodge' : lesson && t >= 176 && t < 224 ? 'attack1' :
      (shout && t < 65) || (lesson && t >= 224) ? 'listen' : 'idle';
    const frame = action === 'dodge' ? Math.floor((t - 78) * 7 / 47) : action === 'attack1' ? Math.floor((t - 176) / 8) : cycle(t, 7, action === 'listen' ? 12 : 8);
    s.hero(player, x, y, action, frame, { flip: roll > .98, lean: reach === 'hook' ? -.14 * lunge : 0 });
  });
  if (lesson) {
    s.burst(-186, 32, t - 116, 1.41, 'poof');
    s.burst(-109, -87, t - 194, 1.01);
    s.jolt = hop(t, 116, 17) * 8 + hop(t, 198, 15) * 6;
  }
  if (muddy) {
    s.motif('prints', 'prints', 5, 41, { alpha: .94 }, t > 84 ? 3 : t > 67 ? 2 : 1);
    s.burst(-117, -214, t - 166, .86, 'shine');
  }

  if (s.calm) s.look(-n * 64, lesson ? -112 : -76, (lesson ? 1350 : 1060) + n * 128);
  else if (shout) {
    if (leap >= 0) s.track([64, -141, 1010], [35, -134, 948], beat(leap, 4, 89));
    else if (line >= 0) s.look(271, -56, 454);
    else s.track([17 - n * 64, -73, 1020 + n * 138], [75, -99, 805], beat(t, 120, 202));
  } else if (lesson) {
    s.look(8 - 60 * jump - n * 68, -85 - 86 * jump, 1042 + 290 * jump + n * 142);
  } else if (line > 0) s.track([235, -78, 501], [273, -87, 432], beat(line, 5, 84));
  else if (t > 60 && t < 157) s.look(-57, -7, 526);
  else s.look(-85, -115, 903);
}

export function call(s: Shot): void {
  if (s.first === 'wake2') {
    court(s);
    s.boss('baron', 86, -15, s.p < .6 ? 'chest' : 'point', s.p < .64 ? 0 : 1, { flip: true });
    s.friend('penny', -153, 44, 'protest', s.p > .59 ? 2 : 5, { lift: s.p > .58 ? hop(s.t % 82, 12, 34) * 31 : 0 }, 4);
    s.motif('red', 'spool', 228, 60, { lift: 45, shadow: 26, glow: .55 }, 0, threadColours[0]);
    s.track([8, -87, 939], [-44, -68, 812]);
    return;
  }
  s.locate('box', 'room');
  s.dress = true;
  const trace = s.first === 'wake_home';
  // Speak from the edge of the rug, clear of the real lamp at (-43, 26).
  s.prop('chair', 'readingchair', -325, -179, { size: .94, shadow: 69 });
  s.prop('work', 'lace', -365, -3, { size: .79, shadow: 49 });
  s.prop('thread', 'teal', -61, -203, { size: .81, shadow: 53 });
  s.friend('specs', -189, -54, trace ? 'point' : s.p < .33 ? 'wave' : s.p < .68 ? 'welcome' : 'chest', trace ? 0 : s.p < .39 ? 4 : s.p > .72 ? 5 : 0, {
    size: 1.17, lift: hop(s.t, 13, 25) * 14, glow: .41,
  });
  if (trace) {
    s.motif('gold', 'trail', 189, 29, { lean: .32 }, Math.floor(22 * sat(s.p * 1.7)));
    s.players.forEach((p, i) => {
      const dash = sat((s.p - .66 + i * .035) / .36);
      s.hero(p, 94 + 111 * i + 151 * dash, -19 + i * 32 + 73 * dash,
        dash ? 'hurry' : 'listen', cycle(s.t + 11 * i, dash ? 5 : 7, dash ? 8 : 12), { flip: !dash });
    });
    s.track([s.spread * .46, -115, 874 + s.spread], [47 + s.spread * .46, -71, 941 + s.spread]);
  } else s.track([-164, -143, 686], [-191, -167, 515]);
}
