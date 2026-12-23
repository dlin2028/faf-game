# faf-game

An independent game data project for [scfa-re](https://github.com/Draiget/scfa-re).
Work in progress. Stock compatibility and complete matches are unverified.

## Native lockstep test

Use Python 3.9+ and a separately built scfa-re **headless** executable with
`--live-match` support. Tested on macOS arm64 with engine commit
`3b137b2cb`. The default path is `../scfa-re/build/macos-clang-arm64-release/headless`.
Override with `--engine PATH`. The reference test needs a local Forged Alliance
installation in `../game` or `--reference PATH`. It uses the stock
`bin/SupComDataPath.lua` directly, with no FAF update layer.

```sh
python3 tools/lockstep.py --pair rr
python3 tools/lockstep.py --pair rr --negative
```

The two letters identify the native ICE offerer and answerer in that order.
The game uses peer-to-peer lockstep. No lobby or authoritative host is involved.
Each run creates a private directory under `.runs/` with two separate
preferences paths, signal exchange, engine logs, traffic counts, commands,
checksums and both replay captures. Keep this directory private. Recordings
can include map text and other installation data.

The smoke test issues three moves from each seat over an actual loopback link.
It requires ticks 0 through 60 inclusive, both complete source checksum streams
in **both** recordings, identical command bytes and issue ticks, and zero
live desync reports. The engine's replay verdict assumes a 50-tick checksum
period and skips that check at period 1. The verifier independently reads
every tick at period 1. A scheduled stop returns engine code 2 and does not
count as a finished game. The negative control changes one launch seed and
requires divergent simulation digests and live desync reports at both peers.

The stock headless run logs a missing user preference binding and an unavailable
texture prefetch type at startup. The stock bot probe also encountered a
Lua plan execution error. Such runtime errors fail the test even if hashes agree.

## Distribution

This repository's work is licensed under [GPLv3](LICENSE).
The engine is a separate prerequisite with [its own license](https://github.com/Draiget/scfa-re/blob/master/LICENSE).
No engine source, engine binaries, retail assets, FAF archives or reference
recordings belong in this repository.
