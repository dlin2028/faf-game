# T663 · Aiming at a landing passenger

Use the [incoming-fire specification](../../../changes/2027-01-01-incoming-landing.md)
and the `incoming` family in [the driver](../../../../tools/differential/README.md).
Run all four pairs on the pinned Syrtis Plateau field. Keep the shooter
on hold until 225 or 305 and the rider passive. Both timings detach
at 252. The observed arms follow both target and shooter through the
first release advance at 258.

Sim-127 fails all eight [recordings](reference.tsv), including the
ordinary controls. There are 618 unequal states and views, 12 unequal
checks and 858 unequal entries. The probe first sees a slot discrepancy
at 41. In the early pair the gun selects hip 4 or 2 at 261 and fires
at 262. The target elevation changes first. In the late pair the first
target comparison changes in pitch at 308. The first unequal state
is 317 on XSL0001 and 308 on UEL0001. Compare [the selections](summary.tsv)
with [the first unequal operations](../T666/first.tsv).

All 460 target observations resolve uniquely. The four probes contain
40 births and 38 damage callbacks. No microwave beam hit occurs here.
See [T665](../T665/README.md) for that case. The [control trials](../T666/README.md)
separate incorrect leg positions from the remaining orientation errors.

## Reading the evidence

Each row of [events](events.tsv) is one ordinary event or a sampled
frame. The latter retains the rider, serial and [frame index](frames.tsv).
Read [clock](clocks.tsv), [body](bodies.tsv), [point](points.tsv),
[target](targets.tsv) and [beam](beams.tsv) values by one-based key.
A route pairs each numeric slot with a point key in observation order.
A dash preserves an omitted field. Body and beam rotations use WXYZ.
Points contain world XYZ and forward. The reader in
[the regression test](../../../../tests/differential-incoming.test.mjs)
expands every marker in order and checks the per-recording digest.
T664, T665 and T668 share these exact measurements by index.
These are screened simulation observations. The installation only uses
[T666 local control data](../T666/inputs.tsv) for the corrected actions.
