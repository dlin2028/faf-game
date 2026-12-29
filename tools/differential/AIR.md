# Firing at an aircraft

The [T390 plan](../../spec/changes/2026-12-29-air-targets.md) starts
with the 121 weapon declarations deferred for air targets. It selects
31 projectile mounts on 28 land actors. The launch query supplies the
target layer. A grounded aircraft, a lost target and a call that creates
no projectile are separate results. The two control experiments isolate
[an upgrade](../../spec/changes/2026-12-29-anti-air-upgrade.md) and
[a returning target](../../spec/changes/2026-12-29-air-return.md).

## Run

Follow the [paired test setup](README.md). Use a new lab directory
for each capture. Use the same pinned tool directory for both sides.
Generate both scripts for every pair. The fixed families use planning
seed 390 and simulation seed 9821.

```powershell
$tool = 'tools/differential/main.mjs'
$score = 'tools/differential/air-target-report.mjs'
$families = 'airPilot','airRest','airUpgrade','airReturn'
foreach ($f in $families) {
    node $tool plan --family $f --out "C:/lab/$f-cases"
    if ($LASTEXITCODE) { throw $f }
}
```

The specification reviewer runs [reference collection](REFERENCE.md)
for each plan with its own work directory. For example, use
`--cases C:/lab/airPilot-cases --work C:/lab/airPilot`.
Keep private recordings and game inputs out of the repository. Give
the implementation reviewer the screened handoff specified in the
[paired test setup](README.md). Set `$kit`, `$pin` and `$bin`
as described there. For a new comparison reuse the original work
directories and choose fresh outputs.

```powershell
foreach ($f in $families) {
    node $tool run --kit $kit --pin $pin --bin $bin --cases "C:/lab/$f-cases" --work "C:/lab/$f" --out "C:/lab/$f-results"
    if ($LASTEXITCODE) { throw $f }
}
node $score C:/lab/airPilot-results/report.json C:/lab/airRest-results/report.json
node $score --controls airUpgrade C:/lab/airUpgrade-results/report.json
node $score --controls airReturn C:/lab/airReturn-results/report.json
node --test tests/differential-air-*.test.mjs
```

A single `airTargets` plan combines the pilot and remaining nine pairs.
Score those ten pairs together. Keep controls separate. Each result is
JSON. Compare `first` for live state against `firstMarker` for script
observations. Entries after the cap and missing native reports retain
their own counts. A live match can still have differing observations.

## Screened reference

[T390](../../spec/reference/fixtures/T390), [T392](../../spec/reference/fixtures/T392)
and [T393](../../spec/reference/fixtures/T393) contain 28 recorded jobs.
All share the [engine and ordered reference providers](../../spec/reference/fixtures/T390/inputs.json).
The [field identities](../../spec/reference/fixtures/T390/fields.tsv)
include the distinct instrumented or ordinary scenario script per job.
The 28 private manifests were checked against the two digests in each
`paired.tsv` row. Each manifest binds the separate replay and generated
script digests in `air-native.tsv`. All 8,068 writer states and 188
checks matched on reference playback. Each writer and reader reported
one script fault. The reference comparison does not certify fault-free
execution. The paired tables compare the common prefix inside the cap.
The writer also supplies the state at the boundary.

| Series | Ordinary and probe pairs | Calls | Intended airborne births |
| --- | ---: | ---: | ---: |
| T390 grouped crossings | 10 | 300 | 280 |
| T392 enhancement and idle | 2 | 6 | 3 |
| T393 reverse order and hold | 2 | 52 | 47 |

Use `air-mounts.tsv` for binding and calls, `air-unbound.tsv` for
absent runtime indices and `air-births.tsv` for actual events. The
last table encodes binary32 words in XYZ and WXYZ order. It includes
all attempted launches, including calls without a birth. Path indices
start at zero, weapon numbers at one. The scorer requires a neutral
pair, equal spawn and crossing inputs, an undisputed runtime binding,
the intended airborne target and exact birth and pose observations
along the selected path. It reports secondary weapons separately.

The reference saw 30 selected mounts in the grouped trial. URL0301
weapon 2 fired only after the ordinary enhancement, at ticks 647, 651
and 655 through slot 38. In the return experiment the first post-order
launch is at tick 105. Weapon 4 uses slots 0/1/5/11/16/21/29. Compare
the launch even when all scheduled checks agree. Keep the missing target
at tick 178 separate from the 17 post-order intended airborne births.
These controls leave the other 90 declarations and additional flight
paths open.
