# T412 · Water-impact corrections after sim-95

Use sim-95 as the parent. Keep the same engine, action paths,
durations, controllers, map inputs, fixed tables, timers and
random source. Restrict these corrections to the relevant
[screened measurements](2026-12-28-simulation-attachments.md).
Check complete signed binary32 XYZ then WXYZ in local units.
Apply the actor scale to translations once in the simulation.
Do not interpolate final world positions or substitute a direction
for a measured rotation.

## Aircraft

At S09 state 18,719, restore the
[slot 2 attachment](2026-12-29-aircraft-water-selection.md).
The next unequal decision in that experiment belongs to XSA0303
0050009c at 21,785. The [prior skin](../reference/fixtures/T412/S09-21785-stages.tsv)
at loop 0.6000000238418579 produces world Y 16.74363136291504
at slot 3. Its water surface is 17.5. The
[generated reading](../reference/fixtures/T412/S09-21785-water.tsv)
of 17.729389190673828 takes the branch above water. The effect
offset and initial scale agree. The subsequent wait and end cursor
differ. Using the current skin also fails the exact Y check.

[Scout selections](../reference/fixtures/T407/scouts/selected.tsv)
independently identify slots 2, 3 and 6 on the first timer calls.
Restore Contrail_Right, Contrail_Left and Exhaust_03 at those
[three numeric indices](../reference/fixtures/T406/xsa236-anchors.tsv)
respectively. Require a seven-slot model and root parent 0 for
all three. Use exactly the three signed rest transforms with scale
3e2e147b. Keep the existing selectors, model surface, all other
positions and action bindings intact. Check the parent order,
reference rest, scale, actor and model against the V2 tables.
Reject missing, extra, shifted or duplicate inputs.

Reproduce the [controlled model comparison](../reference/fixtures/T406/S09-xsa236-results.tsv)
including slot 2 alone, and the full previous-skin transformation
at both decisions. Check all eleven selected calls including the four
at 6. Verify the [earlier impact](../reference/fixtures/T412/S09-17947-corrected-xsa404.tsv)
and the [18,719 prefix](../reference/fixtures/T412/S09-18719-corrected-xsa236.tsv).
A later exact prefix cannot replace the full recording.

## Ships

Apply the [four observed action changes](2026-12-29-sinking-coverage.md).
Keep the existing clip order. Replace a bound channel in place,
then append missing ones by numeric slot within each group.
Use unchanged generated names, including Lug2 on 178 and the two
named exhausts on 441. Each numbered table supplies exact signed
components for all samples from 0 through the last frame. Check
each sample count and channel digest, including the sign of WXYZ.
Use the existing controller interpolation and prior frame semantics.
Only a paired read permits binding. Preserve all remaining actions.

| Group | Affected slots in numeric order |
| --- | --- |
| 178 | 1, 2, 3, 5, 6, 16, 22, 23, 25 |
| 279 | 4, 6, 10, 11, 12, 13, 14, 20, 23 |
| 441 | 7, 8 |
| 442 | 5 |

The acceptance test compares the entire four action outputs to
the independently tested layers. Retain untouched controls including
178/8 and 178/11 under 6. Check the 309-point driver experiment,
first through fourth additional naval batches, every subsequent
choice and all existing live tests. Verify the new package using
the full T387 S09 recording, both other long AI suites, stock
and independent fields, T114, T03, T04, T07, transport, combat
and short AI cases. Report missing packets and state, check,
entry and event differences separately. No production behavior may
depend on a test name, outcome, actor ID at runtime or replay beat.

## Rechecking the same jobs

Compare two installed candidate directories against a single screened
work directory. Recompute both reports. Require the same engine
revision and tool digests, distinct installed manifests, complete
matching sets of unique IDs, identical generated jobs containing the
same script digest, identical replay and reference manifests, and the
same schedule and expected results. Reject an intervention, changed
input, duplicate, unpaired job or missing arm. Use the ordinary
and observer comparison on each side as a separate evidence check.

Report each ID's two live and ordered equality flags, first changed
operation with inputs, affected counts and strict status. Classify
unchanged passes, new failures, recoveries and persistent failures
separately for live agreement and ordered observations. An observer
effect blocks a causal inference. Preserve computed checks, missing
packets and tails even on a live pass. A changed shutdown tail
cannot be relabeled a live regression. Test an ordinary failure,
an observational failure, a regression, an observer effect and a
mismatched command or tool. Recheck T407 and the nine T408 batches
as the first installed comparisons.
