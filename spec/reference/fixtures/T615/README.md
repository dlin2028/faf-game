# T615 · Seven generated fields on sim-120

Follow the [seven-field contract](../../../changes/2026-12-31-seven-fields-120.md)
with [sim-120](../../../reproduction/sim-120.md). Use the
[same field generation procedure](../T600/README.md) through the
seven ordered entries in `$Roots`. Start with the sim-120 historical
installation in `$Base`, an independent sim-120 installation in
`$Independent` and a fresh workspace. Each generated directory
must contain the exact outputs of its Neroxis 1.23.0 recipe.

```powershell
$Player = Join-Path $Work 'Neroxis 120'
$Extended = Join-Path $Work 'Independent 120'
$Moved = Join-Path $Work 'Relocated 120'
node tools/neroxis-library.mjs install-120 $Player $Base @Roots
if ($LASTEXITCODE) { throw 'Player installation failed' }
node tools/neroxis-library.mjs verify-120 $Player
if ($LASTEXITCODE) { throw 'Player verification failed' }
node spec/reproduction/syrtis.mjs install-120 $Independent @Roots $Extended
if ($LASTEXITCODE) { throw 'Independent installation failed' }
if (Test-Path -LiteralPath $Moved) { throw 'Choose a new relocation path' }
Move-Item -LiteralPath $Extended -Destination $Moved
node spec/reproduction/syrtis.mjs check-120 $Moved
if ($LASTEXITCODE) { throw 'Relocation check failed' }
node --test tests/neroxis-120.test.mjs tests/neroxis-120-playback.test.mjs tests/neroxis-recordings.test.mjs
```

The [physical check](verification.tsv) compared 19,987 unlinked
files, counting all three manifests. Player and relocated Independent
agree on 6,652 common paths with matching sizes and SHA-256 values.
Player adds 14 launcher and selection files. Both have 68 scenarios,
including the same seven generated fields with 4 through 16 starts.
Only [seven unit files](../../../reproduction/sim-120-changes.tsv)
changed from T600. The 49 generated field files are unchanged.
The last seat passed setup in both Windows PowerShell and PowerShell 7.
Open `Maps.cmd` in Player for local play.

## T624 · Both sides of a local game

Apply [T603](../T603/README.md) using the four native files from
[T530](../T530/README.md) and the two from [T533](../T533/README.md).
For each input choose a new output directory. Retain all recordings
and raw comparisons privately.

```powershell
node tools/compare-replay.mjs syrtis-peer $Tape $Player $Moved $FreshOutput
```

The prior reader accepted both T530 m01 recordings. It rejected
both m02 recordings at byte 5,075 because the selected commander
belonged to the second player. This happened before simulation.
The [command records](roles/commands.tsv), [callback fields](roles/envelopes.tsv)
and [framing](roles/trials.tsv) identify the authorized selection
for each game. The table of commands omits routine advances and
source selectors, retaining their counts and positions. Message
content stays private. The state comparison counts live ticks
through each recorded end and checks both shutdown states separately.

| Game | x64 role | Command source | Prior advances | Defeat | Victory | End | Live states per read |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| T530 m01 | Host | 0 | 113 | 189 | 241 | 271 | 272 |
| T530 m02 | Guest | 1 | 112 | 185 | 237 | 267 | 268 |
| T533 m02 | Host | 0 | 109 | 185 | 237 | 267 | 268 |

The [eight T530 reads](roles.json) reproduced all 2,160 live
states, 48 scheduled checks and 96 source reports. At beats 50
and 100 of m02 the guest report arrives first. Retain that order.
The [four T533 reads](peers.json) matched 1,072 live states, 24
checks and 48 reports, including the [repeat](repeat.json)
after extending the reader. The repeat records the new private
comparison digests. Every other screened field is unchanged.
All six files retain their original headers and command regions.
The paired writers have distinct headers within each game.

These are private loopback recordings of deliberate commander
defeats. The peer already had the map. The diagnostic reads
do not establish ordinary service admission, a negotiated live
feature mask or per-tick agreement during an online game.

## Fourteen · New writer and ordinary readers

Replay the T602 Fourteen case on the new Player. Keep the same
match, 14 occupied seats, two extra armies, seed 4165 and cap
28,000. Preserve the [writer identities](fourteen/writers.json)
and [runtime checks](fourteen/runtime.json). The reference writer
and self-read are the sealed T602 controls. The new tape ended
naturally at 17,543. It has 17,544 advances and 351 reports from
source 0. The [report table](fourteen/reports.tsv) shows 218
different insertion positions, the first at beat 50. Authority,
reported beats, digests, header and command bytes excluding the
reports all agree. The complete files have different hashes.

Both new reads match the reference on all live states, two
shutdown states, 351 checks, 14 timed army results, event order,
registry and synchronization bytes. The earlier two unequal
[decal counters](fourteen/counters.tsv) now agree, with 576
additions at 12,250 and 561 removals at 12,290. All five writer
and reader traces retain [16 shared script faults](fourteen/faults.tsv)
each. Seven concern location queries and nine concern discarded
objects. A common fault remains a limitation of the trial.

The [review digest list](fourteen/SHA256SUMS.tsv) covers 25
screened records. The 15 files retained here are checked in the
playback test. The other ten are identified for the private
review archive. Payload accesses in [the read table](fourteen/changed-paths.tsv)
identify which files the reader used. They cannot establish the
animation phase or responsible operation on their own.

## Nine through sixteen seats

[All 32 reads](readers.json) use the two [verified installations](verification.tsv).
Run the [reader](../../../../tools/neroxis-recheck.mjs) on the two untouched
[T602 recordings](../T602/README.md) of each of the eight games. Use a fresh
output directory per read. The [smaller fields](../T619/README.md) use the
same entry point.

```powershell
node tools/neroxis-recheck.mjs $Kit $Tape $Output
node --test tests/neroxis-recheck.test.mjs tests/neroxis-small.test.mjs
```

Each set of eight covers 136,452 live states, 2,732 scheduled reports
and 100 timed army outcomes. Across the two writers and two readers that
is 545,808 live states, 10,928 reports and 400 timed outcomes. Every
read matches the T602 state, check, ordered stream, registry, results
and terminal beat. All four Fourteen reads match both decal counters.
Preserve the extra advances after the end of the Thirteen reference
game. Ending playback at the last result would omit part of that
recording.

There are 431 shared script faults per set of eight. The replay checks
detect changes in that count. A matching count still leaves the faults
themselves unresolved. These are private headless replay reads and do
not exercise the public service.
