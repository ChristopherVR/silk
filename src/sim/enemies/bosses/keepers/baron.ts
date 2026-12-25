import type { Loot } from '../../../zone.ts';
import { Keeper } from '../boss.ts';
import { burst, charge, fan, leap, sweep, thrust } from '../moves.ts';

/** Keeper of the Haberdashery Drawer. */
export class BaronPincushion extends Keeper {
  id = 'baron' as const;
  name = 'Baron Pincushion';
  title = 'Keeper of the Red Thread';
  hp = 1150; poise = 100; radius = 78; speed = 135; power = 1; keep = 150; buttons = 260; wake = 110;
  override phases = [0.5];
  override enter = ['burst'];
  prize: Loot = { weapon: 'thorn', wax: 1 };
  opens = { flag: 'out' };
  spoils = () => ({ flag: 'thread:red', scene: 'red' });
  moves = {
    swipe: sweep(235, 1.15, 20, { chain: { to: 'backhand', phase: 2, odds: 0.65 } }),
    backhand: sweep(250, 1.3, 28, { pink: true, weight: 0 }),
    thrust: thrust(340, 30, { pink: true }),
    skewer: thrust(300, 10, { pin: true, weight: 2, cooldown: 620, windup: 52 }),
    fan: fan('pin', 5, 0.23, 400, { volleys: 2, odd: 1 }),
    slam: leap(165, 34),
    roll: charge(660, 26),
    burst: burst('pin', 15, 3, 290),
  };
}
