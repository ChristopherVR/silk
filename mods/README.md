# Expansions and mods

A pack is one JSON file. It can add places, bosses, regulars, puzzles, curios, charms and weapons, built from parts the game already has, with its own pictures, music and voices if it likes. A pack holds no code, so a stranger's file cannot do anything the game does not already do. `hatbox.json` is a complete example and the easiest thing to copy.

## Using one

- **For everyone who plays here:** put the file in this folder and restart the server. It works online and on the couch. The server's log says what loaded, and lists every problem with a file that did not.
- **For yourself:** title screen, *Extras*, *Add a mod from a file*. It stays in your browser and works in couch play only.

To share a pack that uses picture and sound files, run `pnpm pack:mod mods/yours.json`. It checks the pack and writes one file with everything inside. The most a player can add from a file is 8 MB.

Either way, a pack is switched on and off under *Extras*. New files in this folder start switched off. What you earn from a pack is kept while it is off.

`SILK_MODS=some/folder` makes the server read another folder.

## The file

```json
{
  "silk": 1,
  "id": "hatbox",
  "name": "The Hatbox",
  "version": "1.0",
  "by": "Silk",
  "kind": "expansion",
  "says": "One or two sentences for the Extras screen."
}
```

`kind` is `expansion` or `mod`, and only decides which heading it goes under. Everything below is optional, but a pack has to add something. Ids are 2 to 14 small letters and digits, start with a letter, and must not be in use already.

Anything wrong is reported by where it is in the file, such as `bosses.milliner.moves.press.damage: should be a number from 1 to 90`.

### pictures and sounds

```json
"pictures": { "cloche": "hatbox/cloche.webp" },
"sounds": { "parade": "hatbox/parade.mp3" }
```

In this folder, name files beside the pack. Anywhere else they have to be inside it, which `pnpm pack:mod` does for you.

- **Pictures**: PNG, WebP or JPEG, up to 24, each up to 300 KB and 1024 pixels a side. Draw them facing the viewer on a clear background, with a thick dark outline to match the rest.
- **Sounds**: MP3, Ogg, WAV or M4A, up to 24, each up to 1 MB. Use MP3: every browser plays it. Songs loop.

`"picture": "cloche"` then works on a boss, a regular, a charm, a weapon, a prop or a curio, in place of its borrowed looks.

### charms

```json
"charms": { "brim": { "name": "Wide Brim", "says": "Parries are easier.", "looks": "hem", "mod": { "parryTo": 3 } } }
```

`looks` borrows the picture of a charm in the game. `mod` can hold:

- multipliers, where 1 changes nothing: `speed`, `regen`, `dodgeCost`, `power`, `poise`, `thread`, `revive`, `greed`, `luck`, `reply`, `juggle`, `wind`, `verve`
- amounts to add: `hp`, `stamina`, `iframes`, `parryTo`, `heal`, `flasks`, `specialCost`, `armor`, `desperate`, `proud`, `leech`, `riposte`, `trail`, `thorns`, `echo`, `feast`, `slip`

`src/sim/items.ts` says what each one does.

### weapons

```json
"weapons": { "hatpin": { "name": "Grandmother's Hatpin", "type": "needle", "power": 1.16, "perk": "spark", "looks": "silver" } }
```

`type` is one of the weapon families and decides how it swings. `looks` is a weapon of the same family. `perk` can be left out.

### shop

```json
"shop": [{ "kind": "charm", "id": "brim", "price": 340, "after": 1 }]
```

Penny sells it once `after` big bosses are beaten. Only things from the same pack can be listed.

### bosses

```json
"bosses": {
  "milliner": {
    "name": "Madame Cloche", "title": "Milliner to Nobody",
    "looks": "mangle", "hue": 205, "song": "jack",
    "hp": 1350, "poise": 105, "radius": 80, "speed": 135, "power": 1.1, "keep": 160, "buttons": 520,
    "phases": [0.5], "enter": ["ribbons"],
    "prize": { "weapon": "hatpin", "wax": 2 },
    "says": { "intro": "...", "phase2": "...", "win": "...", "end": "..." },
    "moves": { "press": { "kit": "sweep", "range": 235, "half": 1.1, "damage": 20 } }
  }
}
```

- `looks` borrows a boss's body and arena floor. `hue` turns its colours, in degrees.
- `keep` is how far away it likes to stand. `mini: true` makes it a mini-boss.
- `picture` replaces the borrowed body. The game adds its arms and legs. Use `"whole": true` for a picture that has its own.
- For a picture with `"expressions": true`, use a sheet like Madame Cloche’s, with three equal columns and two rows. Draw the same body in the same place six times. Across the top show the resting face, clenched teeth and a roar. Across the bottom show sleep, surprise and defeat. Leave room for the arms at the lower sides, or use `whole` to draw your own limbs.
- `song` is one of the game's or one of your `sounds`.
- `phases` are the shares of health where it changes, and `enter` names the move it opens each one with.
- Each line in `says` is either the words, or `{ "text": "...", "voice": "greet" }` with one of your `sounds`. `intro`, `phase2`, `phase3`, `win` and `end` can be given.

Phase 1 needs a move that works up close and one that reaches 600 or further.

| `kit` | What it does | Needs |
| --- | --- | --- |
| `sweep` | swings in an arc | `range`, `half` (half the arc, in radians), `damage` |
| `thrust` | stabs in a line | `range`, `damage` |
| `fan` | aimed spread of shots | `shot`, `count`, `spread`, `speed` |
| `burst` | rings of shots | `shot`, `count`, `waves`, `speed` |
| `spiral` | turning streams of shots | `shot`, `arms`, `ticks`, `speed` |
| `leap` | jumps on somebody | `radius`, `damage` |
| `charge` | runs across the room | `speed`, `damage` |
| `rings` | shockwaves to roll through | `count`, `damage`, `gap` |
| `blasts` | marked circles on the floor | `count`, `radius`, `damage` |
| `seams` | lines across the room | `count`, `width`, `damage` |
| `stitches` | blasts marching in rows | `count`, `radius`, `damage` |
| `hose` | a cone that sweeps round | `range`, `half`, `damage`, `ticks` |
| `whirl` | spins and follows | `speed`, `damage`, `ticks` |
| `gale` | wind, with things in it | `shot`, `force`, `damage`, `ticks` |
| `grab` | catches and pins somebody | `speed`, `damage` |
| `summon` | calls regulars | `mob`, `count` |
| `rite` | something for the party to answer | `rite` (`soak`, `pads`, `tether`), `damage`, `life` |

Any move also takes `windup` and `recover` (60 ticks is a second), `min` and `max` distance, `weight` (how often, 0 for only as a follow-up), `phase` (the first it is used in), `cooldown`, and `chain`: `{ "to": "fitting", "odds": 0.5 }`. `sweep` and `thrust` take `"pink": true`, which makes them parryable. The exact settings and limits are in `KITS` in `src/sim/packs.ts`.

### mobs

```json
"mobs": { "bowler": { "name": "Runaway Bowler", "acts": "cog", "picture": "bowler", "hp": 40, "damage": 13 } }
```

`acts` borrows a regular's habits: `lint`, `moth`, `peg`, `soldier`, `sock`, `popper`, `cog`, `waddle`, `scarab`, `puffer`, `sprout`, `twinkle`. `throws` changes what a `soldier` shoots to any `shot`. Without a `picture`, `looks` and `hue` choose its body. `hp`, `poise`, `speed`, `damage`, `sight`, `windup`, `recover` and `buttons` start out the same as the one it copies. Yours can go in `mobs`, `summon` and `lure`.

### zones

Up is negative y. A player is about 60 across and walks about 285 a second, and arenas are 360 to 780 in radius. The game's own places are some 10,000 from end to end, with open ground 800 to 1500 in radius and paths 250 to 450 wide. Nothing can be more than 12,000 from the middle.

- `name`, and `theme`: the floor, colours and music of a place in the game (`box`, `drawer`, `laundry`, `pantry`, `attic`, `machine`, `jar`, `floor`, `musicbox`, `sill`, `quilt`, `globe`, `spice`, `reef`, `jungle`, `moon`). `song` changes only the music, to one of the game's or your own
- `health` and `damage`: how tough the regulars are, where 1 is the first zone
- `floor`: `{ "rect": [left, top, right, bottom] }`, `{ "disc": [x, y, radius] }` or `{ "lane": [x, y, to x, to y, half its width] }`, up to 90, overlapping where you can walk through. `needs` (on up to 30) keeps one shut until a lever, a cracked wall or a puzzle opens it: `lever:id`, `crack:id`, `puzzle:id`
  - `{ "ring": [x, y, outer radius, inner radius] }` is a band to walk round. `"skin"` makes one floor of something else: `STUFFS` in `src/sim/packs.ts` lists them
- `says`: a line under the name on arrival
- `trails`: worn paths painted on the floor, to show the way to the boss. Each is a list of `[x, y]`
- `lamps`: at least one. You arrive at the first. In a big place, put another near the boss and a lever that opens a short way back
- `arenas`: `{ "boss", "at", "radius" }`. Give the floor a disc of the same size in the same spot. `needs` keeps the boss away until then. Hide a mini-boss: give its floor and arena a `needs`, a long way off the trail
- `mobs`: any regular, the game's or yours, up to 90. `walk`: a spot it goes to and from until it sees somebody
- `props`: `{ "kind", "at", "radius" }`, with `radius` from 30 to 220. The drawing grows with it, so a few big ones make landmarks. `SCENERY` in `src/sim/packs.ts` lists them
- `switches`: `{ "kind", "id", "at" }`, where `kind` is `lever`, `crack` (a wall that breaks when hit) or `wick` (a candle, lit by hitting it, whose flag is `wick:id`). `"faint": true` makes a crack hardly show
- `discs`: floors that turn, `{ "at", "radius", "spin" }`, with `spin` from -0.8 to 0.8. `"inner"` turns only what is further out than that
- `belts`: floors that carry you, `{ "rect", "push": [right, down] }`, each up to 180 either way
- `springs`: `{ "at", "to" }`, which throws whoever steps on it to the other spot
- `gusts`: wind now and then, `{ "right", "down", "every", "lasts" }`: strength up to 160 either way, times in ticks
- `dark`: 0 to 0.95, how little shows away from a light. Lamps, candles and players each carry one
- `rides`: floors that go somewhere, `{ "looks", "radius", "stops": [[x, y], ...], "speed", "wait" }`, where `looks` is `soap`, `basin` or `truck`. They go there and back, or round and round with `"loop": true`. `from` is a head start in ticks. With `hits` it is an `engine`, which cannot be ridden and does that much damage
- `spills`: `ice`, `suds`, `honey`, `jam` or `drift` on the floor, `{ "kind", "disc": [x, y, radius] }`, or any other floor shape
- `blinks`: round floors that come and go, `{ "at", "radius", "every", "on", "from" }`, in ticks. Whoever is on one when it goes falls, loses 9 health and climbs back
- `traps`: `press`, `burner`, `steam` or `icicle`, `{ "kind", "at", "radius", "every", "from" }`. Each gives a second's warning
- `zips`: ribbons to swing along either way, `{ "at", "to" }`. They set you down 130 past the far post, so leave floor there
- `chests`, `exits`, `curios`, `puzzles`: see the example

Puzzles all have `id`, `kind`, `parts`, `gate` (where the way in opens) and a `riddle` for the scrapbook:

| `kind` | To solve it | Also needs |
| --- | --- | --- |
| `order` | hit the bells in the order listed | |
| `flip` | hitting a tap turns it and its neighbours; turn them all off | `start`: 1 is off, 0 is running |
| `turn` | hit blocks until they spell a word | `faces`: letters for each block, the right one first. `start`: which face each one shows |
| `step` | stand on every treadle before the first comes back up | `need`: ticks it stays down |
| `echo` | play back a tune, one note longer each time | `start`: the tune, 3 to 8 part numbers counting from 0 |
| `path` | step on every part in the order listed, and on no other | |
| `whack` | hit the part that is up before it ducks | `need`: how many times |
| `lure` | get regulars to end inside the circle | `mob`, `need`: how many |

### doors

```json
"doors": [{ "in": "box", "at": [300, 400], "to": "hatbox", "label": "The Hatbox", "needs": ["boss:baron"], "locked": "The lid is tied down." }]
```

The way in from a place the game already has. It is only there while the pack is on.

## What a pack cannot do yet

New heroes, new kinds of boss move or puzzle, or pictures that move by themselves. Those need code: see *Adding things* in `CLAUDE.md`. A pack that a player added themselves works in couch play only.
