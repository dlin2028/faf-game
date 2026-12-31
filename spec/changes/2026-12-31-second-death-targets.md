# T514 · XEL0305 targets during the second death action

Recheck the [T468 held targets](../reference/fixtures/T468/pair/README.md)
at the target getter on sim-108. The earlier [land edition](2026-12-30-land-edition.md)
left group 308 out of its changed actions. A measured retained target
on its own does not establish a getter read, steering or damage.

## Required behavior

Use the flat T305 field, seed 9821 and cap 200. Keep the ordinary
T343 `fire-3840-1-e23f61a1cd2b-a` schedule, including automatic fire
and natural death. For the paired observation add the T468 target
probe from script tick 124 through the last sample at 198. Preserve
the original spawn, health and termination markers. Compare the same
native recording on the pinned reference and installed candidate
within each arm. Verify that the observer leaves common behavior
unchanged. Both arms must actually load group 308.

For each live projectile, compare target position when available,
flight XYZ, WXYZ and velocity at the same tick and entity. Distinguish
absence from a zero coordinate. Preserve launch order and victim
body, health, death and controller times. At script tick 140 compare
the seven retained targets to completed frame 139. Check both banks
where a single completed pose spans successive script observations.
Use the fractional phase, including the binary32 value just above 12.
Separate getter agreement from any demonstrated effect on trajectory.

## Controlled change

Use [T468](2026-12-30-death-targets.md) group 308 only. Check that
the installed action still hashes to
`998a2868223748302be1f397fd4245f11b92eb4410c1db8c70d6891c0366ab8a`.
Replace the existing root channel at numeric slot 0. Append 1 and 4
in that order, with parents 0 and 1. Use the signed local XYZ and
WXYZ columns in the [screened table](../reference/fixtures/T468/pair/values.tsv)
via the [input bindings](../reference/fixtures/T468/pair/inputs.tsv).
Preserve the root name XEL0305, duration, sample rate, other channels,
existing model and scale word `3d810625`. Follow the same interpolation,
unscaled rest and ordered parent composition as T468. Verify each
input column and the independent 6,616-byte [action](../reference/fixtures/T468/intervention.tsv).

Run first without a layer and then with only this action. Reject any
unexplained row, unrelated changed file, unmatched load, altered native
state, changed launch or common observation, or loss of a previously
matching target. Keep the group 307 and 309 cases as controls. Report
any missing scheduled report or shutdown difference independently.
Keep pose differences separate from demonstrated live desyncs.
