import type { BossKind, StrayKind } from '../../types.ts';
import { BOSSES } from '../cast.ts';
import { Stray } from './boss.ts';
import { BaronPincushion } from './keepers/baron.ts';
import { DuchessCayenne } from './keepers/cayenne.ts';
import { DameFloribunda } from './keepers/flora.ts';
import { JollyJack } from './keepers/jack.ts';
import { ChefKettleblack } from './keepers/kettle.ts';
import { MonsieurLune } from './keepers/lune.ts';
import { MadameMangle } from './keepers/mangle.ts';
import { MothKing } from './keepers/mothking.ts';
import { ProfessorOctavo } from './keepers/octavo.ts';
import { DamePirouette } from './keepers/prima.ts';
import { GreatStitcher } from './keepers/stitcher.ts';
import { CommodoreTusk } from './keepers/tusk.ts';
import { AdmiralVane } from './keepers/vane.ts';
import { BigLint } from './minis/biglint.ts';
import { LittleComet } from './minis/comet.ts';
import { SergeantCrackjaw } from './minis/crackjaw.ts';
import { OldHumps } from './minis/humps.ts';
import { MousetrapMarshal } from './minis/marshal.ts';
import { Pinch } from './minis/pinch.ts';
import { MisterSlump } from './minis/slump.ts';
import { Snapper } from './minis/snapper.ts';
import { SirStag } from './minis/stag.ts';
import { CousinPrickle } from './secrets/cactus.ts';
import { UpperCrust } from './secrets/crust.ts';
import { MissMeasure } from './secrets/measure.ts';
import { MaestroMetronome } from './secrets/metronome.ts';
import { RolyPoly } from './secrets/roly.ts';
import { Unpicker } from './secrets/unpicker.ts';
import { PantomimeDragon } from './players/panto.ts';
import { SirRumbold } from './players/rumble.ts';
import { OldUndertow } from './players/undertow.ts';
import { MajorDownpour } from './strays/brolly.ts';
import { OrdinaryBunny } from './strays/bunny.ts';
import { BigCheese } from './strays/cheese.ts';
import { GrannyQuarterPast } from './strays/cuckoo.ts';
import { Dapple } from './strays/dapple.ts';
import { BlackBall } from './strays/eight.ts';
import { PracticeDummyBoss } from './strays/enough.ts';
import { MadamePerhaps } from './strays/fortune.ts';
import { Goose } from './strays/goose.ts';
import { OddSock } from './strays/oddsock.ts';
import { OldSoak } from './strays/soak.ts';
import { LongMeasure } from './strays/tape.ts';
import { ThingUnderTheBed } from './strays/underbed.ts';
import { LadyBlancmange } from './strays/wobble.ts';

/** The cast. To add a boss, write its class and put it here. */
const CAST = [
  new GrannyQuarterPast(), new BlackBall(), new OddSock(), new LadyBlancmange(), new ThingUnderTheBed(), new MadamePerhaps(),
  new Goose(), new MajorDownpour(), new LongMeasure(), new OldSoak(), new BigCheese(), new Dapple(),
  new OrdinaryBunny(), new PracticeDummyBoss(), new BaronPincushion(), new MadameMangle(), new ChefKettleblack(), new JollyJack(),
  new GreatStitcher(), new MothKing(), new DamePirouette(), new AdmiralVane(), new BigLint(), new Snapper(),
  new MousetrapMarshal(), new SergeantCrackjaw(), new MissMeasure(), new UpperCrust(), new RolyPoly(), new MaestroMetronome(),
  new CousinPrickle(), new Unpicker(), new CommodoreTusk(), new DuchessCayenne(), new ProfessorOctavo(), new DameFloribunda(),
  new MonsieurLune(), new MisterSlump(), new OldHumps(), new Pinch(), new SirStag(), new LittleComet(),
  new PantomimeDragon(), new OldUndertow(), new SirRumbold(),
];
// Will not compile while anybody in `BossKind` is missing from the cast.
([] as Exclude<BossKind, (typeof CAST)[number]['id']>[]) satisfies never[];

for (const b of CAST) BOSSES[b.id] = b;
export { BOSSES };

/** The ones that nobody has to fight. */
export const STRAYS = CAST.filter((b) => b instanceof Stray).map((b) => b.id as StrayKind);
