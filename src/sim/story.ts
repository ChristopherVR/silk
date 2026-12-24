import { VOICE_TICKS } from './voice.gen.ts';

/**
 * Every word in the game. tools/audio/voices.py reads this file to record the voices, so
 * changing a line means re-running it (only changed lines are recorded again).
 */
export type Speaker =
  | 'narrator' | 'specs' | 'iron' | 'penny'
  | 'baron' | 'mangle' | 'kettle' | 'jack' | 'stitcher' | 'mothking' | 'biglint' | 'snapper' | 'marshal' | 'crackjaw'
  | 'tusk' | 'cayenne' | 'octavo' | 'flora' | 'lune' | 'slump' | 'humps' | 'pinch' | 'stag' | 'comet';

export const NAMES: Record<Speaker, string> = {
  narrator: '', specs: 'Auntie Specs', iron: 'Old Flatiron', penny: 'Penny Purse',
  baron: 'Baron Pincushion', mangle: 'Madame Mangle', kettle: 'Chef Kettleblack', jack: 'Jolly Jack', stitcher: 'The Great Stitcher',
  mothking: 'The Moth King', biglint: 'Big Lint', snapper: 'Snapper', marshal: 'The Mousetrap Marshal', crackjaw: 'Sergeant Crackjaw',
  tusk: 'Commodore Tusk', cayenne: 'Duchess Cayenne', octavo: 'Professor Octavo', flora: 'Dame Floribunda', lune: 'Monsieur Lune',
  slump: 'Mister Slump', humps: 'Old Humps', pinch: 'Pinch', stag: 'Sir Stag', comet: 'Little Comet',
};

const L = (who: Speaker, text: string) => ({ who, text });
export const LINES: Record<string, { who: Speaker; text: string }> = {
  // --- prologue
  intro1: L('narrator', 'At the end of a crooked lane stood a crooked little house, and in it lived a Seamstress who could mend anything.'),
  intro2: L('narrator', 'Coats, kites, quarrels. If it had come apart, she could put it back together.'),
  intro3: L('narrator', 'Then one winter evening she put on her hat, left a letter on the table, and did not come home.'),
  intro4: L('narrator', 'Nobody told the Machine to stop. So it did not stop.'),
  intro5: L('narrator', 'It stitched the curtains to the windows. It stitched the windows to the walls. It means to sew the whole house shut, so that nobody can ever leave it again.'),
  intro6: L('narrator', 'But down in the sewing box, one small lamp is still burning. And something in there has just sat up.'),
  // --- threads
  red1: L('narrator', 'The Baron comes undone, and out rolls the Red Thread. Warm as a hearth. The house remembers what a fire sounds like.'),
  blue1: L('narrator', 'The rollers fall still. The Blue Thread slips free, and somewhere a tap stops dripping for the first time in years.'),
  gold1: L('narrator', 'The kettle goes off the boil. Inside, curled like a sleeping cat, lies the Gold Thread.'),
  green1: L('narrator', 'Jack folds back into his box, quite worn out. He lets you keep the Green Thread. He says it was a good show.'),
  silver1: L('narrator', 'The Moth King crumbles to dust and velvet. In his stomach is a scrap of paper, and wound around it, a thread of purest silk.'),
  silver2: L('narrator', 'It is the end of the letter. He ate the ending.'),
  door1: L('narrator', 'Red, blue, gold and green. Four threads, one door. Behind it, the sound that never stops.'),
  // --- endings
  end1: L('narrator', 'One last stitch, pulled. The needle rises, and does not come down.'),
  end2: L('narrator', 'All through the house the seams let go. Doors remember they are doors. The windows blink, and there is morning in them.'),
  end3: L('narrator', 'The Machine is only a machine now. Somebody puts a cloth over it, to keep the dust off.'),
  end4: L('narrator', 'The chair by the window is still empty. But the lane outside is not so very long, and somebody small could walk it.'),
  end5: L('narrator', 'If only one could read the end of that letter.'),
  true1: L('narrator', 'One last stitch, and you do not pull it. You hold up the letter instead, mended with silver silk.'),
  true2: L('stitcher', 'My dear old thing. Gone to have my eyes seen to. Home by spring. Do try to rest.'),
  true3: L('stitcher', 'Spring. She said spring. I only had to wait.'),
  true4: L('narrator', 'The wheel slows. The needle rises. For the first time since winter, the house is quiet enough to hear a key in the door.'),
  true5: L('narrator', 'New spectacles. The same old hat. She looks at the curtains, and the windows, and the great untidy heap of all of you.'),
  true6: L('narrator', 'Well now, says the Seamstress. Who has been taking such good care of my house?'),
  // --- Auntie Specs
  specs1: L('specs', 'Up you get, dears! I would help you, only I am mostly lenses. The Baron has the Red Thread, down in the Haberdashery Drawer.'),
  specs2: L('specs', 'When you see pink, parry it. When you see anything else, be somewhere else.'),
  specs3: L('specs', 'Red! Oh, that takes me back. Now the Washing Line and the Pantry are open. Take them in whichever order frightens you least.'),
  specs4: L('specs', 'Two colours more than we had. The other one is not going to fetch itself, dears.'),
  specs5: L('specs', 'Blue and gold together open the Attic hatch. Mind the toys. They were never put away properly, and they resent it.'),
  specs6: L('specs', 'All four. Listen to that racket behind the door. She is not wicked, you know. She just does not know how to stop.'),
  specs7: L('specs', 'There was more to that letter, I am sure of it. Something has been at the bottom of the page. Something with wings. Have you looked under the attic floor?'),
  specs8: L('specs', 'You found the ending! Hold it up where she can see it, dears. She always did read by my light.'),
  specs9: L('specs', 'Again? Well, I do like this part. She says it is only a story, but the knots do seem tighter this time.'),
  // --- Old Flatiron
  iron1: L('iron', 'Hmph. Dull. Everything you are carrying is dull. Bring me wax and buttons and I will put an edge on it.'),
  iron2: L('iron', 'That edge is holding. Do not go hitting pots with it. Hit what is inside the pots.'),
  iron3: L('iron', 'I pressed her Sunday best for thirty years. Go and give that Machine a piece of my mind.'),
  // --- Penny Purse
  penny1: L('penny', 'Buttons, darling! I adore buttons. Give me some, and I shall give you something nearly as nice.'),
  penny2: L('penny', 'New stock! Do not ask where it came from. The Baron will not be needing it.'),
  penny3: L('penny', 'If a wall looks cracked, darling, give it a good smack. That is how I got half of this.'),
  // --- bosses
  baron_intro: L('baron', 'Who let the loose change in? Stand still, and I shall pin you to the wall!'),
  baron_phase2: L('baron', 'My stuffing! You will pay for that stuffing!'),
  baron_win: L('baron', 'Tidy. Very tidy.'),
  baron_end: L('baron', 'Deflated... by haberdashery...'),
  mangle_intro: L('mangle', 'Look at the state of you! Filthy! Into the wash, the lot of you!'),
  mangle_phase2: L('mangle', 'Right! Now it is a boil wash!'),
  mangle_win: L('mangle', 'Wrung out, and hung out.'),
  mangle_end: L('mangle', 'Oh... I have come over all... limp...'),
  kettle_intro: L('kettle', 'Aha! Fresh ingredients! Chef has been waiting for something to stew!'),
  kettle_phase2: L('kettle', 'You have made Chef boil over!'),
  kettle_win: L('kettle', 'Overdone. Send it back.'),
  kettle_end: L('kettle', 'My compliments... to the... chef...'),
  jack_intro: L('jack', 'Hee hee! Company! Wind me up, wind me up, and see what comes out!'),
  jack_phase2: L('jack', 'Oh, you are fun! Out of the box, then! No more lid!'),
  jack_win: L('jack', 'Pop goes the hero!'),
  jack_end: L('jack', 'Again! Again! Oh... no more spring...'),
  stitcher_intro: L('stitcher', 'Hold still, little ones. This will only take forever.'),
  stitcher_phase2: L('stitcher', 'You are coming apart. Let me mend you. Let me mend everything.'),
  stitcher_phase3: L('stitcher', 'She will come home. She will come home, and nothing will have changed!'),
  stitcher_win: L('stitcher', 'There. Now you can never leave.'),
  stitcher_end: L('stitcher', 'Is it... finished?'),
  mothking_intro: L('mothking', 'Did you come for the ending? I ate it. It was delicious. It tasted of spring.'),
  mothking_phase2: L('mothking', 'All light belongs to me.'),
  mothking_phase3: L('mothking', 'Burn, then! Burn with me!'),
  mothking_win: L('mothking', 'Holes. You were always mostly holes.'),
  mothking_end: L('mothking', 'So bright... so very bright...'),
  biglint_intro: L('biglint', 'Fluff.'),
  snapper_intro: L('snapper', 'Snip, snap! Who left lunch on the line?'),
  marshal_intro: L('marshal', 'Cheese is served. Do step up. A little closer.'),
  crackjaw_intro: L('crackjaw', 'Halt! No toys past this point without a hall pass!'),
  // --- out of the steamer trunk
  trunk1: L('specs', 'That is her steamer trunk, dears. She went everywhere with it, and brought a little of everywhere home. Mind how you open it. The souvenirs have been left alone a long while.'),
  trunk2: L('specs', 'It never packs itself the same way twice. Sew on whatever you find in there, and do not get attached. Trimmings never survive the journey home.'),
  tusk_intro: L('tusk', 'Who goes there? This vessel sailed forty years ago, and I will not have stowaways!'),
  tusk_phase2: L('tusk', 'All hands! Break the ice, and break them with it!'),
  tusk_win: L('tusk', 'Man overboard. Carry on.'),
  tusk_end: L('tusk', 'Is that... a thaw? Permission... to go ashore.'),
  cayenne_intro: L('cayenne', 'Visitors, and so terribly bland. Come closer, darlings. Let me season you.'),
  cayenne_phase2: L('cayenne', 'Now you have made me hot!'),
  cayenne_win: L('cayenne', 'Too mild. They always are.'),
  cayenne_end: L('cayenne', 'Water... no. Never water. Milk...'),
  octavo_intro: L('octavo', 'Late! Sit down, all of you. Today we shall study drowning, with a practical.'),
  octavo_phase2: L('octavo', 'Eight arms, and not one of you has raised a hand! Pay attention!'),
  octavo_win: L('octavo', 'See me after class.'),
  octavo_end: L('octavo', 'Hm. Full marks. How very... irregular.'),
  flora_intro: L('flora', 'My audience! At last! Nobody leaves before the final note. Nobody ever has.'),
  flora_phase2: L('flora', 'You coughed. In my aria. You coughed!'),
  flora_win: L('flora', 'Delicious. I mean, thank you, thank you!'),
  flora_end: L('flora', 'No flowers, please... Oh, very well. One flower.'),
  lune_intro: L('lune', 'Ah, company. She cut me out one night, with her good scissors, and told me I would never have to set.'),
  lune_phase2: L('lune', 'Then let us have it dark, and do this properly.'),
  lune_phase3: L('lune', 'Look up! Look up, all of you! I am still here!'),
  lune_win: L('lune', 'Goodnight. Goodnight. Goodnight.'),
  lune_end: L('lune', 'So this is what the morning is for.'),
  slump_intro: L('slump', 'Spring? Never heard of it. Get out.'),
  humps_intro: L('humps', 'I have carried tea across nine deserts. I can certainly carry you out.'),
  pinch_intro: L('pinch', 'Occupied! This cup is occupied!'),
  stag_intro: L('stag', 'Halt, and have at thee! Mind the compost.'),
  comet_intro: L('comet', 'Tag! You are it! You are it for ever and ever!'),
  // --- the announcer
  go1: L('narrator', 'Needles up!'),
  go2: L('narrator', 'Mind the gap, and mend it!'),
  go3: L('narrator', 'Once more, with thread!'),
  win1: L('narrator', 'Unstitched!'),
  lose1: L('narrator', 'Unravelled.'),
};

/** Ticks a line stays up: the recording if there is one, otherwise reading speed. */
export const lineTicks = (id: string) => VOICE_TICKS[id] ?? Math.round(70 + (LINES[id]?.text.length ?? 0) * 3.6);

export type CardArt =
  | 'house' | 'mending' | 'letter' | 'machine' | 'shroud' | 'lamp' | 'spool' | 'king' | 'door' | 'needle' | 'dawn' | 'cloth' | 'chair' | 'silver' | 'key' | 'home' | 'quiet' | 'curtain';
export interface Card {
  art: CardArt;
  lines: string[];
  /** Thread colour, for `spool`. */
  tint?: string;
}
const card = (art: CardArt, lines: string[], tint?: string): Card => ({ art, lines, ...(tint ? { tint } : {}) });

export const SCENES: Record<string, { music: string; cards: Card[] }> = {
  intro: { music: 'story', cards: [card('house', ['intro1']), card('mending', ['intro2']), card('letter', ['intro3']), card('machine', ['intro4']), card('shroud', ['intro5']), card('lamp', ['intro6'])] },
  red: { music: 'story', cards: [card('spool', ['red1'], '#d8432f')] },
  blue: { music: 'story', cards: [card('spool', ['blue1'], '#3f7fc4')] },
  gold: { music: 'story', cards: [card('spool', ['gold1'], '#e8b03a')] },
  green: { music: 'story', cards: [card('spool', ['green1'], '#4f9a4a')] },
  silver: { music: 'story', cards: [card('king', ['silver1']), card('letter', ['silver2'])] },
  door: { music: 'story', cards: [card('door', ['door1'])] },
  ending: { music: 'ending', cards: [card('needle', ['end1']), card('dawn', ['end2']), card('cloth', ['end3']), card('chair', ['end4', 'end5']), card('curtain', [])] },
  truth: { music: 'ending', cards: [card('silver', ['true1']), card('quiet', ['true2', 'true3']), card('key', ['true4']), card('home', ['true5', 'true6']), card('curtain', [])] },
};
const GAP = 22;
const HOLD = 36;
export const cardTicks = (c: Card) => HOLD * 2 + (c.lines.length ? c.lines.reduce((s, l) => s + lineTicks(l) + GAP, 0) : 420);
export const sceneTicks = (id: string) => SCENES[id]!.cards.reduce((s, c) => s + cardTicks(c), 0);

/** Where a scene is at tick t: which card, how far in, and which line is being spoken. */
export function sceneAt(id: string, t: number): { index: number; card: Card; t: number; ticks: number; line: string } {
  const cards = SCENES[id]!.cards;
  let index = 0;
  while (index < cards.length - 1 && t >= cardTicks(cards[index]!)) t -= cardTicks(cards[index++]!);
  const c = cards[index]!;
  let at = HOLD;
  let line = '';
  for (const l of c.lines) {
    if (t >= at && t < at + lineTicks(l)) line = l;
    at += lineTicks(l) + GAP;
  }
  return { index, card: c, t, ticks: cardTicks(c), line };
}

/**
 * Tunes borrowed until a place or boss has a recording of its own. Add `music/<id>.opus` and
 * delete its row here.
 */
const BORROWED: Record<string, string> = {
  globe: 'attic', spice: 'pantry', reef: 'laundry', jungle: 'jar', moon: 'floor', tusk: 'mangle', cayenne: 'kettle', octavo: 'jack', flora: 'baron', lune: 'mothking',
};
export const trackFor = (id: string) => BORROWED[id] ?? id;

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
