# Silk

**[Play Silk in your browser](https://christophervr.github.io/silk/)** · [First steps and controls](docs/playtest.md)

Choose a hero and press **Begin**. The GitHub Pages edition supports solo play and up to four people on one screen. It saves progress in that browser. Choose **Films** to replay the opening. For online rooms, [run the game server](#playing-over-the-internet).

An action RPG for one to four players. Fight your way through a sewing box full of embroidered villains, screwball comedy and intricate boss battles. The cast comes to life in the style of a 1930s theatrical cartoon. Share a couch, play online or do both.

The Seamstress left for town one snowy morning. Before her Machine could read the last line of her note, a moth made off with it. Now the Machine has sewn the workroom door shut. Four little heroes from the back of a drawer set out to find the threads that hold it.

## Run locally

Development requires Node 24+ and pnpm.

```sh
pnpm install
pnpm dev:up      # http://localhost:5174, stays up in the background
pnpm dev:down    # stop it
```

**On one computer**: *Play together*. Up to four people, on any mix of controllers with two sharing the keyboard. Each presses a button to sit down and picks a hero. Anybody can also join halfway through, with A on a controller or Enter on the number pad.
**Online**: *Play online*, *Host online*, then share the room code or the page's link. The game runs in the host's tab and friends connect straight to it, so it lasts as long as that tab does. *Host on the server* keeps the room on the server instead, and it goes on if you leave.

`pnpm start` builds the game and serves it on port 8787. [Playing over the internet](#playing-over-the-internet) has the rest.

## Controls

Everything can be changed under *Controls*, on the title screen or while paused. These are what you start with, and hints on screen always show your own keys or the buttons printed on your controller.

| | Keyboard and mouse | Second keyboard player | Gamepad |
| --- | --- | --- | --- |
| Move / aim | WASD / mouse | Arrows | Sticks |
| Attack / heavy | Click / right click (or J / K) | Num 1 / 2 | X / Y |
| Roll (hold to run) / parry anything pink | Space / Q | Num 0 / 3 | A / RB |
| Drink oil / special | R / F | Num 4 / 6 | B / RT |
| Use item | G | Num 7 | D-pad up |
| Rest, talk, open, help a friend | E | Num 5 | LT or D-pad down |
| Lock on, or let go | Middle click or T | Num 8 | Press the right stick |
| Lock on to the next / the one before | Wheel or X / Z | Num + / Num - | Flick the right stick |
| Map | M | Num / | D-pad left |
| Thread: hold with a friend, or add Attack to throw it | Shift | Num . | LB |
| Kit: weapons, charms, items | Tab | Num 9 | View |
| Pause and settings | Esc | Esc | Menu |
| On a stage: jump / dash | Space / Shift | Num 0 / Num . | A / LB |

On a phone or tablet, tap to start. Drag near the lower left to walk and use the buttons on the right to fight. Tap *Thread* to hold it, then tap Attack, Heavy or Special. Blows turn to the nearest enemy. Open *Controls* to swap sides or change the size and opacity of the buttons. Both portrait and landscape work.

N mutes. The number pad needs Num Lock on. Menus work with the mouse, arrow keys or a controller.

Xbox, PlayStation, Nintendo and most other controllers work as soon as you press a button. One the browser does not recognise is taught once, button by button, under *Controls > Controller*, and remembered.

## Fighting

No extra buttons: order and timing make the moves. *Kit > Moves* lists them for your weapon, and the dummy in the Sewing Box is there to be hit.

- Attack, Heavy and Attack, Attack, Heavy are different finishers.
- Out of a roll, Attack lunges and Heavy launches. Keep holding Roll to sprint.
- Hold Heavy to wind it up.
- On keyboard alone, attack to face a nearby enemy. Movement favours enemies ahead of you. Move or click the mouse to aim directly, or press T to lock on.
- Parry, or roll at the last moment, then Attack to reply.
- Hold Thread and press Attack to throw it, Heavy to whirl it, or Special (full meter) for the big one.
- Mix it up without getting hit and your verve rises, and your damage with it.

## Good to know

- **Films** on the title screen replays the opening, Auntie’s directions and the Baron’s introduction with your selected hero and gear. More scenes appear as you play. In a live game the whole party joins the action.
- Use WebGL 2 with graphics acceleration for the 2.5D cast, moving cameras and dynamic shadows. WebGL 1 uses the isometric renderer for the same story and voice track.
- Follow the gold stitches from the Drawer Pull. Clear two waves of dust bunnies and spend your buttons at the Measuring Tape lamp. The upgrade screen shows the effect of each choice.
- Open the map with M or tap the little map. Pick a patrol, race or set of bows to follow. Choose *Story route* to head back to your next objective. Turn *Guiding thread* off in Settings to explore unaided.
- On the Patchwork, the gold route runs all the way to your door. In a room you’re exploring, three small gold dots show where the route continues beyond the part you’ve seen. The map also offers side trips as their entrances open.
- In the Steamer Trunk, make three stops. Each lamp refills the party once. Choose an onward door on the map or walk straight through it. The entrance takes you out early.
- Everyone gets buttons and standing players recover up to 20% of their maximum health when the party finishes a snag. Hold roll to sprint along the golden buttons for a 50% bonus. Miss the time and you can still finish for the ordinary reward.
- Undo all the snags in one area to sew a patch onto its doorway. Check *Scrapbook → Patches* to see what’s left. Eight patches earn the Golden Shears. You keep them when the story starts over.
- Light every lamp you find. Resting refills you, brings the regulars back, and is where you level up, travel and change the difficulty.
- If everyone falls in the house, each player's buttons stay where they fell until the next defeat. In that room, pick *Lost buttons* on the map to find yours.
- If a friend starts a boss fight ahead of you, press the interact button to join. Hold it beside a fallen friend to stitch them up.
- Cut red bows by striking them, throwing a weapon or stretching a thread between two players. Some open shortcuts. A flashing line between bows is about to hurt.
- No two places work alike. Boats and trucks carry you, ribbons swing you across when you walk into the post, and in the dark a candle lights when you hit it. If something flattens you, it will flatten them too.
- The map fills in as you walk and shows only where you have been. The little one in the corner can be turned off under *Settings*.
- There is a toy theatre on the Doorstep, out on the Patchwork. In there you see things from the front: jump, dash and mind the gaps.
- Cracked walls want hitting. One of them changes the ending. Some walls hardly look cracked at all: watch for a loose thread.
- Go back to the attic and the laundry once their bosses are beaten. Each has a new door.
- Mini-bosses are well hidden, and nothing will tell you that you walked past one. The *Scrapbook* keeps a riddle for each, and everything odd you have looked at.
- Finishing the story starts it again, tighter. You keep your levels, gear and scrapbook.
- Progress is saved in your browser, per hero and per seat. Guests keep what they earned and what they saw.

## Playing over the internet

Everybody opens the same address, so somebody has to run `pnpm start` where the others can reach it, behind a proxy that does HTTPS (browsers only allow parts of this on secure pages). After that the server mostly introduces people to each other:

1. Friends connect **straight to the host** (WebRTC) if their networks allow it.
2. If not, or if that connection breaks mid-game, the game goes **by way of the server**. Nobody has to do anything.

It is made to be played with a ping of half a second: what you do shows at once, and you are hit by what you saw, not by what had already happened.

Connecting straight to each other means the people in your room can see your IP address. *Settings > Hide my address* always goes by the server.

| Variable | For |
| --- | --- |
| `PORT` | The port. 8787 if not set. |
| `SILK_PROXY=1` | Set it behind one proxy of your own, which must set `X-Forwarded-For`. Without it, everybody counts as one visitor and shares one visitor's limits. |
| `SILK_ORIGINS` | Other sites whose pages may connect, separated by commas. The server's own pages always may. |
| `SILK_STUN` | STUN servers, separated by commas, or `off`. Google's and Cloudflare's if not set. |
| `SILK_TURN`, `SILK_TURN_SECRET` | A TURN server of your own (coturn with `use-auth-secret`). Players get passwords that expire. |
| `SILK_RELAY=off` | Do not carry games through the server. People who cannot connect directly then need TURN. |
| `SILK_MODS` | Another folder of packs. |

## Expansions and mods

*Extras* on the title screen switches packs on and off and takes new ones from a file. The Hatbox comes with the game. Packs in `mods/` work online too; ones you add yourself are for couch play. A pack can bring its own pictures, music and voices. `mods/README.md` explains how to make one.

## Test and publish

`pnpm check` runs the type checks and tests. `pnpm playtest` plays through both orders of the house on Snug with each solo hero, two players and a full party. These runs start with empty progress, follow the guiding thread and spend earned buttons. They exercise the simulation without the browser.

`pnpm shots conversations scenes cameras poses models` checks character staging, films, device rotation, graphics recovery, WebGL 1 compatibility and weapon poses in Chrome against the running dev build. The model check also reads the projected textures to catch clipping on gloves, boots and blades. Run `pnpm shots stills` on its own to refresh the eleven Films thumbnails from in-game frames. See [the playtest guide](docs/playtest.md) for a first session with a new player.

`pnpm artifact` builds a couch-only copy in `dist/artifact` (needs FFmpeg). Serve that folder as a static site. It needs no game server. Run this after `pnpm build`, which replaces `dist`.

To publish a release, push to `main`, open [Publish Silk](https://github.com/ChristopherVR/silk/actions/workflows/pages.yml) in GitHub Actions and select **Run workflow** on `main`. This checks the game and deploys the static edition to GitHub Pages. The previous release stays live until deployment succeeds. [revision.txt](https://christophervr.github.io/silk/revision.txt) identifies the published commit.

Run `pnpm smoke --site https://christophervr.github.io/silk/` to check the published game in a fresh Chrome profile.

For web hosts that accept a ZIP, keep `index.html` at the root. On Windows, run this from the project directory after building the artifact.

```powershell
tar.exe -acf dist/Silk-Web.zip CREDITS.md -C dist/artifact index.html art assets audio mods.json notices.txt
```

`pnpm portable` runs that build and packs the game, artwork, sound and house packs into a single `dist/Silk.html`. Copy it somewhere permanent before opening it in Chrome. It works offline for one to four people on the same computer. Saves live in the browser, so keep using the same file location and browser profile. The hosted game and the offline file have separate saves.

After `pnpm build` and `pnpm portable`, run `pnpm smoke` to test all three editions in Chrome. It checks credits, combat entry, route selection, a second player joining and reloading the save. It also decodes the dialogue and four timed film cues in the offline file, checks for silent or clipped recordings and compares their timing with the script. The static copy runs in a subdirectory and the offline file runs with networking disabled. Use `pnpm smoke path/to/Silk.html` to check a copy on its own.

Run `pnpm smoke --films` to watch all eleven offline replays in real time in a fresh Chrome profile. It checks that every caption fits the screen, each recording starts with its line, and playing the entire programme leaves the story save unchanged. Supply a copy of `Silk.html` after `--films` to check that file instead. The [playtest guide](docs/playtest.md) has controls and questions for first-time players.

[`docs/design.md`](docs/design.md) has the design, with spoilers. [`docs/paint.md`](docs/paint.md) records the illustrated assets and their prompts. `CLAUDE.md` explains the code layout. `CREDITS.md` lists the credits.
