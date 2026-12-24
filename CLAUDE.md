# Silk

Co-op top-down action RPG in the browser. 1930s rubber-hose cartoon look, soulslike bosses, 1-4 players online and/or on one couch. Vision and roadmap: `docs/design.md`.

## Commands

- `pnpm dev:up`: start the review build at http://localhost:5174 in the background (does nothing if already up). The user reviews there and wants it always running, so check it is up when starting work and still loads after changes. Log: `dev.log`. Stop: `pnpm dev:down`. Ports are `config` in `package.json`. After a big merge, restart it: Vite can hold on to old modules.
- `pnpm check`: typecheck and tests.
- `pnpm shots [group[:ids]] ...`: plays the game in headless Chrome, fails on any page error, writes `shots/*.png`. Groups: menus scenes zones bosses journey moments pads online. Run the ones you touched and look at the pictures. `sh scripts/montage.sh out.png 3 a.png b.png ...` tiles them.
- `pnpm sheet bosses,poses:jack,ground:attic,cards,...`: contact sheets of the drawings alone.
- `NODE_OPTIONS= node scripts/probe.ts kettle,jack 12`: which attacks hurt the bots most.
- `pnpm start`: production build and server on one port (8787, or `PORT`).

Node runs the TypeScript directly, so imports need `.ts` extensions and syntax must be erasable (no enums, no parameter properties).

This is the cartoon game. The space opera *Orihime* started from the same code but is a separate game in its own repo (`ChristopherVR/orihime`): do not mix them.

## Layout

| Path | Role |
| --- | --- |
| `src/sim` | The game. Pure TypeScript, 60 Hz fixed step. No DOM, Node, clock or `Math.random` (use `random(world)`). |
| `src/net` | Message types and validation, and `Room` (one party's game, transport-agnostic). |
| `src/server` | Room registry, WebSockets, static files. |
| `src/client` | Input, prediction, rendering, HUD, menus, sound. |
| `src/client/{audio,score,foley}.ts` | The sound desk; which record suits the moment; and the sounds of what is happening. |
| `src/client/art` | Everything drawn, as code. |
| `tools/audio` | Makes the voices, music, effects and ambience in `public/audio`. Needs a kit that is not in the repository; see its README. |

## Rules that keep co-op working

- The server decides everything. Couch play is the same `Room` running inside the tab; do not add an offline-only path.
- `stepPlayer` may only touch the player it is given, because the client runs the same function to predict. Anything affecting others goes in `world.ts` or `combat.ts`.
- Menu choices are an `Act`, checked again in `applyAct`. Never trust the client's idea of what it can afford.
- Tuning numbers live in `src/sim/data.ts` and `items.ts`; boss moves in `enemies/bosses.ts`. Units are ticks and world units.
- Anything from a socket goes through the cleaners in `src/net/protocol.ts`. Player names reach the DOM through `textContent` only.
- Bump `PROTOCOL` when message shapes or sim behaviour change.
- Loot is never competitive: every player gets the full reward.
- Any attack that needs two players must have an answer for one.

## Adding things

- **Boss**: an entry in `BOSSES` built from the move kit in `enemies/boss.ts`, an arena in `zone.ts`, a rig in `art/bodies.ts`, `<id>_intro/_phase2/_win/_end` lines in `story.ts`, a song with a hot layer (`HOT` in `score.ts`), a `boss_<id>` sound in `tools/audio/effects.py`. Poses are shared, so a new move usually needs no new drawing. Pink attacks are always parryable.
- **Enemy**: `MOBS` in `enemies/mobs.ts`, a drawing in `art/mobs.ts`, places in `zone.ts`, a `mob_<id>` sound in `tools/audio/effects.py`.
- **Zone**: `zone.ts` and a painting in `art/ground.ts`, a song with a hot layer, an ambience in `effects.py`, and a room size in `score.ts`. `test/zones.test.ts` walks it to prove everything can be reached.
- **Words**: `story.ts` only, then re-run `tools/audio/voices.py`. Scenes are timed by the recordings.
- **Scene**: cards in `SCENES`, plates in `art/cards.ts`.
- **Hand-drawn art**: `registerCel(key, …)` in `art/cels.ts` replaces a code-drawn frame with a texture.
- **Balance**: `pnpm vitest run test/balance.test.ts --disable-console-intercept` prints every boss's win rates by skill, party and difficulty.

## Art and sound direction

Thick brown-black ink, flat gouache fills, white gloves, pie-cut eyes, animation held on twos, film grain. Music is acoustic and period, or electro-swing where a fight wants to dance. Characters, names, lettering and music must be original: the era's style is fair game, but Cuphead's (or anyone's) characters, assets and catchphrases are not. Strudel is AGPL: it writes the music in `tools/audio/strudel` and must never be imported by the game.
