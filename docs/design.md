# Silk: design

**Pitch.** One to four sewing-box heroes unpick a house that is being sewn shut. Bosses are learned the Souls way; the thread between players is what makes it a co-op game rather than a game with extra players.

## Pillars

1. **Together or not at all.** Every system asks what it does with two players, and every co-op answer has a fair one for somebody alone.
2. **Fair and fierce.** Every attack is announced by a drawing. Attacks commit you. Death costs something you can win back.
3. **It moves like a cartoon.** Readable silhouettes, bounce, squash and stretch. Style never hides a hitbox.
4. **Kind underneath.** Nobody in the house is wicked. The villain is lonely and does not know how to stop.

## Story

The Seamstress leaves a letter and does not come back. Her Machine, waiting, starts to sew the house shut so that nobody can leave again. Four threads hold its door closed, each kept by something that has gone wrong in the quiet. Beating the Machine frees the house. Beating it after finding the torn-off end of the letter, which the Moth King ate, lets you show it the words "Home by spring", and she comes home.

Everyone who keeps a thread is still doing the last thing she asked of them. The Baron was told to hold it a moment; nobody told Mangle the washing was done; the Chef has kept the tea hot all winter; Jack is waiting for somebody to shout "again". Each says so once, when beaten. The Moth King did not eat the ending, he kept it.

The prologue, three shots for each thread, and both endings are filmed storybook plates: painted sheets of glass at different depths with a camera moving past them, in widescreen, with sounds on cue. The Machine speaks for itself in the prologue, before and after. Auntie Specs says something new at each step.

## The look of play

The camera sits low and turned an eighth, so every room is a diamond with a back wall and a drop in front: a toy theatre seen from the good seats. Walls belong to the place (quilted satin, drawer wood, washing on a fence, pantry shelves), and bosses dress their own arena. Rooms are dim and lit by what is in them: lamps, doors, candles, fire, shots and hits. The lamp you light is the brightest thing in the room. A boss's entrance and each change of phase dims the house, puts a spot on them and brings the bars in; players can still move throughout. Danger is never hidden: walls shorten in front of floor, tall things thin when you step behind them, and ambient light stays above half.

## The house

The Sewing Box has a practice dummy that cannot be beaten, and Kit has a Moves page for whatever you are holding.

| Zone | Boss | Mini-boss | Opens |
| --- | --- | --- | --- |
| The Sewing Box | hub: Specs, Flatiron (smith), Penny (shop) | | |
| Haberdashery Drawer | Baron Pincushion, red thread | Big Lint | from the start |
| Washing Line | Madame Mangle, blue | Snapper | after the Baron |
| Pantry | Chef Kettleblack, gold | Mousetrap Marshal | after the Baron |
| Attic | Jolly Jack, green | Sergeant Crackjaw | blue and gold |
| The Machine | The Great Stitcher | | all four threads |
| The Button Jar | secret: guarded chest | | a cracked wall in the pantry |
| Under the Floorboards | secret boss: the Moth King, silver | | a cracked wall in the attic |

Each zone is a lamp, a way round past the regulars and a mini-boss, a lever that opens a short cut back, and side rooms with chests. A zone is grey until its boss is beaten, then gets its colour back.

Regulars: Lint Bunnies pounce, Clothes Moths flit about and puff dust from a distance, Peg Crabs are guarded in front and slow to turn, Tin Soldiers take aim and back away, Sock Eels travel under the floor and burst up, Hot Kernels blow up on you and on each other, and Loose Cogs ricochet until they run down.

## The Steamer Trunk

The roguelike half of the game. Once the Baron is beaten, the trunk in the Sewing Box comes unstrapped. It is full of souvenirs from the Seamstress's travels, and each one is a place. A **voyage** visits three of the five, laid out afresh every time.

| Place | Boss | Mini-boss | New regular | Weather |
| --- | --- | --- | --- | --- |
| The Snow Globe | Commodore Tusk, a walrus still waiting for the thaw | Mister Slump | Tin Penguins toboggan | gusts of snow |
| The Spice Desert | Duchess Cayenne, a scorpion strung from chillies | Old Humps | Nutmeg Beetles lob over your head | blasts of hot sand |
| The Fish Tank | Professor Octavo, an octopus in a diving helmet | Pinch | Pin Puffers go off in every direction | a tide |
| The Glasshouse | Dame Floribunda, a flytrap who sings | Sir Stag | Spitting Sprouts are rooted, and rude | spore puddles |
| The Paper Moon | Monsieur Lune, three phases | Little Comet | Fallen Stars leap on you | falling stars |

- **A stop** is a door and a lamp, a fight, the mini-boss, another fight and a lamp, then the boss. Up to three side rooms hang off it: a chest, a guarded chest, Penny's stall, or something behind a cracked wall. Beating the boss opens two doors; the party picks where next.
- **Trimmings**: after each mini-boss and boss, everybody chooses one of three of their own. They stack up to three times, change how you fight as well as how hard, and come undone when the voyage ends.
- **Lamps** give one rest each and bring nothing back to life. There is no walking back.
- **Unravelling** ends the voyage. You keep every button, wax, charm and level, and leave no grave. Finishing all three stops pays wax and buttons on top.
- Each stop is tougher than the last, and all of it grows with how far the story has come.
- `test/voyage.test.ts` holds the rules of a run; `test/zones.test.ts` walks dozens of dealt maps to prove that everything can be reached.

## Combat

- Stamina gates attacks, rolls and parries. Any stamina lets you act; emptying it delays recovery.
- A roll has a moment of safety. Pink can be parried for special meter and poise damage.
- **Arts** need no extra buttons. What you were doing decides what Attack and Heavy become, and every weapon family has its own version (`src/sim/arts.ts`):
  - Attack then Heavy, or two or more Attacks then Heavy: two finishers. A short breath does not break a string.
  - Attack or Heavy out of a roll, a sprint or a thread pull: a lunge, or a launcher.
  - Attack after a parry or a *slipstitch* (a roll in the last eight ticks): a reply. Heavy there comes ready wound.
  - Hold a plain Heavy to wind it up, for up to double damage.
- **Up and about**: launched regulars can be juggled, a heavy spikes them into the floor, shoved ones bowl over others and splat on walls. Bosses keep their feet; they lose poise instead.
- **Movement**: keep holding Roll to sprint. Thread and Attack throws the thread: regulars come to you, you go to a boss or a friend.
- **Verve**: landing varied moves without being hit raises a rank from Swing to Showstopper, worth up to 16% damage and faster meter. Repeating yourself earns almost nothing; a knock costs half.
- **Grand specials**: a full meter with Thread held. One per hero.
- Breaking poise staggers a boss for a big opening.
- **Thread**: two players holding it pull a taut line. It holds regulars, wears down a boss's poise, and floors one that charges into it.
- Downed players last until a friend stitches them up or they unravel.

### Rites: when a boss wants the party to answer

| Rite | Together | Alone |
| --- | --- | --- |
| Soak | Stand in one circle and split the blow | Stand firm in it for less |
| Pads | One player on each button at once | Reach either one |
| Tether | Pull apart until the cord snaps | Run from the peg it ties you to |
| Pin | A friend pulls the needle, fast | Fewer presses to wriggle free |

## Character

- **Heroes**: Bobbin (stamina, Long Stitch), Thimble (armour, Thunderclap), Zip (speed, Unzip), Patch (mending, Comfort Square). Anyone can use any weapon.
- **Buttons** are money and experience, spent at lamps on Vigor, Grit or Edge, and in the hub.
- **Weapons**: twelve across five families with their own strings, some with perks. Wax sharpens them five times.
- **Charms**: twenty-one, three worn at once. **Items**: four, one at the ready.
- Loot is never competitive. Everyone gets every reward; small drops are rolled for each player.

## Difficulty

Loose, Snug, Tight and Knotted change health, damage, boss tempo, oil and buttons. The host can change it at any lamp. Bosses gain health, poise and tempo with each extra player, and everything gains with each finished story. `test/balance.test.ts` has bots of two skill levels fight every boss alone and in pairs, and fails if a fight becomes free or hopeless.

## Sound

Every line is voiced, and directed sentence by sentence. Lines are written to be said aloud: contractions, short breaths, one joke or one truth each. Each zone and big boss has its own piece: hot club for the Baron, electro-swing for Mangle, a jump-blues for the mini-bosses. The Silk theme, a leap up and a slow walk home, belongs to the story; it turns up in minor in the Machine's music, and plainly at the end. Boss music speeds up a touch with each phase.

The music follows the fight. Each place and boss is recorded as two layers of the same tune: the band, and the rest of the band. The second fades in when something wakes up, and cools a few seconds after the last of it is gone; a boss brings more of it in with each phase. Losing runs the gramophone down. A menu puts the band in the next room.

Effects are foley, as a studio drummer would have made them, with several takes of each. They warn as well as decorate: every wind-up has a sound that says which way it is coming, and anything pink rings the same bell, so a parry can be heard. Each boss is made of something you can hear, each floor sounds like what it is, and each place has its own air.

## Left for later

1. Play with other people and tune feel: roll distance, hit pause, boss tempo. Bots judge fairness, not fun.
2. Hosting, reconnecting after a dropped connection, and saves on the server. Saves live in the browser, so their owner can edit them.
3. Rebinding controls. Key hints are drawn for an Xbox-style pad.
4. Hand-drawn sheets for heroes and bosses, through `registerCel`.
