# T639 · Installed sim-125 qualification

Build [sim-125](../../../reproduction/sim-125.md) in a fresh directory.
Use the [paired runner](../../../../tools/differential/README.md)
for all 1,934 [T633 recordings](../T633/README.md) and both arms
of [T636](../T636/README.md), [T637](../T637/README.md) and
[T638](../T638/README.md). Keep the recorded [commands, seeds,
replay identities and horizons](recordings.tsv). Supply the same
pinned Syrtis field to both storm cases. Compare sim-124 and sim-125
without any intervention layer.

## What changed

Creation and damage points account for 158 unequal observations,
starting at tick 5. The two XSL0401 destruction branches account for
451 and 448 more, both starting at tick 10. These [three probe
differences](first.tsv) disappear on the installed build. All six
recordings already agreed on live state and checks. The [changed
paths](attachments-loads.tsv) are three rest frames and two death
actions. The XSL0402 model is loaded in both families.

The [focused comparison](attachments.tsv) matches 1,010 states and
views, 24 checks and stored reports, 68,844 ordered entries and
8,730 markers. The 25 [exercises](exercises.tsv) cover 2,275 rows.
Check the [complete comparison](comparison.tsv) and the separate
[shutdown verdicts](shutdown.md) before reusing these results.

## Coverage

The [inventory](sim-125.json) covers 675 registered IDs, with 610
exercised. Of the [applicable operations](operations.tsv), 2,428
match, 100 are blocked and 3,605 remain untested. 199
candidate paths group under 170 first unequal ancestors. 98
observed action paths retain unequal channels. These are investigation
leads and do not establish additional desyncs.

The [transport suite](verified-totals.json) matches
[69 ordinary recordings](unique-ordinary.tsv) with 31,809 states
and views, 690 checks, 387,534 entries and 546 markers.
Twenty probes cover 4,385 poses and 72 projectile births.
Retain the [shared XRL0302 fault](quarantine.tsv) separately.
These local tests leave service and unrestricted simulation open.
