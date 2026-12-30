import { rect, disc, prop, mob } from './kit.ts';
import { Place, type Part } from './place.ts';

const THREADS = ['thread:red', 'thread:blue', 'thread:gold', 'thread:green'];

/** Home. Everything starts here, and the last door is at the back of it. */
export class SewingBox extends Place {
  id = 'box';
  name = 'The Sewing Box';
  says = 'Mind the pins';
  theme: Part<'theme'> = 'box';

  floor: Part<'floor'> = [
    rect(-660, -420, 660, 460),
    rect(-110, -640, 110, -330),
    { ...rect(600, 20, 1700, 160), needs: 'egg:dummy' },
    { ...disc(1950, 90, 370), needs: 'egg:dummy' },
  ];
  props: Part<'props'> = [...prop('spool', 58, [-420, 360], [440, 350]), ...prop('button', 60, [-250, -330]), ...prop('cushion', 62, [260, -320])];
  arenas: Part<'arenas'> = [{ id: 'enough', x: 1950, y: 90, r: 370, needs: 'egg:dummy' }];
  lamps = [{ id: 'box', x: 0, y: 60, name: 'The Sewing Box' }];
  mobs: Part<'mobs'> = mob('dummy', [150, 340]);
  chests: Part<'chests'> = [{
    id: 'rag', x: -560, y: 400, loot: { charm: 'patchwork', wax: 5, buttons: 1000 }, locked: 'Five hidden keepers hold this shut. Look for them in the scrapbook under Secrets.',
    needs: ['boss:measure', 'boss:oddsock', 'boss:crust', 'boss:roly', 'boss:unpicker'],
  }];
  curios: Part<'curios'> = [{ id: 'cube', x: 540, y: -370 }];
  exits: Part<'exits'> = [
    { x: -600, y: 60, to: 'quilt', lamp: 'qmiddle', label: 'The Patchwork, out past the lid' },
    // Not a zone: the trunk lays out a new voyage each time it is opened.
    { x: -80, y: 385, to: 'trunk', art: 'trunk', needs: ['boss:baron'], label: 'The Steamer Trunk', locked: 'A steamer trunk, strapped shut. The Baron keeps the scissors.' },
    { x: 0, y: -590, to: 'machine', needs: THREADS, label: 'The Machine', locked: 'Four threads open this door: red, blue, gold and green.' },
  ];
  npcs = [{ id: 'specs', x: -170, y: -70 }];
}
