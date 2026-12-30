import { ALLY_IDS, type AllyId } from './allies.ts';
import type { BossKind, StageKind, StrayKind } from './types.ts';
import { VOICE_TICKS } from './voice.gen.ts';

/**
 * Every word in the game. When changing a take, update the script and the
 * edit list together. tools/audio/session.py derives timing and mouth cues.
 */
export type Speaker =
  | 'narrator' | 'seamstress' | 'specs' | AllyId
  | 'baron' | 'mangle' | 'kettle' | 'jack' | 'stitcher' | 'mothking' | 'prima' | 'vane' | 'biglint' | 'snapper' | 'marshal' | 'crackjaw'
  | 'measure' | 'crust' | 'roly' | 'unpicker' | 'metronome' | 'cactus'
  | 'tusk' | 'cayenne' | 'octavo' | 'flora' | 'lune' | 'slump' | 'humps' | 'pinch' | 'stag' | 'comet'
  | StrayKind | 'rightsock' | 'pair' | StageKind | 'basil';

/** Packs add their own speakers. */
export const NAMES: Record<string, string> = {
  narrator: '', seamstress: 'The Seamstress', specs: 'Auntie Specs', iron: 'Old Flatiron', penny: 'Penny Purse',
  lather: 'Mother Lather', dolly: 'Dolly Peg', crumb: 'Crumb', cosy: 'Mrs. Cosy', tuppence: 'Private Tuppence', colette: 'Colette', wick: 'Little Wick',
  flurry: 'Flurry', salt: 'Sister Salt', cork: 'Captain Cork', bulb: 'Bulb', nod: 'Old Nod',
  baron: 'Baron Pincushion', mangle: 'Madame Mangle', kettle: 'Chef Kettleblack', jack: 'Jolly Jack', stitcher: 'The Great Stitcher',
  mothking: 'The Moth King', biglint: 'Big Lint', snapper: 'Snapper', marshal: 'The Mousetrap Marshal', crackjaw: 'Sergeant Crackjaw',
  measure: 'Miss Measure', crust: 'The Upper Crust', roly: 'Roly-Poly', unpicker: 'The Unpicker',
  prima: 'Dame Pirouette', vane: 'Admiral Vane', metronome: 'Maestro Metronome', cactus: 'Cousin Prickle',
  tusk: 'Commodore Tusk', cayenne: 'Duchess Cayenne', octavo: 'Professor Octavo', flora: 'Dame Floribunda', lune: 'Monsieur Lune',
  slump: 'Mister Slump', humps: 'Old Humps', pinch: 'Pinch', stag: 'Sir Stag', comet: 'Little Comet',
  cuckoo: 'Granny Quarter-Past', eight: 'The Black Ball', oddsock: 'The Odd Sock', wobble: 'Lady Blancmange', underbed: 'The Thing Under the Bed',
  fortune: 'Madame Perhaps', goose: 'Goose', brolly: 'Major Downpour', tape: 'Long Measure', soak: 'Old Soak', cheese: 'The Big Cheese', dapple: 'Dapple',
  bunny: 'A Perfectly Ordinary Bunny', enough: 'The Practice Dummy', rightsock: 'The Other Sock', pair: 'the pair of socks',
  panto: 'The Front Half', basil: 'The Back Half', undertow: 'Old Undertow', rumble: 'Sir Rumbold Sheet',
} satisfies Record<Speaker, string>;

export interface Line {
  /** A Speaker, or somebody out of a pack. */
  who: string;
  text: string;
  /**
   * The direction: one cue per sentence, split by commas, and the last cue takes whatever is left.
   * A cue is moods from voices.py and, as a number, the seconds of silence after it: 'low slow .8, whisper'.
   */
  how?: string;
  /** The name on screen, where it is not the speaker's usual one. */
  as?: string;
}
const L = (who: Speaker, text: string, how = 'plain', as?: string): Line => ({ who, text, how, ...(as ? { as } : {}) });
export const LINES: Record<string, Line> = {
  // --- prologue
  intro1: L('narrator', 'The Seamstress could fix anything.', 'plain'),
  intro3: L('seamstress', 'There! Good as new! Clever old thing.', 'plain'),
  intro2: L('narrator', 'Except her glasses.', 'plain'),
  intro4: L('narrator', 'Off she went, leaving her best friend a note.', 'plain'),
  intro5: L('seamstress', 'Dear old friend, I’ve gone for new glasses. I’ll be home by…', 'plain'),
  intro6: L('stitcher', 'Hey! Come back! That’s her letter!', 'plain', 'The Machine'),
  intro7: L('stitcher', 'Home by… WHEN?', 'plain', 'The Machine'),
  intro8: L('stitcher', 'What if… what if she never comes back?', 'plain', 'The Machine'),
  intro9: L('stitcher', 'No. Nobody else is leaving!', 'plain', 'The Machine'),
  intro13: L('narrator', 'So she sewed the door shut. Four threads. Four guards.', 'plain'),
  intro10: L('stitcher', 'Baron Pincushion! The red thread! Hold this for a moment.', 'plain', 'The Machine'),
  oath: L('baron', 'I swear it on my magnificent moustache!', 'plain'),
  prisoner: L('penny', 'Baron? Your moustache is crooked.', 'plain'),
  lookout: L('baron', 'It most certainly is n— Which side?', 'plain'),
  caught: L('penny', 'Eep! Both.', 'plain'),
  intro11: L('narrator', 'But he’d overlooked one tiny detail.', 'plain'),
  intro12: L('narrator', 'Hey, sleepyhead! That’s you!', 'plain'),
  // The first time the party reaches the Baron's court.
  halt: L('baron', 'Halt! One more step, and I unleash my most devastating attack!', 'plain'),
  sits: L('penny', 'He sits on you.', 'plain'),
  pounce: L('baron', 'I pounce!', 'plain'),
  warning: L('penny', 'Fine. He jumps, you roll. Then whack him in the stuffing!', 'plain'),
  velvet: L('baron', 'Prepare to be… Are those muddy shoes? On my velvet?!', 'plain'),
  furious: L('penny', 'Now he’s mad!', 'plain'),
  // --- threads: each of them was only doing the last thing she asked
  red1: L('narrator', 'And that, folks, is how you deflate a Baron.', 'plain'),
  red2: L('baron', 'She said, “Hold this a moment.” It’s been a very long moment.', 'plain'),
  red3: L('narrator', 'The red thread! One down, three to go. Somebody put the kettle on!', 'plain'),
  blue1: L('narrator', 'For the first time in years, the laundry stopped spinning.', 'plain'),
  blue2: L('mangle', 'Nobody told me the washing was done. I just wanted somebody to say it.', 'plain'),
  blue3: L('narrator', 'It’s done, Madame. One blue thread, washed and ready!', 'plain'),
  gold1: L('narrator', 'At last, the kettle was off the boil.', 'plain'),
  gold2: L('kettle', 'She always came back for tea. So Chef kept it hot. All winter long.', 'plain'),
  gold3: L('narrator', 'And today’s special… the gold thread!', 'plain'),
  green1: L('narrator', 'Back in his box went Jack, one spring at a time.', 'plain'),
  green2: L('jack', 'You’re supposed to shout “again.” Nobody’s shouted it in ever so long.', 'plain'),
  green3: L('narrator', 'He handed over the green thread. And somebody whispered… again.', 'plain'),
  silver1: L('narrator', 'The Moth King had one last secret.', 'plain'),
  silver2: L('mothking', 'I only wanted... to know how it ended.', 'breaking slow'),
  silver3: L('narrator', 'The missing piece! Wrapped in silver silk! He hadn’t eaten it. He’d saved it.', 'plain'),
  door1: L('narrator', 'Red. Blue. Gold. Green. Four threads. One door.', 'plain'),
  door2: L('narrator', 'That needle’s been going all winter. Think you can make it stop?', 'plain'),
  // --- endings
  end1: L('narrator', 'You pull the last stitch. Up goes the needle. And there it stays.', 'plain'),
  end2: L('narrator', 'Every last door in the house popped open!', 'plain'),
  end3: L('narrator', 'Somebody found a blanket. Somebody tucked in the corners.', 'plain'),
  end4: L('narrator', 'The chair by the window was still empty.', 'plain'),
  end5: L('narrator', 'If only we knew how that letter ended.', 'plain'),
  true1: L('narrator', 'You reach for the last stitch… and hold up the letter instead.', 'plain'),
  true2: L('seamstress', 'Dear old friend, I’ve gone for new glasses. I’ll be home by spring. Do try to rest.', 'plain'),
  true3: L('stitcher', 'Spring. She said spring! All I had to do was wait.', 'plain', 'The Machine'),
  true4: L('narrator', 'The wheel slows down. The needle stops. Wait. Is that a key?', 'plain'),
  true5: L('narrator', 'New glasses. Same old hat. The Seamstress was home!', 'plain'),
  true6: L('seamstress', 'Well, well! Who’s been looking after my house?', 'plain'),
  // --- Auntie Specs, who can only be heard until you find her
  wake1: L('specs', 'Hello? Hellooo? Oh! You’re up! It’s Auntie Specs. The Machine’s sewn us in!', 'plain'),
  wake2: L('specs', 'Four threads lock the door. Baron Pincushion’s got the red one. And he’s grabbed Penny Purse!', 'plain'),
  wake_home: L('specs', 'Follow my gold stitches. Free Penny, then come see me in the Sewing Box. And step on it!', 'plain'),
  wake3: L('specs', 'You got through! Mind those pins, dear. The Baron’s just ahead. Go get Penny!', 'plain'),
  specs1: L('specs', 'There you are! Two eyes, ten toes… Well, close enough! The Machine’s been sewing up all our friends.', 'plain'),
  specs10: L('specs', 'The Baron’s got the red thread and Penny Purse. I want both back. You can keep the Baron.', 'plain'),
  specs2: L('specs', 'Pink? Parry it! Anything else? Duck! The rest is just showing off, dear.', 'plain'),
  specs3: L('specs', 'Red! Now the Washing Line and the Pantry are open. Pick one, dear. Mind you, the dinner bites back.', 'plain'),
  specs4: L('specs', 'Two threads! Two! I can almost see daylight. Quick, get the next one!', 'plain'),
  specs5: L('specs', 'Blue and gold! There goes the Attic hatch. Mind the toys, dear. They’ve been waiting.', 'plain'),
  specs6: L('specs', 'All four. Hear that needle? I sat beside her for thirty years. The poor thing’s forgotten how to stop.', 'plain'),
  specs7: L('specs', 'Hang on. She always signed her letters with a kiss. Something with wings took the last line! Look under the attic floor!', 'plain'),
  specs8: L('specs', 'You found it! When you get to that last stitch, show her the letter. Let her read it!', 'plain'),
  specs9: L('specs', 'Again? Oh, goody! I could swear those knots are getting tighter.', 'plain'),
  specs12: L('specs', 'Watch your step in the Music Box! The whole floor spins!', 'plain'),
  trunk1: L('specs', 'Her old steamer trunk! She brought something back from every trip. Some of it’s still alive.', 'plain'),
  trunk2: L('specs', 'Sew on what you find in there. When you come home, poof! Off it comes. Hold on to your thread!', 'plain'),
  specs11: L('specs', 'Everybody’s home. I counted twice. Oh, dear. My lenses have gone all steamy.', 'plain'),
  // --- the Patchwork, and everybody who was sewn up
  quilt1: L('narrator', 'The Patchwork! A whole world on a quilt. Every patch a place. And every place missing somebody.', 'plain'),
  iron_free: L('iron', 'Pins! In my steam vents! What am I, a colander? Who needs sharpening?', 'plain'),
  penny_free: L('penny', 'I’m free! Wait. Free? Ugh! Come see me on the Patchwork. I’m opening a stall!', 'plain'),
  lather_free: L('lather', 'Phew! Held under by a clothes peg! Me! A bar of soap!', 'plain'),
  lather1: L('lather', 'One extra flask of oil, each! Try not to slip on it.', 'plain'),
  lather2: L('lather', 'She used to sing while she scrubbed. Terrible voice! I miss it.', 'plain'),
  dolly_free: L('dolly', 'Oh! I can feel my feet! Both of my foot!', 'plain'),
  dolly1: L('dolly', 'Down, round, up! That’s a potato, sweetheart. Roll like a marble!', 'plain'),
  dolly2: L('dolly', 'Mangle kept saying, one more load. I think empty baskets scared her.', 'plain'),
  crumb_free: L('crumb', 'There was cheese! Write that down! ACTUAL cheese!', 'plain'),
  crumb1: L('crumb', 'Extra buttons! Better loot! Anything you drop, I find. Can’t help it!', 'plain'),
  crumb2: L('crumb', 'Paper boat to Thimble Rock, down at the cove. Lovely trip, actually!', 'plain'),
  cosy_free: L('cosy', 'There you are! Sit down! No? Then stand up straight!', 'plain'),
  cosy1: L('cosy', 'Drink up! It’s good for you. Mostly sugar, and a little bit brave.', 'plain'),
  cosy2: L('cosy', 'Chef kept the kettle hot. I kept the pot warm. We both set a place for her.', 'plain'),
  tuppence_free: L('tuppence', 'Hiding? Me? I was guarding this cocoon! From the inside.', 'plain'),
  tuppence1: L('tuppence', 'Private Tuppence reporting! Aim for the knees. Nobody argues with the knees!', 'plain'),
  tuppence2: L('tuppence', 'I ran away once. This time, when it matters, I’ll be right here.', 'plain'),
  colette_free: L('colette', 'At last! I’m right side up! Am I?', 'plain'),
  colette1: L('colette', 'Mix up your steps! They’ll forgive a fall. The same fall twice? Never!', 'plain'),
  colette2: L('colette', 'I thought my tune was about dancing. It’s about somebody coming home.', 'plain'),
  wick_free: L('wick', 'You can open your eyes now. Oh! Those are mine!', 'plain'),
  wick1: L('wick', 'Just when a candle’s going out, WHOOSH! Up it goes! You too!', 'plain'),
  wick2: L('wick', 'He never ate me. I think the King was scared of the dark too.', 'plain'),
  flurry_free: L('flurry', 'Seen another one like me? Same red, same thumb, other way round!', 'plain'),
  flurry1: L('flurry', 'I knitted you some armour. Don’t tell me you’re not cold!', 'plain'),
  flurry2: L('flurry', 'Two mittens went out in the snow. One came home. I’m almost done being cross.', 'plain'),
  salt_free: L('salt', 'Sand! In everything! And they call ME dry!', 'plain'),
  salt1: L('salt', 'A pinch of salt. You’ll run further. You’ll hate every step!', 'plain'),
  salt2: L('salt', 'My partner, Pepper? Went to pieces. You’ve got a bit on your shoe.', 'plain'),
  cork_free: L('cork', 'Ahoy! Popped at last! I’ll give HIM pressure!', 'plain'),
  cork1: L('cork', 'Your oil’ll mend you better now! Not a drop goes to waste.', 'plain'),
  cork2: L('cork', 'Sailed round the world in a bottle. Saw the lot! Never smelled a thing.', 'plain'),
  bulb_free: L('bulb', 'Is it spring? Is it spring yet? Is it NOW?', 'plain'),
  bulb1: L('bulb', 'Every time you knock one down, you get a little healthier! Gardening!', 'plain'),
  bulb2: L('bulb', 'Hear that? It’s the garden! It’s grown so big with nobody to tell it no!', 'plain'),
  nod_free: L('nod', 'Five more minutes… No? What year is it?!', 'plain'),
  nod1: L('nod', 'Roll out of trouble. I can lend you an extra wink!', 'plain'),
  nod2: L('nod', 'She said goodnight to that old paper moon, every night. I hope it heard her.', 'plain'),
  // --- Old Flatiron
  iron1: L('iron', 'That thing’s dull as a spoon! What did you do, ask ’em nicely? Bring me wax and buttons. I’ll give you an edge.', 'plain'),
  iron2: L('iron', 'Hey! Don’t hit the pots! Hit what’s in the pots!', 'plain'),
  iron3: L('iron', 'Pressed her Sunday best for thirty years. Never scorched it once. Tell that Machine… I miss the noise.', 'plain'),
  // --- Penny Purse
  penny1: L('penny', 'Buttons! Ooh, you’re jingling! Hand ’em over and I’ll give you something almost as nice.', 'plain'),
  penny2: L('penny', 'New stock! Don’t ask. Okay, fine. It was the Baron’s. He wasn’t using it. He was unconscious!', 'plain'),
  penny3: L('penny', 'Free advice. See a crack in a wall? Smack it! That’s how I got half of this.', 'plain'),
  penny4: L('penny', 'Loose stitches? Somebody’s hiding! Give the wall a good whack.', 'plain'),
  penny5: L('penny', 'Window’s open! Step on the springs and hang on to your buttons!', 'plain'),
  // --- bosses
  baron_intro: L('baron', 'Hold still!', 'plain'),
  baron_phase2: L('baron', 'My stuffing! That was the good stuffing!', 'shout .1, shout'),
  baron_win: L('baron', 'There. A place for everything.', 'low .3, sly'),
  baron_end: L('baron', 'Undone. By haberdashery...', 'breaking .4, sad'),
  mangle_intro: L('mangle', 'Oh, my stars! Look at that filth! Hold your breath, darlings. You’re going in!', 'plain'),
  mangle_phase2: L('mangle', 'Right! That’s it! Boil wash!', 'shout .1, shout .15, shout'),
  mangle_win: L('mangle', 'Wrung out, and hung out. Next!', 'sly .4, loud'),
  mangle_end: L('mangle', 'Oh... I’ve gone all... limp...', 'breaking'),
  kettle_intro: L('kettle', 'Aha! Fresh ingredients! A little stringy… Eh, you’ll make a lovely soup!', 'plain'),
  kettle_phase2: L('kettle', 'Now you’ve done it! Chef is boiling over!', 'loud .1, shout'),
  kettle_win: L('kettle', 'Mm. Needed salt.', 'low .5, sly'),
  kettle_end: L('kettle', 'My compliments... to the... chef...', 'breaking slow'),
  jack_intro: L('jack', 'Is it my turn? Is it? Is it? Wind me up and guess what pops out!', 'plain'),
  jack_phase2: L('jack', 'You’re fun! Let’s play with the lid off!', 'bright .15, shout'),
  jack_win: L('jack', 'Pop! Oh dear. You broke.', 'loud .6, soft .3, sad'),
  jack_end: L('jack', 'Again! Again! Oh... no more spring...', 'bright .2, bright .4, breaking slow'),
  stitcher_intro: L('stitcher', 'Hold still, little ones. This will only take… forever!', 'plain'),
  stitcher_phase2: L('stitcher', 'I can fix you! I can fix everything!', 'plain'),
  stitcher_phase3: L('stitcher', 'She’s coming home! Nothing must change! Nothing!', 'plain'),
  stitcher_win: L('stitcher', 'There. All of us together.', 'plain'),
  stitcher_end: L('stitcher', 'Is it... finished?', 'breaking slow'),
  mothking_intro: L('mothking', 'Looking for the last line? I have it here, little lights. Come closer. I’ll read it to you.', 'plain'),
  mothking_phase2: L('mothking', 'You burn so brightly. Give it to me.', 'whisper .3, loud'),
  mothking_phase3: L('mothking', 'Then burn! Burn, and let me look!', 'shout .2, shout'),
  mothking_win: L('mothking', 'Holes. You were always mostly holes.', 'low .6, whisper slow'),
  mothking_end: L('mothking', 'So bright... So very bright...', 'whisper .5, breaking slow'),
  biglint_intro: L('biglint', 'Never.', 'low'),
  snapper_intro: L('snapper', 'Ooh, who left lunch on the line? Snip, snap, sit still!', 'sly .3, quick'),
  marshal_intro: L('marshal', 'Good evening. There is cheese. Do step up. A little closer. Closer...', 'low .5, warm .6, plain .4, low .5, whisper'),
  crackjaw_intro: L('crackjaw', 'Halt! No toys past this point without a hall pass! Is that a hall pass? That is a button!', 'shout .2, loud .6, low .4, shout'),
  // --- souvenirs
  tusk_intro: L('tusk', 'All hands on deck! Who shook my snow globe?!', 'plain'),
  tusk_phase2: L('tusk', 'Oh, shake it again!', 'plain'),
  tusk_win: L('tusk', 'Man overboard! Tiny one.', 'plain'),
  tusk_end: L('tusk', 'The snow’s stopped. Is that… the horizon?', 'plain'),
  cayenne_intro: L('cayenne', 'Tea, darling? The sand is warm. The tea is warm. Me? I’m HOT!', 'plain'),
  cayenne_phase2: L('cayenne', 'Mild? You thought that was mild?', 'low .4, shout'),
  cayenne_win: L('cayenne', 'Pity. They never do ask for water.', 'sly .4, low'),
  cayenne_end: L('cayenne', 'Oh, I’ve lost my bite. How perfectly restful!', 'plain'),
  octavo_intro: L('octavo', 'Pop quiz! How long can you hold your breath?', 'plain'),
  octavo_phase2: L('octavo', 'Eight questions! All at once!', 'plain'),
  octavo_win: L('octavo', 'See me after class. If you float.', 'plain'),
  octavo_end: L('octavo', 'Full marks?! I’ve never given those!', 'plain'),
  flora_intro: L('flora', 'Silence! I shall sing! Then I shall eat you!', 'plain'),
  flora_phase2: L('flora', 'Nobody leaves at intermission!', 'plain'),
  flora_win: L('flora', 'Such a tender audience!', 'plain'),
  flora_end: L('flora', 'Applause? Oh, toss me a rose! A daisy?', 'plain'),
  lune_intro: L('lune', 'An audience! At last! Lock the doors.', 'plain'),
  lune_phase2: L('lune', 'The dark side! Nobody claps for this bit.', 'plain'),
  lune_phase3: L('lune', 'Look up! I’m still here!', 'plain'),
  lune_win: L('lune', 'Goodnight! Oh, there they go.', 'plain'),
  lune_end: L('lune', 'You stayed... for the whole show.', 'breaking slow'),
  slump_intro: L('slump', 'I was three snowballs and a dream, once. Now I’m mostly slush. Come and have a cuddle.', 'sad .4, sad .5, sly'),
  humps_intro: L('humps', 'One lump, or two? Trick question. They’re mine. Get off!', 'warm .4, sly .3, low .3, shout'),
  pinch_intro: L('pinch', 'Occupied! This cup is taken. Go and find your own crockery!', 'shout .1, quick .1, shout'),
  stag_intro: L('stag', 'Halt, knave! None shall pass the begonias! I swore an oath. To the begonias.', 'plain'),
  comet_intro: L('comet', 'Hi! Hi! Are you a planet? I’m gonna go round you really, really fast!', 'plain'),
  // --- strays: nobody has to meet any of them
  cuckoo_intro: L('cuckoo', 'You’re late! I’ve been going cuckoo!', 'plain'),
  cuckoo_phase2: L('cuckoo', 'Overtime! Cuckoo!', 'plain'),
  cuckoo_end: L('cuckoo', 'Is that the time? I never look.', 'plain'),
  eight_intro: L('eight', 'Nobody touches me till the end. That’s the rules. So who said you could break?', 'low .4, plain .5, loud'),
  eight_phase2: L('eight', 'Oh, you want angles? I’ve got angles.', 'low .3, sly'),
  eight_end: L('eight', 'Corner pocket. Lovely shot, that.', 'breaking .4, warm'),
  oddsock_intro: L('oddsock', 'Have you seen the other one? We went in together. Only I came out. You’ve got two feet. What have you done with her?', 'soft .4, sad .4, breaking .6, low .3, loud'),
  oddsock_phase2: L('oddsock', 'Don’t you fold me! Don’t you dare fold me!', 'shout .15, shout'),
  oddsock_end: L('oddsock', 'If you find her, she’s got the same stripes. She used to hide down the back of the drawer. Tell her I waited.', 'breaking .4, sad .5, breaking slow'),
  wobble_intro: L('wobble', 'Do NOT poke me! I’m very impressionable!', 'plain'),
  wobble_phase2: L('wobble', 'You’ve set me wobbling!', 'plain'),
  wobble_end: L('wobble', 'All right. One spoonful.', 'plain'),
  underbed_intro: L('underbed', 'You peeked! You keep your feet in, I keep quiet. That was the deal!', 'plain'),
  underbed_phase2: L('underbed', 'Lights out!', 'plain'),
  underbed_phase3: L('underbed', 'Don’t turn it on! Don’t turn it on!', 'plain'),
  underbed_end: L('underbed', 'I just wanted somebody to say goodnight to.', 'plain'),
  fortune_intro: L('fortune', 'I see a ceiling! You’ll be looking at it. Flat on your back!', 'plain'),
  fortune_phase2: L('fortune', 'Didn’t see that coming! I’ll see the next one!', 'plain'),
  fortune_end: L('fortune', 'I foresaw this! I wore my good scarf.', 'plain'),
  goose_intro: L('goose', 'Honk.', 'low'),
  goose_phase2: L('goose', 'Honk! Honk! Honk!', 'loud .1, loud .1, shout'),
  goose_end: L('goose', 'Honk?', 'soft'),
  brolly_intro: L('brolly', 'Nobody goes out in this! Thirty years I’ve stood by this door, and I’ve not let one drop past me. Stand back!', 'loud .3, low .4, shout'),
  brolly_phase2: L('brolly', 'Here it comes! Everybody under!', 'loud .15, shout'),
  brolly_end: L('brolly', 'She went without me. Clear skies, she said. I said, take me anyway.', 'sad .6, soft .6, breaking slow'),
  tape_intro: L('tape', 'Let’s have a look at you. Shoulders, poor. Inside leg, hilarious.', 'sly .4, low .3, bright'),
  tape_end: L('tape', 'Sixty inches. I always told people sixty-one.', 'breaking .5, sad'),
  soak_intro: L('soak', 'I’ve soaked up every spill this house ever had. Tea. Ink. Tears, mostly. Would you like some back?', 'low .4, plain .3, plain .3, sad .6, sly'),
  soak_end: L('soak', 'Ah. Wrung out. That’s the lightest I’ve felt in years.', 'breaking .3, soft .4, warm slow'),
  cheese_intro: L('cheese', 'I’m in my rind! I run this shelf, see? The crackers answer to ME!', 'plain'),
  cheese_end: L('cheese', 'I should’ve quit while I was mild.', 'plain'),
  dapple_intro: L('dapple', 'Ten thousand miles I’ve galloped, and I’ve never once left this room. Get on, or get out of the way!', 'low .4, shout'),
  dapple_phase2: L('dapple', 'Faster! She always said, faster!', 'shout .15, shout'),
  dapple_end: L('dapple', 'Whoa, there. Whoa. Was it far?', 'soft .4, soft .6, breaking slow'),
  // --- Easter eggs
  bunny_intro: L('bunny', 'Hello. I’m very small. Would you like to pat me?', 'soft .4, soft .4, bright'),
  bunny_phase2: L('bunny', 'Wrong!', 'shout'),
  bunny_end: L('bunny', 'Oh, no. My one weakness. Everything.', 'plain .3, sad .5, breaking'),
  enough_warns: L('enough', 'That’s twenty. I’m not counting. But that was twenty.', 'plain .5, low .4, low'),
  enough_storms: L('enough', 'Fifty! Right. That is it. Through there. You and me.', 'shout .4, low .3, loud .3, loud .3, low'),
  enough_intro: L('enough', 'I’ve watched every swing you’ve got. You drop your left. Here, let me show you what it feels like!', 'low .4, sly .4, loud'),
  enough_phase2: L('enough', 'Ooh, that’s much more fun from this end!', 'bright'),
  enough_end: L('enough', 'Good session. Same time tomorrow?', 'breaking .4, warm'),
  sock_found: L('rightsock', 'Is it Thursday? I only popped down here for a minute. He waited? Oh, the great soft thing!', 'plain .4, bright .5, soft .5, warm'),
  pair1: L('oddsock', 'We’re never going in the wash again.', 'warm'),
  pair2: L('rightsock', 'You are, my love. You smell.', 'soft .5, plain'),
  telescope: L('narrator', 'See that speck? It’s looking back at you. Hey! It waved!', 'plain'),
  mat: L('narrator', 'The mat says welcome. Underneath? More welcome.', 'plain'),
  sampler: L('narrator', 'A stitch in time saves… Hey, who unpicked the nine?', 'plain'),
  // --- behind the puzzles
  measure_intro: L('measure', 'You rang? Stand up straight. Oh dear. Oh dear, no. You have to be taken in!', 'low .3, loud .4, low .3, low .3, sly'),
  crust_intro: L('crust', 'One does not walk in, you know. One is served. And you, I think, are the starter.', 'plain .4, plain .4, sly'),
  roly_intro: L('roly', 'Everybody pushes me over. Nobody ever says sorry. Go on, then. Push!', 'sad .4, sad .5, low .3, shout'),
  unpicker_intro: L('unpicker', 'She puts them in. I take them out. Hold still. You’ll hardly notice you’re gone.', 'low .4, low .5, soft .4, whisper slow'),
  metronome_intro: L('metronome', 'They always rush. From the top, please. And this time, on the beat.', 'low .4, plain .4, loud'),
  cactus_intro: L('cactus', 'Come for a cuddle, have you? Everybody wants a cuddle, until they get one.', 'warm .4, sly'),
  // --- the two places past the threads
  prima_intro: L('prima', 'You’re late. The music has already started, and it does not stop. It never, ever stops. Dance!', 'low .4, soft .4, breaking .4, shout'),
  prima_phase2: L('prima', 'Faster! Somebody’s wound me too tight!', 'shout .15, shout'),
  prima_win: L('prima', 'Two left feet. All of you.', 'low .4, sly'),
  prima_end: L('prima', 'Oh. How lovely. The room... has stopped... going round.', 'soft .4, soft .5, breaking slow'),
  vane_intro: L('vane', 'Wind from the north! Trouble from the south! And you, my lads, are standing in the way of both!', 'shout .2, shout .3, loud'),
  vane_phase2: L('vane', 'Batten the curtains! Now we’ll have some proper weather!', 'shout .15, shout'),
  vane_win: L('vane', 'Blown clean away. I did forecast it.', 'low .4, sly'),
  vane_end: L('vane', 'Calm. Dead calm. I never... saw it... coming.', 'soft .5, sad .5, breaking slow'),
  // --- the Penny Theatre: it was made for one birthday, and has been waiting for the next performance ever since
  poster: L('narrator', 'Tonight only! Eleven winters ago. Underneath, in crayon… again tomorrow?', 'plain'),
  panto_intro: L('panto', 'Ladies and gentlemen! Behold, the dragon! Breathe in, Basil. I said in, Basil!', 'shout .3, loud .5, low .3, shout'),
  panto_phase2: L('basil', 'Eleven years I’ve been the back half! It’s my turn to lead!', 'loud .2, shout'),
  panto_win: L('panto', 'And that is what we do with hecklers. Take a bow, Basil. The other way, Basil.', 'sly .4, low .4, low'),
  panto_end: L('basil', 'Is it finished? Did they clap? Only, I can never see from back here.', 'soft .5, soft .5, sad'),
  undertow_intro: L('undertow', 'Gaze upon the raging main! And mind the paint. It’s not quite dry.', 'shout .4, low .3, sly'),
  undertow_phase2: L('undertow', 'Turn up the rollers! All the way up!', 'shout .15, shout'),
  undertow_phase3: L('undertow', 'There’s a whole ocean in me! In two coats!', 'shout .2, loud'),
  undertow_win: L('undertow', 'Lost at sea. In four inches of it.', 'low .5, sly'),
  undertow_end: L('undertow', 'She painted me in one evening, for a birthday. There was only ever... the one performance.', 'soft .6, breaking slow'),
  rumble_intro: L('rumble', 'Quiet in the wings, please. I am about to be the weather!', 'low .5, shout'),
  rumble_phase2: L('rumble', 'That was the rumble. This is the thunder!', 'low .3, shout'),
  rumble_phase3: L('rumble', 'Not once did they put my name in the programme!', 'breaking'),
  rumble_win: L('rumble', 'And off they go. No stamina, the young.', 'low .4, sly'),
  rumble_end: L('rumble', 'Listen. That sound. Is that... for me?', 'soft .6, soft .8, breaking slow'),
  // --- the announcer
  go1: L('narrator', 'Needles up!', 'shout'),
  go2: L('narrator', 'Mind the gap... and mend it!', 'shout'),
  go3: L('narrator', 'Once more, with thread!', 'shout'),
  win1: L('narrator', 'Unstitched!', 'shout'),
  lose1: L('narrator', 'Unravel!', 'loud'),
};

// ---- words you read rather than hear, so none of them are recorded

/** One for each puzzle: what the scrapbook says about it before you have cracked it. */
export const RIDDLES: Record<string, string> = {
  biglint: 'All that fluff has to come from somewhere. Go as far left as the drawer goes, and then a little further than that.',
  snapper: 'Something large bites at the left end of the second sheet. There is nothing at the left end of the second sheet.',
  marshal: 'To the left of the best cups, on the very top shelf, there is a wall, and behind the wall somebody has been leaving out cheese.',
  crackjaw: 'The soldiers all came from somewhere, and at night they go back to it. Nobody has found the door. It is as far left as the attic goes.',
  // Behind a wall that does not look like one.
  cheese: 'On the far right of the best shelf, past the last of the jam, the wall smells. Not of jam.',
  dapple: 'From the loft you can hear hooves. There is no stable. There is only the wall on the right.',
  tape: 'In the wool, in the dark, at the very bottom on the right, somebody is counting under his breath. Inches, by the sound of it.',
  // Out past the edges of the Patchwork, along a hem that goes on longer than it should.
  cuckoo: 'Something chimes the wrong hour. North out of Crumb Corner, and then keep going.',
  eight: 'Something heavy rolls, clicks, and rolls back, a long way below Baize Hill.',
  brolly: 'It never stops raining, far out behind the Doorstep.',
  oddsock: 'Somebody is crying, a long way west of Washday Green.',
  wobble: 'The ground shakes, gently, a good walk east of Crumb Corner.',
  underbed: 'The dark is looking back, a long way behind the Moonlit Patch.',
  fortune: 'Your future is waiting. It is some way south of Keepsake Cove.',
  goose: 'Honking. Out past Thimble Rock, where nobody goes.',
  bells: 'Four brass bells, hung in four far corners of the drawer, each drilled a different number of times. Ring them in the order you learned to count, and something gives way on the right-hand edge.',
  taps: 'Five taps on one pipe. Turn one and its neighbours turn with it. Somebody out there has mopped up quite enough for one winter. Turn every last one off.',
  pan: 'An empty pan, waiting for popcorn. It will not go and fetch the kernels. They will follow you, though.',
  blocks: 'Four blocks, tidied away in four different places, and one short word. It is what she saved for best. You have been looking at it since the title page. What it opens is in the bottom right corner.',
  comb: 'Four brass teeth on the comb. Touch one, and the box hums a little of its tune. Give it back the same, and it will trust you with one note more.',
  pots: 'Four flowerpots, and something living in all of them at once. Be quick, and hit only the one that is looking at you. Five times ought to do it.',
  boards: 'Nine loose boards with arrows chalked on them. Start at the star. Go where each one points, and tread on nothing else along the way.',
  treadles: 'Three treadles that remember a foot for only a moment. Many feet make it easy. Two quick ones will do. What they let go of is further down, on the left.',
};

/** Things to find that do nothing much. Nods to games we love: never their names, art or catchphrases. */
export const CURIOS: Record<string, { name: string; text: string }> = {
  cube: { name: 'A Square Lump of Lawn', text: 'Perfectly square: green felt on top, brown underneath, stitched along every edge. You tap it until it pops loose. Whatever it was holding up stays exactly where it is.' },
  beads: { name: 'The Hungry Button', text: 'A brass button with one slice missing, at the end of a long row of pins. It has eaten the head off every one behind it. Four bits of fluff are pretending not to follow.' },
  pipe: { name: 'The Green Drainpipe', text: 'It stands on end, wide enough to climb into. There is a cap hanging on the rim, and a very cheerful noise at the bottom. You shake out a hundred buttons.' },
  sponge: { name: 'The Reward', text: 'A slice of cake under a glass dome, promised in writing to whoever finishes the tests. You lift the glass. It is a sponge. Not that sort of sponge.' },
  stick: { name: 'A Stick, Freely Given', text: 'A cocktail stick laid out on a napkin between two little fires. The note says it is no night to go out with empty hands. There is sugar as well.' },
  gap: { name: 'Somebody Tidy', text: 'Blocks, packed to the wall without a single hole, except for one gap down the side, four deep. Whoever did this is waiting for the long one. They have been waiting for some time.' },
  carton: { name: 'Only a Box', text: 'An ordinary cardboard box, upside down. It was not here a moment ago. You decide it must have been your imagination, and look away.' },
  ember: { name: 'A Warm Place to Sit', text: 'A bent needle stands in a ring of ash, still glowing. You sit down in front of it for a while. You feel better, and so, somewhere, does everything you have beaten.' },
  rows: { name: 'They Come Down', text: 'Five neat rows of beads on wires. They shuffle left. They shuffle right. They drop a little. Flick a few off and the rest seem to be in more of a hurry.' },
  pea: { name: 'The First One', text: 'Two matchsticks and a square pea, knocked back and forth across a scratched line. Eleven games to nil. It is astonishing how long you watch.' },
  bench: { name: 'A Very Small Bench', text: 'Iron, and just wide enough for one traveller with horns. A note is pinned to the back: gone to wait for the song about silk. The date has been crossed out seven times. Under that, in fresh ink: it was worth it.' },
  desk: { name: 'The Little Desk', text: 'A matchbox desk with a queue of pegs in front of it, all holding documents. Two stamps, one red and one green. The top form is refused because the date is wrong. So is the next one. So is yours.' },
  goose: { name: 'Not a Real Goose', text: 'A wooden decoy with a very straight face. It is sitting on a set of keys, one slipper, and a gardener’s hat. Nobody saw it do anything. There are a great many wet footprints.' },
  toaster: { name: 'It Runs on This Too', text: 'You look down the slot of the toaster. There is a tiny red corridor in there, and a tiny pair of hands, and something with horns coming round the corner. People will put it on anything.' },
  beans: { name: 'The Bean Meeting', text: 'Ten jelly beans in a ring round a big red button, all pointing at the pink one. The pink one was in the other room the whole time. The green one is being very quiet about it.' },
  clump: { name: 'The Clump', text: 'A sticky ball of drawing pins, thimbles, two sweets and a cotton reel. It was the size of a pea this morning. While you look, it rolls over your shoelace and is slightly larger.' },
  queue: { name: 'Single File', text: 'A line of tiny pegs, walking cheerfully towards the edge of the shelf. One has opened an umbrella, in case. The one at the front stops and puts its arms out, and all the rest turn round and walk cheerfully the other way.' },
  orb: { name: 'Something for Later', text: 'A walnut shell with a brass hinge and a little catch on the front. Something is inside. It rocks once. It rocks twice. It rocks a third time, and clicks, and you feel oddly proud.' },
  dance: { name: 'Four Worn Arrows', text: 'Up, down, left, right, painted on the floor and worn almost through by somebody’s feet. The musical box skips a bar, and before you know it so have you. A small voice says that you were adequate.' },
  cartridge: { name: 'The Grey Cartridge', text: 'It will not play. You take it out, blow along the bottom edge, and put it back. It plays. Nobody has ever been able to explain this. Two hundred and fifty buttons had been stuck in the slot.' },
  parsnips: { name: 'Fifteen Parsnips', text: 'A tidy plot in a seed tray, with a watering can and a letter from somebody’s grandfather. You water all fifteen, look up, and find that it is two in the morning. They sell for a button each.' },
  berry: { name: 'The Strawberry That Left', text: 'You only wanted to look. It grew a pair of wings, gave you a glance you will be thinking about for some time, and went up. It is always one ledge further up.' },
  sparrow: { name: 'A Persevering Sparrow', text: 'A felt sparrow is trying to fly between two lengths of green hose. It hits the first one. It goes back. Tap it, and it bobs. The best anybody has managed is four, and they will not stop mentioning it.' },
  kerb: { name: 'The Far Side', text: 'A bean-bag frog sits at the edge of five lanes of clockwork traffic, looking at the lily pads opposite. It has a good think. It hops forward once, and back twice. It has all day.' },
  hairpin: { name: 'The Orange Hairpin', text: 'A stout hairpin, bent at one end and painted orange, left beside a pair of spectacles. The moths keep well away from it. Whoever dropped it never said a word.' },
  poster: { name: 'Tonight Only', text: 'The date on the poster is eleven winters ago. Underneath, in crayon, somebody small has written: and again tomorrow?' },
  telescope: { name: 'The Long Way Round', text: 'A long way off, somebody is looking back at you, through a telescope. They wave.' },
  mat: { name: 'Only More Welcome', text: 'The mat says welcome. You lift up the corner, in case there is a key. There is only more welcome.' },
  sampler: { name: 'The Missing Nine', text: 'A stitch in time saves nine, it says. Somebody has unpicked the nine.' },
  sock: { name: 'The Right Sock', text: 'Down the back of the drawer, same stripes, other way round. She had only popped down here for a minute. She has gone home to him now.' },
};

/** Ticks a line stays up: the recording if there is one, otherwise reading speed. */
export const lineTicks = (id: string) => VOICE_TICKS[id] ?? Math.round(70 + (LINES[id]?.text.length ?? 0) * 3.6);

export type CardArt =
  | 'lane' | 'duet' | 'leaving' | 'letter' | 'waiting' | 'shroud' | 'machine' | 'lamp' | 'title' | 'oath' | 'warning' | 'velvet'
  | 'freed' | 'spool' | 'king' | 'door' | 'needle' | 'dawn' | 'cloth' | 'chair' | 'silver' | 'key' | 'home' | 'quiet' | 'curtain';
/** All clocks are simulation ticks. Camera and performance are sampled locally
 * from the same cue sheet, including for a guest who arrives partway through. */
export interface Card {
  art: CardArt;
  lines: string[];
  /** Fade across a change of room. The other cuts keep the action continuous. */
  open?: 'fade' | 'cut';
  lead?: number;
  tail?: number;
  /** Extra room for a breath, in addition to the air already on the recording. */
  gap?: number;
  /** Tick in shot, negative tick from end, or line id. */
  cues?: (readonly [name: string, at: number | string])[];
  music?: string;
  air?: string;
  tint?: string;
  boss?: BossKind;
}

/** Jack pops up on the last syllable of "again", then settles before the cut. */
export const ENCORE_PEAK = -54;

/** The keeper gets the last word on camera. Playing the line on the scene
 * clock also means that a replay includes it, at exactly the same tempo. */
const lastWord = (boss: BossKind, air = 'here'): Card => ({
  art: 'freed', boss, lines: [boss + '_end'], open: 'fade', lead: 19, tail: 6, air,
  music: boss === 'stitcher' ? '' : 'letter',
});
const freed = (boss: BossKind, id: string, tint: string, air: { before?: string; after?: string } = {}): { cards: Card[] } => ({
  cards: [
    lastWord(boss, air.before),
    { art: 'freed', boss, tint, lines: [id + '1'], lead: 9, air: air.before ?? 'here', cues: [[boss === 'jack' ? 'boing' : 'poof', 22]] },
    { art: 'freed', boss, tint, lines: [id + '2'], lead: 8, tail: 24, air: air.before ?? 'here',
      cues: boss === 'mangle' ? [['pop', 92], ['pop', 183]] : boss === 'jack' ? [['boing', 72]] : [] },
    { art: 'spool', boss, tint, lines: [id + '3'], lead: 20, tail: 34,
      cues: boss === 'jack' ? [['spool', 4], ['pickup', 121], ['boing', ENCORE_PEAK]] : [['spool', 4], ['pickup', 121]], air: air.after ?? air.before ?? 'here' },
  ],
});
const END: Card = { art: 'curtain', lines: [], lead: 0, tail: 280, cues: [['curtain', 0]] };

export const SCENES: Record<string, { cards: Card[] }> = {
  intro: {
    cards: [
      { art: 'lane', lines: ['intro1'], open: 'fade', lead: 26, tail: 7, cues: [['treadle', 0], ['stitch', 49], ['stitch', 92]] },
      { art: 'duet', lines: ['intro3'], lead: 2, tail: 7, cues: [['spark', 2]] },
      { art: 'duet', lines: ['intro2'], lead: 48, tail: 17, cues: [['pop', 3], ['step_glass', 29], ['chime', 31]] },
      { art: 'leaving', lines: ['intro4'], open: 'fade', lead: 14, tail: 18, cues: [['wind', 0], ['step_wood', 17], ['step_wood', 33], ['step_wood', 49], ['door', -64], ['page', -24]] },
      { art: 'letter', lines: ['intro5', 'intro6'], lead: 8, gap: 14, tail: 10, cues: [['page', 'intro6'], ['whoosh', -102]] },
      { art: 'waiting', lines: ['intro7'], lead: 12, tail: 7, cues: [['clock', 8]] },
      { art: 'waiting', lines: ['intro8'], lead: 3, tail: 14, music: 'dread' },
      { art: 'shroud', lines: ['intro9', 'intro13'], lead: 4, gap: 8, tail: 10, cues: [['needle', 'intro13'], ['stitch', -204], ['stitch', -168], ['stitch', -132], ['stitch', -96], ['snap', -65]] },
      { art: 'machine', lines: ['intro10'], lead: 4, tail: 5, cues: [['heart', 2]] },
      { art: 'oath', lines: ['oath', 'prisoner', 'lookout', 'caught'], lead: 24, gap: 2, tail: 21, cues: [['swingbig', 0], ['bonk', 19], ['snare', 'caught']] },
      { art: 'lamp', lines: ['intro11', 'intro12'], music: 'upandat', open: 'fade', lead: 21, tail: 18, gap: 12, cues: [['match', 8], ['boing', -82], ['land', -44]] },
      { art: 'title', lines: [], lead: 0, tail: 163, cues: [['spool', 4]] },
    ],
  },
  // In play Auntie's call runs over the player's first steps.
  advice: {
    cards: [
      { art: 'lamp', lines: ['wake1'], open: 'fade' },
      { art: 'warning', lines: ['wake2'], music: 'hope', lead: 5, tail: 6 },
      { art: 'lamp', lines: ['wake_home'], air: 'box', lead: 7, tail: 32 },
    ],
  },
  audience: {
    cards: [
      { art: 'warning', lines: ['halt', 'sits', 'pounce'], music: 'fencing', lead: 15, gap: 3, tail: 2, cues: [['pins', 8], ['boing', 'pounce']] },
      { art: 'warning', lines: ['warning'], music: 'fencing', lead: 1, tail: 4, cues: [['hop', 45], ['dodge', 88], ['slam', 116], ['swing', 182], ['bonk', 198]] },
      { art: 'velvet', lines: ['velvet', 'furious'], lead: 4, gap: 4, tail: 32, cues: [['step_soft', 67], ['step_soft', 84], ['whoosh', 201], ['spark', 235]] },
    ],
  },
  red: freed('baron', 'red', '#d8432f', { after: 'hearth' }),
  blue: freed('mangle', 'blue', '#3f7fc4'),
  gold: freed('kettle', 'gold', '#e8b03a', { before: 'still', after: 'hearth' }),
  green: freed('jack', 'green', '#4f9a4a'),
  silver: {
    cards: [
      lastWord('mothking'),
      { art: 'king', lines: ['silver1'], lead: 9 },
      { art: 'king', lines: ['silver2'], lead: 7, tail: 32 },
      { art: 'letter', lines: ['silver3'], music: 'hope', air: 'still', cues: [['page', 10], ['spool', 62]] },
    ],
  },
  door: {
    cards: [
      { art: 'door', lines: ['door1'], open: 'fade', cues: [['creak', 20], ['snap', -58]] },
      { art: 'door', lines: ['door2'], tail: 35, cues: [['needle', 10], ['heart', -60]] },
    ],
  },
  ending: {
    cards: [
      lastWord('stitcher', 'machine'),
      { art: 'needle', lines: ['end1'], lead: 9, cues: [['heart', 0], ['snap', 93]] },
      { art: 'dawn', lines: ['end2'], cues: [['door', 38]] },
      { art: 'cloth', lines: ['end3'], open: 'fade' },
      { art: 'chair', lines: ['end4', 'end5'], gap: 26, tail: 42 },
      END,
    ],
  },
  truth: {
    cards: [
      lastWord('stitcher', 'machine'),
      { art: 'silver', lines: ['true1'], lead: 9, cues: [['page', 123]] },
      { art: 'quiet', lines: ['true2'] },
      { art: 'quiet', lines: ['true3'], lead: 17, tail: 30 },
      { art: 'key', lines: ['true4'], tail: 30, cues: [['door', -73]] },
      { art: 'home', lines: ['true5', 'true6'], gap: 17, tail: 50, cues: [['bell', 0]] },
      END,
    ],
  },
};
export const WAKE_LINES = SCENES.advice!.cards.flatMap(c => c.lines);
const gapOf = (c: Card) => c.gap ?? 7;
export const leadOf = (c: Card) => c.lead ?? 22;
export const cardTicks = (c: Card) => leadOf(c) + c.lines.reduce((s, l) => s + lineTicks(l), 0) + gapOf(c) * Math.max(0, c.lines.length - 1) + (c.tail ?? 16);
export const sceneTicks = (id: string) => SCENES[id]!.cards.reduce((s, c) => s + cardTicks(c), 0);
/** Let go of the button that started the scene before taking a vote. */
export const canSkip = (t: number) => t > 30;
/** When the nth line of a card starts. */
export const lineStart = (c: Card, n: number) => leadOf(c) + c.lines.slice(0, n).reduce((s, l) => s + lineTicks(l) + gapOf(c), 0);

/** Where a scene is at tick t: which card, how far in, and which line is being spoken. */
export function sceneAt(id: string, t: number) {
  const cards = SCENES[id]!.cards;
  let index = 0;
  while (index < cards.length - 1 && t >= cardTicks(cards[index]!)) t -= cardTicks(cards[index++]!);
  const c = cards[index]!;
  const at = c.lines.findLastIndex((l, n) => t >= lineStart(c, n) && t < lineStart(c, n) + lineTicks(l));
  const line = c.lines[at] ?? '';
  const progress = line ? (t - lineStart(c, at)) / lineTicks(line) : 0;
  return { index, card: c, t, ticks: cardTicks(c), line, progress };
}

/** Audio can keep playing through a browser stall. Only catch up the part
 * of a line that was heard. Never skip another line, an input or a fight. */
export function sceneRecovery(scene: { id: string; t: number }, lost: number): number {
  if (lost < 1) return 0;
  const { line, progress } = sceneAt(scene.id, scene.t);
  return line ? Math.max(0, Math.floor(Math.min(lost, (1 - progress) * lineTicks(line) - 1))) : 0;
}

/** The sound cues that fall in (from, to], in scene ticks. */
export function cuesBetween(id: string, from: number, to: number): string[] {
  const out: string[] = [];
  let start = 0;
  for (const c of SCENES[id]!.cards) {
    const n = cardTicks(c);
    for (const [name, at] of c.cues ?? []) {
      const when = start + (typeof at === 'string' ? lineStart(c, c.lines.indexOf(at)) : at < 0 ? n + at : at);
      if (when > from && when <= to) out.push(name);
    }
    start += n;
  }
  return out;
}

/** What someone says depends on how far you are. The last entry that fits wins. */
export const TALK: { npc: string; when: (has: (flag: string) => boolean, loop: number) => boolean; lines: string[] }[] = [
  { npc: 'specs', when: () => true, lines: ['specs1', 'specs10', 'specs2'] },
  { npc: 'specs', when: (_h, loop) => loop > 0, lines: ['specs9'] },
  { npc: 'specs', when: (h) => h('boss:baron'), lines: ['specs3'] },
  { npc: 'specs', when: (h) => h('boss:baron') && !h('boss:mangle') && !h('boss:kettle') && !h('trunk:done'), lines: ['specs3', 'trunk1', 'trunk2'] },
  { npc: 'specs', when: (h) => h('boss:mangle') !== h('boss:kettle'), lines: ['specs4'] },
  { npc: 'specs', when: (h) => h('boss:mangle') && h('boss:kettle'), lines: ['specs5'] },
  { npc: 'specs', when: (h) => h('boss:jack'), lines: ['specs6', 'specs7', 'specs12'] },
  { npc: 'specs', when: (h) => h('boss:mothking'), lines: ['specs8'] },
  { npc: 'specs', when: (h) => ALLY_IDS.every((id) => h(`ally:${id}`)), lines: ['specs11'] },
  { npc: 'specs', when: (h) => ALLY_IDS.every((id) => h(`ally:${id}`)) && h('boss:mothking'), lines: ['specs11', 'specs8'] },
  ...ALLY_IDS.filter((id) => id !== 'iron' && id !== 'penny').map((id) => ({ npc: id, when: () => true, lines: [`${id}1`, `${id}2`] })),
  { npc: 'pair', when: () => true, lines: ['pair1', 'pair2'] },
  { npc: 'iron', when: () => true, lines: ['iron1'] },
  { npc: 'iron', when: (h) => h('boss:baron'), lines: ['iron2'] },
  { npc: 'iron', when: (h) => h('boss:jack'), lines: ['iron3'] },
  { npc: 'penny', when: () => true, lines: ['penny1'] },
  { npc: 'penny', when: (h) => h('boss:baron'), lines: ['penny2', 'penny3', 'penny4'] },
  { npc: 'penny', when: (h) => h('boss:mangle'), lines: ['penny5', 'penny3', 'penny4'] },
];
export function talkFor(npc: string, flags: string[], loop: number): string[] {
  const lines = TALK.findLast((t) => t.npc === npc && t.when((f) => flags.includes(f), loop))?.lines ?? [];
  // However late you find her, Auntie Specs says hello first.
  return npc === 'specs' && !flags.includes('home') && !lines.includes('specs1') ? ['specs1', ...lines] : lines;
}
