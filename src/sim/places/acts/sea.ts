import { Act, boards, shelf, type SetId } from './act.ts';

/** Act Two. The sea is on rollers, and so are the boats. */
export class SeaAct extends Act {
  set: SetId = 'sea';
  wide = 3100;
  override needs = 'boss:panto';
  star = { id: 'undertow' as const, x: 1300, r: 800 };
  override lamps = [{ id: 'interval', x: 230, y: 0, name: 'The Interval' }];
  ledges = [
    boards(0, 880),
    shelf(1040, 40, 190, { look: 'boat', sway: { y: 26, every: 230 } }), shelf(1300, 90, 190, { look: 'boat', sway: { y: 34, every: 270, at: 90 } }), shelf(1560, 40, 190, { look: 'boat', sway: { y: 26, every: 230, at: 115 } }),
    shelf(760, 190, 200, { look: 'cloud' }), shelf(1840, 190, 200, { look: 'cloud' }),
    boards(1720, 2230),
    shelf(2360, 60, 140, { look: 'sandbag', sway: { x: 60, every: 300 } }), shelf(2600, 150, 140, { look: 'sandbag', sway: { x: 70, every: 300, at: 150 } }),
    boards(2720, 3100),
  ];
  override chests = [{ id: 'rollers', x: 3010, y: 0, loot: { wax: 2, buttons: 180 } }];
}
