# 28 December 2026 · Remaining tree creation paths

Extend [the evergreen rule](2026-12-28-tree-creation.md) for the other
[T08 creations](../reference/fixtures/T08/children.tsv). The [T222 reads](../reference/fixtures/T222/access.tsv)
cover 31 additional groups and 42 individual types, including two
already measured on T220. Use [the new registrations](../v2/data/tree-extensions.tsv)
only with the existing 146. Require a bijection to all 655 ordered
creations from 40 models, with 61 distinct child targets. Keep older
registrations, all independently drawn plants, lower details, timings,
blueprints, selection and group IDs.

## Scales and frames

Round each scale to binary32 once. In these trials each child and its
own group have equal scale. Require the observed value at both stages.

| Family | Scale |
| --- | ---: |
| Desert cactus | .018 |
| Redrocks carotenoid and redtree | .03 |
| Desert manzanita and tropical palms | .04 |
| Evergreen birch and smaller pine06, swamp cypress | .05 |
| Evergreen dc01, oak and pine07, lava dead01, tundra pine | .06 |
| Tropical ficus | .07 |
| Evergreen larger pine06 | .08 |

Use the [published individual roots](2026-12-27-child-roots.md)
including the size-dependent exceptions on cactus, dead01 and
carotenoid01. Apply each exactly once. Do not override the existing
tundra pitch with a second turn. Check [the functional outputs](../reference/fixtures/T222/child-roots.tsv)
at the same simulation stages. Do not replace the earlier roots.

Some directions include tilt in addition to yaw. For a nonpositive
trace with a tilted dominant axis, preserve the first two diagonal
values in cyclic order beginning at that axis. Set the final one to
the difference of the first two minus the required diagonal difference.
Use the previous rule when both Y and Z diagonals are effectively
zero, with a combined absolute value at most one millionth.

When solving the stored translation, allow up to 32 adjacent binary32
values in either direction in the first two components. If height is
poorly conditioned, test the nearest three neighbors on either side of
each component of the full linear solution. Keep only frames that give
exact registration under the engine conversion. Reject a missing or
unexpected group, changed ordering, wrong type, scale, slot or read.
The previous limits still apply to reproducing sim-78.

## Verification

Compare each decoded registration, the final pose on the neutral
field and the poses in two separate placements. Check both ordinary
recordings through beat 170. Arid must detect a disagreement on
the beat-100 check even when that individual state agrees. Check
reclaim following motion and the subsequent engineer actions.
Rerun T220, the 54 private starts, the T114, T04, T03 and T07 series
and the combat, transport, build and launch trials. Report the
starts separately from independent fields and full game outcomes.
