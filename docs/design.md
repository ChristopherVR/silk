# Silk: design

**Pitch.** One to four sewing-box heroes unpick a house that is being sewn shut. Bosses are learned the Souls way; the thread between players is what makes it a co-op game rather than a game with extra players.

## Pillars

1. **Together or not at all.** Every system asks what it does with two players, and every co-op answer has a fair one for somebody alone.
2. **Fair and fierce.** Every attack is announced by a drawing. Attacks commit you. Death costs something you can win back.
3. **It moves like a cartoon.** Readable silhouettes, bounce, squash and stretch. Style never hides a hitbox.
4. **Kind underneath.** Nobody in the house is wicked. The villain is lonely and does not know how to stop.

## Story

The Seamstress leaves a letter and does not come back. Her Machine, waiting, starts to sew the house shut so that nobody can leave again. Four threads hold its door closed, each kept by something that has gone wrong in the quiet. Beating the Machine frees the house. Beating it after finding the torn-off end of the letter, which the Moth King ate, lets you show it the words "Home by spring", and she comes home.

The prologue, a card for each thread, and both endings are narrated storybook plates. Auntie Specs says something new at each step.

## The house

| Zone | Boss | Mini-boss | Opens |
| --- | --- | --- | --- |
| The Sewing Box | hub: Specs, Flatiron (smith), Penny (shop) | | |
| Haberdashery Drawer | Baron Pincushion, red thread | Big Lint | from the start |
| Washing Line | Madame Mangle, blue | Snapper | after the Baron |
| Pantry | Chef Kettleblack, gold | Mousetrap Marshal | after the Baron |
| Attic | Jolly Jack, green | Sergeant Crackjaw | blue and gold |
| The Music Box | Dame Pirouette | | after Jack, up in the attic |
| The Windowsill | Commodore Vane | | after Mangle, through the laundry |
| The Machine | The Great Stitcher | | all four threads |
| The Button Jar | secret: guarded chest | | a cracked wall in the pantry |
| Under the Floorboards | secret boss: the Moth King, silver | | a cracked wall in the attic |

The Music Box and the Windowsill are side trips that the story does not need.

### No two places alike

Each zone is a different sort of place, not the same field in another colour. It has its own shape, floors, edges, scenery, light, air and regulars, and **one trick that is found nowhere else**:

| Zone | Laid out as | Its trick | Regulars you know it by |
| --- | --- | --- | --- |
| Haberdashery Drawer | trays with wooden dividers | ribbons to swing along between them | snips |
| Washing Line | islands of linen in a sea of suds | soap and basin boats; slippery foam | ducks |
| Pantry | shelves, one above another, and a hob | rings that light, steam, honey and jam that hold you | ants |
| Attic | a toy town on a rug, floors of books round it | a train that flattens anyone in its way and pulls trucks to ride | cars |
| The Machine | steel decks joined by belts | belts under stamping presses | sparks |
| Under the Floorboards | a cave with no light | candles: each one lit shows the way, and some let down a bridge | spiders |
| The Music Box | two turning rings, one inside the other | petals that come and go across the gap | dancers |
| The Windowsill | snow, a frozen lake, a slide and rooftops | ice, wind and falling icicles | snowmen, robins, flakes |

The tricks are in `terrain.ts` and go by the tick alone, so they are predicted like walking. A fall costs a little health and never a life. Anything that hurts you hurts the regulars more. None of them happens inside an arena.

A zone is grey until its boss is beaten, then gets its colour back.

### Big, open, and keeping things from you

- **Size.** A zone is about 10,000 units from end to end. The straight road to its boss is 35 seconds or more of walking with nobody in the way; seeing the whole place takes many times that.
- **Open ground first.** Most of the floor is fields, sheets and shelves with room to go round a fight. Paths only join them. Landmarks, the same scenery at two or three times the size, are there to steer by.
- **One worn trail** on the floor runs from the first lamp to the boss. Whoever follows it finishes the game. Everything else worth having is off it.
- **Two or three lamps**, the last one near the boss, and levers that open a short way back from each.
- **Nobody meets a mini-boss by accident.** Each is far off the trail, behind a false wall marked by one loose thread or a seam that a puzzle undoes. Nothing on screen says it is there: only a riddle in the scrapbook, and that names the zone once you have been.
- **Run** by keeping hold of roll. It is free on the road and costs stamina in a fight.

`test/zones.test.ts` holds every zone to the first five, and fails if two zones have the same tricks or cast, or more than one floor in common. `test/terrain.test.ts` tries each trick.

### Behind the seams

Four mini-bosses (Big Lint, Snapper, the Marshal and Sergeant Crackjaw) are behind false walls. Seven more are behind a sewn-up doorway with a puzzle that unpicks it. The parts of a puzzle may be scattered across a whole zone, as the bells and the letter blocks are. Every puzzle can be done alone.

| Zone | Puzzle | Behind it | Prize |
| --- | --- | --- | --- |
| Drawer | Ring four bells by the number of holes in them | Miss Measure | Tape Measure |
| Washing Line | Five taps, each turning its neighbours too | The Odd Sock | The Other Sock |
| Pantry | Lure three Hot Kernels into a pan | The Upper Crust | Pie Crust |
| Attic | Turn four letter blocks to spell the title | Roly-Poly | Lead Bottom |
| Music Box | Play back a tune on four teeth, a note longer each time | Maestro Metronome | Maestro's Baton |
| Windowsill | Hit whichever of four pots is looking at you, five times | Cousin Prickle | Potted Cutting |
| The Machine | Three treadles that each stay down four seconds | The Unpicker | Seam Ripper |

Under the Floorboards, nine chalked boards to tread in the right order open a treasure room with nobody in it.

A chest in the hub opens once the five in the main house are beaten (not Maestro Metronome or Cousin Prickle). Puzzles reset with each telling of the story; the scrapbook does not.

**Curios** are twenty-five odd things to look at, each a nod to a game we love. A nod is a joke in our own words about our own drawing of a sewing-box thing. Never a name, a character, a design or a catchphrase. There is also an old knock that works on the title screen.

The **Scrapbook** (title and pause menu) shows keepers, secrets and curios, as silhouettes until found, with a riddle for each secret. Nothing outside the scrapbook says how much is still hidden.

Regulars: Lint Bunnies pounce, Clothes Moths flit about and puff dust from a distance, Peg Crabs are guarded in front and slow to turn, Tin Soldiers take aim and back away, Sock Eels travel under the floor and burst up, Hot Kernels blow up on you and on each other, and Loose Cogs ricochet until they run down, Clockwork Mice scurry on a spring, and Pin Bees hover and sting.

## Combat

- Stamina gates attacks, rolls and parries. Any stamina lets you act; emptying it delays recovery.
- A roll has a moment of safety. Pink can be parried for special meter and poise damage.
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
- **Weapons**: fifteen across five families with their own strings, some with perks. Wax sharpens them five times.
- **Charms**: twenty-eight, three worn at once. **Items**: four, one at the ready.
- Loot is never competitive. Everyone gets every reward; small drops are rolled for each player.

## Difficulty

Loose, Snug, Tight and Knotted change health, damage, boss tempo, oil and buttons. The host can change it at any lamp. Bosses gain health, poise and tempo with each extra player, and everything gains with each finished story. `test/balance.test.ts` has bots of two skill levels fight every boss alone and in pairs, and fails if a fight becomes free or hopeless.

## Expansions and mods

A pack is a JSON file that `src/sim/packs.ts` checks and then adds to the same tables the game uses (`ZONES`, `BOSSES`, `CHARMS`, `WEAPONS`, `SHOP`, `CURIOS`), so menus, scrapbook, saves and netcode need no special cases.

- **Data only.** Packs name moves the game already has, within limits, and may carry pictures and sounds. No pack can run code. SVG is turned away because it can hold scripts, and a picture's real size is checked before it is drawn.
- **Switched on by a flag**, `pack:<id>`, which travels with the campaign. Guests get what the host has on. `stands()` in `zone.ts` is the one test for whether something is there.
- **The server's packs** come from `mods/` and are served at `/mods.json`. A page says which set it loaded when it joins, and is asked to refresh if it is out of step.
- **A player's own packs** stay in their browser and work on the couch only, because the server has to know the rules it is judging by.
- **Gear is never lost.** Saves keep items they do not recognise until the pack is back.

The Hatbox is the first expansion and the example to copy. It is one place, one boss, one regular and one puzzle, with a turning floor, a ribbon, and its own pictures, song and voices.

## Sound

Every line is voiced; packs can bring recordings of their own. Each zone and big boss has its own piece: hot club for the Baron, electro-swing for Mangle, a jump-blues for the mini-bosses. The Silk theme, a leap up and a slow walk home, belongs to the story; it turns up in minor in the Machine's music, and plainly at the end. Boss music speeds up a touch with each phase.

## On a phone

- **Thumbs**: the left one is a stick wherever it lands; the right one has buttons. Swings turn to the nearest foe, because there is no spare thumb to aim with.
- Boss health moves to the top, away from the buttons. Drawings are made smaller, because phones have less memory.
- **As plain files**: `pnpm artifact` builds the game with no server behind it, for hosts that only serve files. It is couch play only, with MP3 sound, because not every phone plays Opus. It has to run with browser storage blocked and with `eval` forbidden.

## Left for later

1. Play with other people and tune feel: roll distance, hit pause, boss tempo. Bots judge fairness, not fun.
2. Hosting, reconnecting after a dropped connection, and saves on the server. Saves live in the browser, so their owner can edit them.
3. Rebinding controls. Key hints are drawn for an Xbox-style pad.
4. Hand-drawn sheets for heroes and bosses, through `registerCel`.
5. Online play with a player's own packs. The host's pack would have to reach the server and every guest, and be checked at each.
