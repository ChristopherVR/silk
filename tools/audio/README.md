# Voices and music

Everything in `public/audio` is made by these scripts, so the game itself needs none of them.

## The kit

One folder, kept outside the repository, holding:

| File | What | Licence |
| --- | --- | --- |
| `kokoro.onnx`, `voices.bin` | Kokoro v1.0 text-to-speech, from the `kokoro-onnx` releases | Apache 2.0 |
| `gm.sf2` | FluidR3 GM soundfont | MIT |

Plus Python with `kokoro-onnx`, `tinysoundfont`, `soundfile` and `numpy`, and `ffmpeg` on the path.

## Voices

    python tools/audio/voices.py <kit>

Reads the script straight from `src/sim/story.ts`. Casting is the `CAST` table. Only lines that changed are recorded again; the ledger is `voices.json`. It also writes `src/sim/voice.gen.ts`, because the server times scenes by how long the recordings run. Change a line, run this, commit all of it.

## Music

    cd tools/audio/strudel
    pnpm install --ignore-workspace
    pnpm export ../score.json
    cd ../../..
    python tools/audio/music.py <kit> tools/audio/score.json [song ...]

Songs are chord charts and tunes in Strudel mini-notation (`songs.ts`); `band.ts` turns charts into stride piano, hot-club guitars, walking bass, waltzes and made-up solos. The export refuses sections whose parts differ in length and notes off the keyboard.

[Strudel](https://strudel.cc) is AGPL-3.0-or-later. It is a composing tool here and nothing else: it has its own `package.json`, no game code imports it, and only the finished recordings ship. Its sample packs have mixed licences and are not used.
