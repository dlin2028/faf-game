# Basin catalog exchange

This is a two-peer interoperability experiment for a personal
build of scfa-re at `3b137b2cb3253e84542a7d537c760cb0808627fb`. Both peers
run the same executable. The reference seat loads its own retail archives.
Both reference profiles load the shared map and a headless Lua hook
that omits unsupported texture prefetch requests. The explicit `d` profile
also mounts four independent commander rig files in `rigs/`
ahead of the retail archives. The engine checks the same full reference
rules digest for either reference profile. The negotiated role byte binds
the chosen geometry mode into the opening commitment. The independent
player uses the standard UEF and Aeon sockets in `rigs/standard` by default.
In a match with a `d` peer, `bin/Duel.lua` instead selects the same four
shared files as that peer. Both startup scripts and all six files are
pinned. Playback uses the same selection as live play.

### March map rule

With `--march` both peers load the March or March Front scenario. Its
Lua startup sets `Display.AnimationWalk` for UEF and Aeon commanders to
independent clips under `maps/march`. The setting lives only in that
simulation. The reference player keeps the installed models and their
native aiming controllers. All map files, including the two clips, are
covered by the map fingerprint and profile check. The launcher and
replay tool verify the same profile. This rule needs no engine changes.
A match using the installed walk cycle on one side still differs from
March in the motion of the weapon and its targets.

## Why a local engine change is needed

In a normal game the first beat fingerprints the complete catalog. It is
independent of which units are currently in use. A restricted roster on the
reference side also changes what the original Lua can instantiate. For example,
an early local test with just the small set of replacement definitions broke
the original commander's bone initialization. The mixed test keeps the full
original catalog on that seat.

## Changes to the engine

`tools/build_peer.py` uses compile and link commands from a completed Ninja
build. It builds temporary copies of two translation units and links a separate
`.runs/basin-peer`. It leaves the source checkout, existing objects and
headless executable untouched. The executable is for local use only.

The first change calls the negotiation code at the end of simulation
construction in `Sim.cpp` after hashing the native catalog. The second
adds optional input to `LiveLockstep.cpp`. When the launcher supplies a local
`BASIN_INPUT_FD` socket, the live driver flushes buffered output on new beats
and accepts orders for units owned by its command source. Each
accepted order goes through the existing scheduler and native network
order path. A move supplies a unit ID and ground coordinates. The optional
fourth word selects a product or a tactical action. Its high bit sets
the existing `IssueCommand` clear flag. The browser sends that flag for
replacement orders, including `Stop`. The adapter sends `Patrol` and
`AggressiveMove` with a ground target. The older three-word move still
appends. No additional replay opcodes or gameplay checksum changes are
needed. For production the driver looks up the local blueprint.
For structures it computes the footprint cell and issues a native
`BuildMobile` command. To train a unit it sends `BuildFactory` with no
ground target. The browser service chooses the matching faction's
generator, pump or land factory for a UEF or Aeon builder and the matching
engineer, scout or tank for a land factory. Indices 11 and 12 select the
scouts, and 13 and 14 select the light tanks in the private driver. Quarry sets `BASIN_QUARRY` for interactive
seats. The local driver then accepts coordinates up to 255 on the
256-unit map and two more blueprint indices for pump orders. The launcher
checks the deposit centers and the engine adapter checks half-cell alignment.
On the other maps the coordinate limit remains 127 and pump orders are
disabled. The renderer reads the engine's per-army
output. Spectators and the AI seat opposite a single human use
`BASIN_INPUT_FD=-1`. The negative descriptor leaves input disabled.
It enables the driver's existing output flush and final-packet delay
even for two peers using the same catalog. At a natural game end with
live observations or catalog negotiation,
the private driver keeps its game link alive for another 750 ms so that a
slower peer can receive its final packet before teardown. This delay adds
no gameplay beats. The web server listens only on loopback. Keep the seat URLs private.

The negotiation is opt-in. Without the supplied socket the engine uses its
original protocol. With it, the opening beat changes as follows.

1. The launcher verifies SHA-256 fingerprints of the map and data directories
   against [basin.json](basin.json). Each entry in a directory fingerprint
   contributes its relative POSIX path, a zero byte and the binary SHA-256 of
   its contents. Directory groups and files are sorted. Finder metadata is
   ignored. The baseline covers all reference `gamedata` files and the
   independent `bin` and `lua` directories. The `i` and `d` launchers also
   verify the entire `rigs` directory against a separate SHA-256 pin.
   Both reference profiles check the `interop/headless` hook directory.
2. Each engine computes its normal native rules digest in full. The new
   code checks it against the compiled pin for that seat. There is no attempt
   to make the two native catalog digests equal.
3. Through a separate connected socket each peer sends its
   role, SHA-256 of the profile file and actual native rules digest. Both
   verify the remote report before play. A wrong role, profile or rules digest
   aborts the launch. The paired test connects the engines directly on loopback.
   The LAN launcher forwards each unchanged report through its signalling
   connection. This assumes trusted players and processes. It provides no
   authentication for Internet play.
4. The engine hashes the protocol prefix `faf-game/basin-1/`, both 97-byte
   reports in seat order and a trailing zero as the opening commitment.
   The script independently recalculates it and checks the logs and both
   recordings. All gameplay ticks retain the engine's original checksum,
   exchange, comparison and desync reporting paths.

A profile approves specific data builds for comparison. It cannot establish
that their behavior is equivalent. The unmodified engine still reports a
mismatch at tick 0 in a mixed pair. A negotiated capture needs the same
profile and negotiation at playback. The tests preserve that distinction.

## Reproduction

Build the engine yourself using its own instructions, with Ninja, a release
configuration and `SCFA_HEADLESS_LIVE=ON`. The test builder uses the existing
macOS arm64 CMake build directory by default. Use `--build` to point at
another build directory. Other toolchains are untested.

```sh
python3 tools/build_peer.py
python3 -m unittest discover -s tests -v
python3 tools/matrix.py
```

The unit suite includes a temporary copy of the independent data with one
extra point of commander health. It separately tests launcher rejection and
engine rejection. The matrix also changes the seed on one seat to exercise
the native gameplay desync path. A missing or incomplete recording is a
failure. Mixed runs need the supplied reference on the machine because the
test starts **both** seats. Use `--pair ii` to test without any reference.

Changing any covered input requires separate review, new measurements of
each affected catalog on the stock engine, a profile update and a rebuild.
Never learn or accept new expected fingerprints from the other seat.

## Terminal checks

The headless engine can close a recording with the last few source
checksums in flight. At a map-declared end the verifier requires a native
`ended=True` verdict and a game-over packet one beat after the decision.
The game-over packet has no new simulation tick. Both LAN launchers send
their own last 16 logged digests, winner and decision tick over the
signalling connection. For paired local tests the launcher reads both
engine logs directly. The verifier rejects unequal terminal reports,
missing earlier beats, a gap anywhere within a recorded stream and any
disagreement between recorded and logged digests. Each source must have
at least one recorded digest in the exchanged interval. Only the terminal
suffix can come from this second channel. The two logs must be complete.

`terminal.json` beside a replay records the native source lengths and
the final checksums. The original recording is never rewritten. The
ordinary time-limited tests still require every checksum in both
recordings and cannot use a closing report. Neither path suppresses
a native desync report.
