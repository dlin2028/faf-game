# T545 · Static rider corrections

Use [T544](2026-12-31-static-land.md) and the measured
[local words](../reference/fixtures/T544/rest.tsv). Keep the
sim-113 engine, existing artwork, content mounts, action order
and all unrelated bindings. No action track is required here.

UEC0001 with zero scouts first selects numeric slot 2 below
the surface on the reference at tick 275 and above it on sim-113.
Helper 28 draws a lifetime in the former case and a delay in the
latter. Both arms first differ in the completed state at beat
276 and in the scheduled check at 300. Isolate slot 2 in that model
with the other three points unchanged and repeat the two
recordings. Report later unequal points even if the checks recover.

Check the [120 actual reads](../reference/fixtures/T544/actual-timers.tsv)
against surface Y = 12 on this field. At or below that height the
next helper after scale draws an integer lifetime. Above it the
helper draws a floating-point delay. Six samples at exactly 12
on UAL0104 and UAL0304 exercise equality. These are observations
of the existing simulation. Leave the helper and surface rule
in the engine and FAF packages.
Then use the full measured set on all eligible recordings.

For every activated model below, check the [model identity,
scale, parents and aliases](../reference/fixtures/T544/plan.tsv).
Use only a path with a measured discrepancy on a scheduled
control or a simulation consumer. Apply an identical contributor
only once when more than one ID uses the model.

| Model | Numeric slots | Required parent |
| --- | --- | --- |
| UEC0001 including OPE6003 | 1, 2, 3, 4 | 0 |
| URC0001 | 1, 2 | 0 |
| UAL0104 | 4 | 0 |
| UAL0111 | 2, 5, 6 | 0 |
| UAL0304 | 4 | 0 |
| URL0111 | 6 | 2 |

Decode the seven unscaled local words as binary32 XYZ then WXYZ.
Preserve signed quaternions. Set the parent index, then compose
the model-space rest from the corrected parent and local with
the ordinary frame operation. These slots are terminal. Reject
a missing parent, child, unexpected selector, changed scale,
wrong inventory or any extra modification. Retain each slot
name, geometry, controller and passing anchor. At runtime scale
local translation once before parent composition. Check the
URL0111 chain through 1 and 2 during movement as well as at rest.

Require agreement on every scheduled sample, actual random call,
position, live state, check, view and entry in each corrected pair.
Preserve incomplete or faulty arms and out-of-window rows. Require
the full installed replay comparison and control suites including
the earlier T540 fault isolation and the longer AI recordings.
