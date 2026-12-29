# Paired FAF 3840 simulation tests

Run from the repository root with Windows x64 and Node 24. A test pairs
a capped ordinary script with an observation variant. Each script has
its own untouched recording. Compare both providers on exactly the same
recording, then check whether observing the script changed the live
behavior for either provider. The suite reports disagreements even when
the reader exits successfully.

Read the [contract](../../spec/changes/2026-12-29-differential-tests.md),
[T305 results](../../spec/reference/fixtures/T305/method.md) and
[T306 inputs](../../spec/reference/fixtures/T306/method.md). See also
[T318 results](../../spec/reference/fixtures/T318/method.md).
Use a fresh output path for each run. Keep the local captures private.

## Prepare the jobs

Use the pinned executables in [pins.json](../../spec/reproduction/pins.json)
and the manifest digest of the installed package under test. The example
uses sim-89. C:/lab should exist before starting.

```powershell
$tool = 'tools/differential/main.mjs'
$kit = 'out/sim-89'
$pin = '3e9605f6be3bc74a934a5882b8721b1c219c3c7091702c38d42e1660618f9731'
$bin = '.tools-build/src'
node $tool plan --out C:/lab/cases
node $tool audit --kit $kit --pin $pin --out C:/lab/inventory
node --test tests/differential.test.mjs
```

The standard plan includes flat, slope and idle controls, timed
[transport and release](RIDE.md), and [factory and upgrade](WORKS.md)
trials. The seed that chooses script variants is separate from the
fixed sandbox seed 9821. Validate every generated job against its Lua
bytes before running it.

Generate the [construction and firing](ARMS.md), [sinking](SINK.md)
[shield and radar](SHIELD.md), [supply interruption](POWER.md) and
[engineer orders](SERVICE.md) pairs separately. The [seeded damage
plan](INJURY.md#regenerate-the-roster) also ranks the whole roster.
Each uses its own reviewed work directory. Use each
plan with its corresponding `--work` for `reference`, `run` and `compare`.
The [test contract](../../spec/changes/2026-12-29-arms-sink-tests.md)
describes the marker checks and the limits of the observations.

```powershell
node $tool plan --family arms --out C:/lab/arms
node $tool plan --family sink --out C:/lab/sink
node $tool plan --family shield --out C:/lab/shield
node $tool plan --family power --out C:/lab/power
node $tool plan --family service --out C:/lab/service
node $tool plan --family injury --out C:/lab/injury-pilot
node --test tests/differential*.test.mjs
```

## Reference reviewer

Only the specification reviewer runs this step. Follow
[REFERENCE.md](REFERENCE.md) with read-only reference inputs.
Use the same cases and pinned binaries. An existing reviewed handoff
can be reused when the inputs match.

```powershell
node $tool reference --cases C:/lab/cases --work C:/lab/screen --bin $bin --game C:/install/game --faf C:/install/faf
```

On the local test machine, provide only the screened files under
`screened/<id>/` and the untouched diagnostic replay at
`private/<id>/writer/output/game.scfareplay` relative to the work
directory. Preserve the relative layout. Do not hand off the remaining
private files, game code, archives, profiles or raw logs. The candidate
recreates the actor field from its independent recipe.

## Installed provider

```powershell
$reader = @('--work','C:/lab/screen','--bin',$bin,'--kit',$kit,'--pin',$pin)
node $tool run --cases C:/lab/cases @reader --out C:/lab/installed
node $tool plan --feedback C:/lab/installed/report.json --seed 3840 --out C:/lab/guided
node $tool plan --feedback C:/lab/installed/report.json --reduce walk-still-p --out C:/lab/reduced
```

Repeat the reviewer and reader steps on each new plan. Reduction selects
one actor per failing watch pair, keeping its original lane, seed and
orders. Use `reductionWitness` from plan.mjs on the two probe results
to verify that the same field and values still disagree at the same
tick. A generated projection alone is untested.

```powershell
node $tool compare --work C:/lab/screen --out C:/lab/joined --kit $kit --pin $pin C:/lab/installed C:/lab/guided-run
```

Use distinct case IDs from a single installed manifest. The command
rechecks the recorded hashes when reading completed batches. Exit
status reports tool failures. A successful comparison may find real
differences. Read `report.json` for the live and strict results, first
unequal tick and row, ordered markers, scheduled reports, end-of-file
tails, unresolved armies and ordinary/probe agreement.

`coverage.json` summarizes the installed inventory. The JSON Lines files
list individual units, first unequal ancestors, consumers and actions.
`operations.jsonl` lists one row per applicable unit and mechanic. Keep
matched and differing case IDs, including both if the results disagree.
`coverage.json` counts a pair once, with a difference taking precedence.
The four statuses are matched, different, blocked and untested.
A possible action on a parent path, an observed load, a read of a point
and equality of the sampled gameplay effect are separate observations.
A cohort measurement covers just the stated operation. For example,
introducing a target does not verify the acquisition decision.

## Combine measured batches

Use one `--work` for a shared reference folder, or repeat it in
candidate directory order. For example, join two families whose
reviewers kept their inputs separate.

```powershell
node $tool compare --kit $kit --pin $pin --out C:/lab/together --work C:/lab/power-input --work C:/lab/service-input C:/lab/power-run C:/lab/service-run
```

The comparison reads each signed batch again. A different package,
duplicate case or partial mapping fails validation. See [the combined
results](../../spec/reference/fixtures/T329/method.md) for the
scope of each status.

## Controlled sensitivity

Use a fresh layer for each mutation. Slot 9 is a watched leg. Slot 19
is a muzzle on the same generated UAL0301 model.

```powershell
node $tool mutate --kit $kit --pin $pin --mutation 9 --out C:/lab/change9
$change = Get-Content -Raw C:/lab/change9-change.json | ConvertFrom-Json
node $tool run --cases C:/lab/cases @reader --layer C:/lab/change9 --digest $change.digest --out C:/lab/raised9
node $tool sensitivity --change C:/lab/change9-change.json --control C:/lab/installed/report.json --out C:/lab/score9.json C:/lab/raised9/report.json
```

Use a matching control with a known clean signal. To test a provisional
provider, pass the same base `--layer` and `--digest` to the control run
and to `mutate`. The mutation adds 0.125 to one generated local Y value.
The digest pins the adjacent JSON file listing eligible generated model
and action paths, sizes and hashes. The reader copies these into its
own diagnostic directory. The original package stays intact. A run
with an override has no installed coverage report. Treat surviving or
unread mutations and failed controls separately.

For the muzzle repeat with `--mutation 19` and the arms plan, using
fresh paths for control, layer, variant and score. Compare the first
slot sample and projectile birth with live stream differences. A change
at a carried arm before firing alone does not establish a launch effect.
