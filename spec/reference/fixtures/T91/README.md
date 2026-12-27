# T91 · Separate prop updates from reclaim and construction

The [timing results](timing.md) include the [first rejection and revised boundary](boundary.md).
The [authored event test](method.md) specifies a new timing comparison.

The first unequal **prop update** predicts where the tree-only test
diverges across the 54 historical openings. [T89](../T89/survey.md)
tests that explanation on sim-32, including the nine unequal states on
SCMP_001 at beats 55 through 63. Both providers use the original field.
This offline analysis supplies neither a model recipe nor a standalone map.

## Compare the same openings

Join [T29](../T29/only.tsv) to [T22](../T22/stock/reach-isolated.tsv)
and [T25](../T25/repeat.md) by recording and scenario. Add the first
unequal prop update in each T20 army projection by scenario. Use
`prop_update` even if a different type changed earlier.

* Both [army 0](../T20/view0.tsv) and [army 1](../T20/view1.tsv)
  predict T29's first unequal state in every case, including 19 with
  no prop or state difference. All 35
  changed starts begin with an `e2` prop update. In 34 this precedes
  the first army 1 unit creation in the T22 window of beats 50 through
  75. SCMP_007 has no such creation. The isolated revised UAL0001
  matched throughout. This excludes that creation shift as the common
  cause. An earlier commander action remains possible.
* On SCMP_001 the earlier [civilian substitution](../T20/substitutions.tsv)
  changed family 5 at 1 and the check at 50. Its first difference
  against the complete sim-5 candidate was at 55. In
  [T22 full](../T22/stock/reach-full.tsv) the unit and projectile
  creations agree at 66 and 67. T22 full and T29's isolated trees
  each yield nine changed states, nine changed army 1 packets
  and 1,725 changed entries starting at 55. T29 used nine parent and
  eleven child paths. The [converse](../T29/except.tsv) recovered
  every reference state and packet on all 54 starts.
* The T02 summaries in T25 for sim-9, 10, 11, 13, 14 and 28 match,
  including the first unequal value. [Sim-14 and sim-28](../T25/compare-14-28.tsv)
  also have matching whole reader files. All 108 checks at 0 and 50
  agree even with 486 unequal live states through 75. These starts
  cannot establish a natural end or explain T03.

Equal [T08](../T08/children.tsv) path sets do not predict activation.
Using the [T29 selection](../T29/README.md), SCMP_023, SCMP_040 and
X1MP_004 read the same five selected paths. Their first differences
were absent, 31 and 55 respectively. SCMP_030 and SCMP_033 share
another five paths but first differ at 57 and 55. A data read alone
cannot identify a split or an actor.

## Observe the lifecycle

Use the [T28 method](../T28/method.md). Keep script ticks and publication
beats separate. Compare every state and scheduled check, including
missing records. Pair packet entries by beat, lane and entity ID.
Compare clean and observed readers before using public samples.

1. Check the ordered child IDs against [T08](../../../changes/2026-12-24-children.md).
   Compare parent deletion, child creations and child updates separately.
   In T28's delayed quiet splits, changing just the group or just the
   children changes the updates at 100 without changing public play.
   In [T20](../T20/substitutions.md) the SCMP_020 group arm failed
   check 50. Child-only and combined substitutions passed that check.
2. In all six delayed T28 split queues the group and combined arms
   first differ at `e2` on 100. The first `e5` difference shares the
   number of the first Reclaiming tick, even in the queue with identical
   measured play. Family 5 alone does not identify an actor. Child-only
   changes stop at `e2` in the packet entries.
3. In all five queues with changed play the first unequal erasure
   `x2` and unit update `n0` share the number of the first unequal
   inventory and offer tick. The first unequal cumulative credit follows
   one tick later. Do not assume inventory always changes first.
   [T72](../T72/comparison.tsv) shows an earlier action difference in
   `ohold` at 227, before inventory at 229. [T54](../T54/findings.md)
   observed changed time before the cost query without extra movement.
   Neither tested spacing change recovered the five sequences.

## Test a timing prediction

For each erasure at beat *k* in the completed D and O split queues,
one child leaves inventory at tick *k*. Cumulative mass and energy
increase at *k* + 1. [T28 events](../T28/events.tsv) and
[observations](../T28/observations.tsv) agree for all 195 removals
across six queues and five arms. All 78 removals in the twelve
[T70 split readings](../T70/samples.tsv) reproduce the inventory
and credit timing. T70 supplies no erasure lane. Repeated controls
count as readings of the same scene.

Compare ordered lists of changes after the order. Carry unchanged
samples forward. Keep deletions and installment payments separate.
The early D quiet split lost its inventory at tick 53 without payment
after deletions at beat 52. The intact D root earned credit starting
at 126 before removal at 130. Run `node --test join.test.mjs` here to
repeat the [offline joins](join.test.mjs).

## Independent falsification

Follow [T89 isolation](../T89/isolate.md) first. Compare GC against V
and M, and W against R, on every beat. Failure leaves another input or
interaction open. A repeat on SCMP_033 tests transfer across editions
only. T20 already exposed that start. A new construction shift predicts
changed creation beats in the [T22 comparison](../T22/stock/README.md).
Record any earlier unit, army or unprojected change separately.

For fresh tests freeze the inputs before play. Keep the
[T28 restrictions](../T28/README.md), sim-32 products, matched empty
mount and separate group, child and combined arms. Use two new
authored headings and a separate reserved site and heading.

* First use D on a new synthetic field. Repeat its quiet split with
  the damage event moved from tick 100 to 113. Keep creation at 92 and
  stop at 160. Predict five child creations and first unequal `e2`
  at the split in both cases, with matching inventory and no payment.
  A difference fixed to 100 would reject event timing. Compare the
  intact passive and single-child controls independently.
* Reserve a family outside the T28 and T70 scenes from T20's SCMP_033
  `groupB`, T08 `tund_pine01_group2`. Use the reserved site. Split
  at 113 and compare quiet with ordinary reclaim at 133 through 360.
  Predict 14 children in T08 order, counts 4, 4 and 6 by first type
  appearance. Predict equal child-only public samples and an initial
  prop update difference before any order. Test the one-tick credit
  rule on the new queue. Multiple installments falsify its extension.
  If requests differ or work stalls, record that boundary separately.

Reject attribution on a failed control, missing expected read or
sample, new fault or unintended input change. Stop on the first contrary
observation. Do not tune a heading, delay, model or layout to a result.
Keep only aggregate observations and screened comparisons.
