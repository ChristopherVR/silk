# Silk

Co-op action RPG in the browser, seen from a low, turned camera (2.5D). 1930s rubber-hose cartoon look, soulslike bosses, 1-4 players online and/or on one couch. Vision and roadmap: `docs/design.md`.

## Commands

- `pnpm dev:up`: start the review build at http://localhost:5174 in the background (does nothing if already up). The user reviews there and wants it always running, so check it is up when starting work and still loads after changes. Log: `dev.log`. Stop: `pnpm dev:down`. Ports are `config` in `package.json`. After a big merge, restart it: Vite can hold on to old modules.
- `pnpm check`: typecheck and tests.
- `pnpm shots [group[:ids]] ...`: plays the game in headless Chrome, fails on any page error, writes `shots/*.png`. Groups: menus controls scenes world zones biomes bosses theatre secrets strays voyages journey road moments pads online phone. `biomes` catches each place's trick in the act; `road` runs each trail and times every frame (`SILK_SLOW=4` for a phone). Run the ones you touched and look at the pictures. `sh scripts/montage.sh out.png 3 a.png b.png ...` tiles them.
- `pnpm sheet bosses,poses:jack,ground:attic,map:attic,cards,moves,found,allies,...`: contact sheets of the drawings alone. `map` is a whole zone from above with everything labelled.
- `NODE_OPTIONS= node scripts/probe.ts kettle,jack 12`: which attacks hurt the bots most.
- `pnpm artifact`: the game as plain files with no server (`dist/artifact`, needs ffmpeg), for phones and for hosts that only serve files. Couch play only. Check it with `SILK_URL=<address> pnpm shots phone`.
- `python tools/audio/eleven.py`: records the voices with ElevenLabs instead of Kokoro. Says what it would cost and does nothing without `--record`. The key comes from `ELEVENLABS_API_KEY` only: never ask for it in chat, never write it to a file.
- `pnpm pack:mod mods/x.json`: checks a pack and makes one shareable file of it.
- `pnpm start`: production build and server on one port (8787, or `PORT`).

Node runs the TypeScript directly, so imports need `.ts` extensions and syntax must be erasable (no enums, no parameter properties).

This is the cartoon game. The space opera *Orihime* started from the same code but is a separate game in its own repo (`ChristopherVR/orihime`): do not mix them.

## Layout

| Path | Role |
| --- | --- |
| `src/sim` | The game. Pure TypeScript, 60 Hz fixed step. No DOM, Node, clock or `Math.random` (use `random(world)`). |
| `src/sim/places` | The maps: one class per place, built on `Place` in `place.ts` and drawn up with `chart.ts` (spots, ways, camps, scattered scenery). `zone.ts` has the types and the rules of standing on a floor. |
| `src/sim/places/acts` | The acts of the Penny Theatre, one class each: boards, ledges, a lamp and a boss. |
| `src/sim/stage.ts` | Places seen from the side: gravity, jumping, ledges, wings. A zone is one if it has `stage`. |
| `src/sim/souvenirs` | The places in the trunk: one class each, built on `Souvenir`, weather and all. `voyage.ts` deals their maps. |
| `src/sim/enemies/bosses` | One class per boss, built on `Keeper`, `MiniBoss`, `SecretBoss`, `Stray` or `Egg` in `boss.ts`. `moves.ts` is the kit they are made from and `fight.ts` runs every fight. |
| `src/sim/enemies/mobs` | One class per regular, built on `Mob` in `mob.ts`, or on the regular it takes after. `cast.ts`, a level up, is where everybody can be looked up. |
| `src/sim/terrain.ts` | What makes one place unlike another underfoot: boats and trains, ice and honey, petals, presses, ribbons. All by the tick. |
| `src/sim/packs.ts` | Expansions and mods: checks a JSON file and adds it to the game's tables. |
| `mods` | The packs the server loads. `mods/README.md` documents the format. |
| `src/net` | Message types and validation, and `Room` (one party's game, transport-agnostic). |
| `src/server` | Room registry, WebSockets, static files. |
| `src/client` | Input, prediction, rendering, HUD, menus, sound. |
| `src/client/iso.ts` | The camera: how floor x and y land on the page, and back. |
| `src/client/controls` | Everything a hand can do. `bindings.ts`: the list of actions and what each is on. `pads.ts`: any controller, made to look like one. `glyphs.ts`: pictures of keys and buttons. `page.ts`, `teach.ts`: the Controls page. `input.ts`: reading it all. |
| `src/client/lock.ts` | Locking on. Only turns the aim this browser sends. |
| `src/client/lobby.ts` | Up to four people on one computer, each picking a hero. |
| `src/client/front.ts`, `art/sets` | The theatre: sets at depths, curtains, footlights. One class per set. |
| `src/client/{touch,aim}.ts` | The stick and buttons on a touch screen, and aiming for thumbs. `body.touch` is on while someone plays that way. |
| `src/client/map.ts` | The map of the Patchwork in Kit > Friends and at lamps. |
| `src/client/atlas.ts` | The map of everywhere else, drawn as it is walked, and the minimap. |
| `src/client/light.ts` | Room light: ambient colour, lamps, spots and beams. |
| `src/client/{audio,score,foley}.ts` | The sound desk; which record suits the moment; and the sounds of what is happening. |
| `src/client/fixtures.ts` | What a place is fitted with: boats, belts, springs, ribbons, puzzles, curios, weather. |
| `src/client/art` | Everything drawn, as code. `looks/` has one class per place. The floor is painted in pieces around the camera (`tiles.ts`), so `drawGround` must paint a spot the same whichever piece it is in. `scenery.ts` has the props. |
| `tools/audio` | Makes the voices, music, effects and ambience in `public/audio`. Needs a kit that is not in the repository; see its README. |

## Rules that keep co-op working

- The server decides everything. Couch play is the same `Room` running inside the tab; do not add an offline-only path.
- `stepPlayer` may only touch the player it is given, because the client runs the same function to predict. Anything affecting others goes in `world.ts` or `combat.ts`.
- Menu choices are an `Act`, checked again in `applyAct`. Never trust the client's idea of what it can afford.
- Tuning numbers live in `src/sim/data.ts`, `items.ts` and `arts.ts` (finishers, launchers and other moves); each boss's and regular's in its own file under `enemies`. Units are ticks and world units.
- Anything from a socket goes through the cleaners in `src/net/protocol.ts`. Player names reach the DOM through `textContent` only.
- Save through `store.ts`, never `localStorage`: a hosted page may be refused it. Load files from `import.meta.env.BASE_URL`.
- Bump `PROTOCOL` when message shapes or sim behaviour change.
- Loot is never competitive: every player gets the full reward.
- Moving floors, springs, wind and everything in `terrain.ts` go through `stepPlayer` and depend only on the tick, so they are predicted. `test/terrain.test.ts` checks that both sides agree.
- Browser storage can be missing: go through `src/client/store.ts`. Touch is one more device in `controls/input.ts`; its buttons are in `touch.ts`.
- Any attack or puzzle that needs two players must have an answer for one.
- `ZONES`, `BOSSES`, `CHARMS`, `WEAPONS`, `SHOP` and `LAMPS` (and `MOBS`) grow when packs load. Read them when needed, never copy them at import, and ask `stands()` before showing or allowing something that could come from a pack.
- Packs are data from strangers. Every field goes through `readPack`; new ones need a limit there, a line in `mods/README.md` and a case in `test/packs.test.ts`.

## The camera

The sim is flat and square-on; only the client turns it. On screen north (-y) runs up and right, west (-x) up and left, and the floor is squashed by `SQUASH`. Never draw at `x, y`: use `px(x, y)` and `py(x, y)` from `iso.ts`, sort by `x + y`, and judge left, right, front and back by `px(dx, dy)` and `py(dx, dy)`. Controls are turned the other way in `controls/input.ts`, so everything past `read()` is in floor directions. Things that must stay bright in a dark room go in `air` or `sparks`; things the room lights go in `floor`, `things` or `front`.

On a stage (`isFront()`) the camera is square on: `px` is x, `py` is y, and y is height. `iso.ts` knows, so go through it there too.

## Adding things

Content is built from classes, one to a file, and the base class says what each has to have. Keep it so:

- What is special about one place, boss or regular belongs in its class. If the rules need to know something new, add a field or a method to the base class with a harmless default and override it. Do not test for an id in `world.ts` or `combat.ts`.
- Something that is nearly the same as another extends it and says only what differs.
- To put it in the game, add it to the list in the `index.ts` beside it. Packs are plain data and go into the same tables, so nothing outside may count on a boss being a class.

- **Boss**: a class in `enemies/bosses/keepers` (or `minis`, `secrets`) built from the kit in `moves.ts`, its id in `BossKind`, an arena in its place (or a souvenir's `boss` or `mini`), a rig in `art/bodies.ts`, `<id>_intro/_phase2/_win/_end` lines in `story.ts`, a song with a hot layer (`HOT` in `score.ts`), a `boss_<id>` sound in `tools/audio/effects.py`. Poses are shared, so a new move usually needs no new drawing. Pink attacks are always parryable.
- **Boss on a stage**: a `StageBoss` in `enemies/bosses/players`, from the kit in `stagecraft.ts`; an `Act` in `places/acts` on the bill in `places/theatre.ts`; a `SetPiece` in `art/sets`; a rig in `art/troupe.ts`; then lines, song and sound as above. Everything must be escapable with one jump and a dash.
- **Control**: a line in `ACTIONS` in `controls/bindings.ts`, with a key on each layout. To mention it anywhere, use `keyFor(device, id)`, never the name of a key. The minimap, the map and locking on must not show anything the player has not found.
- **Stray** (a boss nobody has to fight): `StrayKind` in `types.ts`, a `Stray` in `enemies/bosses/strays`, an arena far off the trail in its place (`STRAYS_AT` in `places/quilt.ts` for the Patchwork), a rig in `art/strays.ts`, a floor in `art/arenas.ts`, then lines and sounds as for any boss. Nothing on screen may give one away before it is beaten.
- **Enemy**: a class in `enemies/mobs`, its id in `MobKind`, a drawing in `art/mobs.ts`, camps in a place or a souvenir's `mobs`, a `mob_<id>` sound in `tools/audio/effects.py`.
- **Friend to free**: `ALLIES` in `sim/allies.ts` (who keeps them, what they do), a home in `LODGINGS` in `places/quilt.ts`, them and their `home_<id>` in `art/allies.ts`, `<id>_free`, `<id>1`, `<id>2` in `story.ts` and a voice in `voices.py`. Being free is the flag `ally:<id>`.
- **Zone**: a `Place` in `places`, a `Look` of its own in `art/looks/` (floors, light, air, walls, what is beyond the edge), a song with a hot layer, an ambience in `effects.py`, and a room size in `score.ts`. Big and open, one trail to the boss, every mini-boss hidden far off it, and a trick of its own, with a mix of floors and regulars that no other zone has: `docs/design.md` has the rules and `test/zones.test.ts` enforces them. Look at it with `pnpm sheet map:<id>`.
- **Island**: `ISLES` and the floor in `places/quilt.ts`. The map paints itself.
- **Place in the trunk**: a `Souvenir` in `souvenirs` (boss, mini-boss, regulars, two props, `weather`), everything drawn in `art/souvenirs`, then the same sounds as a zone under the place's id. Its maps are dealt by `chart(id)` from the zone id alone, `<places so far>~<seed>`, so nothing about them may depend on anything else.
- **Trimming**: `TRIMS` in `items.ts`, and an icon in `TRIM_ICON` in `panels.ts`.
- **Secret**: a `puzzles` entry in its place (kinds in `puzzles.ts`), a floor and arena that `needs` its flag, a line in `RIDDLES`. `test/finds.test.ts` solves each one alone.
- **Curio**: `curios` in its place, words in `CURIOS`, a drawing in `art/found.ts`. A nod to another game may borrow the joke, never the name, design or catchphrase.
- **Words**: `story.ts` only, with a direction for each sentence (`how`), then re-run `tools/audio/voices.py`. Scenes are timed by the recordings.
- **Scene**: shots in `SCENES` (camera `from`/`to`, how it opens, weather, sound cues), plates in `art/cards.ts` painted as sheets at different depths, put on screen by `stage.ts`.
- **Hand-drawn art**: `registerCel(key, …)` in `art/cels.ts` replaces a code-drawn frame with a texture.
- **Balance**: `pnpm vitest run test/balance.test.ts --disable-console-intercept` prints every boss's win rates by skill, party and difficulty.

## Art and sound direction

Thick brown-black ink, flat gouache fills, white gloves, pie-cut eyes, animation held on twos, film grain. Music is acoustic and period, or electro-swing where a fight wants to dance. Characters, names, lettering and music must be original: the era's style is fair game, but Cuphead's (or anyone's) characters, assets and catchphrases are not. Strudel is AGPL: it writes the music in `tools/audio/strudel` and must never be imported by the game.
