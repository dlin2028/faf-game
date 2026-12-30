# T478–481 · Coastal firing and shipyard release

Use [the paired runner](../../../../tools/differential/README.md) on
the [sim-103 installation](../../../reproduction/sim-103.md). Keep both
arms of each pair and compare each with its own closed recording.
The [results](trials.tsv) identify each script, recording and reference
manifest. A dash in the layer column denotes the ordinary installation.
The other rows identify a private two-action diagnostic trial.

## Coastal weapons

The [stationary trials](../../../changes/2026-12-30-coastal-defence.md)
cover eight weapons from both sides. The east probes observed
119 projectile calls aiming at target slot 33. The west probes
observed 96 at slot 13. All 215 produced a projectile. The
[screened firing record](../T478/reference/T478.md) includes the
sampled launch points, rotations, velocities and the unresolved
parts of each controller path.

The [first XRB2308 order](../T478/reference/deploy-failed.tsv)
used a discarded handle at script tick 10. The other three arms
were never run. Count none of these as successful firings.
The [successor test](../../../changes/2026-12-30-submerged-orders.md)
starts with the same placement. It finds the unique submerged
XRB2309 successor at tick 6 and sends the order to that unit.
The [38 observed calls](../T478/reference/T480-calls.tsv) yield
37 launches. The last west call at tick 196 has no target and
returns no projectile.

All 36 completed recordings agree on 7,236 states and views,
180 computed checks, 95,752 entries and 8,293 markers. One
scheduled report is absent from the east UAB2109 probe. Six
recordings agree through the reader tails. The other differences
after the cap total 166 views and 2,056 entries.

## Shipyard products

The [four factory pairs](../../../../tools/differential/YARDS.md)
exercise eleven previously untested water factories and five
headquarters controls. Both runs agree on 2,808 live states and
views, 64 checks and 61,040 entries. Each has 131,673 markers
including 96,057 point readings. Neither run has a strict tail
match on any of the eight recordings.

On sim-103 the first [unequal samples](points.tsv) on UAL0309
appear at script tick 14. Four slots differ on 109 samples each.
On UEL0309 six slots differ on 23 samples each starting at tick 135.
The other two factions retain ordered agreement.

The [six measured channels](../T479/reference/products/requirements.md)
specify the local inputs for an [isolated correction](../../../changes/2026-12-30-yard-products.md).
The [two action files](intervention.tsv) recover all 574 point
readings with no observed change to live state. This demonstrates
a pose discrepancy. The test established no simulation desync.

Check the generated scripts and published measurements with
`node --test tests/coastal-yard-ledger.test.mjs tests/differential-coastal.test.mjs tests/differential-yards.test.mjs`.
