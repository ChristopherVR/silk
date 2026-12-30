# Silk: design

**Pitch.** One to four sewing-box heroes unpick a house that is being sewn shut. Bosses are learned the Souls way; the thread between players is what makes it a co-op game rather than a game with extra players.

## Pillars

1. **Together or not at all.** Every system asks what it does with two players, and every co-op answer has a fair one for somebody alone.
2. **Fair and fierce.** Every attack is announced by a drawing. Attacks commit you. Death costs something you can win back.
3. **It moves like a cartoon.** Readable silhouettes, bounce, squash and stretch. Style never hides a hitbox.
4. **Kind underneath.** Nobody in the house is wicked. The villain is lonely and does not know how to stop.

## Story

The Seamstress leaves for town to have her eyes seen to. A moth takes the last line of her letter. Afraid she is gone for good, her Machine sews the workroom door shut with four threads so nobody else can leave. Pulling the last stitch frees the house and leaves her chair empty. If the party first recovers the scrap of paper the Moth King kept, they can show the Machine her promise to be home by spring. It stops sewing when it hears her key in the door.

Each keeper is stuck on a promise. The Machine told the Baron to hold the red thread for a moment. Nobody told Mangle the washing was done. The Chef has kept the tea hot all winter. Jack is waiting for somebody to shout “again”. Each says so once, when beaten.

The opening starts at the sewing needle. Pull back to reveal the Seamstress and her Machine, let her fix the last stitch, then drop a lens in the tea. A moth takes the last line of her note. The Machine mistakes a trip into town for a permanent goodbye. The red spool crosses the cut into the Baron's court, where Penny has just spotted something terribly wrong with his moustache.

The game stages the eleven films on miniature sets. A perspective camera can move past foreground props, follow a hand or bring the speaker into focus. The performers have joints, eye lines, blinking lids and mouths timed to the recordings. The torn paper, door lock, tea and thread are objects in the scene. Reduced motion holds the camera during each move. On WebGL 1, the isometric camera stages the same story and dialogue.

The prologue introduces Baron Pincushion and Penny before the heroes wake beside the Drawer Pull lamp. Auntie Specs speaks as play begins, even after a skip. Her three calls explain the four threads, identify the keeper of the red one and send the party to free Penny and meet her in the Sewing Box. Gold stitches stay fixed in the cloth as the party walks. The map can pin a detour and return to the story.

The first approach to the Baron stops the game for a warning from Penny and a reply from the Baron. His first attack winds up after the scene. The party votes to skip with roll or interact. Leaving an unfinished film gives it another chance on the next visit. A new telling after an ending begins at home among friends.

**Films** on the title screen keeps the prologue, Auntie’s call and the Baron’s introduction available to new and returning players. Auntie’s replay cuts from the Sewing Box to the Baron and back as she points out the gold stitches. The scrapbook keeps the thread films open across tellings. Each ending has its own place in the collection. Replays run outside the game world and leave the save and any pending room invitation alone.

## Everybody she knew

At the start the heroes and Auntie Specs are the only ones free. The Machine sewed up everybody else who helped the Seamstress, and each boss and mini-boss of the house, and each place in the trunk, keeps one of them: a cocoon at the side of the ring. Beat the keeper, cut them loose, and they go home to the Patchwork and do something for the whole party from then on.

| Friend | Kept by | Home | What they do |
| --- | --- | --- | --- |
| Old Flatiron | Baron Pincushion | the Middle Patch | sharpens weapons |
| Penny Purse | Baron Pincushion | the Middle Patch | keeps a stall |
| Mother Lather, a bar of soap | Snapper | Washday Green | one more oil |
| Dolly Peg | Madame Mangle | Washday Green | cheaper rolls |
| Crumb, a mouse | the Marshal | Crumb Corner | more buttons, better drops |
| Mrs. Cosy, a teapot | Chef Kettleblack | Crumb Corner | more health |
| Private Tuppence, a tin soldier | Sergeant Crackjaw | Baize Hill | more poise damage |
| Colette, out of a musical box | Jolly Jack | the Moonlit Patch | verve builds faster |
| Little Wick, a candle | the Moth King | the Moonlit Patch | hits harder when nearly undone |
| Flurry, a mitten | Commodore Tusk | Keepsake Cove | less damage taken |
| Sister Salt | Duchess Cayenne | Keepsake Cove | more stamina |
| Captain Cork | Professor Octavo | Keepsake Cove | oil mends more |
| Bulb | Dame Floribunda | Keepsake Cove | felling things mends you |
| Old Nod, her nightcap | Monsieur Lune | Keepsake Cove | safer rolls |

Friends stay free in every loop after the first. A save from before there were friends to free keeps whoever its beaten bosses were holding.

## The Patchwork

The open country between the levels: the quilt she never finished, hung in the sky, where every patch is an island. Nobody has to be anywhere. The camera stands back, the fences are low so the next island shows from this one, and Kit > Friends has a painted map with everybody on it.

- Each level's door stands on an island of its own: Baize Hill, Washday Green, Crumb Corner, the Moonlit Patch. The bridges come down as bosses fall.
- Everybody's house is there from the start, sewn shut and grey. It opens and lights up when they come home.
- A paper boat goes from Keepsake Cove to Thimble Rock, which has a guarded chest and no other way in.
- The Doorstep has the front door, sewn right round, with something humming on the other side. **This is where the game leaves the house**, when there is an outside to go to: the exit exists, goes to a zone called `outside`, and opens on the flag `outside`, which nothing sets yet.

## The look of play

The low camera turns each room an eighth of a turn. The result is a toy theatre seen from the good seats, with a wall at the back and a drop at the front. Tall things fade when someone walks behind them. The [paintings](paint.md) supply scenery, costume pieces and floor inlays. On WebGL 2, the four heroes, six story bosses, Auntie Specs, Penny and Old Flatiron use the same models in close-ups and on the playing field. An orthographic camera draws each combat pose into a reusable texture. The floor shadows, attack warnings and hit flashes follow the combat clock.

The films use a longer lens to flatten perspective. Foreground props move across the background as the camera tracks the actors. Ink outlines and stepped shading keep their poses clear against painted cloth. Slight shifts of the frame, warm highlights and optional grain give the picture the look of an old print. The actors pose 24 times a second while the game continues at 60 ticks per second.

Window light falls from the upper left. A lit lamp, candle or open door sends shadows away from it. Opposing lights shorten the shadow between them. A separate soft contact shadow under a foot fades on a jump. Both ground light and shadows stop at the edge of the floor, including moving rafts and folding petals. The theatre uses the nearest board below a performer. A boss entrance and each change of phase dim the house and bring in the bars while players keep moving.

## The house

The Sewing Box has a practice dummy that cannot be beaten, and Kit has a Moves page for whatever you are holding.

| Zone | Boss | Mini-boss | Opens |
| --- | --- | --- | --- |
| The Sewing Box | hub: Specs, the trunk, the Machine's door | | |
| The Patchwork | the islands: every other door, and everybody's home | | |
| Haberdashery Drawer | Baron Pincushion, red thread | Big Lint | start here, beat the Baron and free Penny and Old Flatiron |
| Washing Line | Madame Mangle, blue | Snapper | after the Baron |
| Pantry | Chef Kettleblack, gold | Mousetrap Marshal | after the Baron |
| Attic | Jolly Jack, green | Sergeant Crackjaw | blue and gold |
| The Music Box | Dame Pirouette | | after Jack, up in the attic |
| The Windowsill | Commodore Vane | | after Mangle, through the laundry |
| The Machine | The Great Stitcher | | all four threads |
| The Button Jar | secret: guarded chest | | a cracked wall in the pantry |
| Under the Floorboards | secret boss: the Moth King, silver | | a cracked wall in the attic |

| The Penny Theatre | Front and Back, Old Undertow, Sir Rumbold Sheet | | on the Doorstep, once you are out of the Drawer |

The Music Box, the Windowsill and the Penny Theatre are side trips that the story does not need.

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

### Finding a way through the house

- **Size.** A zone is about 10,000 units from end to end. The straight road to its boss is 35 seconds or more of walking with nobody in the way; seeing the whole place takes many times that.
- **Rooms and crossings.** Bunch the props around the edges of a fight. Leave room to roll. Connect the spaces with narrow strips, ribbons, ferries, turntables and timed crossings. Mark places to stop with rugs and lamps.
- **A guiding thread** leads from the first lamp to the keeper, the captive friends and the way out. On the Patchwork, either the blue or the gold thread can come next. The map lets a party choose. Local players share a route. Another screen can pick its own.
- **Embroidered patches** mark complete sets of snags on the map, the doorways and a page of the scrapbook. Friends can finish a set together across visits in the same telling. The eight patches earn the Golden Shears. They stay sewn on when the Machine starts again.
- **Snags.** Each of the eight keeper areas has short optional encounters. Fight off two waves, cut the bows anchoring a live seam or sprint along a string of buttons. Moving belts and turntables have a time to beat from each end. Only the bonus depends on the clock. Each success gives everyone buttons and heals standing players for up to one fifth of their health. A finished snag stays undone through rests, wipes and saves until the next telling.
- **Lamps and shortcuts.** Spend buttons at a lamp and see the result before committing. The last lamp is near the keeper. Levers and some sets of bows open shorter routes. The map can lead back to dropped buttons or to the friends who sharpen weapons and sell supplies.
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

### The Penny Theatre: seen from the front

A toy theatre the Seamstress made for a birthday, on the Doorstep of the Patchwork. Inside, the camera comes round to the front and the game is played from the side: left and right, jump, dash, drop through a ledge. Three acts, each with its own set and boss, and a lamp in the wings before each.

| Act | Boss | Phases | How they fight | Leaves |
| --- | --- | --- | --- | --- |
| The Castle | Front and Back, a pantomime dragon with two people in it | 2 | gallops, hops and trapdoors; then the back half wants to lead | Greasepaint |
| The Sea | Old Undertow, a painted serpent on rollers | 3 | waves across the boards, anchors from above, boats that rise and sink | Tideline |
| The Sky | Sir Rumbold Sheet, a thunder sheet nobody credited | 3 | lightning marked before it falls, hail, wind | Thunder Sheet |

A stage is still an ordinary zone with a `stage`: the floor is a line, `y` is height, and `sim/stage.ts` has gravity, ledges and the edges. The same weapons, parries, rolls and charms work, everything is predicted as on a floor, and four can play. Pink can always be parried in the air.

## Strays

Fourteen bosses nobody has to fight: things that wandered off when the Seamstress left. None of them holds a thread, a friend or a door. Each asleep in a ring of its own until somebody steps in, and each leaves something worth having. They come back in the next telling.

| Stray | Where | How they fight | Leaves |
| --- | --- | --- | --- |
| Granny Quarter-Past | a clock face by the Middle Patch | the hands of the clock sweep the floor | Quarter Chime |
| The Black Ball | a billiard table below Baize Hill | rolls, and comes back off the cushions | Cue Chalk |
| The Odd Sock | south of Washday Green | lunges, and cannot be folded | wax, and an errand |
| Lady Blancmange | past Crumb Corner | wobbles, and so does the floor | Glacé Cherry |
| The Thing Under the Bed | behind the Moonlit Patch | three phases, each darker | Night Light |
| Madame Perhaps | by Keepsake Cove | cards and stars, thrown where you will be | Good Fortune |
| Goose | past Thimble Rock, by boat | it is a goose | Goose Quill (snips) |
| Major Downpour | outside the Doorstep | wind and rain | The Major's Umbrella (hook) |
| Long Measure, Old Soak, The Big Cheese, Dapple | hidden Under the Floorboards, off the Washing Line, in the Pantry and in the Attic | | a charm each |

Nothing gives one away beforehand: the map marks a ring only once its owner is beaten, and the scrapbook has a riddle for the rest. Two are Easter eggs and are not listed until they are beaten: a Perfectly Ordinary Bunny behind a crack in the Button Jar, and the Practice Dummy in the Sewing Box, who will put up with fifty blows in one visit. Other things answer if looked at closely: a telescope, a doormat, a sampler, and the Odd Sock's other half, down the back of the Drawer once he has been beaten.

Each is a class in `sim/enemies/bosses/strays`, and they are drawn in `art/strays.ts` and `art/rings.ts`.

## The Steamer Trunk

The roguelike half of the game. Once the Baron is beaten, the trunk in the Sewing Box comes unstrapped. It is full of souvenirs from the Seamstress's travels, and each one is a place. A **voyage** visits three of the five, laid out afresh every time.

The thread follows the mini-boss, keeper and captive in each new layout. A lamp offers a single refill when the party needs it. The map shows the two onward doors with the same painted landmarks players see on the ground. On the last stop it leads to the prize exit. Players can always turn back at the entrance.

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
- **Weapons**: seventeen across five families with their own strings, some with perks. Wax sharpens them five times.
- **Charms**: forty-seven, three worn at once. **Items**: four, one at the ready.
- Loot is never competitive. Everyone gets every reward; small drops are rolled for each player.

## Hands on the game

- **Every control can be changed**, separately for the keyboard, the second player's half of it and controllers. Taking a key that is in use hands its owner the old one, so nothing is ever left without. A roll and a jump may share a key, because they never happen in the same place.
- **Any controller.** The browser puts most into one order; the rest are taught once and remembered by name. Prompts are drawn as that maker prints them.
- **Locking on** turns the aim one browser sends and nothing else, so the server need not know. When the target falls the eye moves to whoever is next. It never picks out a boss that is still asleep.
- **The map** is only what you have walked, kept in the browser. It cannot give away a false wall or a stray.
- **The title page** says where you are, not how much is left: the lamp you rested at, your level, how long you have been playing.

## Difficulty

Loose, Snug, Tight and Knotted change health, damage, boss tempo, oil and buttons. The host can change it at any lamp. Bosses gain health, poise and tempo with each extra player, and everything gains with each finished story. `test/balance.test.ts` has bots of two skill levels fight every boss alone and in pairs, and fails if a fight becomes free or hopeless.

## Expansions and mods

A pack is a JSON file that `src/sim/packs.ts` checks and then adds to the same tables the game uses (`ZONES`, `BOSSES`, `CHARMS`, `WEAPONS`, `SHOP`, `CURIOS`), so menus, scrapbook, saves and netcode need no special cases.

- **Data only.** Packs name moves the game already has, within limits, and may carry pictures and sounds. No pack can run code. SVG is turned away because it can hold scripts, and a picture's real size is checked before it is drawn.
- **Switched on by a flag**, `pack:<id>`, which travels with the campaign. Guests get what the host has on. `stands()` in `zone.ts` is the one test for whether something is there.
- **The server's packs** come from `mods/` and are served at `/mods.json`. A page says which set it loaded when it joins, and is asked to refresh if it is out of step.
- **A player's own packs** stay in their browser and work on the couch only, because everybody in a room has to know the same rules.
- **Gear is never lost.** Saves keep items they do not recognise until the pack is back.

The Hatbox is the first expansion and the example to copy. It is one place, one boss, one regular and one puzzle, with a turning floor, a ribbon, and its own pictures, song and voices.

## Online

There is one kind of room and it can be in three places: this tab (couch), this tab with the door open (hosting), or the server.

- **The server is a switchboard.** It gives a host a code, puts callers through, and passes the notes two browsers need to find each other. It can also carry the game itself when they cannot, without looking inside.
- **Two channels.** What must arrive goes on one that keeps order. Snapshots and inputs go on one that gives up after a tenth of a second, so that a lost packet never holds up the next. Each input is sent with the three before it, and the room uses each once.
- **Half a second away is normal.** Everything is built and tested for a ping of 500 ms, with a line that wobbles and drops things. Each input says which tick its sender was looking at, and they are judged by that. What could hurt a guest is written down and tried against them when they have seen it (`threats.ts`), and what they swing at is looked up where they saw it. Their browser runs the same rules on the same things first (`foresight.ts`), so their blows, shots, rolls and bruises show at once, and the room comes to the same answer later. Nobody can hang back by more than a second and a half.
- **What that costs the others.** On the host's screen a blow lands on a distant friend a moment after it seemed to, and a circle to stand in waits for the furthest of the party. Nobody dies of a guess: only the room says when somebody has fallen.
- **The host's tab keeps time from a worker**, because browsers slow a page down when it is not in front. The game goes on while the host reads their mail.
- **Nobody is trusted.** Guests are held to the same limits by a host as by the server (`Caller`). A host is a stranger too: `trust.ts` checks every field they send, only flags the game itself could set get into a guest's story, one visit is worth one ending at most, and a save never goes down.
- **Your own packs stay home.** A host's own packs, and the gear from them, are left out of an online game.

A host can still cheat in their own game, and be generous to guests with it. That is accepted: the game is co-operative, and saves live in the browser, where their owners can edit them anyway.

## Sound

The [recording session](../tools/audio/README.md) pairs a newsreel announcer with original synthetic character voices. The Baron can go from a full bellow to a mortified whisper in a single line. The performances set the timing of the cuts and mouth movements. Speech fades the music, room tone and effects back.

Four short pieces follow the opening and the Baron's entrance beat by beat. Listen for the clarinet answering Penny, then the brass as the title comes up. The music continues across camera cuts. Pausing solo play stops those cues, the voices and the picture together. A player joining a shared game hears the same passage as everyone else.

The Baron gets hot club swing, Mangle gets electro-swing and the smaller bosses get jump blues. The Silk theme leaps up and takes a slow walk home. It turns up in minor in the Machine’s music and returns in full at the end. Boss music speeds up a touch with each phase.

The music follows the fight. Each place and boss is recorded as two layers of the same tune: the band, and the rest of the band. The second fades in when something wakes up, and cools a few seconds after the last of it is gone; a boss brings more of it in with each phase. Losing runs the gramophone down. A menu puts the band in the next room.

Effects are foley, as a studio drummer would have made them, with several takes of each. They warn as well as decorate: every wind-up has a sound that says which way it is coming, and anything pink rings the same bell, so a parry can be heard. Each boss is made of something you can hear, each floor sounds like what it is, and each place has its own air.

## On a phone

- The stick appears under the thumb in the lower left. Controls can swap the two sides or adjust button size and opacity. Swings turn to the nearest foe.
- Boss health moves to the top. The camera leaves space for the party, captions and controls and makes room for a leap during windup. Short upright screens place speech under the boss meter. Taller ones keep it above the buttons. Long lines appear in phrases, so the camera can stay steady as the words change.
- **As plain files**: `pnpm artifact` builds the game with no server behind it, for hosts that only serve files. It is couch play only, with MP3 sound, because not every phone plays Opus. It has to run with browser storage blocked and with `eval` forbidden.

## Left for later

1. Play with other people and tune feel: roll distance, hit pause, boss tempo. Bots judge fairness, not fun.
2. A public server, going back to your seat after a dropped connection, handing the game on when the host leaves, and saves on the server. Saves live in the browser, so their owner can edit them.
3. Hand-drawn sheets for heroes and bosses, through `registerCel`.
4. Online play with a player's own packs. The host's pack would have to reach the server and every guest, and be checked at each.
