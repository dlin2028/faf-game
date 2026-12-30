# T446 · Second passenger via ferry beacon

Use the [two-point command sequence](../../../changes/2026-12-30-ferry-route.md).
Generate `ferryRoute` for UAA0107 and `ferryRoutes` for the nine
remaining carriers. Keep the ordinary case before its probe. The
two independent capture sets are `pilot` and `fleet`. Each
`queue.tsv` interval includes both endpoints. [Probe credit](probe-credit.tsv)
joins the two legs by route and actual actor. [Outcomes](outcomes.tsv)
keeps delivery, return after delivery and empty return after landing
separate. A dash indicates an unmet threshold.

## Two-point control

At tick 101 the carrier had two type 17 entries. A unique first
beacon was present at (112,16,84). At 140 the second UEL0101 took
a load order to this beacon. Its queue and waiting flag changed
at 141. The [pilot](pilot/queue.tsv) shows the second rider
still waiting for six ticks after detachment. Check membership,
parent and the callback before crediting transport. Clearing the
carrier at 950 took effect at 951. The beacon was absent from
the script observation at 952.

| UAA0107 leg | Attached | Moved | Arrived | Detached | Delivered | Empty return |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Preloaded scout | 40 | 112 | 148 | 177 | 189 | 221 |
| Beacon request | 265 | 277 | 315 | 339 | 351 | 379 |

Across ten carriers all delivered the first passenger, returned,
picked up and released the second, then returned empty. Only
UAA0107 met the second delivery threshold. Both XSA carriers
reached the destination radius, but their second riders landed
outside it. The common markers agree across 10,010 paired live
states and 46,080 common observations. The 1,917 occupied
samples contain 5,137 path points. Rotation columns in the
body samples are directly observed. Per-slot rotations in
`static-rotations.tsv` are derived only on corroborated static paths.

## Independent marker

The [marker layer](layers.tsv) over sim-98 reproduces all 20
[recordings](trials.tsv) through 1000, including 20,020 states
and views, 420 numerical checks, 223,444 entries and 101,131
observations. Every job read the [same model](beacon-loads.tsv).
After cutoff there are 146 view and 1,168 entry differences.
No job matches both tails. This is a controlled comparison.
Use the installed provider for edition results.
