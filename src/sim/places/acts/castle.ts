import { Act, boards, shelf, type SetId } from './act.ts';

/** Act One. A castle, in lath and canvas, and a dragon with four left feet. */
export class CastleAct extends Act {
  set: SetId = 'castle';
  wide = 2700;
  star = { id: 'panto' as const, x: 900, r: 800 };
  ledges = [
    boards(0, 1800), shelf(430, 155, 270, { look: 'battlement' }), shelf(1370, 155, 270, { look: 'battlement' }), shelf(900, 300, 280, { look: 'battlement' }),
    // Behind the scenes: over the gap on the sandbags.
    shelf(1930, 60, 150, { look: 'sandbag', sway: { y: 70, every: 260 } }), shelf(2140, 120, 150, { look: 'sandbag', sway: { y: 70, every: 260, at: 130 } }),
    boards(2260, 2700),
  ];
}
