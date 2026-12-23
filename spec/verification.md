# Compatibility record

Measurements on one Apple silicon Mac used Python 3.9.6 and the Release Ninja build of [scfa-re at 3b137b2](https://github.com/Draiget/scfa-re/tree/3b137b2cb3253e84542a7d537c760cb0808627fb). Apple Clang 21.0.0 required the upstream unpinned compiler option. All successful mixed games used the same engine revision and machine on both sides. The tests give no cross-platform or future-match guarantee.

## The open failure

The supplied installation and the independent data do not agree on the opening state. To reproduce the first difference, run `python3 -B -m tests.compare_opening --install ../game`. The test runs the unmodified headless executable twice. The installed side loads its own catalog and a private copy of the new map with the functional unit identifier `uel0101` in the spawn call. The standalone side uses `sy_runner`. Both receive three scheduled orders. This isolates the earliest disagreement before attempting a full simulation.

| Data | Blueprints | Meshes | Engine catalog identifier | First difference | Native reports per side |
| --- | ---: | ---: | --- | --- | ---: |
| Installed | 1269 | 2509 | `b2122c1a07d91354` | 0 | 80 |
| Standalone | 1 | 1 | `22d4e98949a47709` | 0 | 80 |

The two engine processes return 2 for the intentional stop after beat 80. The diagnostic checks the actual 81 records, reports, exits and orders. It returns 1 for a mismatch and 2 for an inconclusive capture. For a positive control, repeat with `--candidate PATH_TO_PREVIOUS_RUN/west/init.lua` to put the same installed test profile on both sides. That comparison matched all 81 beats and returned 0. Neither result is a completed game.

The default installed loader also reported missing UI preferences and an unsupported texture prefetch group on this headless build. Two default installations agreed in a short SCMP_001 probe despite those faults. Adding only the headless fixes on one side of that stock session produced a difference at beat 1 with identical catalog identifiers. The supported skirmish applies the fixes on both sides. A direct probe with the unadapted init on West and the replacement map startup on East confirmed the beat 1 difference, with 119 native reports per player through beat 120. To reproduce that failing case, use the command below.

```sh
python3 tools/skirmish.py --west-install ../game --east-install ../game \
  --west-init ../game/bin/SupComDataPath.lua --east-populate adapter/populate.lua \
  --mode bots --stop-beat 120 --pace 10
```

The cap deliberately prevents this diagnostic from being counted as a win. Inspect each side's `sim.log` and `digests.txt` for the first difference. Removing the override and the cap let a commander duel complete with 4,295 identical digests in all four streams.

## Independent game

The Switchyard installation profile uses the installed simulation startup and hooks with the project's runner catalog, rules, language setup, map and two headless adjustments. The standalone simulation uses only this project's files. The matrix checks mapped simulation scripts, opening of the generated map and mesh, and absence of archive access in each standalone trace, live and replay.

An observed `python3 tools/matrix.py --pace 10` run produced the following results. Scheduling uses wall time, so scores and order counts can change across matches. The verification compares participants and recordings within each match.

| West | East | Input | Score | Orders | Equal beats per stream |
| --- | --- | --- | --- | --- | ---: |
| Standalone | Standalone | Two bots | 60–55 | 12, 11 | 532 |
| Installed custom | Standalone | Two bots | 58–60 | 12, 17 | 592 |
| Standalone | Installed custom | Two bots | 60–55 | 12, 11 | 532 |
| Installed custom | Standalone | Scheduled | 0–0 | 12, 12 | 1502 |
| Standalone | Installed custom | Scheduled | 0–0 | 12, 12 | 1502 |

Each row had two active sources, native traffic in both directions, two successful exits, natural game-over, zero native desyncs and four identical digest files. Scores and the first legal finish agreed. The two scheduled matches used the unmodified binary and reached the time limit. The speed control changed only a private runner speed from 7 to 8 and produced 1,497 native reports on each side. It was rejected at beat zero.

Earlier stock runs included a link timeout during the control and a separate timeout during a scheduled positive case. These attempts failed verification. The stock executable can close before a peer finishes receiving packets. The input build gives the link another 250 ms to drain. The matrix uses it for bots and the control. No run is retried automatically.

In Chrome, automated keyboard and pointer input sent three confirmed moves from each of two browser seats. The game ended 60–28 at tick 370. A human-mode seat against a bot reached tick 1500 with a 0–6 score. Both passed replay checks. With two separate launcher processes on loopback, swapping which end used the installed custom profile gave scores of 53–60 and 60–54. Both players' recording digests agreed with both live streams. Tests also reject opposing moves, bad invitations, unequal pace and a disconnected player.

## Installed game with a new map startup

For these runs, both profiles load the local game archives, simulation, units and SCMP_001 terrain. The new map entry point delegates army creation to the installed scenario utilities. Physical file traces identified the installed map script on West and the staged replacement on East, including both replays. Extra compatibility code selects a session language and omits an unsupported texture prefetch group. This profile uses the full installed catalog. It does not use Switchyard scoring or the fallback for missing runner categories.

A first commander test reached combat but failed in defeat handling because the launch missed the unit cap. With the cap at 500, a two-commander match with the new East startup reached beat 4671. Both live streams and both playbacks matched across all 4,672 digests. A co-op match against the installed adaptive AI reached beat 3366. Both players issued a confirmed move. All 3,367 digests in all four streams agreed and the bot's replay perspective showed a peak of 39 units. Both matches reported native game-over and zero desyncs. The game-over packet did not set the UI's separate `ended` flag. No winner is inferred.

In a second co-op test, Chrome sent one plot click for West and one form submission for East. Both moves reached native play. All four streams matched across 3,483 digests. The AI reached 48 units.

An additional Chrome test had matching live digests and zero native desyncs but both installed simulations reported a discarded object in a unit script. The launcher rejected the match. A further run with a 12× zoomed move and a replacement order passed through beat 3482. The cause of the intermittent installed script fault is unresolved. The verifier rejects a script fault even if the runtime omits its stack trace.

A separate exploratory two-versus-two match used installed map scripts on both sides and two AI allies. The live peers agreed through beat 20,000, when the test stopped by design. An initial playback used the default checksum period and reported mismatches. Replaying at the recorded period of one beat produced zero native reports on both sides and matched the complete shared interval. Playback continued nine beats past the live stop. This is incomplete. No successful two-versus-two finish is claimed.

## Independent launchers for installed matches

Two local builds in separate directories joined by loopback. One launcher loaded the installed map script. The other used the project startup. A co-op game produced 3,367 equal digests per stream and a duel produced 4,295. Both sides checked their own replay and compared receipts. This exercise used the same physical installation on one Mac. Network tests on two separate computers remain open.

Two initial cleanup assertions raced the removal of temporary signaling files. The launcher now closes the native session before playback and the tests inspect the directory after process exit. A separate disagreement case checks that mismatched teams stop before either process launches the simulation.

## Reading the evidence

The driver uses checksum period 1. Headless assumes period 50 for its recorded-checksum summary and can print that it skipped this summary. The verifier requires full native digest sequences, zero desync reports, no checksum warnings and two fresh playbacks. Changing that period on playback invalidates the comparison. In Switchyard the UI end signal precedes the final packet by one beat. The skirmish instead checks the engine's terminal packet and exact final digest, with no Switchyard score assumptions.

The recordings and traces stay local. Reproduce the measurements with the [launch and verification commands](../README.md). The project has no independent equivalent for the installed unit roster, economy, weapons, stock AI, terrain collection or full user interface. An independent replacement still has to satisfy the opening comparison, then full two-peer sessions with an unmodified reference, natural ends, no simulation faults, matching commands, scores, AI behavior and both recordings across supported maps and game settings.
