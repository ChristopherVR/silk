# Voices, music and effects

The game uses the finished audio in `public/audio` and sound files in enabled packs. Rebuilding or playing Silk requires none of the studio tools or source recordings below.

## The kit

One folder, kept outside the repository, holding:

| File | What | Licence |
| --- | --- | --- |
| `kokoro.onnx`, `voices.bin` | Optional legacy Kokoro v1.0 text-to-speech, from the `kokoro-onnx` releases | Apache 2.0 |
| `gm.sf2` | FluidR3 GM soundfont, for the effects | MIT |
| `vsco/` | Violin and cello sections, horn, trombone and tuba from VSCO 2 Community Edition by Versilian Studios | CC0 |
| `salamander/` | Salamander Grand Piano V3 by Alexander Holm, four strengths of touch | CC BY 3.0 |
| `tonejs/` | Solo strings, winds, guitars, harp, harmonium and xylophone from tonejs-instruments by Nicholaus Brosowsky | CC BY 3.0 |
| `MuseScore_General_Full.sf2` | MuseScore General soundfont: drums, and whatever the others lack | MIT |

For music and effects, use Python with `scipy`, `tinysoundfont`, `soundfile`, `numpy` and `ffmpeg` on the path. The older voice tools may also need `kokoro-onnx` and `praat-parselmouth`.

`sh tools/audio/kit.sh <kit>` fetches everything but the voices, from npm and Ubuntu's archive (about 900 MB). If `pyaudio` will not build, `pip install --no-deps tinysoundfont`: it is only for live playback.

## Voices

The shipped cast uses synthetic performances from OpenAI Sound. There are 254 lines in the main game and four more for Madame Cloche in The Hatbox. The 1930s comedy session covers 94 lines across seven roles. The Baron, Penny, the Machine, the Seamstress and Auntie Specs use five original voices saved privately in Sound. The newsreel announcer and Old Flatiron use two library voices. Keep the Baron's private asides intimate and leave space for Penny's comeback. In battle, keep threats short enough for the punchline to land before a change of phase.

Play and build from the checked-in recordings. Editing a recording also needs the private source take. Keep the original stereo WAV at 48 kHz and its matching signed `.dat` file together under `tools/audio/takes/silk/` with the same stem. The private `period-cast.json` in that directory pairs each performer with the direction for each reel, for future pickups. That directory stays out of version control and builds. Keep a separate copy of the masters before changing machines.

### Edit an existing session

With Node, Python, NumPy, SciPy, SoundFile and FFmpeg available, run from the project root.

```sh
python tools/audio/session.py
python tools/audio/session.py filmfoundry
python tools/audio/session.py --hatbox
```

The first command checks every reel in `session.json` and exports changed cuts to `public/audio/voice`. The second checks Old Flatiron’s reel against the same script. Each entry stores the first sample, the exclusive end sample and a digest of the speaker, words and direction. The `splice` function edits individual phrases. `COMPANY` sets tape speed by character and `SPEED` adjusts individual pickups.

The whole cast shares a mix with short stage reflections, gentle compression and the limited bandwidth of an optical soundtrack. The announcer gets a narrower frequency range and a little more emphasis in the middle, like an early cinema horn. The export checks the peak after decoding. Increment `RECIPE` when changing the mix to regenerate existing cuts, then run both the main and Hatbox commands.

A successful edit refreshes `voices.json` and `src/sim/voice.gen.ts` with the recorded lengths at 60 ticks per second. The editor measures the final Opus files in 1/15-second windows and writes four levels of mouth opening to `src/client/mouths.gen.ts`. The animation reads those levels from the story clock, so mute, pause and mid-scene joins all work. Keep both generated files, the ledger, the script, the edit list and the Opus files together.

The Hatbox command reads the separate sample list in `tools/audio/hatbox.json` and checks the milliner’s dialogue against `mods/hatbox.json`. It writes four MP3s next to the expansion’s song.

### Choose a new take

Read the line in `src/sim/story.ts` and listen to the existing performance in its scene. Record exchanges in order with clean, distinct pauses between turns. Give the new reel its own name. Spotting a pickup replaces that line’s previous entry in the edit list. Every line must have just one selected take.

Pass a local timing sheet to `python tools/audio/session.py --spot path/to/timings.json`. Each row contains a line ID and approximate start and end times in seconds. A null ID marks a discarded reading. Optional fourth and fifth values set exact boundaries for the search window. Use null to leave either boundary automatic.

```json
{
  "example": [
    ["wake1", 0.2, 7.4],
    [null, 8.5, 13.6],
    ["wake2", 14.8, 22, null, 22.55]
  ]
}
```

Spotting finds the quietest gap near each boundary, then preserves a short lead and tail around the speech. Always listen to both ends, especially a quiet breath, the final consonant and a change of speaker. Check the result over the music and with captions on a phone. Run `pnpm check` and rebuild both editions.

### Older tools

`voices.py` and `eleven.py` remain available for older sessions. The former needs the Kokoro kit and Praat bindings. The latter can spend ElevenLabs credits and needs explicit approval before a paid call. Neither service is needed to press or play this cast. The optional `listen.py` check uses a local Sherpa-ONNX Whisper model to flag possible transcription differences.

## Music

### Film cues

Run `python tools/audio/shorts.py` from the project root with the private stereo Sound masters in `tools/audio/takes/silk/`. It exports four Opus files directly to `public/audio/music`.

| Record | Master | First beat |
| --- | --- | --- |
| `tailor` | `filmtailor` | The needle over the star |
| `pomposo` | `filmpomposo` | The Baron catches the red thread |
| `upandat` | `filmupandat` | The lamp and title reveal |
| `fencing` | `filmfencing` | The party enters the Baron's court |

These tracks play once. `filmScore` in `src/client/score.ts` counts back over consecutive shots with the same music so that a late join, pause or replay lands on the right beat. If dialogue changes, check the musical accents against the new cuts.

### Looping score and stings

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
