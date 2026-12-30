import { lerp } from '../../sim/math.ts';
import { ENCORE_PEAK } from '../../sim/story.ts';
import { court, engineRoom } from './court.ts';
import { beat, cycle, hop, sat, Shot, threadColours, type Gesture } from './plan.ts';
import { furniture, machine } from './workshop.ts';

const surrounds: Record<string, string[]> = {
  laundry: ['basket', 'towels', 'bigpeg', 'soap', 'pipework'],
  pantry: ['saucepan', 'bottle', 'pot', 'candle', 'potrack'],
  attic: ['blocks', 'book', 'tower', 'engine', 'toytrain'],
  floor: ['book', 'wool', 'mushroom', 'matchbox', 'mooncloth'],
  machine: ['oildrum', 'piston', 'gear', 'bobbin'],
};

function circle(s: Shot, zone: string): void {
  if (zone === 'drawer') return court(s);
  s.locate(zone);
  const objects = surrounds[zone]!;
  if (zone === 'machine') engineRoom(s);
  else s.prop('wall', objects[4]!, -s.spread * .35, -169, { size: 1.1 + s.spread / 896 });
  for (const side of [-1, 1]) {
    s.prop('light' + side, zone === 'machine' ? 'chandelier' : 'candle', side * 210, -158, { size: 1.22, glow: .55, cast: false }, cycle(s.tick, 7, 4));
    const marks = [[373, -106, 1.56], [302, -87, 1.09], [486, 71, 1.48], [361, 128, 1.06]] as const;
    for (const [i, [x, y, k]] of marks.entries()) {
      const wing = side > 0 ? 0 : s.spread * (y < 0 ? .44 : 1);
      s.prop('dress' + i + side, objects[side > 0 ? i : 3 - i]!, side * x - wing, y, { size: k, flip: side < 0, shadow: k * 57 });
    }
  }
}

/** Stay on the ring for the keeper's last line. The close-up plays the
 * punchline or lets a quiet word land before the cut to the entire party. */
export function farewell(s: Shot): void {
  const { p, t } = s;
  const kind = s.at.card.boss!;
  const room = ({ red: 'drawer', blue: 'laundry', gold: 'pantry', green: 'attic', silver: 'floor' } as Record<string, string>)[s.id] ?? 'machine';
  s.locate(room);
  s.dress = true;
  s.power = .51;
  s.ambience = .67;
  let gesture: Gesture = 'listen', face = 4;
  let lift = 0, stretch = 1, lean = 0;
  let width = 765, high = -135;
  switch (kind) {
    case 'baron': {
      const air = beat(p, .35, .55);
      gesture = p < .28 ? 'protest' : p < .59 ? 'chest' : 'sigh';
      face = p < .44 ? 4 : 5;
      stretch = 1.04 - air * .18;
      lean = -.055 * air;
      s.burst(141, -142, t - 103, .54, 'poof');
      break;
    }
    case 'mangle':
      gesture = p < .61 ? 'hold' : 'sigh';
      face = p < .27 ? 4 : p < .91 ? 5 : 3;
      stretch = 1 - .16 * beat(p, .62, .31);
      lean = -.131 * beat(p, .32, .66);
      break;
    case 'kettle':
      gesture = p < .49 ? 'chest' : p < .75 ? 'offer' : 'sigh';
      face = p < .45 ? 0 : p < .9 ? 5 : 3;
      lean = -.13 * hop(p, .51, .49);
      high = -158;
      width = 818;
      break;
    case 'jack':
      gesture = p < .48 ? 'welcome' : p < .64 ? 'hold' : 'sigh';
      face = p < .45 ? 1 : p < .62 ? 4 : 5;
      stretch = 1 - beat(p, .54, .4) * .23;
      high = -171;
      width = 844;
      break;
    case 'mothking':
      gesture = p < .52 ? 'hold' : 'sigh';
      face = p < .48 ? 4 : 3;
      lift = 21 * (1 - beat(p, .24, .76));
      s.light = 0xe2efff;
      s.power = .48 + .29 * beat(p, .4, .54);
      s.motif('glimmer', 'spark', -148, 34, { lift: 198, glow: .84, size: .79 }, cycle(t, 7, 12));
      break;
    case 'stitcher':
      gesture = p < .53 ? 'hold' : 'listen';
      face = p < .49 ? 5 : 4;
      lean = -.044 * hop(p, .4, .6);
      high = -167;
      width = 893;
      break;
  }
  const spring = kind === 'jack' ? 38 * hop(t, 24, 37) + 21 * hop(t, 69, 32) : 0;
  s.boss(kind, 0, 0, gesture, face, { flip: true, lift, stretch, lean, spring });
  s.track([0, high, width + 134], [-26, high, width], beat(p, .04, .76));
}

/** The last few bubbles get away. They have the exact shape of Madame's
 * projectiles, but the combat clock is stopped while she confides in us. */
function suds(s: Shot): void {
  if (s.calm) return;
  for (const [i, [start, x, dx, size, life]] of ([
    [3, 27, -73, .58, 89], [15, 36, -59, .3, 77], [71, 219, 73, .78, 112], [85, 231, 81, .38, 98],
  ] as const).entries()) {
    const t = s.t - start;
    if (t < 0) continue;
    const u = sat(t / life);
    const left = x + u * dx + 6 * Math.sin(t / 11);
    const lift = 192 + u * 150;
    if (t < life) s.motif('suds' + i, 'bubble', left, 12, {
      lift, size: size * beat(t, 0, 18) * (1 + .2 * hop(t, life - 9, 10)), alpha: .86,
    });
    else if (size > .5) s.burst(x + dx, -330, t - life, .48, 'shine');
  }
}

/** One line alone with each keeper. The red silk, half-finished tea,
 * empty toy box and folded letter have different business on each beat. */
function confidence(s: Shot): void {
  const { t, id, frame } = s;
  let gesture: Gesture, face: number;
  let lean = 0, lift = 0, spring = 0;
  const blink = (start: number) => t >= start && t < start + 7;
  switch (id) {
    case 'red': {
      const remember = beat(t, 32, 27);
      gesture = t < 40 ? 'chest' : t < 194 ? 'hold' : 'offer';
      face = t < 45 ? 5 : t < 121 ? 0 : t < 200 ? 4 : blink(249) ? 3 : 5;
      lean = -.043 * hop(t, 55, 86) + .07 * beat(t, 202, 116);
      const weight = beat(t, 173, 47);
      s.motif('memory', 'spool', -23 - 8 * weight, 60, {
        size: .64 * remember, lift: 228 - weight * 32 + 6 * Math.cos(frame * Math.PI / 12),
        glow: .48, lean: -.17 + .08 * weight,
      }, 0, s.at.card.tint);
      s.track([18, -95, 919], [65, -106, 833], beat(t, 153, 192));
      break;
    }
    case 'blue':
      gesture = t < 50 ? 'sigh' : t < 160 ? 'hold' : t < 225 ? 'listen' : t < 321 ? 'chest' : 'offer';
      face = t < 52 || blink(183) ? 3 : t < 164 ? 4 : 5;
      lean = .061 * hop(t, 63, 96) - .053 * hop(t, 192, 151);
      suds(s);
      s.track([57, -136, 961], [101, -128, 733], beat(t, 121, 221));
      break;
    case 'gold': {
      const set = beat(t, 239, 67);
      gesture = t < 268 ? 'offer' : t < 316 ? 'chest' : 'sigh';
      face = t < 69 ? 0 : blink(124) ? 3 : t < 246 ? 4 : 5;
      const high = 180 + Math.cos(frame * Math.PI / 12) * 9;
      const x = -51 + 27 * set, y = lerp(high, 0, set);
      s.prop('tea', 'cup', x, 21, { size: .49, lift: y, shadow: 38 });
      const heat = 1 - beat(t, 163, 124);
      s.motif('steam', 'steam', x - 4, 24, { size: .88, lift: y + 54, alpha: heat }, cycle(t, 6, 12));
      s.track([17, -141, 961], [74, -148, 901], beat(t, 96, 197));
      break;
    }
    case 'green':
      // A demonstration of "again", then he waits. The feet of the
      // box stay where they are while the spring compresses.
      spring = -34 + 92 * hop(t, 55, 71) + 26 * hop(t, 126, 32) - 29 * beat(t, 195, 107);
      gesture = t < 58 ? 'hold' : t < 123 ? 'wave' : t < 205 ? 'listen' : t < 312 ? 'chest' : 'sigh';
      face = t < 65 ? 5 : t < 115 ? 1 : t < 194 ? 4 : t > 312 ? 3 : 5;
      s.track([31, -171, 1142], [98, -132, 805], beat(t, 157, 174));
      break;
    default: {
      const show = beat(t, 132, 72);
      gesture = t < 71 ? 'sigh' : t < 172 ? 'hold' : 'offer';
      face = t < 81 ? 5 : blink(97) ? 3 : t < 227 ? 4 : 5;
      lift = 16 * hop(t, 65, 133);
      s.motif('hidden', 'strip', -44, 40, { lift: 239, glow: .43, size: .65 * show, lean: -.41 + .21 * show }, 1);
      s.track([48, -149, 1012], [50, -161, 883], beat(t, 103, 163));
    }
  }
  const kind = id === 'silver' ? 'mothking' : s.at.card.boss!;
  if (s.spread) s.look(s.camera.x - s.spread * .5, s.camera.y, s.camera.width + s.spread);
  s.boss(kind, 121, -12, gesture, face, { flip: true, lean, lift, spring, glow: .22 });
}

export function released(s: Shot, flags: readonly string[]): void {
  const { at, t, tick, id } = s;
  const silver = id === 'silver';
  const room = ({ red: 'drawer', blue: 'laundry', gold: 'pantry', green: 'attic' } as Record<string, string>)[id] ?? 'floor';
  circle(s, room);
  const kind = silver ? 'mothking' : at.card.boss!;
  const extra = s.spread;
  s.power = silver ? .83 : .57;
  s.light = silver ? 0xe3eaff : 0xffefc8;
  s.party(-161, 37, 1, at.index === 3 && t > 119);
  if (id === 'red' && !flags.includes('ally:penny')) {
    const pleased = at.index === 3 && t > 100;
    const lifted = pleased ? hop(t, 124, 34) : at.index === 1 ? hop(t, 46, 44) : 0;
    s.friend('penny', 336, 61, 'listen', lifted ? 4 : pleased ? 1 : at.index === 2 ? 5 : 0,
      { size: .89, lift: 26 * lifted, flip: true }, 4);
  }
  if (at.index === 2) return confidence(s);

  if (at.index === 1) {
    const settle = beat(t, 10, 84);
    const wave = Math.cos(t / 9) * (1 - settle);
    const bounce = hop(t, 22, 44);
    const jack = id === 'green';
    const spring = 52 * bounce - 38 * settle + 23 * hop(t, 76, 33) - 29 * beat(t, 134, 73);
    const deflate = id === 'red' ? .11 * beat(t, 99, 64) : 0;
    s.boss(kind, 121, -12, settle < .13 ? 'hold' : 'sigh', settle < .23 ? 4 : t > 161 ? 5 : 3, {
      flip: true, lean: jack ? 0 : -.09 * wave + .045 * settle, lift: jack ? 0 : bounce * 17, spring: jack ? spring : 0,
      stretch: jack ? 1 : 1 - .2 * settle + .07 * wave - deflate, glow: .22,
    });
    s.burst(126, 16, t - 19, 1.36, 'poof');
    s.look(8 - extra / 2, jack ? -159 : -101, (jack ? 1112 : 952) + extra);
    return;
  }

  const send = beat(t, 15, 106);
  const arc = hop(t, 15, 106);
  const again = id === 'green';
  const encore = t - at.ticks - ENCORE_PEAK;
  const spring = again ? -56 + 122 * hop(encore, -24, 48) + 69 * beat(encore, 3, 29) + 18 * hop(encore, 18, 28) : 0;
  const rise = again && encore > -24;
  const smile = again ? rise : t > (id === 'blue' ? 42 : 110);
  s.boss(kind, 121, -12, rise ? 'wave' : t < 116 ? 'offer' : smile ? 'chest' : 'listen', smile ? 0 : 5, {
    flip: true, lean: .054 * arc, spring, glow: .22,
  });
  const gx = lerp(-29, -156, send);
  const gy = 135 + arc * 122 + send * (147 + 9 * Math.sin(t / 19));
  const size = .68 + .23 * send;
  if (id === 'gold') s.prop('tea', 'cup', -24, 21, { size: .49, shadow: 38 });
  if (silver) {
    s.motif('scrap', 'strip', gx + 24, 96, { lift: gy + 74, glow: .77, size: .69 + .57 * send, lean: -.11 + .18 * arc });
    s.motif('silver', 'spool', gx + 23, 97, { lift: gy - 4, glow: .53, size: size * .68, lean: .21 + arc }, 0, '#ccdfec');
  } else {
    s.motif('gift', 'spool', gx, 100, { size, lean: send * Math.PI * 2 - .16, lift: gy + 46, glow: .75, shadow: 27 }, 0, at.card.tint);
  }
  s.motif('shine', 'spark', gx, 121, { size: 1.2, lift: gy + 56, alpha: .91 }, cycle(tick, 5, 12));
  s.burst(-154, -113, t - 117, .9, 'shine');
  if (again) {
    if (s.calm) s.look(12 - extra / 2, -178, 1187 + extra);
    else s.track([-42 - extra / 2, -114, 967 + extra], [12 - extra / 2, -178, 1187 + extra], beat(encore, -65, 55));
  } else {
    const tall = silver || id === 'gold';
    const high = tall ? -136 : -116;
    s.track([2 - extra / 2, high, 1020 + extra], [(id === 'red' ? 0 : -14) - extra / 2, high, (tall ? 948 : 875) + extra]);
  }
}

/** The same four bindings close and open. Each loose end goes back to a
 * spool before the player gets control in the machine room. */
export function threshold(s: Shot): void {
  circle(s, 'machine');
  const { t, first } = s;
  const door = first === 'door1';
  const extra = s.spread;
  if (door) {
    const open = beat(t, 229, 61);
    s.motif('day', 'open', 73, -82, { size: 1.18, alpha: open, glow: open });
    s.prop('door', 'oakdoor', 73, -82, { size: 1.18, shadow: 98, cast: false, alpha: 1 - open });
    s.motif('locks', 'lock', 73, -77, { lift: 164, alpha: 1 - open }, Math.round(32 * (1 - beat(t, 154, 94))));
    threadColours.forEach((tint, i) => {
      const when = [26, 68, 108, 150][i]!;
      const u = beat(t, when, 24);
      s.motif('thread' + i, 'spool', 30 + 73 * i, 54, {
        lift: 87 + hop(t, when, 29) * 32, lean: u * Math.PI * 2, glow: u * .68, size: .65, alpha: u, shadow: 27,
      }, 0, tint);
    });
    s.party(-157, 37);
    s.look(4 - extra * .5, -137, 1176 + extra);
  } else {
    flywheel(s, t / 44);
    s.boss('stitcher', 105, -22, 'point', t > 222 ? 2 : 1, { flip: true, glow: .4 });
    s.party(-193, 64);
    s.track([-22 - extra / 2, -109, 1130 + extra], [69 - extra / 2, -148, 842 + extra]);
  }
}

function flywheel(s: Shot, turn: number): void {
  s.motif('wheel', 'loom', 137, -127, { lean: s.calm ? 0 : turn, lift: 108, size: 1.45 });
  s.motif('gear', 'loom', -126, -146, { lean: s.calm ? 0 : -turn * 1.72, lift: 72, size: .91 });
}

function lastStitch(s: Shot): void {
  const { first, t } = s;
  circle(s, 'machine');
  const show = first === 'true1', cut = first === 'end1', key = first === 'true4';
  const read = first === 'true2';
  const tick = show || cut ? t : key ? Math.min(t, 149) : 0;
  const stop = cut ? 93 : 150;
  const running = (show || cut || key) && tick < stop;
  flywheel(s, key || cut ? (Math.min(tick, stop) - Math.min(tick, stop) ** 2 / (2 * stop)) / 32 : tick / 39);
  const sad = cut || key || first === 'true3' && t > 154;
  const reveal = show ? beat(t, 94, 77) : cut ? 0 : key ? 1 - beat(t, 46, 70) : 1;
  s.boss('stitcher', 106, 0, running ? 'point' : sad ? 'sigh' : 'listen',
    running ? 1 : sad ? 3 : read && t > 220 ? 5 : 4, {
      glow: .22, flip: true, stretch: 1 - (sad ? .096 : 0) + .022 * Math.sin(t / 17),
    }, running ? s.frame : 0);
  const extra = s.spread;
  s.party(-173, 32);
  if (cut) {
    const fly = beat(t, 87, 63);
    s.prop('needle', 'token_needle', -36, 46, { size: 1.74, lean: -.71, lift: 130 + fly * 151, glow: .63 });
    s.burst(-36, -91, t - 90, .81, 'shine');
  } else {
    s.motif('letter', 'whole', -61, 90, {
      size: read ? 1.18 : .72, lift: read ? 296 : 141 + 66 * reveal, glow: .63,
      lean: -.11 + .035 * Math.sin(t / 33), alpha: reveal * (first === 'true3' ? .75 : 1),
    });
    if (key) {
      const click = beat(t, 194, 66);
      s.motif('key', 'key', -72, 80, { lean: Math.PI * 2 * click, glow: .58, lift: 235 + hop(t, 204, 73) * 42, alpha: click });
      s.burst(-67, -162, t - 258, .96, 'shine');
    }
  }
  if (read) s.track([-16, -174, 716], [-15, -173, 652]);
  else if (first === 'true3') s.track([77, -116, 915], [119, -120, 744]);
  else s.track([-14 - extra / 2, -88, 1100 + extra], [8, -130, 934]);
}

export function closing(s: Shot): void {
  const { first, id, t } = s;
  if (['end1', 'true1', 'true2', 'true3', 'true4'].includes(first)) return lastStitch(s);
  const back = id === 'truth', end = !first;
  const opened = first === 'end2' ? beat(t, 42, 84) : 1;
  furniture(s, opened, !back ? Math.sin(t / 22) * .061 : 0);
  s.power = .72;
  s.light = 0xffedb1;
  machine(s, back ? 0 : 3, false, false, 0, 1);
  if (!back && first !== 'end2') {
    const tuck = first === 'end3' ? beat(t, 50, 118) : 1;
    s.motif('blanket', 'blanket', lerp(-46, 95, tuck), 19, { lift: 259 + 61 * hop(t, 47, 128), lean: (1 - tuck) * .37, alpha: sat(tuck * 3) });
    if (first === 'end3') {
      s.party(-99, 39);
      s.burst(179, -152, t - 200, .54, 'shine');
      s.track([11 - s.spread / 2, -116, 920 + s.spread], [24 - s.spread / 2, -134, 795 + s.spread]);
      return;
    }
    s.motif('letter', 'letter', -81, -14, { size: .46, glow: .14, lift: 97, lean: -.47 });
  }
  if (back) {
    const walk = end ? 1 : beat(t, 10, 176);
    const ask = s.since(1) > 0;
    s.friend('seamstress', lerp(-341, -115, walk), lerp(-94, 44, walk), walk < 1 ? 'run' : end ? 'wave' : ask ? 'welcome' : 'chest',
      walk < 1 ? 0 : ask ? 1 : 3, { size: .77 + .22 * walk, lean: .06 * Math.sin(t / 24), lift: walk < 1 ? Math.abs(Math.sin(t / 6)) * 8 : 0 });
    s.prop('valise', 'valise', lerp(-390, -216, walk), lerp(-88, 63, walk), { size: .64, shadow: 37, lift: 46 * (1 - walk) });
  }
  if (end) {
    const spread = s.spread / 2;
    s.party(spread, 119, 1, true);
    s.friend('specs', -219 - spread, 76, 'wave', 1, { size: .94 });
    s.friend('penny', 208 + spread, 77, 'wave', 3, { flip: true, lift: 19 * hop(t % 71, 3, 31) });
    s.motif('end', 'end', 0, 166, { lift: 463, alpha: beat(t, 0, 36), size: .93 + .1 * hop(t, 9, 36) });
    s.track([0, -88, 1277], [0, -86, 1386]);
  } else if (first === 'end4') s.track([-173, -101, 841], [-162, -109, 678]);
  else {
    s.party(127, 83, -1);
    s.track([-98 + s.spread / 2, -101, 1135 + s.spread], [(back ? -46 : -151) + s.spread / 2, -101, 957 + s.spread]);
  }
}
