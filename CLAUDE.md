# Silk

Co-op top-down action RPG in the browser. 1930s rubber-hose cartoon look, soulslike bosses, 1-4 players online and/or on one couch. Vision and roadmap: `docs/design.md`.

## Commands

- `pnpm dev:up`: start the review build at http://localhost:5174 in the background (does nothing if already up). The user reviews there and wants it always running, so check it is up when starting work and still loads after changes. Log: `dev.log`. Stop: `pnpm dev:down`. Ports are `config` in `package.json`. After a big merge, restart it: Vite can hold on to old modules.
- `pnpm check`: typecheck and tests.
- `pnpm shots [group[:ids]] ...`: plays the game in headless Chrome, fails on any page error, writes `shots/*.png`. Groups: menus scenes zones biomes bosses secrets journey road moments pads online phone. `biomes` catches each place's trick in the act; `road` runs each trail and times every frame (`SILK_SLOW=4` for a phone). Run the ones you touched and look at the pictures. `sh scripts/montage.sh out.png 3 a.png b.png ...` tiles them.
- `pnpm sheet bosses,poses:jack,ground:attic,map:attic,cards,found,...`: contact sheets of the drawings alone. `map` is a whole zone from above with everything labelled.
- `NODE_OPTIONS= node scripts/probe.ts kettle,jack 12`: which attacks hurt the bots most.
- `pnpm artifact`: the game as plain files with no server (`dist/artifact`, needs ffmpeg), for phones and for hosts that only serve files. Couch play only. Check it with `SILK_URL=<address> pnpm shots phone`.
- `pnpm pack:mod mods/x.json`: checks a pack and makes one shareable file of it.
- `pnpm start`: production build and server on one port (8787, or `PORT`).

Node runs the TypeScript directly, so imports need `.ts` extensions and syntax must be erasable (no enums, no parameter properties).

This is the cartoon game. The space opera *Orihime* started from the same code but is a separate game in its own repo (`ChristopherVR/orihime`): do not mix them.

## Layout

| Path | Role |
| --- | --- |
| `src/sim` | The game. Pure TypeScript, 60 Hz fixed step. No DOM, Node, clock or `Math.random` (use `random(world)`). |
| `src/sim/places.ts` | The maps, drawn up with `chart.ts` (spots, ways, camps, scattered scenery). `zone.ts` has the types and the rules of standing on a floor. |
| `src/sim/terrain.ts` | What makes one place unlike another underfoot: boats and trains, ice and honey, petals, presses, ribbons. All by the tick. |
| `src/sim/packs.ts` | Expansions and mods: checks a JSON file and adds it to the game's tables. |
| `mods` | The packs the server loads. `mods/README.md` documents the format. |
| `src/net` | Message types and validation, and `Room` (one party's game, transport-agnostic). |
| `src/server` | Room registry, WebSockets, static files. |
| `src/client` | Input, prediction, rendering, HUD, menus, sound. |
| `src/client/art` | Everything drawn, as code. The floor is painted in pieces around the camera (`tiles.ts`), so `drawGround` must paint a spot the same whichever piece it is in. `skins.ts` has the floors and each place's edges, light and air; `scenery.ts` has the props. |
| `tools/audio` | Makes the voices and music in `public/audio`. Needs a kit that is not in the repository; see its README. |

## Rules that keep co-op working

- The server decides everything. Couch play is the same `Room` running inside the tab; do not add an offline-only path.
- `stepPlayer` may only touch the player it is given, because the client runs the same function to predict. Anything affecting others goes in `world.ts` or `combat.ts`.
- Menu choices are an `Act`, checked again in `applyAct`. Never trust the client's idea of what it can afford.
- Tuning numbers live in `src/sim/data.ts` and `items.ts`; boss moves in `enemies/bosses.ts`. Units are ticks and world units.
- Anything from a socket goes through the cleaners in `src/net/protocol.ts`. Player names reach the DOM through `textContent` only.
- Bump `PROTOCOL` when message shapes or sim behaviour change.
- Loot is never competitive: every player gets the full reward.
- Moving floors, springs, wind and everything in `terrain.ts` go through `stepPlayer` and depend only on the tick, so they are predicted. `test/terrain.test.ts` checks that both sides agree.
- Browser storage can be missing: go through `src/client/store.ts`. Touch is one more device in `input.ts`; its buttons are in `touch.ts`.
- Any attack or puzzle that needs two players must have an answer for one.
- `ZONES`, `BOSSES`, `CHARMS`, `WEAPONS`, `SHOP` and `LAMPS` (and `MOBS`) grow when packs load. Read them when needed, never copy them at import, and ask `stands()` before showing or allowing something that could come from a pack.
- Packs are data from strangers. Every field goes through `readPack`; new ones need a limit there, a line in `mods/README.md` and a case in `test/packs.test.ts`.

## Adding things

- **Boss**: an entry in `BOSSES` built from the move kit in `enemies/boss.ts`, an arena in `places.ts`, a rig in `art/bodies.ts`, `<id>_intro/_phase2/_win/_end` lines in `story.ts`, a song. Poses are shared, so a new move usually needs no new drawing. Pink attacks are always parryable.
- **Enemy**: `MOBS` in `enemies/mobs.ts`, a drawing in `art/mobs.ts`, camps in `places.ts`.
- **Zone**: `places.ts` and a painting in `art/ground.ts`. Big and open, one trail to the boss, every mini-boss hidden far off it, and a trick of its own, with a mix of floors and regulars that no other zone has: `docs/design.md` has the rules and `test/zones.test.ts` enforces them. Look at it with `pnpm sheet map:<id>`.
- **Secret**: a `puzzles` entry in `places.ts` (kinds in `puzzles.ts`), a floor and arena that `needs` its flag, a line in `RIDDLES`. `test/finds.test.ts` solves each one alone.
- **Curio**: `curios` in `places.ts`, words in `CURIOS`, a drawing in `art/found.ts`. A nod to another game may borrow the joke, never the name, design or catchphrase.
- **Words**: `story.ts` only, then re-run `tools/audio/voices.py`. Scenes are timed by the recordings.
- **Scene**: cards in `SCENES`, plates in `art/cards.ts`.
- **Hand-drawn art**: `registerCel(key, …)` in `art/cels.ts` replaces a code-drawn frame with a texture.
- **Balance**: `pnpm vitest run test/balance.test.ts --disable-console-intercept` prints every boss's win rates by skill, party and difficulty.

## Art and sound direction

Thick brown-black ink, flat gouache fills, white gloves, pie-cut eyes, animation held on twos, film grain. Music is acoustic and period, or electro-swing where a fight wants to dance. Characters, names, lettering and music must be original: the era's style is fair game, but Cuphead's (or anyone's) characters, assets and catchphrases are not. Strudel is AGPL: it writes the music in `tools/audio/strudel` and must never be imported by the game.
