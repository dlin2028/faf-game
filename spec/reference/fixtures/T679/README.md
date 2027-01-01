# T679 · UEF support commander under fire

Run the [assignment experiment](../../../changes/2027-01-01-support-assignment.md)
with `incomingSupportAssignment` on Syrtis Plateau. The [ordinary and
instrumented recordings](reference.tsv) share the same [schedule](schedule.tsv).
They agree through beat 380. Both have all eight [reports](checks.tsv).
The stop limit leaves the [outcome](outcomes.tsv) unresolved.
Record the [later differences](tails.tsv) separately.

## Release and selection

The [passenger](summary.tsv) attaches at 41 and detaches at 252.
[Readings](selection.tsv) remain at the last fold sample through 257.
The next poll reads zero. Neither weapon selects a moving head.
All 356 readings with the rider selected resolve uniquely to slot 9.
The [two assignments](assignments.tsv) use the same point on the
head under torso 3. Weapon 2 selects it at 261. Weapon 6 selects it
at 262. The first projectile appears at 262. The first beam hit is
at 263. Compare the [paths](paths.tsv), [six launches](shots.tsv)
and [56 contacts](contacts.tsv). The rider dies in both recordings.

## Recheck

Use `readTraces(679)(679)` from the [test helper](../../../../tests/helpers/incoming.mjs)
to expand [events](events.tsv) with the local tables for frames,
bodies, clocks, points, targets and beams. Compare all 8,047 ordered
markers and both script digests. The [support tests](../../../../tests/support-assignment.test.mjs)
check the reset and the observed target. [T680](../T680/README.md)
tests the attachment differences separately.
