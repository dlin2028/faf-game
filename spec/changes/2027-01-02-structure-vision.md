# T802 · Direct sight from unarmed land structures

Use the [land vision schedule](2027-01-01-land-vision.md) on the
[generated Syrtis field](2027-01-01-storm-replacement.md). Keep
T655 byte-identical, including the two scripts and its 41 IDs.
Add the family `structureVision`, jobs `vision-802-a` and
`vision-802-p` of kind `vision`. Both use seed 9821 and cap 1,500.

## Inputs and schedule

In [T306](../reference/fixtures/T306/capabilities.tsv) select base
variants on Land with motion RULEUMT_None, category STRUCTURE, zero
weapons, factory flag zero and exactly VisionRadius,WaterVisionRadius.
All 40 have untested intel in [T787](../reference/fixtures/T787/operations.tsv).
Sort by lowercase ID. Require one [intel row](../reference/fixtures/T306/behaviors.tsv)
per ID and hold the per-ID radius fixed. There are 16 of radius 10,
five of radius 14 and 19 of radius 20. Use sight in world units.
The largest [skirt](../reference/fixtures/T306/collision.tsv) is six
units across. Record the actual actor and target poses every sampled
tick. Construction, resource placement and supply are outside the test.

Create three held UEL0103 targets for army two on tick 5. Set their X
coordinates to 334, 340 and 350, Y to 36.9453125 and Z to 342. Use the
same initial orientations, two held commanders and playable area as
T655. Create the army-one structure at (328, 36.953125, 342) on tick
20 + 36i for zero-based index i. Hold fire. Destroy it 18 ticks later.
Never reuse an actor across intervals. Leave the last clearance interval
open through tick 1,498. End on tick 1,499.

## Observations and comparison

Use the T655 ordinary and probe marker layouts. Record creation and
removal before the current tick's sample. Capture active observer
body XYZ and WXYZ, vision enabled and radius. Capture presence, direct
sight, radar and body XYZ and WXYZ for each identified target. Keep
first acquisition and loss, all active counts, and any preexisting or
remaining contact separate. A retained blip alone does not establish
sight. Preserve the 12-unit target as a measurement. Do not predict
its visibility from radius. Reject wrong actor order, a duplicated
target, a missing tick, invalid pose values or incomplete closure.

For credit require the T655 predicates with offsets 6, 12 and 22.
The observer must keep its declared radius and enabled vision, acquire
the near target before removal and lose it at or after removal. No
far sight or radar is allowed. Require no preexisting sight or radar
and no remaining sight or radar at the end of each interval. Record
the exact offsets with every exercise. This test reads body transforms
only. It does not establish attachment, movement or water coverage.

Verify neutral probing and every live state, view, check, stored report,
ordered entry, marker and outcome against the reference and installed
sim-132. Record post-cap differences separately. Preserve failed attempts
and the earliest changed observation with tick, actor, target, field
and inputs. Test sensitivity to swapped IDs, changed input radius,
wrong target order, an absent or early contact and an extra end marker.
Keep the existing T655 mutation control and reject a mismatched case.
Use a new output for each trial. Never add the generated field or raw
reference files to the published tests.

## Repeatable logging

Use the existing synchronous logging switch for the first installed
batch too. On the differential command line accept `--logsync` with
`run` and `rerun`. Pass its Boolean value to the existing headless
runner for every case. Leave defaults, reference captures and all
installation guards intact. Continue to reject the switch on other
modes. Accept `--grouped` only with `rerun`. Verify the recorded
arguments include `/logsync` exactly once for both new candidate
cases. A post-run comparison uses the closed outputs as they are.

## Operation totals

Preserve the [T787 accounting](2027-01-02-operation-coverage.md)
and the T706 set of 6,133 ID and mechanic pairs. Keep the earlier
command and API results reproducible. For the current view add
`--current` to the summary, operations or changes command. Use the
same joins, order, digest binding and difference priority as T787.
Include T802's pair only with its two reference arms and installed
readers. Keep the native advance for every reported beat. Require
the reference and reader event digest for each matching arm.

For this pair only the probe contributes observations. In ascending
observer order record one intel exercise at stage sight with offsets
6, 12 and 22. Include one row per active observer tick and one per
target sample in its interval through the next creation or end.
A missing observation cannot be promoted. A difference must retain
its first unequal observation. Bind each enrollment to all its
ordered exercises. Verify the totals by subtracting the old operation
list from the current one by ID and mechanic and checking each new
source. Preserve all other measured, blocked or untested scopes.
