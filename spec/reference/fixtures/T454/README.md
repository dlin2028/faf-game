# T454 · Charge emitters and shared actions

The [paired test](../../../changes/2026-12-30-charge.md) resolves the
UAB2204 weapon and its activation before the unit enters the field.
The [binding audit](control/measurements.md) covers five action files
shared by ten distinct model paths. Of 152 positive reference bindings,
140 are exact on sim-100. Twelve are missing. No extra bindings
occur on any peer. Of the ten missing on UAB2204, three contribute
to the measured charge calls. Keep the other [conditional roles](control/omitted.tsv)
separate. See the [implementation requirement](../../../changes/2026-12-30-charge-path.md).

The [reference pair](pair/native.tsv) used seed 9821. See the
[stage table](control/stages.tsv) for composition of scale,
motion, aim and body at the observed ticks. At tick 10, slot 15
first differs in forward Y at fractional phase 416fffff. The first
displaced charge is the second request at tick 20. All 24 measured
left-side charges differ in position. See [dispatch order](control/dispatch.tsv).

[Compare both arms](comparison.tsv) on installed
[sim-100](../../../reproduction/sim-100.md) and on that installation
with [one action](intervention.tsv) changed. The latter changes only
the three confirmed signed channels. Both runs of both arms agree
on all 161 live states, four checks, 161 views and 1,416 entries.
The probe recovers 438 point readings and 24 named observations.
All 12 births already agree. The post-limit views and entries differ.
A correct birth alone would miss the charge discrepancy.
