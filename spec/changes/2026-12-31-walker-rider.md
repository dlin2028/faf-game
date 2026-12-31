# T523 · XSL0304 after the carrier sinks

[T515](../reference/fixtures/T515/operations.tsv) left the rider
case open. The [injury observations](../v2/attachments/injury-access.tsv)
include death group 428. They do not determine which groups load
after transport loss. The generated sim-111 model has a shared
parent at slot 1 for the seat point, turret and leg chains.
Whether a difference there reaches a consumer is unmeasured.

## Paired trials

Follow [T519](2026-12-31-alternate-riders.md) with the same
URA0104, Actor Lab flat field, loss tick 250, seed 9821, order
and cap 500. Use class 3 XSL0304. The families
`cargoWalker0` through `cargoWalker8` differ only in the
number of preceding scouts. Run consecutive counts from zero
until groups 427, 428 and 429 have each loaded on both arms.
Do not select a death action directly. Retain every attempt,
including any missing activation or repeated choice. Pair a
script with ordinary operations and its observed counterpart.

Watch paths 0 → 1 → 12 and 0 → 1 → 4 → 9 → 13. Observe the actual
seat and the leg slots chosen by the timer independently. Preserve
the numerically ordered union 0, 1, 4, 9, 12, 13. Confirm each
loaded virtual path and reader before inferring a controller.

| Group | Frames | Duration in seconds, binary32 | Role |
| ---: | ---: | --- | --- |
| 427 | 61 | 40000000 | first death |
| 428 | 61 | 40000000 | second death |
| 429 | 81 | 402aaaab | third death |
| 430 | 76 | 40200000 | fold |

Use [the existing observation order](2026-12-29-cargo-water.md).
Check current and preceding body transforms over hoist and release.
Keep ordinary commands, all common markers, completed states,
views, ordered entries, helper creation, timer draw order and
scheduled reports. Compare rider removal or continued presence and
separate any difference after the cap. A matching injury test or
a differing channel digest cannot determine this result.

If a difference occurs, isolate the earliest unequal consumer
and upstream input. Record exact signed local XYZ WXYZ, scale,
parent, fold phase, death phase and intermediate transforms for the
contributing paths, including the first waterline branch that
changes a draw. Compare a shared-parent intervention with all
necessary contributors on the same recordings. Reject a proposed
fix if it changes the protected controls or introduces an earlier
difference. Keep any unobserved paths open.

## First selection, group 429

Without a preceding scout, the reference and sim-111 load 429 and
430. Both lose the rider from the transport at 250. At script tick
265 the first different observation is the root X. A timer at slot
0 reads Y 12.000036239624023 on the reference and 11.999753952026367
on sim-111. With surface 12 this changes draw 13 from a wait to a
lifetime of 162. Both arms first differ at beat 272 and have five
unequal scheduled reports from beat 300. One scout repeats 429
but changes the timer slots.

Apply three independent interventions to the unchanged sim-111
death action. Replace only slot 0, then include its child 1, then
include the remaining measured contributors 2, 3, 4, 7, 9 and 13.
Use the [T521 binding rule](2026-12-31-rider-controls.md) and keep
the 81 samples and existing clock. Check both scout counts.
Keep 430 unchanged while testing 429. The fold clock has reset
by tick 256. Check pitch separately from the fold and death actions.

## Other selections

Two scouts select group 428. All live states agree but the
observed arm differs on 1,193 markers. Its root is already correct.
Three scouts select 427, with 169 unequal states from beat 274
in each arm. Both first differ in observed control X at tick 265.
Apply these additional trials with the existing model and fold.

| Group | Root-only trial | Parent trial | Complete slot list |
| --- | --- | --- | --- |
| 427 | 0 | 0, 1 | 0, 1, 2, 3, 4, 8, 9, 13 |
| 428 | unchanged | 1 | 1, 4, 5, 6, 9, 11, 13 |
| 429 | 0 | 0, 1 | 0, 1, 2, 3, 4, 7, 9, 13 |

Keep any existing track at its original index, appending the
remaining contributors in increasing slot order. Keep slot 12
inherited from slot 1. Check paths by actual input name, especially
427 and 428 with the same frame count. Compare the complete list
across all four pairs. Earlier 429 interventions also test the
same list on that group alone. Require equality with those runs
through the cap.
