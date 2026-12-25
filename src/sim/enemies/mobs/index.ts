import { MOBS } from '../cast.ts';
import type { Mob } from './mob.ts';
import { SugarAnt } from './ant.ts';
import { PinBee } from './bee.ts';
import { WindUpCar } from './car.ts';
import { LooseCog } from './cog.ts';
import { LittleDancer } from './dancer.ts';
import { BathDuck } from './duck.ts';
import { PracticeDummy } from './dummy.ts';
import { ColdSnap } from './flake.ts';
import { LintBunny } from './lint.ts';
import { ClothesMoth } from './moth.ts';
import { ClockworkMouse } from './mouse.ts';
import { PegCrab } from './peg.ts';
import { HotKernel } from './popper.ts';
import { PinPuffer } from './puffer.ts';
import { CrossRobin } from './robin.ts';
import { NutmegBeetle } from './scarab.ts';
import { SnipBeetle } from './snip.ts';
import { SnowBobby } from './snowman.ts';
import { SockEel } from './sock.ts';
import { TinSoldier } from './soldier.ts';
import { LooseSpark } from './spark.ts';
import { BobbinSpider } from './spider.ts';
import { SpittingSprout } from './sprout.ts';
import { FallenStar } from './twinkle.ts';
import { TinPenguin } from './waddle.ts';

/** The regulars. To add one, write its class, on top of whoever it behaves like, and put it here. */
const CAST: Mob[] = [
  new LintBunny(), new ClothesMoth(), new PegCrab(), new TinSoldier(), new SockEel(), new HotKernel(),
  new LooseCog(), new ClockworkMouse(), new PinBee(), new SnipBeetle(), new BathDuck(), new SugarAnt(),
  new WindUpCar(), new LooseSpark(), new BobbinSpider(), new LittleDancer(), new SnowBobby(), new CrossRobin(),
  new ColdSnap(), new TinPenguin(), new NutmegBeetle(), new PinPuffer(), new SpittingSprout(), new FallenStar(),
  new PracticeDummy(),
];
for (const m of CAST) MOBS[m.id] = m;
export { MOBS };
