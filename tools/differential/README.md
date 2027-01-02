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

Generate the [construction and firing](ARMS.md), [sinking](SINK.md),
[shield and radar](SHIELD.md), [supply interruption](POWER.md),
[engineer orders](SERVICE.md) and [commander enhancement](../../spec/changes/2026-12-29-enhancement-operations.md)
pairs separately. Use the [shield receiver suite](BARRIER.md) for the
22-ID comparison of incoming shots, charge loss and recovery. Test
[aircraft crossings and return flights](AIR.md) to isolate upgrade gates,
target layer and steering at launch. The [seeded damage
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
node $tool plan --family enhancement --out C:/lab/enhancement
node $tool plan --family injury --out C:/lab/injury-pilot
node --test tests/differential*.test.mjs
```

For production, upgrades, pause and retry, use the
[industry batches](INDUSTRY.md) and [one-site reductions](INDUSTRY-ISOLATION.md).
[T383](../../spec/reference/fixtures/T383/results.md) records the
first unequal updates, interventions and remaining observations.

## T463 · Rear turret during transport

Use the [paired firing regression](../../spec/changes/2026-12-30-turret-trials.md)
to compare URA0104 at zero and +0.6 degrees. Set `$kit`, `$pin` and
`$bin` for the installation under test. Set `$work` to the reviewer's
T305 work root for these four recordings. Use fresh output directories.

```powershell
$tool = 'tools/differential/main.mjs'
node $tool plan --family rearTurret --out C:/lab/turret-cases
node $tool plan --family unfoldFire --out C:/lab/unfold-cases
node --test tests/differential-rear-turret.test.mjs
node $tool run --cases C:/lab/turret-cases --work $work --kit $kit --pin $pin --bin $bin --out C:/lab/turret-run
node $tool compare --work $work --out C:/lab/turret-report C:/lab/turret-run
```

Only a specification reviewer prepares a new reference using the
[reference procedure](REFERENCE.md). Keep the ordinary and observer
cases together. In `report.json`, `summary.rearTurret` records observer
neutrality, actual model and open-action loads, firing, live equality
and ordered marker equality for each yaw. Check `trials[].events.first`
and `byStage.launch` and `byStage.birth` for the first unequal operation.
The sampled health loss cannot identify which projectile caused it.
These trials end before an unload and do not establish a game result.

## T374 · Reproduce 51 pairs

The [sonar](SONAR.md), [waterline](WATER.md) and [sensor](SENSORS.md)
jobs have fixed families for the [recorded comparisons](../../spec/reference/fixtures/T374/results.md).
Use fresh output directories. For each family the reviewer supplies the
corresponding screened work directory using the procedure below.

```powershell
$families = 'sonar','water370','water371','sensors','water373'
foreach ($family in $families) {
    node $tool plan --family $family --out "C:/lab/$family-cases"
}
node --test tests/differential-families.test.mjs tests/differential-sonar.test.mjs tests/differential-water.test.mjs tests/differential-redirect.test.mjs
```

For the sim-92 baseline set `$kit` to the installed sim-92 directory and
`$pin` to `b0eb8fb10b8c2c1f3d10564b986a110f7fc8e1ff1c2d8f4e92ec647e279870d2`.
For later comparisons use the matching kit and manifest. Keep different
editions in separate output trees.

```powershell
$batch = @()
foreach ($family in $families) {
    $work = "C:/lab/$family-screen"
    $out = "C:/lab/$family-run"
    node $tool run --kit $kit --pin $pin --bin $bin --cases "C:/lab/$family-cases" --work $work --out $out
    $batch += @('--work',$work,$out)
}
node $tool compare --kit $kit --pin $pin --out C:/lab/summary @batch
```

Compare installed runs separately from [the URS0303 intervention](REDIRECT.md)
and other diagnostic layers. A new seeded `water` plan can change order.

## Creation, destruction and replacement

Use the fixed families `creationEffects` and `storm`.
[Creation and damage](../../spec/reference/fixtures/T636/README.md)
use the flat field. [Group 435](../../spec/reference/fixtures/T637/README.md)
and [group 436](../../spec/reference/fixtures/T638/README.md) use a
diagnostic field derived from Syrtis Plateau. Prepare a fresh case
directory and capture directory per family. Both roles supply the
same pinned generated folder. An installed name cannot replace a
check of the terrain and save.

```powershell
$tool = 'tools/differential/main.mjs'
$env:FAF_GAME_SYRTIS_FIELD = (Resolve-Path 'out/Neroxis 124/content/maps/neroxis_map_generator_1.23.0_azd74asom6luk_aqfqeaqjcucqagkz').Path
node $tool plan --family creationEffects --out C:/lab/creation-cases
node $tool plan --family storm --out C:/lab/storm-cases
node --test tests/differential-storm.test.mjs
```

Follow the reference and candidate steps below with these cases.
Only the specification reviewer runs the reference step. Give
implementation work the screened tables and use the private working
directory as an opaque input to the comparison runner. Keep separate
live, ordered and shutdown verdicts. The two destruction paths share
script hashes and differ in match seed and recording identity.

## Moving rear target and launch points

Generate [two tower timings](../../spec/reference/fixtures/T640/README.md)
with `rear` and the [generated shoreline](../../spec/reference/fixtures/T642/README.md)
with `shore`. Use separate output directories. Both providers must use
the same verified field for the second family. Keep the entry delay,
command order, match seed and map inputs fixed within each pair.

```powershell
$tool = 'tools/differential/main.mjs'
$env:FAF_GAME_SYRTIS_FIELD=(Resolve-Path 'out/Neroxis 124/content/maps/neroxis_map_generator_1.23.0_azd74asom6luk_aqfqeaqjcucqagkz').Path
node $tool plan --family rear --out C:/lab/rear-cases
node $tool plan --family shore --out C:/lab/shore-cases
node --test tests/differential-rear.test.mjs tests/differential-shore.test.mjs
```

Follow the reference and candidate steps below. Check the ordinary and
observed streams independently for each placement. Compare both the
first unequal launch or target read and every live tick. A short change
in contact timing can fall entirely between scheduled checks.

## Mobile launcher during damage

Use the [three timing pairs](../../spec/reference/fixtures/T644/README.md)
to check the load and open actions of XEL0306. Use the
[twenty-lane cases](../../spec/reference/fixtures/T646/README.md)
to sample more of the actual damage selections. Both families run on
the flat diagnostic field. Use separate output directories.

```powershell
$tool = 'tools/differential/main.mjs'
node $tool plan --family dart --out C:/lab/launcher-cases
node $tool plan --family launcherBands --out C:/lab/launcher-bands
node --test tests/differential-launcher.test.mjs
```

Apply the reference and candidate steps below with the same seed in
both arms. Preserve repeated reads and compare each projectile at birth.
Report a changed damage selection, an unequal attachment and a failed
live comparison independently. Only a measured launch can establish a
birth difference.

## Sinking on generated terrain

Use the [T648 procedure](../../spec/reference/fixtures/T648/README.md)
with the pinned Syrtis field available to both providers. Generate
`shoreDeath` for the first two timing pairs and use `shoreSeed`,
`shoreEarlySeed` and `shoreLate` for the other match seeds. Each
pair has an ordinary arm and an observed arm. Group by kill tick,
match seed and field. Compare markers within each recording. Preserve
the final moving pose through death, distinguish the new clock from
its first evaluated pose and sample every requested ancestor.
Run `node --test tests/differential-shore-death.test.mjs` for the
installed and isolated controls.

## Land vision

Use `--family landSight` for the [five further groups](../../spec/changes/2027-01-02-land-sight.md).
The independent families are `landSightFactories`, `landSightDeployment`,
`landSightPower`, `landSightDefenses` and `landSightShore`.
If a producer or target disappears unexpectedly, retain the failed
arm and keep the pair outside the accepted set. Review the
[installed results and exclusions](../../spec/reference/fixtures/T803/README.md).
Run `node tools/differential/operation-progress.mjs --current` for
the latest measured operations. Use `--through T802` or
`--through T803` to select a past result and omit all options to
reproduce T787.

Use `--family producerSight` for the [isolated product follow-up](../../spec/reference/fixtures/T804/README.md).
Run both arms with the same census and disposal guards. This pair
tracks five producers despite ID reuse. Keep transient contact in
the sight verdict even when all recordings match.

Use `--family structureVision` for the [40 unarmed land structures](../../spec/changes/2027-01-02-structure-vision.md).
The targets are 6, 12 and 22 units from the observer. Carry both the
ordinary arm and its probe through the same installed `run --logsync`.
Count an exercise only when probing leaves live behavior unchanged.

Generate `--family vision` for the [41 stationary land observers](../../spec/reference/fixtures/T655/README.md).
Use the pinned Syrtis field for both arms. The ordinary and observed
recordings must agree through the cap before assigning coverage. The
standalone `vision-radius.mjs` diagnostic takes a previously verified
control and a fresh output directory. It changes one observer and
requires detection in sight, scheduled checks and native desyncs.
Keep the fault directory out of ordinary reruns and reports.

## Support commander presets

Use `--family presetPilot`, then `--family presetRest`, for the
[T656 cases](../../spec/reference/fixtures/T656/README.md).
The combined family `preset` covers all 25 assigned variants and
their four bare controls. Use the generated Syrtis field. Compare
installation timing, observed live radius, movement, targeting and
main fire on each pair. Keep an incomplete report even if a repeat
of the same scenario stores it.

## Tactical missiles and flare defense

Use `--family flare` on Syrtis to run the [T659 schedule](../../spec/reference/fixtures/T659/README.md).
Keep all 12 recordings in one batch. The defense comparison requires
an otherwise identical bare attack and neutral probes on both arms.

## Split missiles under beam and projectile defense

Use `--family split` for the [six T661 cases](../../spec/reference/fixtures/T661/README.md).
Run all three pairs together on Syrtis. A fragment may damage the target
after a successful interception. Record the actual damage and surviving
children alongside the hit and launcher notification.

## Incoming fire on transported commanders

Use `incoming` for [four release pairs](../../spec/reference/fixtures/T663/README.md).
Use `fundedFirst` and `fundedSecond` for the two [single-grant batches](../../spec/reference/fixtures/T664/README.md).
The [sustained](../../spec/reference/fixtures/T665/README.md) family
activates the beam. Add `incomingSupports` for lower-chain reads during
fold. The driver resolves each acquired XYZ against the target order
at observation time and preserves ambiguity. A displaced emitter on an
inactive beam does not establish a beam hit. Keep the generated Syrtis
field pinned and compare ordinary and observed results separately.

Use `incomingOther` for [Aeon and Cybran riders](../../spec/reference/fixtures/T670/README.md).
Use `incomingAssignment` for [target acquisition and launch](../../spec/reference/fixtures/T672/README.md).
Verify the tick and selection again at launch. The narrow correction
and the complete pose correction are separate [T671 tests](../../spec/reference/fixtures/T671/README.md).

Use `incomingSupportAssignment` for the [UEF support commander](../../spec/reference/fixtures/T679/README.md).
Check the release reset before interpreting the [head and leg probes](../../spec/reference/fixtures/T680/README.md).
Use `incomingPickup` for early fire and `incomingHeld` to shift only fire permission.
[T685](../../spec/reference/fixtures/T685/README.md) follows the rider before, during and after pickup.
[T687](../../spec/reference/fixtures/T687/README.md) isolates the lower joints and the unused local head track.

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
`points.jsonl` lists every resolved numeric slot by owner, chain and
case. `coverage.json` includes the count of unknown layouts and
separate totals for slots, cases and individual samples. An unequal
probe is distinct from a live mismatch or a confirmed gameplay read.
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

## T347 and T348 · Contacts and water transitions

Generate three ordinary and observed pairs with the first command
and a fourth pair with the second. Use fresh paths.

```powershell
$tool = 'tools/differential/main.mjs'
node $tool plan --family crossings --out C:/lab/crossings
node $tool plan --family beach --out C:/lab/beach
node --test tests/differential-crossings.test.mjs
```

Use the reference reviewer procedure above for each set. Compare
using the same installed kit and pinned recordings in both runs.
Keep the two work directories separate. In the example, $kit
and $pin are the path and verified SHA256 of its manifest.

```powershell
$provider = @('--kit',$kit,'--pin',$pin)
node $tool run @provider --work C:/lab/watch-ref --cases C:/lab/crossings --bin .tools-build/src --out C:/lab/watch-current
node $tool run @provider --work C:/lab/beach-ref --cases C:/lab/beach --bin .tools-build/src --out C:/lab/beach-current
node $tool compare @provider --work C:/lab/watch-ref --work C:/lab/beach-ref --out C:/lab/joint C:/lab/watch-current C:/lab/beach-current
```

Interpret [the abrupt shore](../../spec/reference/fixtures/T347/observations.md)
and [the gradual beach](../../spec/reference/fixtures/T348/observations.md)
separately. Observe ground height at a known X crossing and the actor's
reported layer. Callback time, reported layer and dry depth can differ.
An order alone does not establish arrival, interruption or entry into
water. Preserve missing and extra contacts. A contact can shift the
remaining ordered events. In report.json, summary.alignedStages
also compares matching tick, actor, selector and occurrence. This
distinguishes a missing contact from an unequal body transform.

On sim-90, all eight live streams matched. The four probes differed.
No body or playback clock values changed in 4,964 aligned observations
of each kind. The walks exposed 449 reference and 451 candidate contact
callbacks, with 99 corresponding events and no exact contact matches.
The XSL0202 left and right selectors first differed at script tick 15.
Overall, 25,576 of 48,600 sampled slot readings differed. Keep this
diagnostic evidence separate from the capped live result.

## Travel windows

The [seeded travel suite](../../spec/changes/2026-12-29-travel-windows.md)
generates paired trials for all 87 eligible ground movers across 24
groups. Use the same kit, verified manifest and seed for every window.
The first window contains three groups. Continue with seven each at
offsets 3, 10 and 17, or omit both window options for a single plan.

```powershell
node $tool plan @provider --family travel --seed 3840 --offset 0 --batches 3 --out C:/lab/travel-0
node --test tests/differential-travel.test.mjs
```

Follow the same reference, run and compare procedure for each window.
Keep a single lane from a failing probe by passing its report, complete
case ID and actor to the [reduction command](../../spec/changes/2026-12-29-travel-windows.md#reproduction).
The new pair has to reproduce the failure on its own before it can
serve as a smaller regression case. Inspect each side's travel totals
as well as the ordered comparison. A sampled point above ground can
have a valid clock throughout the walk and never produce a contact.

## Repeat a suite on a new installation

Keep a private plan next to the trial directories. Paths in the plan
are relative to that file. Replace the digest with the old installation's
manifest SHA-256.

```json
{
  "before": "<64 lowercase hex digits>",
  "batches": [
    {
      "name": "passengers",
      "cases": "jobs/passengers",
      "work": "reference/passengers",
      "priorBatch": "previous/passengers"
    }
  ]
}
```

For a fresh run, use the target kit and its pin. Choose a new directory.

```powershell
node $tool rerun @provider --plan C:/lab/suite.json --bin $bin --out C:/lab/new
```

To compare completed runs, add `"currentBatch": "new/batch-passengers"`
to the corresponding plan entry and save it as `compare.json`.

```powershell
node $tool delta @provider --plan C:/lab/compare.json --out C:/lab/comparison
```

Each plan may use any number of batches. Keep repeats of the same case
in separate plans. [T427](../../spec/changes/2026-12-29-replay-batches.md)
defines the identity and ordering checks. Read `delta.json` for changes
in live, ordered and strict agreement and the first unequal observations
on both editions. Read `report.json` and `coverage.json` for the new
installation. A failed playback or batch comparison produces a nonzero
exit and `incomplete.json`. Complete batches retain their results. Recheck
a failed run in a fresh directory after resolving the local error.

### First stride after construction

Generate `--family plantPilot` for the storage-limited control and
`--family plantFunded` to sample and replenish resources during assist.
Each pair issues the same orders, including a move only after real
completion. The probe records positions separately at the script pose
and in the animation collision callback. Read `events.plant` alongside
the ordered entry and state comparison. A local census alone cannot
identify the destroyed entity. [T448](../../spec/reference/fixtures/T448/README.md)
records a first-stride failure that passed every scheduled check.

### Transport weapon deployment

The `unfoldFire` pair releases six weapons against one ground and
two air targets. Inspect `events.unfoldFire` for the actual selected
exit, parent path, timing, aim, target, birth and returned velocity.
The first differing launch in [T465](../../spec/reference/fixtures/T465/README.md)
occurs between scheduled checks. Its numeric point and named
creation call have different scopes. Keep the barrel observation
separate from the exit that the weapon selected.

### Destruction, target tracking and deployment

Generate `--family deathTarget` for three ordinary and observed
pairs. [T468](../../spec/changes/2026-12-30-death-targets.md)
separates a target point read from the projectile that used it.
[T476](../../spec/changes/2026-12-30-drop-controls.md) records
the additional pitch controls. The target-only intervention leaves
42 unequal observations across the six trials. The final control
set closes those observations. No trial read group 308.

Generate `--family naturalTarget` for the [T514 pair](../../spec/reference/fixtures/T514/README.md).
It uses the T343 encounter without a scripted kill. Compare
`events.deathTarget.allGetters` for every target position,
`events.deathTarget.getters` for those read after death, and
`events.deathTarget.motion` for projectile position, rotation
and velocity. Sim-108 first returns a different X coordinate at
script tick 137. The projectile motions agree through the final read.
Keep the ordinary run as the check on observer effects.

### A rider lost over water

Generate `--family cargoSeraphim` for the [T516 two and three scout
pairs](../../spec/reference/fixtures/T516/README.md). Keep match seed 9821
and the same tick 250 carrier loss. Verify actual loads because two
death choices share a duration. Use the XSL0104 pairs from `cargoLand`
and `cargoLandScout` as controls. Compare the helper's pose at tick
267 separately from the timer reads. The first unequal completed
state on sim-109 occurs at 274. Families `cargoSeraphim4` through
`cargoSeraphim8` are available for further trials and have no T516
result.

For [T519](../../spec/reference/fixtures/T519/README.md), generate
`--family cargoLight6` for URL0106 or `--family cargoHeavy2` for
XAL0305. Vary the final digit from 0 through 8 while retaining the
seed and orders. Light 0–6 and Heavy 0–3 cover all five observed
death choices. Use the loaded paths to classify them. Compare the
rider before boarding, held fold, death, helper birth, reattachment
and calls after each slot read. A correction to the root can change
a waterline branch before the next unequal completed state. Keep
all scout counts used to find each selection in the regression plan.

### Cover untested land actors

Use the [T469 procedure](../../spec/changes/2026-12-30-uncovered-land.md)
with an earlier operations table to keep the selection reproducible.
Run from the project directory. Use the installation digest for
`$pin` and a fresh directory for each plan.

```powershell
$plan = @('tools/differential/main.mjs','plan','--family','injuryGaps',
  '--operations','spec/reference/fixtures/T461/operations.tsv',
  '--seed','3840','--kit','out/sim-102','--pin',$pin)
node @plan --out "$lab/groups"
node @plan --offset 18 --batches 2 --bounded --out "$lab/bounded"
node @plan --offset 18 --batches 1 --bounded --except urb3103 --out "$lab/omit"
node @plan --offset 3 --batches 1 --bounded --only xac1401 --out "$lab/mount"
node @plan --offset 12 --batches 1 --bounded --only xrc2201 --out "$lab/plume"
node tools/differential/main.mjs plan --family passive --out "$lab/passive"
```

The first plan selects 173 actors in 23 groups. Pick disjoint windows
with `--offset` and `--batches` to run them separately. For groups
18 and 19 use the bounded observers. They stop reporting at the live
limit. The [boundary checks](../../spec/reference/fixtures/T469/reference/boundary.tsv)
preserve earlier attempts and compare overlapping observations.

Run the reference and installed procedures above on the same plans.
Keep the [URB3103 failure](../../spec/reference/fixtures/T469/reference/reduced-summary.md)
in the reference record. Its wreckage callback fails even when it is
the only actor. The omission keeps the other actors in their original
cells. The passive pair establishes idle pose and control reads for
URB3103. It gives no damage or destruction coverage for that actor.

Compare the reduced trials with [the land results](../../spec/reference/fixtures/T469/trials.tsv).
A model fix recovers the first unequal state for XAC1401 at tick 5.
The XRC2201 action alone recovers live state at tick 91, while its
rest frame is also required for the sampled point. The
[terminal control](../../spec/changes/2026-12-30-land-terminal.md)
accounts for the remaining 19 XSC1301 observations. These are
diagnostic comparisons over sim-102. Check the ordinary installed
provider separately and report any missing or additional tail records.

### Include first measurements in a sweep

If an earlier kit could not load a pair, keep that failed attempt.
Use `"firstRun": true` in place of `"priorBatch": "..."` for
that batch. Include at least one batch with a prior installation.
An omitted or broken path on a regular batch remains an error.
Use the same scripts, reference directories, installation checks
and `currentBatch` rules as the other batches.

The ordinary report and coverage include every completed trial.
In `delta.json` a first measurement has a null previous score
and the status `new` for all three metrics. Its `after` fields
contain the actual results. Exclude these trials from both sides
when comparing editions. Use the newly measured installation as
the baseline for the next sweep.

## Verifying several batches against one installation

For a fresh `rerun` on one fixed installation you can add `--grouped`.
Keep all the usual arguments and the same plan. By default the runner
checks the entire installation before and after each batch. Grouping
checks it twice per invocation, with a recursive file watcher during
the interval. A reported write or watcher error invalidates the run,
including a write subsequently reversed. Use a local immutable input
tree that supports recursive watching. A watcher cannot prove the
absence of every transient modification.

Each recording still uses a separate process. Tool pins, generated
commands, reference recording identities and accessed paths are checked
on each run. The group withholds verified receipts until all launches
and the closing scan succeed. If it fails, retain the output for
diagnosis and use a new destination for the next attempt. There is no
cross-run cache. Offline comparison, fault diagnostics and overlays
remain separate.

The [four-recording check](../../spec/reference/fixtures/T651/README.md)
includes the individual stream hashes and observed overhead.

## Capturing a complete event log

Add `--logsync` to `run` or `rerun` to record `/logsync` on every
headless launch. This uses scfa-re's synchronous log writer. Only
`rerun` accepts `--grouped`. Keep the prior installation, content
pins, reader, commands, field, settings and recordings unchanged
for the same comparison.

A successful child exit cannot certify the event log. Keep an
unfinished attempt separate and rerun in an empty destination.
The [T654 check](../../spec/reference/fixtures/T654/README.md)
retains two incomplete captures and their exact prefix lengths.

## Coastal firing and shipyard release

Generate the 44 [T478–481 recordings](../../spec/reference/fixtures/T481/README.md)
in four families. Use the reference and candidate commands above
with fresh directories for each family. Keep the reference captures
private. To compare with the first installed results use sim-103
and its [manifest digest](../../spec/reproduction/sim-103.md).

```powershell
$tool = 'tools/differential/main.mjs'
foreach ($family in 'coastal','coastalTurn','coastalDeploy','industryYards') {
    node $tool plan --family $family --out "C:/lab/$family-cases"
}
node --test tests/differential-coastal.test.mjs tests/differential-yards.test.mjs tests/coastal-yard-ledger.test.mjs
```

`coastal` and `coastalTurn` test eight stationary weapons from
opposite sides. `coastalDeploy` verifies the submerged replacement
at tick 6 before targeting it with orders. `coastalDiscarded`
preserves the blocked direct approach for diagnosis. Exclude
that family from firing totals. [Shipyard release](YARDS.md)
checks construction, interruption, resumption and product motion.
Keep per-slot discrepancies separate from changes to live state.

## Defense and station pod damage

Use the same reference and candidate commands with a separate
directory per family. The ten recordings cover [defense transfer](../../spec/reference/fixtures/T573/README.md)
and [replacement pods](../../spec/reference/fixtures/T577/README.md).

```powershell
$tool = 'tools/differential/main.mjs'
foreach ($family in 'defense','podBands','podRepeat','podAirborne') {
    node $tool plan --family $family --out "C:/lab/$family-cases"
}
node --test tests/differential-defense.test.mjs tests/differential-pod-damage.test.mjs tests/differential-emitter-ledgers.test.mjs
```

Use sim-115 for the first installed comparison. Before crediting
a selected damage point, check the call, its ancestors and the
resolved unit or wreck. Preserve adjacent polls separately.

## Carrier timers and seeded pod damage

Start with sim-116. Follow the reference and candidate steps above
for each family in its own directory. Keep the generated match
file with the job. The [pod controls](../../spec/reference/fixtures/T589/README.md)
change the seed in that file while reusing the earlier script bytes.
For the [carrier controls](../../spec/reference/fixtures/T584/README.md),
compare both the selected water point and its direction.

```powershell
$tool = 'tools/differential/main.mjs'
foreach ($family in 'carrierSelection','podSeeds') {
    node $tool plan --family $family --out "C:/lab/$family-cases"
}
node --test tests/differential-carrier-selection.test.mjs tests/differential-carrier-points.test.mjs
node --test tests/differential-pod-damage.test.mjs tests/differential-pod-seeds.test.mjs
```

The [carrier](../../spec/reference/fixtures/T585/README.md)
and [pod](../../spec/reference/fixtures/T590/README.md)
diagnostics isolate the changes to the generated inputs.
Count probe, live and shutdown comparisons independently.
