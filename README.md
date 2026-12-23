# faf-game

An independent game data project for [scfa-re](https://github.com/Draiget/scfa-re).
The current build lets two players move commanders on Basin in a 3D browser
view. It has four commander definitions, a generated map, native movement,
resource production, initial storage, enemy detection and a simulated arrival beacon.
UEF and Aeon commanders can build power generators. Combat, victory and bots
are still missing. Sessions have a time limit and cannot play a complete match.

## Play locally

Use Python 3.9+, Node with npm, a WebGL 2 browser and a separately built
macOS arm64 Ninja release of scfa-re with live networking. See the
[engine changes](interop/README.md) before building the private peer.

```sh
npm ci
python3 tools/build_peer.py
python3 tools/play.py --pair ii
```

This starts two local processes without the original installation. Each tab
has its own army's engine observations. Press Space to select and center the
commander. Right-click the ground or minimap to move. You can also press M
and left-click. With a UEF or Aeon commander selected, press B and left-click
an open site nearby to build a Dynamo. Drag or use WASD to pan and scroll to zoom. Escape cancels
targeting or clears selection. The HUD shows the simulation's resource totals,
net production per second, health and construction progress. Trees and stones are decorative. The two
commanders use the same original model with different team colors.

Use `--pair ri` or `--pair ir` to run one seat with the reference installation
and the other with this repository. This enables the negotiated opening.
The default limit is 6,000 ticks at 100 ms per tick. The local web server
closes when the processes exit. The launcher audits both recordings after
the last tick. A detected native desync disables input.

For an automated browser run, install Chrome and the Playwright video
encoder. The test captures six PNGs and a WebM under the printed run
directory. It builds a generator with each commander, checks for increased
production, moves both commanders and checks the native verdict. Replace `ii` with `ri` for a mixed test.

```sh
npx playwright-core install ffmpeg
node tests/play_browser.mjs ii
python3 tools/review.py RUN_DIRECTORY
```

## Separate players on a trusted LAN

Each player needs the same revision and local build above. Only the player
using the reference data needs that installation. The host supplies an
explicit private IPv4 address assigned to their computer. The following
example uses an independent host and a reference guest.

```sh
python3 tools/lan.py --host 192.168.1.5 --pair ir
```

Send the printed invitation privately to the guest. On the guest's computer
replace INVITATION with the full value and keep the same pair order.

```sh
python3 tools/lan.py --join INVITATION --pair ir --reference /path/to/game
```

Use `ri` for a reference host, `ii` for two independent installations.
Both players must choose the same options. The launcher starts only one
seat, verifies only its local data and opens a local browser tab. It exchanges
the native ICE addresses, pinned catalog reports and final test receipts over
a direct TCP connection. The engines use their own UDP game channel for
orders and checksums. This requires direct reachability. There is no relay,
lobby or shared directory. Invitations expire after one connection attempt
or three minutes. Signalling is plaintext. Use only with a trusted peer and
network. Do not expose this experiment to the Internet.

Run `python3 tests/lan_match.py` to exercise all four pairings with two
separate launchers on loopback. The mixed tests send input through each
player's local HTTP service. Both sides compare the full command payloads
and source checksum histories using SHA-256 receipts. Every displayed tick
must be present. Each recorder also compares simultaneous checksums from any
extra ticks the simulation ran ahead of the display. This has been tested
on one Mac. A physical two-computer test is still outstanding.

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
remains the default. The same handshake runs in the two-launcher test.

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

## Scouting regression

```sh
python3 tools/scout.py --pair ii
python3 tools/scout.py --pair rr
python3 tools/scout.py --pair ri
python3 tools/scout.py --pair ir
```

The patrol issues a move during deployment. Both commanders hold the order
until their command queues unlock, approach to just outside firing range,
detect each other and return to their own sides. The test verifies both
recordings, both army views, acquisition and loss of contact and the absence of
damage through tick 480. Under the negotiated protocol this works in both
mixed directions. The contact may appear to one army a tick before the other.

**Known combat divergence.** In a separate probe, moving both commanders
closer together triggered native weapon targeting on the reference side.
The first differing gameplay tick in that recording was 231. The independent
commanders currently lack the corresponding weapons. The patrol is a test of
vision and movement only.

## Power generation regression

```sh
python3 tools/rig.py
python3 tools/power.py --pair rr
python3 tools/power.py --pair ii
python3 tools/power.py --pair ri
python3 tools/power.py --pair ir
python3 tools/power.py --pair ir --seed 991 --factions 2 1
python3 tools/power.py --pair ri --seed 383 --factions 1 1 --vertical
```

The rig generator reproduces the four-joint construction arm in
`lua/marshal.scm`. This is a headless skeleton with no render geometry.
The renderer builds its own models. The live driver issues a native
`BuildMobile` order on each seat. The test checks both recordings and both
views through tick 420, including terrain leveling, progress from 1 to
600 health, 75 mass and 750 energy spent net of refunds, and an additional
20 energy per second per army.

These cases cover single nearby sites on the cardinal axes. Arbitrary
angles, movement to distant jobs, interruption, assistance and adjacency
bonuses are unverified. The preview snaps to a grid. The engine decides
whether the site is buildable. Other structures and builder types are
unavailable.
