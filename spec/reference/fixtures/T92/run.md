# Stage and compare T92

## Offline staging

Use Node 24 in the supplied workspace, one attempt at a time. The commands
below launch no simulation. Use a fresh private directory outside the repository. Set $fixture to the absolute path of this specification folder.

```powershell
node --test "$fixture/stage.test.mjs"
node "$fixture/stage.mjs" B pilot01
```

The second command creates `staged/pilot01`. Use a new
lowercase ASCII alphanumeric tag starting with a letter, 3 to 32 characters,
for each invocation. It must never identify an existing attempt. The
generator rejects unlisted arms, extra arguments and unsafe destinations.
Use [the protocol order](README.md). Keep XDW unmeasured until the
prediction is frozen. The offline tests may inspect any staged bytes.

Use `manifest.json` to check that the five files match by size, SHA-256
and exact membership. Mount **only** the attempt's `mount` directory at
`/`. Pass `match.lua` to the server. Do not put it or the manifest
on the virtual path. Repeat the file and mount checks around each run.
Save run outputs outside this input directory.

## Private coordinator only

1. Check ownership, the queue and resource limits. Keep other experiments
   running. Use fresh, isolated process directories and profiles. Run one
   process at a time. Use the [T86 manifest](../../../reference/fixtures/T86/README.md)
   for sim-32 and the three [tool pins](../../../reproduction/pins.json).
   Verify the installation and actual tool copies before and after tests.
2. In the established private initialization, keep the nine ordered FAF
   packages, ordinary hook and independent sim-32 content. Append one
   read-only T92 mount. Reject a path collision or any other provider
   of this ID. Do not use an installed original map, fallback, experimental
   producer, mod, version override, desktop or network. Record all identities,
   mount order and flags. The two seats are Test1 easy faction 1 team 2
   and Test2 adaptive faction 2 team 3. Use default command lead.
3. Use the following [ordinary server and reader](../../../reference/experiments.md)
   arguments with placeholders resolved to separate private paths. Use
   different prefs and logs for each process. Keep the cap at 75 for every
   comparison. For a shorter smoke test use 30 for the entire control set
   and report only the zero check. Never mix durations in a comparison.

```text
server_x64.exe --match ATTEMPT/match.lua --out SESSION /init INIT
  --speed 10 --stop-beat 75 --digests LIVE_CHECKS --state-digests LIVE_STATES
  /prefs PREFS /nosound /notelemetry /nobugreport /nosteam /log LOG

headless_x64.exe --replay SESSION/game.scfareplay /init INIT --focus -1
  --digests CHECKS --state-digests STATES --blueprint-order ORDER
  --disk-trace TRACE --view-packets 0 VIEWS --view-packets-entries ENTRIES
  /prefs PREFS /nosound /notelemetry /nobugreport /nosteam /log LOG
```

## Qualify before comparing arms

Apply the [Atlas trial rules](../../../changes/2026-12-26-atlas-trials.md)
and [T66 checks](../../../reference/fixtures/T66/README.md)
on this explicit diagnostic mount. Keep both original and parsed evidence
private. Each recording belongs only to its own mount. Never play an
arm on another arm's recording to judge an ordinary pass.

* Require successful loading, FAF 3840 from data on the server and replay
  on the reader, fixes 0x1F from launch, exact AI roster, two commanders,
  no unexpected result, server stop by requested cap, no new script fault,
  timeout, crash or mismatch. Retain actual verdict and warning counts.
  Check the full ordered T02 registry, the two commander reads and the
  selected terrain, save and script data reads. Validate the descriptor
  against the launch and header. Record AI archetypes and cache differences.
* Recheck size and SHA-256 of the unmodified closed recording around decoding
  and playback. Use the project's ordinary [native recording decoder](../../../reference/replay.md)
  for the capped server profile. Verify the map and scenario, seed, source
  0 named server, army assignments, 33 typed options, fixes and no cheats or
  mods. Require unit Advances covering the live interval and a last Advance.
  Reject unexplained records or more than 98 extra advances. Preserve
  report offsets, sources and prior Advance sums. Require one ordered report
  per scheduled beat, lag 0 through 127, report 0 before any Advance.
* Require 76 consecutive live state rows starting at 0 and checks at 0
  and 50. For the smoke test use 31 and check 0. Verify live against reader
  state rows. Compare live, recorded and recalculated checks independently
  even if a report was ignored. Require the reader count to equal the
  Advance count plus three. Separate all shutdown samples and report
  placements, even if values agree. A missing, extra or mismatched report
  fails admission. A forced stop supplies no natural outcome.
* Follow [T74](../../../reference/fixtures/T74/README.md)
  for the view stream. Require each beat and all six lane counts, ascending
  unique IDs per lane in cuendx order, no missing or excess entries. Within
  the agreed prefix compare state, computed and stored checks by beat,
  whole view, each lane and the army digest. Compare the union of ordered
  (beat, lane, ID) keys. Distinguish absent, extra and changed entries.
  Preserve first beats, both values, totals and later equalities separately.
  Identify actors only with independent evidence. Keep scheduling differences
  distinct from state differences.
