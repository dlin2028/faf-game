# Align the children of a split pine

[T89](../reference/fixtures/T89/findings.md) isolates group and child
models on five map starts. [T91](../reference/fixtures/T91/timing.md)
separates a quiet split from one followed by reclaim work. The first
testable child correction concerns the three Tundra pine sizes on
SCMP_030 and SCMP_033. Their grouped parent is a separate input.
Use sim-38 and the same pinned scfa-re and FAF 3840 packages.

## Functional requirement

After group damage the scripted split creates each child at its
current marker. It applies the inverse of the child's root before the
marker in world space. On all three children the position stays at
the marker. For orientation compose the marker's scalar-first
quaternion with an X quarter turn `(h,h,−0,−0)` on the right, where
`h = binary32(√½)`. Preserve the engine operation order. Do not
normalize the product. The separate native split path is outside this
test.

On 27 December 2026 a specification reviewer verified this behavior
analytically for the [T08](../reference/fixtures/T08/children.tsv)
children `tund_pine01_s1`, `s2` and `s3` under
`/env/tundra/props/trees/`. The pinned scfa-re CreatePropAtBone
path queries the cumulative inverse rest frame. The three controllers
use scale 0.06. In an independent example, a parent at (48,16,48)
with WXYZ (0,0,1,0), scale 1/8 and a neutral marker at (6,0,−10)
would place its child at (47.25,16,49.25) with WXYZ (0,0,h,−h).

Use one negative 90° rest pitch at the child origin, with matching
local rotation. Preserve each drawing, scale, surface and group recipe.
Change only those three single-root level-zero meshes. Keep all
[T08 names](2026-12-24-children.md) and split order. Do not recover
the original relative placement of the group.

## Acceptance

Check `pquiet` and `pqueue` from [T91](../reference/fixtures/T91/method.md)
first. Preserve both recordings and hold the group fixed in each
comparison. With the same generated group, replacing the old child
inputs by the new ones should reproduce the arm with original children
and generated group. With the reference group it should reproduce
the reference on all 14 split updates. Check all later states,
scheduled checks, commands, erasures and results separately. Record
a missing test if the other assets affect the same measurement.

Check SCMP_033 and SCMP_030 under [T89](../reference/fixtures/T89/README.md)
before transferring the change to the remaining starts. Require
positive reads and no newly unequal live states or reports. Keep
extra shutdown samples separate. A successful child-only comparison
cannot establish placement of the full group or certify an original
map. The original map inputs stay outside the standalone build.
