# T668 · Observing both ends of the passenger motion

Run `incomingSupports` as specified in [the expanded observation plan](../../../changes/2027-01-01-passenger-supports.md).
The four [recordings](reference.tsv) cover 1,524 states and views,
32 checks, 51,620 entries and 15,018 markers. The observed arms add
76 polls apiece. All 284 target readings resolve uniquely. The first
extra sample at 40 already sees folding, so its onset is unobserved.

On sim-127 there are 478 unequal states and views, eight unequal
checks, 718 unequal entries and 7,256 marker differences. The
[stance trial](../T666/arms.tsv) fixes all live streams but leaves
1,638 point differences. Including the lower chains during fold recovers
all sampled observations. See [the first readings](../T666/first.tsv)
and restore [events](events.tsv) with [the T663 tables](../T663/README.md).
This case distinguishes the interventions at the pose consumers.
It establishes no additional live failure after the stance correction.
