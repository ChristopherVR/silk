import type { BossKind } from './types.ts';
import { VOICE_TICKS } from './voice.gen.ts';

/**
 * Every word in the game, and how to say it. tools/audio/voices.py reads this file to record
 * the voices, so changing a line means re-running it (only changed lines are recorded again).
 */
export type Speaker =
  | 'narrator' | 'seamstress' | 'specs' | 'iron' | 'penny'
  | 'baron' | 'mangle' | 'kettle' | 'jack' | 'stitcher' | 'mothking' | 'biglint' | 'snapper' | 'marshal' | 'crackjaw'
  | 'tusk' | 'cayenne' | 'octavo' | 'flora' | 'lune' | 'slump' | 'humps' | 'pinch' | 'stag' | 'comet';

export const NAMES: Record<Speaker, string> = {
  narrator: '', seamstress: 'The Seamstress', specs: 'Auntie Specs', iron: 'Old Flatiron', penny: 'Penny Purse',
  baron: 'Baron Pincushion', mangle: 'Madame Mangle', kettle: 'Chef Kettleblack', jack: 'Jolly Jack', stitcher: 'The Great Stitcher',
  mothking: 'The Moth King', biglint: 'Big Lint', snapper: 'Snapper', marshal: 'The Mousetrap Marshal', crackjaw: 'Sergeant Crackjaw',
  tusk: 'Commodore Tusk', cayenne: 'Duchess Cayenne', octavo: 'Professor Octavo', flora: 'Dame Floribunda', lune: 'Monsieur Lune',
  slump: 'Mister Slump', humps: 'Old Humps', pinch: 'Pinch', stag: 'Sir Stag', comet: 'Little Comet',
};

export interface Line {
  who: Speaker;
  text: string;
  /**
   * The direction: one cue per sentence, split by commas, and the last cue takes whatever is left.
   * A cue is moods from voices.py and, as a number, the seconds of silence after it: 'low slow .8, whisper'.
   */
  how: string;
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
  intro10: L('stitcher', 'There. Now nobody else can leave.', 'soft slow .7, whisper slow', 'The Machine'),
  intro11: L('narrator', 'But it never thought to look in the sewing box. And down there, in the dark, one small lamp is still lit.', 'warm .6, soft slow'),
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
  true6: L('seamstress', 'Well, now. And who’s been looking after my house?', 'warm slow .6, bright'),
  // --- Auntie Specs
  specs1: L('specs', 'Oh, you’re up! Good. I’d help you to your feet, only I’m mostly lenses. Now, listen. The door’s held shut by four threads, and Baron Pincushion has the red one, down in the Haberdashery Drawer.', 'bright .2, warm .2, sly .5, low .3, plain'),
  specs2: L('specs', 'If it’s pink, parry it. If it isn’t pink, be somewhere else. That’s all anyone knows about fighting, dear. The rest is showing off.', 'plain .3, sly .4, warm .3, sly'),
  specs3: L('specs', 'Red! Oh, I’d forgotten red. That’s opened up the Washing Line and the Pantry. Start with whichever frightens you least. I find that’s how most things get done.', 'bright .3, soft .5, plain .3, plain .3, warm'),
  specs4: L('specs', 'Two colours. Two! I can very nearly see the wallpaper. Go on, dear. Fetch me the other one, before I start hoping.', 'plain .2, bright .3, warm .3, plain .2, soft'),
  specs5: L('specs', 'Blue and gold together, and there goes the Attic hatch. Mind the toys up there. They were put away for just a minute, and nobody ever went back.', 'bright .3, low .3, sad'),
  specs6: L('specs', 'That’s all four. Can you hear it, behind the door? It isn’t wicked, you know. I sat beside it for thirty years. It just doesn’t know how to stop.', 'low .5, whisper .5, soft .3, warm .4, sad'),
  specs7: L('specs', 'And that letter’s been bothering me. She’d never have signed off without a kiss. Something’s been at the bottom of the page, dear. Something with wings. Have you looked under the attic floor?', 'plain .3, plain .4, low .4, whisper .5, sly'),
  specs8: L('specs', 'You found the end of it! Then don’t fight, dear. Not at the last. Hold it up where the old thing can see. It always did read by my light.', 'bright .4, soft .3, soft .4, warm .4, breaking'),
  specs9: L('specs', 'Oh, are we doing this again? I do like this part. They say it’s only a story, but I could swear the knots are tighter.', 'bright .3, warm .4, low'),
  trunk1: L('specs', 'Well, would you look at that. Her old steamer trunk’s come open! She brought something home from everywhere she ever went. I’m afraid some of it has been brooding.', 'bright .3, bright .3, warm .4, sly'),
  trunk2: L('specs', 'It never packs itself the same way twice. Sew on whatever you find in there, but don’t get attached. Trimmings never survive the journey home. You will, though, dear. Hold on to your thread.', 'sly .4, warm .3, low .5, soft .3, warm'),
  // --- Old Flatiron
  iron1: L('iron', 'Hm. Blunt. That’s blunt as well. What have you been doing, asking them nicely? Bring me wax and buttons. I’ll give you an edge.', 'low .4, plain .3, plain .3, loud .4, plain .2, low'),
  iron2: L('iron', 'Edge is holding. Good. Don’t go hitting pots with it. Hit what’s in the pots.', 'plain .2, low .4, plain .3, sly'),
  iron3: L('iron', 'I pressed her Sunday best for thirty years. Never once scorched it. You tell that Machine... No. Tell it I miss the noise.', 'low .3, low .5, loud .7, plain .4, breaking slow'),
  // --- Penny Purse
  penny1: L('penny', 'Buttons! Oh, darling, you’re positively jingling. Come here. You give me those, and I’ll give you something nearly as nice.', 'bright .2, bright .3, low .3, sly'),
  penny2: L('penny', 'New stock! Don’t ask where it came from. All right, it was the Baron. He wasn’t using it, darling, he was unconscious.', 'bright .3, low .5, sly .2, quick'),
  penny3: L('penny', 'Free advice, and I’ll deny I ever gave it. If a wall looks cracked, give it a good smack. That’s how I got half of this.', 'sly .3, low .3, bright'),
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
  jack_win: L('jack', 'Pop! Oh. You broke.', 'shout .6, soft .3, sad'),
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
  biglint_intro: L('biglint', 'Fluff.', 'low'),
  snapper_intro: L('snapper', 'Ooh, who left lunch on the line? Snip, snap, sit still!', 'sly .3, quick'),
  marshal_intro: L('marshal', 'Good evening. There’s cheese. Do step up. A little closer. Closer...', 'low .5, sly .6, plain .4, low .5, whisper'),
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
  // --- the announcer
  go1: L('narrator', 'Needles up!', 'shout'),
  go2: L('narrator', 'Mind the gap... and mend it!', 'shout'),
  go3: L('narrator', 'Once more, with thread!', 'shout'),
  win1: L('narrator', 'Unstitched!', 'shout'),
  lose1: L('narrator', 'Unravelled.', 'sad'),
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
  /** Thread colour, for `spool` and `freed`. */
  tint?: string;
  /** Who is being let go, for `freed`. */
  boss?: BossKind;
}

/** Two quiet shots of whoever kept the thread, then the thread itself. */
const freed = (boss: BossKind, id: string, tint: string): { music: string; cards: Card[] } => ({
  music: 'story',
  cards: [
    { art: 'freed', boss, tint, lines: [`${id}1`], from: [800, 470, 1], to: [800, 500, 1.12], weather: 'dust', open: 'fade', cues: [['music:letter', 0]] },
    { art: 'freed', boss, tint, lines: [`${id}2`], from: [800, 540, 1.55], to: [800, 520, 1.75], weather: 'dust', open: 'cut', lead: 24, tail: 60 },
    { art: 'spool', tint, lines: [`${id}3`], from: [760, 450, 1.35], to: [800, 450, 1], weather: 'dust', cues: [['spool', 4], ['music:hope', 0]] },
  ],
});
const END: Card = { art: 'curtain', lines: [], tail: 420, from: [800, 450, 1.08], to: [800, 450, 1], cues: [['curtain', 0]] };

export const SCENES: Record<string, { music: string; cards: Card[] }> = {
  intro: {
    music: 'story',
    cards: [
      { art: 'lane', lines: ['intro1'], from: [900, 330, 1], to: [780, 560, 1.75], weather: 'snow', open: 'fade', lead: 170, tail: 50, cues: [['wind', 0]] },
      { art: 'duet', lines: ['intro2'], from: [560, 430, 1.3], to: [860, 470, 1.06], weather: 'dust', open: 'fade', cues: [['stitch', 20], ['treadle', 40]] },
      { art: 'duet', lines: ['intro3'], from: [1010, 420, 1.75], to: [1020, 410, 1.95], weather: 'dust', open: 'cut', lead: 20, tail: 50 },
      { art: 'leaving', lines: ['intro4'], from: [800, 460, 1.06], to: [800, 500, 1.32], weather: 'snow', open: 'fade', tail: 80, cues: [['wind', 0], ['door', -112]] },
      { art: 'letter', lines: ['intro5', 'intro6'], from: [780, 400, 1.6], to: [810, 440, 1.02], weather: 'dust', open: 'fade', cues: [['music:letter', 0], ['page', 20]] },
      { art: 'waiting', lines: ['intro7'], from: [520, 450, 1.25], to: [860, 460, 1.04], open: 'fade', lead: 60, weather: 'dust', cues: [['clock', 10]] },
      { art: 'waiting', lines: ['intro8'], from: [1010, 440, 1.7], to: [1010, 420, 2.15], open: 'cut', lead: 30, tail: 40, cues: [['music:dread', 0], ['spark', 14], ['treadle', 'intro8']] },
      { art: 'shroud', lines: ['intro9'], from: [780, 560, 1.5], to: [820, 440, 1], weather: 'snow', open: 'cut', tail: 60, cues: [['needle', 0], ['stitch', 24], ['stitch', 150], ['stitch', 280], ['thunder', -70]] },
      { art: 'machine', lines: ['intro10'], from: [800, 640, 1.3], to: [800, 420, 1.12], weather: 'embers', open: 'cut', lead: 60, tail: 70, cues: [['thunder', 6], ['heart', 'intro10']] },
      { art: 'lamp', lines: ['intro11', 'intro12'], from: [980, 480, 1.5], to: [760, 560, 1.12], weather: 'dust', open: 'fade', lead: 70, tail: 90, cues: [['music:hope', 40], ['match', 'intro11']] },
      { art: 'title', lines: [], from: [800, 450, 1.12], to: [800, 450, 1], open: 'cut', weather: 'embers', tail: 300, cues: [['stitch', 10], ['stitch', 70], ['spool', 150]] },
    ],
  },
  red: freed('baron', 'red', '#d8432f'),
  blue: freed('mangle', 'blue', '#3f7fc4'),
  gold: freed('kettle', 'gold', '#e8b03a'),
  green: freed('jack', 'green', '#4f9a4a'),
  silver: {
    music: 'story',
    cards: [
      { art: 'king', lines: ['silver1'], from: [800, 420, 1], to: [800, 520, 1.15], weather: 'dust', open: 'fade', cues: [['music:letter', 0]] },
      { art: 'king', lines: ['silver2'], from: [800, 600, 1.7], to: [800, 590, 1.9], weather: 'dust', open: 'cut', lead: 24, tail: 60 },
      { art: 'letter', lines: ['silver3'], from: [800, 520, 1.6], to: [800, 430, 1.05], weather: 'dust', open: 'fade', cues: [['page', 10], ['music:hope', 0]] },
    ],
  },
  door: {
    music: 'story',
    cards: [
      { art: 'door', lines: ['door1'], from: [800, 250, 1.5], to: [800, 500, 1.3], weather: 'embers', open: 'fade', cues: [['music:dread', 0], ['creak', 20]] },
      { art: 'door', lines: ['door2'], from: [800, 560, 1.12], to: [800, 450, 1], weather: 'embers', open: 'cut', tail: 60, cues: [['treadle', 10], ['heart', -60]] },
    ],
  },
  ending: {
    music: 'ending',
    cards: [
      { art: 'needle', lines: ['end1'], from: [800, 600, 1.4], to: [800, 380, 1.02], weather: 'dust', open: 'fade', cues: [['heart', 0], ['snap', 20], ['music:ending', 60]] },
      { art: 'dawn', lines: ['end2'], from: [820, 600, 1.6], to: [820, 440, 1], weather: 'petals', cues: [['door', 10]] },
      { art: 'cloth', lines: ['end3'], from: [660, 450, 1.05], to: [820, 520, 1.3], weather: 'dust', open: 'fade' },
      { art: 'chair', lines: ['end4', 'end5'], from: [560, 520, 1.4], to: [860, 440, 1.02], weather: 'dust', open: 'fade', tail: 80 },
      END,
    ],
  },
  truth: {
    music: 'ending',
    cards: [
      { art: 'silver', lines: ['true1'], from: [800, 640, 1.35], to: [800, 390, 0.98], weather: 'dust', open: 'fade', cues: [['music:letter', 0], ['page', 'true1']] },
      { art: 'quiet', lines: ['true2'], from: [800, 460, 1], to: [820, 470, 1.25], weather: 'dust', open: 'fade' },
      { art: 'quiet', lines: ['true3'], from: [860, 440, 1.8], to: [860, 430, 2.1], weather: 'dust', open: 'cut', lead: 40, tail: 80 },
      { art: 'key', lines: ['true4'], from: [800, 420, 1], to: [1010, 500, 1.6], weather: 'dust', open: 'fade', tail: 70, cues: [['music:ending', 0], ['door', -90]] },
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
  { npc: 'specs', when: () => true, lines: ['specs1', 'specs2'] },
  { npc: 'specs', when: (_h, loop) => loop > 0, lines: ['specs9'] },
  { npc: 'specs', when: (h) => h('boss:baron'), lines: ['specs3'] },
  { npc: 'specs', when: (h) => h('boss:baron') && !h('boss:mangle') && !h('boss:kettle') && !h('trunk:done'), lines: ['specs3', 'trunk1', 'trunk2'] },
  { npc: 'specs', when: (h) => h('boss:mangle') !== h('boss:kettle'), lines: ['specs4'] },
  { npc: 'specs', when: (h) => h('boss:mangle') && h('boss:kettle'), lines: ['specs5'] },
  { npc: 'specs', when: (h) => h('boss:jack'), lines: ['specs6', 'specs7'] },
  { npc: 'specs', when: (h) => h('boss:mothking'), lines: ['specs8'] },
  { npc: 'iron', when: () => true, lines: ['iron1'] },
  { npc: 'iron', when: (h) => h('boss:baron'), lines: ['iron2'] },
  { npc: 'iron', when: (h) => h('boss:jack'), lines: ['iron3'] },
  { npc: 'penny', when: () => true, lines: ['penny1'] },
  { npc: 'penny', when: (h) => h('boss:baron'), lines: ['penny2', 'penny3'] },
];
export const talkFor = (npc: string, flags: string[], loop: number) =>
  TALK.findLast((t) => t.npc === npc && t.when((f) => flags.includes(f), loop))?.lines ?? [];
