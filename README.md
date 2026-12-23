# faf-game

An independent game data project for [scfa-re](https://github.com/Draiget/scfa-re).
The current build runs a **headless opening**. It has four commander definitions,
a generated two-seat map, native movement, resource production, initial storage
and a simulated arrival beacon. The engine provides movement, pathfinding,
the economy, projectiles and networking. The graphical client, general
construction, combat, victory and bots are still missing.

## Native lockstep test

Use Python 3.9+ and a separately built scfa-re **headless** executable with
`--live-match` support. Tested on macOS arm64 with engine commit
`3b137b2cb`. The default path is `../scfa-re/build/macos-clang-arm64-release/headless`.
Override with `--engine PATH`. Only the reference tests need a local Forged Alliance
installation in `../game` or `--reference PATH`. Basin uses a temporary mount file to expose the same map to stock game data.
The reference peer loads the original game archives and its own Lua scripts.
The independent peer mounts only this repository's `lua/` and `maps/`.
Neither loads a FAF update. For a stock map, `--pair rr --map scmp_001` uses
the original `bin/SupComDataPath.lua` directly.

```sh
python3 -m unittest discover -s tests
python3 tools/terrain.py
python3 tools/lockstep.py --pair ii
python3 tools/lockstep.py --pair ii --negative
python3 tools/lockstep.py --pair rr
python3 tools/lockstep.py --pair rr --negative
```

Use `i` for independent and `r` for reference.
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

## Mixed compatibility

```sh
python3 tools/lockstep.py --pair ri --last 410
python3 tools/lockstep.py --pair ir --last 410
```

**These commands currently fail on the stock engine.** Beat zero checksums
the rules, including the full blueprint and mesh catalog. The two catalogs
differ. Both peers report that discrepancy. The JSON report separates the
first differing tick from the first difference after initialization. The
test still fails for any difference. With factions 1 and 2 on Basin, the
opening movement and economy have matched after tick zero through the
beacon's expiry. Faction 3 has an additional entity on the reference side
from the first gameplay tick. No support for arbitrary orders or longer
matches is implied. The timing of scheduled moves depends on the host
clock. Preserve a pair of recordings to reproduce an exact input stream.

## Distribution

This repository's work is licensed under [GPLv3](LICENSE).
The engine is a separate prerequisite with [its own license](https://github.com/Draiget/scfa-re/blob/master/LICENSE).
No engine source, engine binaries, retail assets, FAF archives or reference
recordings belong in this repository.

## Negotiated opening on a local build

The [Basin experiment](interop/README.md) adds an opt-in catalog exchange
to a separate local build. Both sides validate the original fingerprints
and bind the two catalogs together at tick zero. The unmodified protocol
remains the default. The additional handshake currently works on loopback.

```sh
python3 tools/build_peer.py
python3 tools/lockstep.py --pair ri --negotiate --last 500
python3 tools/lockstep.py --pair ir --negotiate --last 500
python3 tools/matrix.py
```

Pass the printed run directory to `python3 tools/review.py RUN_DIRECTORY`
to replay both recordings with each army in focus. This checks the recorded
inputs against the live digests and compares both armies' observed positions,
health, economy, contacts and orders at each tick.
