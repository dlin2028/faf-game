# T376–383 · Factory placement and upgrade observations

The [industry plan](../../../../tools/differential/INDUSTRY.md)
reproduces 17 pairs on the flat and beach fields. Keep the first
three pairs together as T376 and the other 14 as T377. T378–382
reduce these recordings and compare temporary interventions.
Use the [reduction commands](../../../../tools/differential/INDUSTRY-ISOLATION.md)
and the same provider, engine, scenario and ordinary inputs as the
source. Keep each recording unchanged across treatments.

## Installed baseline

The candidate is sim-93, manifest
`59eef8bb1cf28f90512bec1639194b33d8daf29cd6aae499395e697333943be5`.
In [trials.tsv](trials.tsv), arm 93 denotes this installation alone.
The other arms are disposable model changes. The recording, script,
screened reference manifest and layer have separate SHA-256 columns.
IDs ending in a use the ordinary script. IDs ending in p use its probe.
Live includes the initial state and the cap. Ordered comparisons cover
the scripted events, including the probes when present. Strict also
checks tails. Preserve mismatches after the cap separately.

| Group | Trials | Live equal | Ordered equal | States | Checks | Native mismatches |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| T376 and T377 | 34 | 28 | 21 | 45,634 | 946 | 160 |
| T378 short reductions | 8 | 4 | 4 | 808 | 24 | 8 |
| T379, T380 and T382 long reductions | 8 | 2 | 4 | 11,208 | 232 | 152 |

All pairs retained live behavior within each provider. All scheduled
checks were available here. No baseline pair matched every tail.
[Route observations](routes.tsv) agree on 67 completed products and
one deliberately held upgrade. Repeated sites are retained as separate
observations. Even with identical product histories, 7,990 states and
17,674 entries differ in the 34 main trials.

## Isolating the first failure

* At X 52 [UEB0304](../T379/requirement.md) differs at state 5 on
  neutral entity 5ff00000 before the order at tick 12. Changing the
  root alone moves the first unequal update to state 13 on child
  00000002. Slot 4 alone leaves state 5 unequal. Correct both to
  restore both short trials. Neither single gate nor both gates help.
* At X 100 [URB0304](../T380/requirement.md) first differs on child
  00000002 at state 13. Slot 18 suffices for both short trials.
  Correcting the other locals leaves both unequal. In the four-site
  test UEB0304 alone moves the failure to URB0304 product 00000006.
  URB0304 alone leaves the state 5 failure. All three changes together
  restore all six T376 live streams, including the held control.
* The [two departing units](../T381/requirement.md) remove 395 and
  869 remaining short probe differences. At full duration the revised
  pairs still differ on 29 and 86 point observations respectively.
* In [flat-2](../T382/isolation.md), XSB0304 slot 4 alone restores
  both original live streams. Changing only the other differing locals
  leaves both failures and 48 native mismatches. The first child seen
  at the factory pivot at script tick 13 moves to the socket in
  completed state 13. The next scripted observation is tick 14.
  The UAB0304 control passes live without changes.

These four slot changes account for the six observed live failures
of the main set in isolated trials. They have yet to pass a new
installation together. The independent shape, orders and selection
rules stayed unchanged. The [anchor](../T378/anchors.tsv),
[stage](../T378/stages.tsv) and [effect](../T378/effects.tsv) tables
record the first group's placement measurements.

## Broader coverage

Combine the 34 main trials with the 318 existing trials using the
[comparison procedure](../../../../tools/differential/README.md#combine-measured-batches).
Exclude all reductions and layers from this baseline. Among 352
trials, 346 matched live, 339 matched ordered events and 10 matched
strictly. The 160 native mismatches were all in the factory set.
Two other recordings lack scheduled final packets, shield-on-a at
300 and ride-late-p at 350. The available live streams agree. Keep
these two checks open.

315 of 675 IDs have exercises. Of 6,133 applicable unit and operation
combinations, 1,167 match at the operation level, 100 remain blocked
and 4,866 remain untested. These include 33 of 85 factory and 37 of
69 upgrade operations with matching results. Check positions and
live streams separately.

[Numeric coverage](coverage.tsv) counts 668 IDs with known layouts.
The other seven have no inferred slots. Across 8,085 slots, 2,798
matched, 426 differed and 4,861 have no sample. 314 owners were
sampled. Of 5,127 case and slot comparisons, 590 differ, including
279 on trials with equal live streams. There are 103,736 unequal
observations among 1,327,834. The 426 unequal slots span 42 owners.
For 251 of them, a static difference exists on the path, grouped
into 108 first unequal ancestors. The loads column lists groups read
by the industry reference with at least one differing channel on
the owner. This association alone cannot establish which controller
was active. The [point contract](../../../changes/2026-12-29-sampled-attachments.md)
defines the full machine-readable output.
