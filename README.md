# Silk

A co-op action RPG in needle and thread: 1930s cartoon looks, soulslike bosses, one to four players on one couch, online, or both.

The Seamstress went out one winter evening, and nobody told her Machine to stop. It is sewing the house shut. Four things from the bottom of the sewing box set out to unpick it.

Needs Node 24+ and pnpm.

```sh
pnpm install
pnpm dev:up      # http://localhost:5174, stays up in the background
pnpm dev:down    # stop it
```

**On one couch**: press *Begin*, then A on a gamepad or Enter on the number pad to add a player. Up to four.
**Online**: *Play online*, *Host online*, then share the room code or the page's link. `pnpm start` builds the game and serves it on port 8787 for others on your network.

## Controls

| | Keyboard and mouse | Second keyboard player | Gamepad |
| --- | --- | --- | --- |
| Move / aim | WASD / mouse | Arrows | Sticks |
| Attack / heavy | Click / right click (or J / K) | Num 1 / 2 | X / Y |
| Roll (hold to run) / parry anything pink | Space / Q | Num 0 / 3 | A / RB |
| Drink oil / special | R / F | Num 4 / 6 | B / RT |
| Use item | G | Num 7 | D-pad up |
| Rest, talk, open, help a friend | E | Num 5 | LT |
| Thread (two players) | Shift | Num . | LB |
| Kit: weapons, charms, items | Tab | Num 9 | View |
| Pause and settings | Esc | Esc | Menu |

M mutes. The number pad needs Num Lock on. Menus work with the mouse, arrow keys or a gamepad.

**On a phone**, the left thumb steers and the right one has buttons. Swings go for whatever is nearest. Sideways shows more.

## Good to know

- Light every lamp you find. Resting refills you, brings the regulars back, and is where you level up, travel and change the difficulty.
- If everyone falls, your buttons stay where you fell. You get one chance to fetch them.
- The places are big. The worn trail on the floor leads to the boss; the good things are off it. Pull every lever: they open short ways back.
- No two places work alike. Boats and trucks carry you, ribbons swing you across when you walk into the post, and in the dark a candle lights when you hit it. If something flattens you, it will flatten them too.
- Cracked walls want hitting. One of them changes the ending. Some walls hardly look cracked at all: watch for a loose thread.
- Go back to the attic and the laundry once their bosses are beaten. Each has a new door.
- Mini-bosses are well hidden, and nothing will tell you that you walked past one. The *Scrapbook* keeps a riddle for each, and everything odd you have looked at.
- Finishing the story starts it again, tighter. You keep your levels, gear and scrapbook.
- Progress is saved in your browser, per hero and per seat. Guests keep what they earned and what they saw.

## Expansions and mods

*Extras* on the title screen switches packs on and off and takes new ones from a file. The Hatbox comes with the game. Packs in `mods/` work online too; ones you add yourself are for couch play. A pack can bring its own pictures, music and voices. `mods/README.md` explains how to make one.

`pnpm artifact` builds a copy that needs no server, in `dist/artifact` (needs FFmpeg). It is couch play only.

`docs/design.md` has the design, with spoilers. `CLAUDE.md` says how the code is organised. `CREDITS.md` lists what other people made.
