# Death animation channels used by gameplay

Use the [land death probe](../reference/fixtures/T460/README.md)
and [navigation contract](2026-12-30-navigation-target.md).
Implement these changes as an edition following sim-101. Preserve
all earlier generators, action durations, bindings outside the two
paths, models, independent geometry and controls. Check the underlying
measurements against the V2 roster, local poses and channel digests.

## Plumes and area calls

On XRL0403 use group 341 on the resolved XRL0404 model. Replace
the single root channel in place. Append the 12 measured descendants
in ascending numeric order as specified by the [13-channel trial](2026-12-30-s28.md).
Preserve the measured selector XRL0403 at 0. Resolve all other
names by the existing model table including the four upper and four
lower leg segments. Apply the supplied signed local samples at the
unchanged 76 instants. Do not substitute individual world positions.
Verify that the resulting action is byte-identical to the tested
[full intervention](../reference/fixtures/T460/intervention.tsv).

Check group 341 against every sampled center, launch and next-tick
velocity. Require all five checks and 201 live states in each arm
of T460. In particular, slot 33 supplies the final launch while
the hip and knee paths are necessary for measured area effects.
Keep the initial no-contribution phase, fractional trajectory and
final hold explicit. No change to aim or random number generation.

## Navigation

Use the additional group 411 channels only after the [S28 prefix](2026-12-30-navigation-target.md)
demonstrates the check recovery. Keep the matching root from the
generated action. Resolve the measured Torso selector at numeric slot 1
where the earlier inventory records an unnamed parent. Preserve
Turret at 2. Append only those two channels. Do not transfer to
other death variants without separate evidence. Require a matching
signed target orientation as well as position even if rounding XZ
alone recovers a particular path. Test a swapped parent, changed
quaternion sign, or changed clock as a negative control.

## Verification

Verify the isolated changes first. Rebuild independently from the
specification. Require one or two changed generated actions, exactly
the set admitted above. Require the ordinary installed S28 run to
report the first remaining state and check differences, matched
outcomes and any tail changes. Test all prior focused failures and
ordinary regression sets. Keep recorded cases with different writer
conditions separate. Do not count a short prefix as an outcome.
