import { Act, boards, shelf, type SetId } from './act.ts';

/** Somewhere safe to find out how jumping works. */
export class Foyer extends Act {
  set: SetId = 'foyer';
  wide = 2300;
  ledges = [
    boards(-120, 1300), shelf(880, 140, 230), shelf(1110, 280, 210),
    boards(1480, 2300), shelf(1390, 90, 120, { look: 'trunk' }),
  ];
  override lamps = [{ id: 'theatre', x: 470, y: 0, name: 'The Box Office' }];
  override exits = [{ x: 130, y: 0, to: 'quilt', lamp: 'qstep', label: 'Back to the Doorstep' }];
  override chests = [{ id: 'gods', x: 1110, y: -280, loot: { item: 'sugar' as const, n: 2, buttons: 120 } }];
  override curios = [{ id: 'poster', x: 720, y: 0, line: 'poster' }];
}
