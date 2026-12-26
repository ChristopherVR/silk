# Silk

A co-op action RPG in needle and thread: 1930s cartoon looks, soulslike bosses, one to four players on one couch, online, or both.

The Seamstress went out one winter evening, and nobody told her Machine to stop. It is sewing the house shut. Four things from the back of a drawer set out to unpick it.

Needs Node 24+ and pnpm.

```sh
pnpm install
pnpm dev:up      # http://localhost:5174, stays up in the background
pnpm dev:down    # stop it
```

**On one computer**: *Play together*. Up to four people, on any mix of controllers with two sharing the keyboard. Each presses a button to sit down and picks a hero. Anybody can also join halfway through, with A on a controller or Enter on the number pad.
**Online**: *Play online*, *Host online*, then share the room code or the page's link. `pnpm start` builds the game and serves it on port 8787 for others on your network.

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

On a phone or tablet, start with a tap and the controls appear: put your left thumb anywhere on the left to walk, and the buttons are on the right. Tap *Thread* to hold it, then tap Attack, Heavy or Special. Blows turn to the nearest enemy. It plays upright, and better on its side.

N mutes. The number pad needs Num Lock on. Menus work with the mouse, arrow keys or a controller.

Xbox, PlayStation, Nintendo and most other controllers work as soon as you press a button. One the browser does not recognise is taught once, button by button, under *Controls > Controller*, and remembered.

## Fighting

No extra buttons: order and timing make the moves. *Kit > Moves* lists them for your weapon, and the dummy in the Sewing Box is there to be hit.

- Attack, Heavy and Attack, Attack, Heavy are different finishers.
- Out of a roll, Attack lunges and Heavy launches. Keep holding Roll to sprint.
- Hold Heavy to wind it up.
- Parry, or roll at the last moment, then Attack to reply.
- Hold Thread and press Attack to throw it, Heavy to whirl it, or Special (full meter) for the big one.
- Mix it up without getting hit and your verve rises, and your damage with it.

## Good to know

- Light every lamp you find. Resting refills you, brings the regulars back, and is where you level up, travel and change the difficulty.
- If everyone falls, your buttons stay where you fell. You get one chance to fetch them.
- The places are big. The worn trail on the floor leads to the boss; the good things are off it. Pull every lever: they open short ways back.
- No two places work alike. Boats and trucks carry you, ribbons swing you across when you walk into the post, and in the dark a candle lights when you hit it. If something flattens you, it will flatten them too.
- The map fills in as you walk and shows only where you have been. The little one in the corner can be turned off under *Settings*.
- There is a toy theatre on the Doorstep, out on the Patchwork. In there you see things from the front: jump, dash and mind the gaps.
- Cracked walls want hitting. One of them changes the ending. Some walls hardly look cracked at all: watch for a loose thread.
- Go back to the attic and the laundry once their bosses are beaten. Each has a new door.
- Mini-bosses are well hidden, and nothing will tell you that you walked past one. The *Scrapbook* keeps a riddle for each, and everything odd you have looked at.
- Finishing the story starts it again, tighter. You keep your levels, gear and scrapbook.
- Progress is saved in your browser, per hero and per seat. Guests keep what they earned and what they saw.

## Expansions and mods

*Extras* on the title screen switches packs on and off and takes new ones from a file. The Hatbox comes with the game. Packs in `mods/` work online too; ones you add yourself are for couch play. A pack can bring its own pictures, music and voices. `mods/README.md` explains how to make one.

`pnpm artifact` builds a copy that needs no server, in `dist/artifact` (needs FFmpeg). It is couch play only.

`docs/design.md` has the design, with spoilers. `CLAUDE.md` says how the code is organised. `CREDITS.md` lists what other people made.
