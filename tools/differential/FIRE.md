# T338 | Automatic fire at stationary targets

The [scenario](../../spec/changes/2026-12-29-stationary-fire.md) pairs
an ordinary run with a probe. Both use the T305 flat field, seed 9821,
and the same commands. The [screened pilot](../../spec/reference/fixtures/T338/method.md)
records eight attackers, 432 launches and 432 projectile births.

## Run from the repository root

Use new output directories. The following example uses the sim-90 kit.

```powershell
$tool = 'tools/differential/main.mjs'
$kit = 'out/sim-90'
$pin = '076d9bb9af6f88573ce1ebe215ee3f794887d0e31209f86e551a97f48054d2b1'
node --test tests/differential-fire.test.mjs
node $tool plan --family fire --out C:/lab/fire-pilot
```

The [reference procedure](README.md#reference-reviewer) belongs to
the specification reviewer. Use the screened handoff for these exact
cases, with the same pinned engine and binary directory on each side.

```powershell
$common = @('--kit',$kit,'--pin',$pin,'--work','C:/lab/fire-reference')
node $tool run @common --bin .tools-build/src --cases C:/lab/fire-pilot --out C:/lab/fire-run
node $tool compare @common --out C:/lab/fire-checked C:/lab/fire-run
```

Check `report.json` for the paired streams and the first unequal event.
The diagnostic and ordinary jobs must agree on the 58 common markers,
201 states, five calculated checks, 201 views and ordered entries
through state 200. Check each recording independently. The forced cap
leaves natural outcomes open. Keep tail differences and missing native
reports separate from in-cap comparisons.

## Inputs and observations

At tick 5 create one URB1201 and the attackers in
[pilot order](../../spec/reference/fixtures/T338/pilot.tsv). Keep both
commanders and the power station on hold. Each attacker uses state 2.
At tick 20 introduce one stationary enemy XEL0305 per site on hold.
Keep the normal aim, selection and firing logic. At ticks 21, 50, 100,
150 and 198 observe target health, death and disappearance separately.
The last marker is at script tick 199.

For other groups, `fire({actors,start,health,cap,field,probe})` accepts
one to eight distinct actors with `id,x,z,dx,dz,heading`. Heading is
degrees from positive Z toward positive X. The default enemy offset is
(6,8). Both sites must be on land at Y 16, with Z below 144. The
other targets and the opposing commander must be beyond every automatic
mount's radius. The probe also observes manual mounts. No manual orders
are issued. Use the exact target IDs in the results to check isolation.

Seeded T342 probes and their isolated reductions read the live weapon
count before binding. Check `events.fire[].runtime` and `unbound` for
the active count and missing declaration indices. XRL0403 has seven
declarations but six live weapons at tick 5. The first attempt stopped
at index 7. Preserve it separately from the corrected run. The frozen
T338 pilot keeps its original binding order and script digests.
Validate spawn W and QY against the binary32 input representation,
then compare the two observed event streams exactly.

`fireActor(id)` joins the registered model and one-based weapons to
the V2 muzzle paths. The ordered rack and muzzle occurrences remain
in `job.actors[].mounts`. Each actor's diagnostic route visits each
numeric slot once, parent first. The probe records body XYZ and WXYZ
and slot XYZ and forward vectors at tick 5, immediately before the
targets arrive, at each health check, and before and after every
intercepted creation call. Forward alone leaves slot roll unknown.
The probe reads the supplied selector after checking its availability.
That extra position read is diagnostic. The invocation and projectile
return are the observed weapon events.

## Score the evidence

* `events.fire` holds reference counts by actor, weapon and typed selector.
  An ordinary job has null call counts. An inactive probe can have zero
  calls and many pose samples. A missing target HP is distinct from a
  retained body at zero HP. A measured drop establishes loss at that
  target, without assigning it to an individual projectile.
* `events.shots` follows reference invocation order. Join by trial and
  serial. Projectile IDs repeat. Compare the actual selector, mount,
  target, sampled muzzle XYZ, corresponding slot XYZ, and returned
  projectile XYZ, WXYZ and velocity. A no-shot has no birth values.
  UAL0106 uses the same selector three times. URL0202 emits two shots
  per firing tick. Count the calls and returns separately.
* `events.points` compares diagnostic observations by actor and slot.
  `events.first` gives the earliest unequal marker, tick, field and
  available inputs. The original and candidate marker strings retain
  numeric precision. An unobserved mount or ambiguous rack stays open.
  A firing discrepancy requires an ordinary replay comparison before
  drawing conclusions about simulation effects.

## T343 · Roster windows

Use the same installed sim-90 pin to reproduce the original queue.
Regenerate each window independently. The planner draws headings,
arrival ticks and offsets for all groups before selecting a window.
An edition with different controls can change the priority order.
To compare that edition, replay the existing cases with their recorded
inputs. A new selection needs its own reference recordings.

```powershell
node --test tests/differential-fire-plan.test.mjs
$plan = @('plan','--family','fire','--kit',$kit,'--pin',$pin,'--seed','3840')
node $tool @plan --offset 0 --batches 8 --out C:/lab/fire343a
node $tool @plan --offset 8 --batches 9 --out C:/lab/fire343b
node $tool @plan --offset 17 --batches 9 --out C:/lab/fire343c
```

Repeat the reviewer and candidate steps above for each window.
Compare [the old probes](../../spec/reference/fixtures/T342/attempts.tsv)
separately. The [paired runs](../../spec/reference/fixtures/T343/method.md)
used all 47 eligible attackers. Of 675 registered IDs, 628 remain
outside this selection. In 52 runs on sim-90, 50 matched through
the cap. Of 10,452 states and 260 scheduled checks, 240 and four
differed respectively, counting both arms of the same failed pair.
Five complete recordings passed the strict comparison including
the end of file.

The isolated UEL0401 run diverged at state 28 in both arms. At the
same tick, weapon 5 used numeric slot 72 via parents 0, 8 and 35.
The first unequal field at projectile birth was quaternion W,
binary32 `3f74d0d5` against `3f74aca2`. The muzzle position
alone would miss this failure. All 102 births for this actor
differed. The remaining 1,639 births across 46 actors agreed.
XRL0403 had 136 unequal diagnostic slot readings and no unequal
births or in-cap live states. Count UEL0401 weapon 6 as unobserved.
Only 53 of 54 selected mounts fired. Four other mounts also fired.

## T344 · Sensitivity and isolation

Start with a passing T338 pair. Use a new empty location per slot.
The change command writes one disposable model and a sibling receipt.
Do not alter the kit. For the reduction use the same reference
procedure as the pilot and use its own screened world coordinates.

```powershell
$base = 'C:/lab/fire-run/report.json'
node $tool plan --feedback $base --reduce fire-1-p --actor uel0106 --out C:/lab/lone338
foreach ($slot in 17,18) {
  $path = "C:/lab/offset-$slot"
  node $tool mutate --kit $kit --pin $pin --actor uel0106 --mutation $slot --out $path
  $receipt = "$path-change.json"
  $digest = (Get-Content -Raw $receipt | ConvertFrom-Json).digest
  $run = "C:/lab/moved-$slot"
  node $tool run @common --bin .tools-build/src --cases C:/lab/fire-pilot --layer $path --digest $digest --out $run
  node $tool sensitivity --change $receipt --control $base --out "$path-score.json" "$run/report.json"
}
```

Repeat with the [one-actor recordings](../../spec/reference/fixtures/T344/method.md)
and a separate control. Both controls matched. Both mutations
changed the first ordinary state at 25 in each layout. Changing
slot 17 altered all 29 right shots and none of the 29 left shots.
Changing slot 18 altered both sets of 29 shots. The first right
shot changed in orientation even before the first left shot at
28. Keep that cross-muzzle effect in the result. The earlier
probe difference at 5 is a slot read before the first launch.
