# T805 · A Neroxis field for surface movement

After T803, 22 surface ships still have no measured movement in
the [operation report](../../tools/differential/operation-progress.mjs).
Their base capabilities give Water and RULEUMT_Water. The seven
[existing fields](../reference/fixtures/T744/README.md) have a maximum
water depth of three world units at integer vertices. On those
fields the largest squares at least two units deep span 8, 14, 11,
12, 10, 13 and 10 consecutive vertices in order of seat count. That
leaves little room to set up several large vessels with independent
paths. Use a generated open-water field for a new controlled test.

## Selection and reproduction

Use the [T525 generator, runtime and isolated procedure](../reference/fixtures/T525/README.md)
with a distinct Neroxis 1.23.0 name. Keep four positions on two teams,
size 704, the published T525 integer seed and the Syrtis biome where
available. Use a terrain style with connected open water. Keep the
normal generator's own outputs without editing the terrain or its
save. Parse the resulting name, regenerate in two fresh locations and
compare all paths, byte counts and SHA-256 values. Check the actual
save area with the generated map before placing units. Record the
full name, options, settings and any rejected candidate. Scope this
as a diagnostic field. Keep the existing seven Player maps and
earlier installations unchanged.

## Placement

Use the ground and water fields from [the map format](../reference/map-contract.md).
Check the generated map hash before using a selection. Read only the
required prefix of the version 56 terrain behind preview version 2.
Require positive finite scale, a square grid, an even nonnegative
border and the enabled surface for the whole field. Reject invalid
counts and truncated fields. Coordinates run from the western or
northern edge of the full grid in world units.

For selection, search strictly inside the centered playable square.
Test integer vertices at offsets 1 through size minus 1 from its
northwest corner. The stored unsigned height times scale is ground Y.
Count vertices below surface and those at least the requested depth
below it. At each qualifying vertex find the largest square ending
there using one plus the minimum lengths at the preceding X, Z and
diagonal vertices. Reset the length to zero at other vertices.
Use increasing Z then increasing X, keeping the first maximum. Report
side length in vertices and inclusive minimum and maximum coordinates.
If no vertex qualifies return zero with no rectangle. Require at least
48 consecutive vertices per side at depth four for the new field.

Test equality at the depth limit, a shallow hole, border exclusion,
translations with nonzero padding, transposed coordinates, ties, disabled
water, an undersized stream and a wrong terrain version. A square of
deep ground does not establish a valid navigation route, clearance of
props or exercised motion. Require actual path, layer, pose, command
and terminal observations before drawing conclusions about ships.
