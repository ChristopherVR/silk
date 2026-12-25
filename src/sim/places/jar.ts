import { chart, type Dressing } from '../chart.ts';
import { rect, disc, falseWall } from './kit.ts';
import { Place, type Part } from './place.ts';

/** One round room, a long way down, behind a cracked lid. */
export class ButtonJar extends Place {
  id = 'jar';
  name = 'The Button Jar';
  says = 'Everybody\'s lost buttons';
  theme: Part<'theme'> = 'jar';
  depth: Part<'depth'> = [1.7, 1.25];

  map = chart({ jar: [0, 0, 1150] }, []);

  floor: Part<'floor'> = [
    disc(0, 0, 1150),
    rect(-280, 1000, 280, 1760),
    { ...rect(-1650, -370, -1000, -230), needs: 'crack:bunny' },
    { ...disc(-1900, -300, 370), needs: 'crack:bunny' },
  ];
  arenas: Part<'arenas'> = [{ id: 'bunny', x: -1900, y: -300, r: 370, needs: 'crack:bunny' }];
  lamps = [{ id: 'jar', x: 70, y: 1600, name: 'Inside the Jar' }];
  mobs: Part<'mobs'> = this.camps([['jar', -550, 300, 'lint*4'], ['jar', 550, 250, 'popper*3'], ['jar', 0, -200, 'snip*2'], ['jar', -500, -500, 'soldier*3'], ['jar', 500, -500, 'peg*2 moth']]);
  switches: Part<'switches'> = [falseWall({ x: -1095, y: -300 }, 'bunny')];
  curios: Part<'curios'> = [{ id: 'pea', x: 200, y: 1690 }, { id: 'orb', x: 860, y: 420 }];
  chests: Part<'chests'> = [{ id: 'jar1', x: 0, y: -900, guard: true, loot: { charm: 'penny', weapon: 'popgun', wax: 2, buttons: 400 } }];
  exits: Part<'exits'> = [{ x: -200, y: 1580, to: 'pantry', label: 'Back to the pantry' }];

  scatter: Dressing = { seed: 67, kinds: [['button', 60]], every: 260_000 };
}
