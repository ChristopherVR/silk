import { VOICE_TICKS } from './voice.gen.ts';

/**
 * Every word in the game. tools/audio/voices.py reads this file to record the voices, so
 * changing a line means re-running it (only changed lines are recorded again).
 */
export type Speaker =
  | 'narrator' | 'specs' | 'iron' | 'penny'
  | 'baron' | 'mangle' | 'kettle' | 'jack' | 'stitcher' | 'mothking' | 'biglint' | 'snapper' | 'marshal' | 'crackjaw'
  | 'measure' | 'oddsock' | 'crust' | 'roly' | 'unpicker' | 'prima' | 'vane' | 'metronome' | 'cactus';

/** Packs add their own speakers. */
export const NAMES: Record<string, string> = {
  narrator: '', specs: 'Auntie Specs', iron: 'Old Flatiron', penny: 'Penny Purse',
  baron: 'Baron Pincushion', mangle: 'Madame Mangle', kettle: 'Chef Kettleblack', jack: 'Jolly Jack', stitcher: 'The Great Stitcher',
  mothking: 'The Moth King', biglint: 'Big Lint', snapper: 'Snapper', marshal: 'The Mousetrap Marshal', crackjaw: 'Sergeant Crackjaw',
  measure: 'Miss Measure', oddsock: 'The Odd Sock', crust: 'The Upper Crust', roly: 'Roly-Poly', unpicker: 'The Unpicker',
  prima: 'Dame Pirouette', vane: 'Commodore Vane', metronome: 'Maestro Metronome', cactus: 'Cousin Prickle',
} satisfies Record<Speaker, string>;

const L = (who: Speaker, text: string) => ({ who, text });
export const LINES: Record<string, { who: string; text: string }> = {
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
  penny4: L('penny', 'And if you find loose stitches where nobody had any business sewing, somebody is hiding from company. Try hitting the wall.'),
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
  measure_intro: L('measure', 'You rang? Stand up straight. Oh dear. Oh dear, no. You will all have to be taken in.'),
  oddsock_intro: L('oddsock', 'Have you seen a sock? It looks like me. No? Then you will have to do.'),
  crust_intro: L('crust', 'One does not walk in, you know. One is served. And you, I think, are the starter.'),
  roly_intro: L('roly', 'Everybody pushes me over. Nobody ever says sorry. Go on, then. Push!'),
  unpicker_intro: L('unpicker', 'She puts them in. I take them out. Hold still. You will hardly notice you are gone.'),
  prima_intro: L('prima', 'You are late. The music has already started, and it does not stop. It never, ever stops. Dance!'),
  prima_phase2: L('prima', 'Faster! Somebody has wound me too tight!'),
  prima_win: L('prima', 'Two left feet. All of you.'),
  prima_end: L('prima', 'Oh. How lovely. The room... has stopped... going round...'),
  vane_intro: L('vane', 'Wind from the north! Trouble from the south! And you, my lad, are standing in the way of both!'),
  vane_phase2: L('vane', 'Batten the curtains! Now we shall have some proper weather!'),
  vane_win: L('vane', 'Blown clean away. I did forecast it.'),
  vane_end: L('vane', 'Calm. Dead calm. I never... saw it... coming...'),
  metronome_intro: L('metronome', 'You are rushing. They always rush. From the top, please, and this time, on the beat.'),
  cactus_intro: L('cactus', 'Come for a cuddle, have you? Everybody wants a cuddle, until they get one.'),
  specs10: L('specs', 'If the lid of the Music Box is up, mind your feet, dears. That floor goes round, and it does not ask first.'),
  penny5: L('penny', 'They have got the window open, darling. Step on the springs and hold on to your buttons.'),
  // --- the announcer
  go1: L('narrator', 'Needles up!'),
  go2: L('narrator', 'Mind the gap, and mend it!'),
  go3: L('narrator', 'Once more, with thread!'),
  win1: L('narrator', 'Unstitched!'),
  lose1: L('narrator', 'Unravelled.'),
};

// ---- words you read rather than hear, so none of them are recorded

/** One for each puzzle: what the scrapbook says about it before you have cracked it. */
export const RIDDLES: Record<string, string> = {
  biglint: 'All that fluff has to come from somewhere. Go as far left as the drawer goes, and then a little further than that.',
  snapper: 'Something large bites at the left end of the second sheet. There is nothing at the left end of the second sheet.',
  marshal: 'To the left of the best cups, on the very top shelf, there is a wall, and behind the wall somebody has been leaving out cheese.',
  crackjaw: 'The soldiers all came from somewhere, and at night they go back to it. Nobody has found the door. It is as far left as the attic goes.',
  bells: 'Four brass bells, hung in four far corners of the drawer, each drilled a different number of times. Ring them in the order you learned to count, and something gives way on the right-hand edge.',
  taps: 'Five taps on one pipe. Turn one and its neighbours turn with it. She cannot sleep unless every last one is off.',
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

/** What someone says depends on how far you are. The last entry that fits wins. */
export const TALK: { npc: string; when: (has: (flag: string) => boolean, loop: number) => boolean; lines: string[] }[] = [
  { npc: 'specs', when: () => true, lines: ['specs1', 'specs2'] },
  { npc: 'specs', when: (_h, loop) => loop > 0, lines: ['specs9'] },
  { npc: 'specs', when: (h) => h('boss:baron'), lines: ['specs3'] },
  { npc: 'specs', when: (h) => h('boss:mangle') !== h('boss:kettle'), lines: ['specs4'] },
  { npc: 'specs', when: (h) => h('boss:mangle') && h('boss:kettle'), lines: ['specs5'] },
  { npc: 'specs', when: (h) => h('boss:jack'), lines: ['specs6', 'specs7', 'specs10'] },
  { npc: 'specs', when: (h) => h('boss:mothking'), lines: ['specs8'] },
  { npc: 'iron', when: () => true, lines: ['iron1'] },
  { npc: 'iron', when: (h) => h('boss:baron'), lines: ['iron2'] },
  { npc: 'iron', when: (h) => h('boss:jack'), lines: ['iron3'] },
  { npc: 'penny', when: () => true, lines: ['penny1'] },
  { npc: 'penny', when: (h) => h('boss:baron'), lines: ['penny2', 'penny3', 'penny4'] },
  { npc: 'penny', when: (h) => h('boss:mangle'), lines: ['penny5', 'penny3', 'penny4'] },
];
export const talkFor = (npc: string, flags: string[], loop: number) =>
  TALK.findLast((t) => t.npc === npc && t.when((f) => flags.includes(f), loop))?.lines ?? [];
