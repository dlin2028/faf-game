# T445 · Ferry beacon and first release

Use the [order sequence and interpretation](../../../changes/2026-12-30-ferry.md).
Generate `ferryPilot` then `ferryRoster` with the
[paired runner](../../../../tools/differential/README.md). Their
measurements are in `pilot` and `fleet`. Join by case and the
ordinary or probe suffix. Each `poses.tsv` row records the two bodies
in XYZ WXYZ order followed by occupied route XYZ and forward samples.
[Static fits](seat-fit.tsv) check when parent composition alone
reproduces an observation. [Derived rotations](static-rotations.tsv)
apply only to corroborated static paths. They are distinct from
the directly sampled bodies.

The first sim-98 URA0104 ordinary trial hit a `SetMesh` fault for
`/units/urb5102/urb5102_mesh`. Qualification stopped. The original
readers and writers showed no such failure. All four [faction
bindings](beacon-model.tsv) use the same [measured path](beacon-all.tsv).
The independent [marker](layers.tsv) is the sole overlay for the
[twenty comparisons](trials.tsv). Generate it with the existing rig,
surface at detail zero and SCM writer with one bone. See the
[frozen marker test](../../../../tests/differential-ferry.test.mjs).
Each case reads the overlay exactly once.

All 20 jobs match through completed state 600, including 12,020
states and views, 260 checks, 116,184 entries and 17,628 events.
All ten pairs agree on common behavior. One job also matches both
tails. There remain 142 view and 852 entry differences after cutoff.

The [ten carriers](roster.tsv) all load, execute type 17, move,
detach, leave the rider on Land and clear. Three reach the destination
radius. Only UAA0107 qualifies for delivery at 184. No return meets
the threshold. The occupied paths cover 1,193 ticks and 3,202
ordered points. This measures a single ferry point with a preloaded
rider. Pickup from a beacon and repeated trips require another test.
