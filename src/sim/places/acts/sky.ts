import { Act, boards, shelf, type SetId } from './act.ts';

/** Act Three. All sky, and somebody up there with a grievance. */
export class SkyAct extends Act {
  set: SetId = 'sky';
  wide = 2900;
  override needs = 'boss:undertow';
  star = { id: 'rumble' as const, x: 1350, r: 840 };
  override lamps = [{ id: 'gallery', x: 230, y: 0, name: 'Up in the Gods' }];
  ledges = [
    boards(0, 2280),
    shelf(860, 160, 230, { look: 'cloud', sway: { x: 90, every: 420 } }), shelf(1840, 160, 230, { look: 'cloud', sway: { x: 90, every: 420, at: 210 } }),
    shelf(1350, 310, 250, { look: 'cloud', sway: { y: 24, every: 300 } }),
    boards(2280, 2900),
  ];
  override exits = [{ x: 2740, y: 0, to: 'quilt', lamp: 'qstep', needs: ['boss:rumble'], label: 'The stage door, and out', locked: 'The stage door. Nobody leaves before the end.' }];
  override chests = [{ id: 'takings', x: 2480, y: 0, needs: ['boss:rumble'], locked: 'The takings. You have not earned them yet.', loot: { wax: 4, item: 'patchkit' as const, n: 2, buttons: 500 } }];
}
