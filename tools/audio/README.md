# Voices, music and effects

Everything in `public/audio` is made by these scripts, so the game itself needs none of them.

## The kit

One folder, kept outside the repository, holding:

| File | What | Licence |
| --- | --- | --- |
| `kokoro.onnx`, `voices.bin` | Kokoro v1.0 text-to-speech, from the `kokoro-onnx` releases | Apache 2.0 |
| `gm.sf2` | FluidR3 GM soundfont, for the effects | MIT |
| `vsco/` | Violin and cello sections, horn, trombone and tuba from VSCO 2 Community Edition by Versilian Studios | CC0 |
| `salamander/` | Salamander Grand Piano V3 by Alexander Holm, four strengths of touch | CC BY 3.0 |
| `tonejs/` | Solo strings, winds, guitars, harp, harmonium and xylophone from tonejs-instruments by Nicholaus Brosowsky | CC BY 3.0 |
| `MuseScore_General_Full.sf2` | MuseScore General soundfont: drums, and whatever the others lack | MIT |

Plus Python with `kokoro-onnx`, `praat-parselmouth`, `scipy`, `tinysoundfont`, `soundfile` and `numpy`, and `ffmpeg` on the path.

`sh tools/audio/kit.sh <kit>` fetches everything but the voices, from npm and Ubuntu's archive (about 900 MB). If `pyaudio` will not build, `pip install --no-deps tinysoundfont`: it is only for live playback.

## Voices

    python tools/audio/voices.py <kit>

Reads the script straight from `src/sim/story.ts`. Casting is the `CAST` table: a blend of Kokoro voices, reshaped in Praat (GPL, a tool only) so that a big character has a big throat, in a room of their own. Only lines that changed are recorded again; the ledger is `voices.json`. It also writes `src/sim/voice.gen.ts`, because the server times scenes by how long the recordings run. Change a line, run this, commit all of it.

A line is acted one sentence at a time. Its `how` in `story.ts` gives each sentence its moods and the silence after it:

    L('stitcher', 'There. Now nobody else can leave.', 'soft slow .7, whisper slow')

The moods are the `MOODS` table. `--try id ...` records to `<kit>/try` without touching the game. Then check the words survived the acting:

    python tools/audio/listen.py <whisper>

`<whisper>` is `sherpa-onnx-whisper-small.en` from the sherpa-onnx `asr-models` release, with Python's `sherpa-onnx`. It writes down what it hears and lists the shakiest lines last. It cannot tell good acting from bad: use your ears for that.

### With ElevenLabs

    python tools/audio/eleven.py                      what it would record, and roughly what that costs
    python tools/audio/eleven.py --try baron_intro    one line, to tools/audio/takes, and nothing in the game changes
    python tools/audio/eleven.py --record [who ...]   everybody who has changed, or only the characters or lines named

Same script, same moods, same rooms; a better actor. Put your key in the `ELEVENLABS_API_KEY` environment variable. It is never written down, and should not be put in a file here or pasted into a chat. Nothing is spent without `--try` or `--record`. This needs none of the kit above, only Python with `numpy`, `scipy`, `soundfile` and `praat-parselmouth`, and ffmpeg.

- **Eleven actors** play everybody (`COMPANY` and `ACTS`), because a plan only keeps so many voices (Creator thirty, Starter ten). The Seamstress has hers to herself. Each is designed from a description the first time it is needed, and the other two that were offered are left in `takes/` to compare. The ids live in `eleven.json`: put any voice you like better there, under `actors`, or give one character their own under `characters`.
- **Takes are kept** in `takes/` (not in git), so changing a room or a throat costs nothing, and a run that stops halfway goes on from there.
- **Silences are measured, not trusted.** ElevenLabs says when each letter ends, but that slips around a tag or a long last letter, so `lull()` finds the real gap in the sound and only then lengthens it.
- **Changing your mind.** To swap a voice, put the other id in `eleven.json` and record again. To hear a line differently, delete its take (`takes/<line>-*.wav`) and `public/audio/voice/<line>.opus`, and record it. That is paid for again.
- **Without a key**, the ElevenLabs plugin in Claude Code can design voices, save them and say single lines. Name a saved voice `Silk: <actor>` and put its id in `eleven.json`, and `eleven.py` will use it.
- **The two can be mixed.** `voices.py` leaves an ElevenLabs line alone until its words or direction change, and then records it with Kokoro again, so run `eleven.py` first. The credits in the game name whoever is in it.
- **Licence**: recordings follow your plan. The free one wants credit and allows no commercial use.
- `python tools/audio/test_eleven.py` checks all of it against a pretend ElevenLabs.

## Music

    cd tools/audio/strudel
    pnpm install --ignore-workspace
    pnpm export ../score.json
    cd ../../..
    python tools/audio/music.py <kit> tools/audio/score.json [song ...]

Songs are chord charts and tunes in Strudel mini-notation (`songs.ts`); `band.ts` turns charts into stride piano, hot-club guitars, walking bass, waltzes and made-up solos. The export refuses sections whose parts differ in length and notes off the keyboard.

A song may have a hot layer, `heat`: more of the band, over exactly the same bars, recorded to `<song>.heat.opus`. The game starts both files together and fades the second in when enemies wake or a boss changes phase. `hot()` arranges one from the song's charts. Add the id to `HOT` in `src/client/score.ts`.

Every song goes through `finish()` in `songs.ts`, which adds what a bandleader would: an inner line under the tune, a second voice from halfway, strings for the last chorus, and drum fills into each section.

`players.py` is the orchestra: which recording plays each part, how notes join, swell and let go, and how slow bows are started early to land on the beat. `music.py` is the hall and the desk: `SEATS` puts each player on the stage, `HEAVY` holds the bottom end down, and `master()` levels everything to -17 dB (hot layers to -19.5). A full run takes about ten minutes; name songs to do only those.

[Strudel](https://strudel.cc) is AGPL-3.0-or-later. It is a composing tool here and nothing else: it has its own `package.json`, no game code imports it, and only the finished recordings ship. Its sample packs have mixed licences and are not used.

## Effects and ambience

    python tools/audio/effects.py <kit>              everything
    python tools/audio/effects.py <kit> fx           the effects
    python tools/audio/effects.py <kit> air [place]  the ambience of each place

The effects are recipes for noise, wood, tin, springs and whistles, plus a few real instruments. They go into one file, `fx.opus`, with an index in `src/client/fx.gen.ts`; commit both. `src/client/foley.ts` finds most of them by name: `boss_<kind>`, `mob_<kind>`, `tell_<pose>`, and game events by the event's own name.

Ambiences are 32-second loops from `places()`: one for each place, then one for each kind of picture in the storybook (`PLATES` in `src/client/score.ts`). They all come out equally loud unless `HUSH` says otherwise. The noise in them is seeded, so add new ones at the end, or every one after yours changes. Name them on the command line to record only those.
