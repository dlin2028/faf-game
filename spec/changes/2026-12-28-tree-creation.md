# 28 December 2026 · Register and align a split tree

Extend sim-77 for FAF 3840. The consumer is the ordinary tree
damage callback, prop creation and subsequent reclaim. This
[attachment rule](2026-12-28-simulation-attachments.md) applies
to the nine T220 evergreen group types, the 146 ordered creations
and their 21 child types. Resolve the [existing T08 order](../reference/fixtures/T08/children.tsv).
Require a positive [read](../reference/fixtures/T220/access.tsv).
The tests use synthetic trees. They supply no map placements.
Keep all earlier models, editions and tests reproducible.

## Creation

Use the [child registration measurements](../v2/data/tree-creation.tsv)
from a synthetic owner at zero translation and identity rotation.
The table contains one row per callback, in creation order within
each owner. The child first registers at the event pose. The
callback records the initial position for reclaim. The engine then
aligns the new prop by its own root. Saving only the final position
loses this distinction.

1. Match the owner and child paths to T08. For detail zero replace
   the final `_prop.bp` with `_lod0.scm`. Require a contiguous
   one-based ordinal, the existing child name with an ordinal
   suffix, parent 0 and identity owner root. Reject missing, extra,
   reordered, nonfinite or non-binary32 fields and non-unit
   rotations outside 0.000001 of length one.
2. Use registered XYZ in world units divided by the binary32 parent
   scale and rounded to binary32 for each local component. Multiplying
   back by the same scale must reproduce the measured position.
   Keep the signed registered WXYZ without renormalizing. Set rest
   and local to these values. Encode the inverse rest as follows.
3. Keep the independent tree shapes, heights and procedural spacing.
   Weight the standing group to the root. Its new child sockets
   carry no vertices. Do not move the original drawing to a measured
   position. Preserve individual tree geometry and other details.

## Preserve the decoded values

The first writer used an ordinary normalized inverse bind.
At an identity owner it changed 133 positions and 66 rotations.
At the nine placements the first error at beat 55 was −2⁻²⁵ in
the Y and Z quaternion components. The installed engine reads
the transposed stored basis, converts it to a quaternion,
conjugates it and rotates the negated stored displacement by
that result before scaling. See the pinned CAniSkel, QuaternionMath,
VTransform and Entity engine readers. Use binary32 after each
arithmetic operation. Do not fuse products and sums.

For these unweighted group sockets the fourth joint field may
carry twelve binary32 values instead of a pitch or quaternion.
The first nine are the three consecutive basis rows. The last
three are the inverse rest translation. Append zero to each basis row
and one to the translation. Keep the separate local
position and quaternion. Reject any other path, a weighted
socket or a basis more than 0.000002 from the ordinary rotation.

Start with the rotation matrix of the required quaternion.
For positive trace choose the trace from four times W squared
minus one. Otherwise use the dominant Y or Z branch with the
same rule on that component. Set the three symmetric pairs
so their signed sums or differences multiplied by the reader's
half reciprocal root decode to the required lanes. Verify all
four components. Solve the 3×3 rotation system for the negated
stored translation. For rounding near a boundary, check the
nearest five binary32 neighbors on either side in X and Y.
Use the world-height equation to solve for Z and check the
nearest two neighbors on either side. Accept only an exact
match in all three components after the engine's scaling.
Fail a slot without an exact solution. No observed entity IDs,
match ticks or map positions participate in the calculation.

## Alignment

For the 21 single-root children apply the [child-root rule](2026-12-27-child-roots.md).
Use pitch −π/2 and WXYZ (h, −h, 0, 0) with h equal to
binary32 √½. Use model translation zero for oak01 and pine07.
Use X 1.4440806239690573e−7 for dc01 and Z 1.2080556643923046e−7
for both sizes of pine06. These are model units. All remaining
translation components are zero. Apply the rest and local together.

Leave both inversions to scfa-re. It inverts the child's inverse
rest, applies the child's scale to the translation, then applies
the inverse of that scaled frame after composing the registration
pose with its owner. A single inversion of a prepared local pose
can lose low bits at the origin. The aligned columns check this
calculation. They are never spawn inputs.

## Verification

Validate registration and alignment on neutral poses and ordinary
placements at 0°, +37° and −121°. Test group damage and reclaim
without observation through beat 120. Compare state, all ordered
updates, views, checks and registration order. Include the single
eight-child case and the nine-group field. Measure the private
54-field start sweep separately. Check the existing T114, T04, T03,
T07, combat, transport, construction and launch recordings for
regressions. Prop creation on other fields remains open.
