import { ALLY_IDS, type AllyId } from './allies.ts';
import type { BossKind, StageKind, StrayKind } from './types.ts';
import { VOICE_TICKS } from './voice.gen.ts';

/**
 * Every word in the game, and how to say it. tools/audio/voices.py reads this file to record
 * the voices, so changing a line means re-running it (only changed lines are recorded again).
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
  intro1: L('narrator', 'There was a house at the end of the lane that hummed.', 'warm slow'),
  intro2: L('narrator', 'That was the Seamstress, and her Machine. She pushed, it pulled, and between the two of them they could mend anything. Coats. Kites. Quarrels.', 'warm .35, warm .45, plain .28, plain .28, sly'),
  intro3: L('stitcher', 'Another one, dear? Go on, then. Just one more.', 'warm .3, warm .25, soft', 'The Machine'),
  intro4: L('narrator', 'Then, one winter evening, she put on her good hat, left a letter under the lamp, and pulled the door to behind her.', 'low slow'),
  intro5: L('seamstress', 'My dear old thing. Gone to have my eyes seen to.', 'warm .4, warm'),
  intro6: L('narrator', 'There was more to that letter. There isn’t now.', 'plain .6, low'),
  intro7: L('narrator', 'So the Machine waited. It waited the way a machine does. Completely.', 'low .5, plain .45, low slow'),
  intro8: L('stitcher', 'She’ll want the curtains done, for when she’s back. And the windows. We can’t have a draught.', 'soft .5, soft .4, breaking', 'The Machine'),
  intro9: L('narrator', 'It sewed the curtains to the windows. It sewed the windows to the walls. It sewed until there was nothing left in that house that opened.', 'plain .3, low .3, low slow'),
  intro13: L('narrator', 'And everyone who had ever helped her, it sewed up too. Gently. One by one. So that they’d keep.', 'low .6, soft .4, soft .5, whisper slow'),
  intro10: L('stitcher', 'There. Now nobody else can leave.', 'soft slow .7, whisper slow', 'The Machine'),
  intro11: L('narrator', 'But it never thought to look at the back of the haberdashery drawer. And down there, in the dark, one small lamp is still lit.', 'warm .6, soft slow'),
  intro12: L('narrator', 'And somebody has just sat up.', 'sly'),
  // --- threads: each of them was only doing the last thing she asked
  red1: L('narrator', 'Under all that stuffing, the Baron was only ever somewhere to keep pins.', 'warm slow'),
  red2: L('baron', 'She said, “Hold this a moment.” It has been... rather a long moment.', 'sad .5, breaking'),
  red3: L('narrator', 'The Red Thread is warm as a hearth. And somewhere in the walls, the house remembers what a fire sounds like.', 'warm .4, soft slow'),
  blue1: L('narrator', 'The rollers turn once more, out of habit, and are still.', 'low slow'),
  blue2: L('mangle', 'Nobody ever told me the washing was done, you see. I only wanted someone to say it was done.', 'sad .5, breaking'),
  blue3: L('narrator', 'It’s done. The Blue Thread slips free, cool as clean sheets.', 'soft .7, warm'),
  gold1: L('narrator', 'The kettle goes off the boil, and the kitchen has never been so quiet.', 'low slow'),
  gold2: L('kettle', 'She always came back for her tea. So Chef kept it hot. All winter, Chef kept it hot.', 'sad .4, sad .5, breaking'),
  gold3: L('narrator', 'Under the lid, curled like a sleeping cat, lies the Gold Thread.', 'warm slow'),
  green1: L('narrator', 'Jack folds himself back into his box, one spring at a time.', 'warm slow'),
  green2: L('jack', 'You were supposed to shout “again.” Nobody’s shouted it in ever so long.', 'sad .5, breaking'),
  green3: L('narrator', 'He lets you keep the Green Thread. And as the lid comes down, very quietly, you shout it.', 'warm .5, soft slow'),
  silver1: L('narrator', 'The Moth King comes apart, into dust and old velvet.', 'low slow'),
  silver2: L('mothking', 'I only wanted... to know how it ended.', 'breaking slow'),
  silver3: L('narrator', 'And in the dust, a scrap of paper, wound in silver silk. He never ate the ending. He’d kept it.', 'low .7, plain .4, soft slow'),
  door1: L('narrator', 'Red. Blue. Gold. Green. Four threads, and one door.', 'low .35, low .35, low .35, low .6, plain'),
  door2: L('narrator', 'Behind it, a needle goes up, and a needle comes down. It hasn’t stopped since winter. It doesn’t know that it can.', 'low .5, low .4, sad slow'),
  // --- endings
  end1: L('narrator', 'You pull the last stitch. The needle goes up. And it stays up.', 'low .6, low .8, soft slow'),
  end2: L('narrator', 'All through the house, the seams let go. Doors remember that they’re doors. The windows blink, and there’s morning in them.', 'warm .4, warm .4, bright slow'),
  end3: L('narrator', 'The Machine is only a machine now. Somebody puts a cloth over it, to keep the dust off. Somebody tucks in the corners.', 'soft .5, soft .5, sad slow'),
  end4: L('narrator', 'And the chair by the window is still empty.', 'low slow'),
  end5: L('narrator', 'If only you knew how that letter ended.', 'sly slow'),
  true1: L('narrator', 'You take hold of the last stitch. And you don’t pull it. You hold up the letter instead, mended with silver silk.', 'low .6, low .7, warm slow'),
  true2: L('seamstress', 'My dear old thing. Gone to have my eyes seen to. Home by spring. Do try to rest.', 'warm .4, warm .5, warm slow .8, soft slow'),
  true3: L('stitcher', 'Spring. She said spring. I only had to wait.', 'whisper .8, breaking .7, breaking slow', 'The Machine'),
  true4: L('narrator', 'The wheel slows. The needle rises. And for the first time since winter, the house is quiet enough to hear a key in the door.', 'low .5, low .6, soft slow'),
  true5: L('narrator', 'New spectacles. Same old hat. She looks at the curtains, and the windows, and the great untidy heap of all of you.', 'warm .35, warm .5, sly slow'),
  true6: L('seamstress', 'Well now, and who’s been looking after my house?', 'warm'),
  // --- Auntie Specs, who can only be heard until you find her
  wake1: L('specs', 'Oh, you’re up! Thank goodness. It’s only me, dear. Auntie Specs. I’m in the sewing box, shouting through the keyhole.', 'bright .2, warm .4, warm .2, plain .4, sly'),
  wake2: L('specs', 'That drawer’s been stuffed shut with lint, and it’s the Baron who gave the order. He’s a very long way up. Follow where the floor’s worn, dears. And mind your elbows.', 'low .4, low .3, warm .3, sly'),
  wake3: L('specs', 'That’s the way out clear! Come and find me, in the middle of the quilt. Or if you’re feeling brave, the Baron’s up at the far end, and he’s got Penny Purse.', 'bright .3, warm .4, sly'),
  specs1: L('specs', 'There you are! Let me look at you. You’re the only ones it missed. Everybody else who ever helped her is sewn up somewhere in this house, with something large sat on top of them.', 'bright .2, warm .4, low .4, sly'),
  specs10: L('specs', 'Baron Pincushion, up at the end of that drawer, has the first of the four threads that hold the door. He has Penny Purse, too. I’d like both of them back, please.', 'plain .3, low .4, warm'),
  specs2: L('specs', 'If it’s pink, parry it. If it isn’t pink, be somewhere else. That’s all anyone knows about fighting, dear. The rest is showing off.', 'plain .3, sly .4, warm .3, sly'),
  specs3: L('specs', 'Red! Oh, I’d forgotten red. That’s opened up the Washing Line and the Pantry. Start with whichever frightens you least. I find that’s how most things get done.', 'bright .3, soft .5, plain .3, plain .3, warm'),
  specs4: L('specs', 'Two colours. Two! I can very nearly see the wallpaper. Go on, dear. Fetch me the other one, before I start hoping.', 'plain .2, bright .3, warm .3, plain .2, soft'),
  specs5: L('specs', 'Blue and gold together, and there goes the Attic hatch. Mind the toys up there. They were put away for just a minute, and nobody ever went back.', 'bright .3, low .3, sad'),
  specs6: L('specs', 'That’s all four. Can you hear it, behind the door? It isn’t wicked, you know. I sat beside it for thirty years. It just doesn’t know how to stop.', 'low .5, whisper .5, soft .3, warm .4, sad'),
  specs7: L('specs', 'And that letter’s been bothering me. She’d never have signed off without a kiss. Something’s been at the bottom of the page, dear. Something with wings. Have you looked under the attic floor?', 'plain .3, plain .4, low .4, whisper .5, sly'),
  specs8: L('specs', 'You found the end of it! Then don’t fight, dear. Not at the last. Hold it up where the old thing can see. It always did read by my light.', 'bright .4, soft .3, soft .4, warm .4, breaking'),
  specs9: L('specs', 'Oh, are we doing this again? I do like this part. They say it’s only a story, but I could swear the knots are tighter.', 'bright .3, warm .4, low'),
  specs12: L('specs', 'If the lid of the Music Box is up, mind your feet, dears. That floor goes round, and it doesn’t ask first.', 'warm .3, sly'),
  trunk1: L('specs', 'Well, would you look at that. Her old steamer trunk’s come open! She brought something home from everywhere she ever went. I’m afraid some of it has been brooding.', 'bright .3, bright .3, warm .4, sly'),
  trunk2: L('specs', 'It never packs itself the same way twice. Sew on whatever you find in there, but don’t get attached. Trimmings never survive the journey home. You will, though, dear. Hold on to your thread.', 'sly .4, warm .3, low .5, soft .3, warm'),
  specs11: L('specs', 'That’s everyone. I’ve counted twice. I’d have counted three times, dear, only my lenses have gone all steamy.', 'soft .5, warm .4, breaking'),
  // --- the Patchwork, and everybody who was sewn up
  quilt1: L('narrator', 'Outside lay the quilt she never finished. Every patch of it was a place. And in every place, somebody was missing.', 'warm .5, soft .5, low slow'),
  iron_free: L('iron', 'Pins. In my ears. In my steam. Right. Who wants something sharpened?', 'low .4, low .3, loud .5, plain .2, sly'),
  penny_free: L('penny', 'Darling! Pins everywhere, and not one of them for sale. Come and find me on the Patchwork. I’m opening a stall!', 'bright .2, low .3, warm .2, bright'),
  lather_free: L('lather', 'Well, I’ve been held under before, love, but never by a clothes peg! Come round to the Green, and I’ll see you right.', 'loud .3, warm'),
  lather1: L('lather', 'Slippery, that’s the trick of it. They can’t keep hold of what won’t stay held. Here. I’ve put a drop more oil by, for each of you.', 'sly .3, warm .4, soft .2, warm'),
  lather2: L('lather', 'She used to sing while she scrubbed. Terrible voice. I’d give my last bubble to hear it.', 'warm .3, sly .5, sad slow'),
  dolly_free: L('dolly', 'Oh! Oh, I can feel my feet! Both of my foot!', 'bright .1, bright .4, loud'),
  dolly1: L('dolly', 'Watch me, then do as I do. Down, round, and up. You’re rolling like a potato, sweetheart. Roll like a marble!', 'bright .2, quick .5, sly .3, bright'),
  dolly2: L('dolly', 'Mangle wasn’t cruel, you know. She just kept saying, one more load. I think she was frightened of an empty basket.', 'soft .3, plain .5, sad'),
  crumb_free: L('crumb', 'There was cheese. I want that written down. There was actual cheese!', 'low .4, plain .3, loud'),
  crumb1: L('crumb', 'I know every crack in this house. If somebody drops it, I’ve got it. And if I’ve got it, you’ve got half.', 'sly .3, quick .3, warm'),
  crumb2: L('crumb', 'There’s a paper boat goes out to Thimble Rock, from the cove. Nobody comes back with less than they took. Well. Nearly nobody.', 'low .3, sly .6, plain .4, low'),
  cosy_free: L('cosy', 'There you are. Sit down. No? Then stand up straight, and let me look at you.', 'warm .3, warm .5, plain .3, warm'),
  cosy1: L('cosy', 'You can’t save a house on an empty stomach. Drink that. It’s mostly sugar, and a little bit brave.', 'warm .3, plain .5, sly'),
  cosy2: L('cosy', 'Chef kept the kettle hot, and I kept the pot warm. And neither of us liked to say that she wasn’t coming down.', 'warm .5, sad slow'),
  tuppence_free: L('tuppence', 'Is he gone? Is the Sergeant gone? I wasn’t hiding. I was guarding this cocoon. From the inside.', 'whisper .2, whisper .4, quick .2, loud .4, low'),
  tuppence1: L('tuppence', 'Private Tuppence, reporting! I’ve been watching how they stand. Hit them in the knees. Everybody falls over, if you ask the knees.', 'loud .3, low .3, plain .4, sly'),
  tuppence2: L('tuppence', 'I ran away once, you know. From the toy box. I’d like to be somewhere when it matters, for a change. I thought, here.', 'low .3, sad .5, plain .5, soft'),
  colette_free: L('colette', 'At last. All winter, upside down, with that laugh.', 'soft .5, sly'),
  colette1: L('colette', 'Never the same step twice, my dear. A crowd will forgive a fall. It will not forgive a repeat.', 'warm .4, soft .4, low'),
  colette2: L('colette', 'I know only one tune. When I was small, I thought it was about dancing. It is about somebody coming home.', 'plain .4, soft .6, sad slow'),
  wick_free: L('wick', 'You can open your eyes now. Oh. No, that was me. I can open my eyes now!', 'whisper .5, plain .3, plain .3, bright'),
  wick1: L('wick', 'I’m only little. But it’s when it’s nearly out that a candle jumps right up. You watch. You’ll do it too.', 'soft .3, bright .4, low .2, warm'),
  wick2: L('wick', 'He never ate me. He only looked. I think the King was afraid of the dark as well.', 'plain .3, soft .5, sad'),
  flurry_free: L('flurry', 'Have you seen another one like me? Same red. Same thumb. Other way round.', 'bright .4, plain .2, plain .2, soft'),
  flurry1: L('flurry', 'I’ve knitted you something. Don’t say you’re not cold. Everybody says they’re not cold.', 'bright .3, loud .3, warm'),
  flurry2: L('flurry', 'There were two of us, going out in the snow. She only came home with the one. I’ve nearly stopped being cross about it.', 'soft .4, sad .6, warm'),
  salt_free: L('salt', 'Sand. In everything. And they call me dry.', 'low .4, low .6, plain'),
  salt1: L('salt', 'A pinch of this under the tongue. You’ll run further, and you’ll hate every step.', 'plain .4, low'),
  salt2: L('salt', 'I had a partner. Pepper. Went to pieces. You’re probably carrying some of him.', 'plain .4, sad .5, low .7, sly'),
  cork_free: L('cork', 'Ahoy! Popped at last! Pressure, says he. I’ll give him pressure!', 'shout .2, loud .4, low .3, shout'),
  cork1: L('cork', 'A good seal, that’s all a body needs. I’ve stoppered up your oil, so there’s none goes to waste.', 'warm .3, plain'),
  cork2: L('cork', 'Sailed right round the world in a bottle, I did. Saw all of it. Never smelled a bit of it.', 'loud .3, warm .5, sad'),
  bulb_free: L('bulb', 'Is it spring? Is it spring yet? Is it now?', 'whisper .4, bright .5, bright'),
  bulb1: L('bulb', 'When something falls down, something else gets up. That’s called gardening.', 'plain .4, bright'),
  bulb2: L('bulb', 'There’s a whole garden, outside the front door. I can hear it growing. It’s got ever so big, with nobody to tell it no.', 'bright .4, whisper .5, whisper slow'),
  nod_free: L('nod', 'Five more minutes. No? No. Quite right. What year is it?', 'soft slow .7, plain .2, plain .3, warm .4, plain'),
  nod1: L('nod', 'The trick of not being hit is to be somewhere else, dreaming. I can lend you a wink of it.', 'warm .4, sly'),
  nod2: L('nod', 'She’d stand at the window with me on, and say goodnight to that old paper moon. It never once heard her. I ought to have told it.', 'warm .5, sad .5, breaking'),
  // --- Old Flatiron
  iron1: L('iron', 'Hm. Blunt. That’s blunt as well. What have you been doing, asking them nicely? Bring me wax and buttons. I’ll give you an edge.', 'low .4, plain .3, plain .3, loud .4, plain .2, low'),
  iron2: L('iron', 'Edge is holding. Good. Don’t go hitting pots with it. Hit what’s in the pots.', 'plain .2, low .4, plain .3, sly'),
  iron3: L('iron', 'I pressed her Sunday best for thirty years. Never once scorched it. You tell that Machine... No. Tell it I miss the noise.', 'low .3, low .5, loud .7, plain .4, breaking slow'),
  // --- Penny Purse
  penny1: L('penny', 'Buttons! Oh, darling, you’re positively jingling. Come here. You give me those, and I’ll give you something nearly as nice.', 'bright .2, bright .3, low .3, sly'),
  penny2: L('penny', 'New stock! Don’t ask where it came from. All right, it was the Baron. He wasn’t using it, darling, he was unconscious.', 'bright .3, low .5, sly .2, quick'),
  penny3: L('penny', 'Free advice, and I’ll deny I ever gave it. If a wall looks cracked, give it a good smack. That’s how I got half of this.', 'sly .3, low .3, bright'),
  penny4: L('penny', 'And if you see loose stitches where nobody had any business sewing, somebody’s hiding from company. Try hitting the wall.', 'low .4, sly'),
  penny5: L('penny', 'They’ve got the window open, darling. Step on the springs, and hold on to your buttons.', 'bright .3, sly'),
  // --- bosses
  baron_intro: L('baron', 'Loose change, in my drawer? On my velvet? Stand up straight, you scruffy little nothings. I am going to pin you in order of size!', 'low .3, loud .4, low .3, shout'),
  baron_phase2: L('baron', 'My stuffing! That was the good stuffing!', 'shout .1, shout'),
  baron_win: L('baron', 'There. A place for everything.', 'low .3, sly'),
  baron_end: L('baron', 'Undone. By haberdashery...', 'breaking .4, sad'),
  mangle_intro: L('mangle', 'Oh, no. No, no, no. Look at the state of you! Strip the beds, boil the water, and hold your breath, my loves. This won’t come out by hand.', 'low .2, quick .2, loud .3, bright .3, sly'),
  mangle_phase2: L('mangle', 'Right! That’s it! Boil wash!', 'shout .1, shout .15, shout'),
  mangle_win: L('mangle', 'Wrung out, and hung out. Next!', 'sly .4, loud'),
  mangle_end: L('mangle', 'Oh... I’ve gone all... limp...', 'breaking'),
  kettle_intro: L('kettle', 'Aha! At last, ingredients! Small ones. Stringy. No matter! Chef can make a stock out of anything!', 'shout .2, loud .4, low .3, low .4, loud .1, shout'),
  kettle_phase2: L('kettle', 'Now you’ve done it! Chef is boiling over!', 'loud .1, shout'),
  kettle_win: L('kettle', 'Mm. Needed salt.', 'low .5, sly'),
  kettle_end: L('kettle', 'My compliments... to the... chef...', 'breaking slow'),
  jack_intro: L('jack', 'Is it my turn? Is it? Oh, it’s been dark in here for ever! Wind me up, wind me up, and guess what comes out!', 'whisper .3, bright .3, bright .3, shout'),
  jack_phase2: L('jack', 'You’re fun! Let’s play with the lid off!', 'bright .15, shout'),
  jack_win: L('jack', 'Pop! Oh dear. You broke.', 'loud .6, soft .3, sad'),
  jack_end: L('jack', 'Again! Again! Oh... no more spring...', 'bright .2, bright .4, breaking slow'),
  stitcher_intro: L('stitcher', 'You’re letting the cold in, little ones. Come here. Hold still. This will only take for ever.', 'soft .5, soft .4, low .5, whisper slow'),
  stitcher_phase2: L('stitcher', 'Look at you, you’re coming apart. Let me mend you. Let me mend everything!', 'soft .3, breaking .2, loud'),
  stitcher_phase3: L('stitcher', 'She’s coming home! She’s coming home, and nothing will have changed!', 'shout .2, shout'),
  stitcher_win: L('stitcher', 'There, now. All of us together.', 'soft .5, whisper slow'),
  stitcher_end: L('stitcher', 'Is it... finished?', 'breaking slow'),
  mothking_intro: L('mothking', 'You’ve come about the ending. They all come about the ending. I have it here, little lights. Come closer, and I’ll read it to you.', 'low .6, low .7, whisper .5, sly slow'),
  mothking_phase2: L('mothking', 'You burn so brightly. Give it to me.', 'whisper .3, loud'),
  mothking_phase3: L('mothking', 'Then burn! Burn, and let me look!', 'shout .2, shout'),
  mothking_win: L('mothking', 'Holes. You were always mostly holes.', 'low .6, whisper slow'),
  mothking_end: L('mothking', 'So bright... So very bright...', 'whisper .5, breaking slow'),
  biglint_intro: L('biglint', 'Fluff.'),
  snapper_intro: L('snapper', 'Ooh, who left lunch on the line? Snip, snap, sit still!', 'sly .3, quick'),
  marshal_intro: L('marshal', 'Good evening. There is cheese. Do step up. A little closer. Closer...', 'low .5, warm .6, plain .4, low .5, whisper'),
  crackjaw_intro: L('crackjaw', 'Halt! No toys past this point without a hall pass! Is that a hall pass? That is a button!', 'shout .2, loud .6, low .4, shout'),
  // --- souvenirs
  tusk_intro: L('tusk', 'Who goes there, on my ice? Forty winters I’ve held this globe, through every storm some fool could shake up. I’ll not strike my colours for a sewing kit!', 'loud .4, low .4, shout'),
  tusk_phase2: L('tusk', 'Hull’s cracked! All hands! Shake her again!', 'loud .1, loud .15, shout'),
  tusk_win: L('tusk', 'Man overboard. Log it, and carry on.', 'low .4, plain'),
  tusk_end: L('tusk', 'The snow’s... stopped. Well. So that’s the horizon.', 'breaking .4, soft .5, soft slow'),
  cayenne_intro: L('cayenne', 'Do sit, darling. You’ll find the sand is warm. The tea is warm. I am not warm. I am hot!', 'sly .4, sly .4, low .5, low .5, shout'),
  cayenne_phase2: L('cayenne', 'Mild? You thought that was mild?', 'low .4, shout'),
  cayenne_win: L('cayenne', 'Pity. They never do ask for water.', 'sly .4, low'),
  cayenne_end: L('cayenne', 'Oh, I’ve lost my bite. How perfectly... restful.', 'breaking .4, soft slow'),
  octavo_intro: L('octavo', 'Late! And dripping on my floor, which is, I grant you, also dripping. Today’s lecture is on pressure. There will be a practical.', 'loud .3, plain .5, plain .5, sly'),
  octavo_phase2: L('octavo', 'Eight questions! Answer them all at once!', 'loud .15, shout'),
  octavo_win: L('octavo', 'See me after class. If you float.', 'plain .5, sly'),
  octavo_end: L('octavo', 'Oh. Full marks. I’ve never had to give those before.', 'soft .4, plain .5, breaking'),
  flora_intro: L('flora', 'Silence! The Dame is about to sing. You may applaud, you may weep, and at the end, my sweets, you may be eaten!', 'shout .5, low .4, bright'),
  flora_phase2: L('flora', 'No one leaves before the second act!', 'shout'),
  flora_win: L('flora', 'Such a tender audience.', 'sly slow'),
  flora_end: L('flora', 'Was that... applause? Oh, throw me a flower. Any flower.', 'breaking .5, bright .3, sad slow'),
  lune_intro: L('lune', 'Ah. An audience, at last. Every night I rise, on two bits of string, and every night the seats are empty. Stay. I will make you stay.', 'soft .4, warm .5, sad .6, soft .5, low'),
  lune_phase2: L('lune', 'Now, the dark side. Nobody ever claps for the dark side.', 'low .4, loud'),
  lune_phase3: L('lune', 'Look up! Look up, all of you! I’m still here!', 'loud .2, loud .2, breaking'),
  lune_win: L('lune', 'And so, goodnight. They all go home in the end.', 'soft .5, sad'),
  lune_end: L('lune', 'You stayed... for the whole show.', 'breaking slow'),
  slump_intro: L('slump', 'I was three snowballs and a dream, once. Now I’m mostly slush. Come and have a cuddle.', 'sad .4, sad .5, sly'),
  humps_intro: L('humps', 'One lump, or two? Trick question. They’re mine. Get off!', 'warm .4, sly .3, low .3, shout'),
  pinch_intro: L('pinch', 'Occupied! This cup’s taken! Go and find your own crockery!', 'shout .1, quick .1, shout'),
  stag_intro: L('stag', 'Hold, knave! None shall pass the begonias! I swore an oath. To the begonias.', 'shout .2, loud .4, low .5, plain'),
  comet_intro: L('comet', 'Hi! Hi! Are you a planet? I’m going to go round you really, really fast!', 'bright .1, shout .2, bright .2, quick'),
  // --- strays: nobody has to meet any of them
  cuckoo_intro: L('cuckoo', 'You’re late! Everyone is late. I’ve been shouting the hour at an empty house since winter. Cuckoo!', 'loud .3, low .3, sad .5, shout'),
  cuckoo_phase2: L('cuckoo', 'Right! We’re on overtime!', 'shout .1, shout'),
  cuckoo_end: L('cuckoo', 'Is that the time? I never once looked.', 'soft .5, sad slow'),
  eight_intro: L('eight', 'Nobody touches me till the end. That’s the rules. So who said you could break?', 'low .4, plain .5, loud'),
  eight_phase2: L('eight', 'Oh, you want angles? I’ve got angles.', 'low .3, sly'),
  eight_end: L('eight', 'Corner pocket. Lovely shot, that.', 'breaking .4, warm'),
  oddsock_intro: L('oddsock', 'Have you seen the other one? We went in together. Only I came out. You’ve got two feet. What have you done with her?', 'soft .4, sad .4, breaking .6, low .3, loud'),
  oddsock_phase2: L('oddsock', 'Don’t you fold me! Don’t you dare fold me!', 'shout .15, shout'),
  oddsock_end: L('oddsock', 'If you find her, she’s got the same stripes. She used to hide down the back of the drawer. Tell her I waited.', 'breaking .4, sad .5, breaking slow'),
  wobble_intro: L('wobble', 'Do not poke me. Everybody pokes me. I was made for a party, and nobody came, and I have never set!', 'low .4, sad .5, loud'),
  wobble_phase2: L('wobble', 'Now look! You’ve got my wobble going!', 'shout .15, shout'),
  wobble_end: L('wobble', 'Oh, go on, then. One spoonful.', 'breaking .4, soft'),
  underbed_intro: L('underbed', 'You looked. You’re not supposed to look. You keep your feet in, and I keep quiet. That was the arrangement.', 'whisper slow .7, low .5, low .5, whisper slow'),
  underbed_phase2: L('underbed', 'Lights out.', 'low slow'),
  underbed_phase3: L('underbed', 'Don’t turn it on. Don’t turn it on!', 'breaking .3, shout'),
  underbed_end: L('underbed', 'I only ever wanted somebody to say goodnight to.', 'breaking slow'),
  fortune_intro: L('fortune', 'Cross my palm with buttons. I see a journey. I see a tall, dark ceiling. I see you, lying down, looking at it.', 'low .5, sly .5, low .6, sly'),
  fortune_phase2: L('fortune', 'I did not see that coming. I’ll see the next one!', 'low .3, loud'),
  fortune_end: L('fortune', 'It’s the strangest thing. I saw this yesterday, and wore my good scarf.', 'soft .5, sad slow'),
  goose_intro: L('goose', 'Honk.', 'low'),
  goose_phase2: L('goose', 'Honk! Honk! Honk!', 'loud .1, loud .1, shout'),
  goose_end: L('goose', 'Honk?', 'soft'),
  brolly_intro: L('brolly', 'Nobody goes out in this! Thirty years I’ve stood by this door, and I’ve not let one drop past me. Stand back!', 'loud .3, low .4, shout'),
  brolly_phase2: L('brolly', 'Here it comes! Everybody under!', 'loud .15, shout'),
  brolly_end: L('brolly', 'She went without me. Clear skies, she said. I said, take me anyway.', 'sad .6, soft .6, breaking slow'),
  tape_intro: L('tape', 'Let’s have a look at you. Shoulders, poor. Inside leg, hilarious. Oh, you’ll want taking in.', 'sly .4, low .3, bright .4, sly'),
  tape_end: L('tape', 'Sixty inches. I always told people sixty-one.', 'breaking .5, sad'),
  soak_intro: L('soak', 'I’ve soaked up every spill this house ever had. Tea. Ink. Tears, mostly. Would you like some back?', 'low .4, plain .3, plain .3, sad .6, sly'),
  soak_end: L('soak', 'Ah. Wrung out. That’s the lightest I’ve felt in years.', 'breaking .3, soft .4, warm slow'),
  cheese_intro: L('cheese', 'You don’t walk in on a man in his rind. I run this shelf. The crackers answer to me.', 'low .5, low .4, sly'),
  cheese_end: L('cheese', 'I should have quit... while I was mild.', 'breaking slow'),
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
  enough_phase2: L('enough', 'Ooh, it’s much more fun from this end!', 'bright'),
  enough_end: L('enough', 'Good session. Same time tomorrow?', 'breaking .4, warm'),
  sock_found: L('rightsock', 'Is it Thursday? I only popped down here for a minute. He waited? Oh, the great soft thing!', 'plain .4, bright .5, soft .5, warm'),
  pair1: L('oddsock', 'We’re never going in the wash again.', 'warm'),
  pair2: L('rightsock', 'We are, my love. You smell.', 'soft .5, plain'),
  telescope: L('narrator', 'A long way off, somebody is looking back at you, through a telescope. They wave.', 'warm .8, soft'),
  mat: L('narrator', 'The mat says welcome. You lift up the corner, in case there’s a key. There’s only more welcome.', 'plain .4, low .7, warm slow'),
  sampler: L('narrator', 'A stitch in time saves nine, it says. Somebody has unpicked the nine.', 'warm .7, sly'),
  // --- behind the puzzles
  measure_intro: L('measure', 'You rang? Stand up straight. Oh dear. Oh dear, no. You’ll all have to be taken in.', 'low .3, loud .4, low .3, low .3, sly'),
  crust_intro: L('crust', 'One does not walk in, you know. One is served. And you, I think, are the starter.', 'plain .4, plain .4, sly'),
  roly_intro: L('roly', 'Everybody pushes me over. Nobody ever says sorry. Go on, then. Push!', 'sad .4, sad .5, low .3, shout'),
  unpicker_intro: L('unpicker', 'She puts them in. I take them out. Hold still. You’ll hardly notice you’re gone.', 'low .4, low .5, soft .4, whisper slow'),
  metronome_intro: L('metronome', 'You’re rushing. They always rush. From the top, please. And this time, on the beat.', 'plain .4, low .4, plain .4, loud'),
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
  poster: L('narrator', 'Tonight only, says the poster. The date on it is eleven winters ago. Underneath, somebody small has written: and again tomorrow?', 'warm .4, plain .6, soft slow'),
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
  lose1: L('narrator', 'Unravelled.', 'sad'),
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
  | 'lane' | 'duet' | 'leaving' | 'letter' | 'waiting' | 'shroud' | 'machine' | 'lamp' | 'title'
  | 'freed' | 'spool' | 'king' | 'door' | 'needle' | 'dawn' | 'cloth' | 'chair' | 'silver' | 'key' | 'home' | 'quiet' | 'curtain';
/** Where the camera looks on a 1600 x 900 plate, and how close: x, y, zoom. */
export type Framing = readonly [number, number, number];
export interface Card {
  art: CardArt;
  lines: string[];
  /** The camera's journey over the shot. Without one it drifts in a little. */
  from?: Framing;
  to?: Framing;
  /** How the shot opens: the iris, a fade up from black, or a plain cut. */
  open?: 'iris' | 'fade' | 'cut';
  weather?: 'snow' | 'dust' | 'embers' | 'petals';
  /** Ticks of picture before the first line and after the last. */
  lead?: number;
  tail?: number;
  /** Sounds, by name: at a tick of the shot (from its end if negative), or as a line starts. */
  cues?: (readonly [name: string, at: number | string])[];
  /** The record and the noise of the place, where they are not the picture's own (`PLATES` in client/score.ts). '' is silence. */
  music?: string;
  /** `here` is wherever the players are. */
  air?: string;
  /** Thread colour, for `spool` and `freed`. */
  tint?: string;
  /** Who is being let go, for `freed`. */
  boss?: BossKind;
}

/** Two quiet shots of whoever kept the thread, then the thread itself. */
const freed = (boss: BossKind, id: string, tint: string, air: { before?: string; after?: string } = {}): { cards: Card[] } => ({
  cards: [
    { art: 'freed', boss, tint, lines: [`${id}1`], from: [800, 470, 1], to: [800, 500, 1.12], weather: 'dust', open: 'fade', air: air.before ?? 'here' },
    { art: 'freed', boss, tint, lines: [`${id}2`], from: [800, 540, 1.55], to: [800, 520, 1.75], weather: 'dust', open: 'cut', lead: 24, tail: 60, air: air.before ?? 'here' },
    { art: 'spool', tint, lines: [`${id}3`], from: [760, 450, 1.35], to: [800, 450, 1], weather: 'dust', cues: [['spool', 4]], air: air.after ?? air.before ?? 'here' },
  ],
});
const END: Card = { art: 'curtain', lines: [], tail: 420, from: [800, 450, 1.08], to: [800, 450, 1], cues: [['curtain', 0]] };

export const SCENES: Record<string, { cards: Card[] }> = {
  intro: {
    cards: [
      { art: 'lane', lines: ['intro1'], from: [900, 330, 1], to: [780, 560, 1.75], weather: 'snow', open: 'fade', lead: 170, tail: 50, cues: [['wind', 0]] },
      { art: 'duet', lines: ['intro2'], from: [820, 480, 1.42], to: [840, 480, 1.02], weather: 'dust', open: 'fade' },
      { art: 'duet', lines: ['intro3'], from: [850, 420, 1.55], to: [870, 410, 1.72], weather: 'dust', open: 'cut', lead: 20, tail: 50 },
      { art: 'leaving', lines: ['intro4'], from: [800, 460, 1.06], to: [800, 500, 1.32], weather: 'snow', open: 'fade', tail: 80, cues: [['wind', 0], ['door', -112]] },
      { art: 'letter', lines: ['intro5', 'intro6'], from: [780, 400, 1.6], to: [810, 440, 1.02], weather: 'dust', open: 'fade', cues: [['page', 20]] },
      { art: 'waiting', lines: ['intro7'], from: [520, 450, 1.25], to: [860, 460, 1.04], open: 'fade', lead: 60, weather: 'dust' },
      { art: 'waiting', lines: ['intro8'], from: [1010, 440, 1.7], to: [1010, 420, 2.15], open: 'cut', lead: 30, tail: 40, music: 'dread', cues: [['spark', 14], ['treadle', 'intro8']] },
      { art: 'shroud', lines: ['intro9', 'intro13'], from: [780, 560, 1.5], to: [820, 440, 1], weather: 'snow', open: 'cut', tail: 60, cues: [['needle', 0], ['snap', -50]] },
      { art: 'machine', lines: ['intro10'], from: [800, 640, 1.3], to: [800, 420, 1.12], weather: 'embers', open: 'cut', lead: 60, tail: 70, cues: [['boss_stitcher', 6], ['heart', 'intro10']] },
      { art: 'lamp', lines: ['intro11', 'intro12'], from: [980, 480, 1.5], to: [760, 560, 1.12], weather: 'dust', open: 'fade', lead: 70, tail: 90, cues: [['match', 'intro11']] },
      { art: 'title', lines: [], from: [800, 450, 1.12], to: [800, 450, 1], open: 'cut', weather: 'embers', tail: 300, cues: [['stitch', 10], ['stitch', 70], ['spool', 150]] },
    ],
  },
  // The house remembers what a fire sounds like, and so should you.
  red: freed('baron', 'red', '#d8432f', { after: 'hearth' }),
  blue: freed('mangle', 'blue', '#3f7fc4'),
  // A kitchen that has never been so quiet cannot be bubbling.
  gold: freed('kettle', 'gold', '#e8b03a', { before: 'still', after: 'hearth' }),
  green: freed('jack', 'green', '#4f9a4a'),
  silver: {
    cards: [
      { art: 'king', lines: ['silver1'], from: [800, 420, 1], to: [800, 520, 1.15], weather: 'dust', open: 'fade' },
      { art: 'king', lines: ['silver2'], from: [800, 600, 1.7], to: [800, 590, 1.9], weather: 'dust', open: 'cut', lead: 24, tail: 60 },
      { art: 'letter', lines: ['silver3'], from: [800, 520, 1.6], to: [800, 430, 1.05], weather: 'dust', open: 'fade', music: 'hope', air: 'still', cues: [['page', 10]] },
    ],
  },
  door: {
    cards: [
      { art: 'door', lines: ['door1'], from: [800, 250, 1.5], to: [800, 500, 1.3], weather: 'embers', open: 'fade', cues: [['creak', 20]] },
      { art: 'door', lines: ['door2'], from: [800, 560, 1.12], to: [800, 450, 1], weather: 'embers', open: 'cut', tail: 60, cues: [['heart', -60]] },
    ],
  },
  ending: {
    cards: [
      { art: 'needle', lines: ['end1'], from: [800, 600, 1.4], to: [800, 380, 1.02], weather: 'dust', open: 'fade', cues: [['heart', 0], ['snap', 20]] },
      { art: 'dawn', lines: ['end2'], from: [820, 600, 1.6], to: [820, 440, 1], weather: 'petals', cues: [['door', 10]] },
      { art: 'cloth', lines: ['end3'], from: [660, 450, 1.05], to: [820, 520, 1.3], weather: 'dust', open: 'fade' },
      { art: 'chair', lines: ['end4', 'end5'], from: [560, 520, 1.4], to: [860, 440, 1.02], weather: 'dust', open: 'fade', tail: 80 },
      END,
    ],
  },
  truth: {
    cards: [
      { art: 'silver', lines: ['true1'], from: [800, 640, 1.35], to: [800, 390, 0.98], weather: 'dust', open: 'fade', cues: [['page', 'true1']] },
      { art: 'quiet', lines: ['true2'], from: [800, 460, 1], to: [820, 470, 1.25], weather: 'dust', open: 'fade' },
      { art: 'quiet', lines: ['true3'], from: [860, 440, 1.8], to: [860, 430, 2.1], weather: 'dust', open: 'cut', lead: 40, tail: 80 },
      { art: 'key', lines: ['true4'], from: [800, 420, 1], to: [1010, 500, 1.6], weather: 'dust', open: 'fade', tail: 70, cues: [['door', -90]] },
      { art: 'home', lines: ['true5', 'true6'], from: [800, 420, 1.7], to: [800, 460, 1], weather: 'petals', tail: 110, cues: [['bell', 0]] },
      END,
    ],
  },
};
const GAP = 26;
export const leadOf = (c: Card) => c.lead ?? 48;
export const cardTicks = (c: Card) => leadOf(c) + c.lines.reduce((s, l) => s + lineTicks(l), 0) + GAP * Math.max(0, c.lines.length - 1) + (c.tail ?? 40);
export const sceneTicks = (id: string) => SCENES[id]!.cards.reduce((s, c) => s + cardTicks(c), 0);
/** When the nth line of a card starts. */
export const lineStart = (c: Card, n: number) => leadOf(c) + c.lines.slice(0, n).reduce((s, l) => s + lineTicks(l) + GAP, 0);

/** Where a scene is at tick t: which card, how far in, and which line is being spoken. */
export function sceneAt(id: string, t: number): { index: number; card: Card; t: number; ticks: number; line: string } {
  const cards = SCENES[id]!.cards;
  let index = 0;
  while (index < cards.length - 1 && t >= cardTicks(cards[index]!)) t -= cardTicks(cards[index++]!);
  const c = cards[index]!;
  const line = c.lines.findLast((l, n) => t >= lineStart(c, n) && t < lineStart(c, n) + lineTicks(l)) ?? '';
  return { index, card: c, t, ticks: cardTicks(c), line };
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
