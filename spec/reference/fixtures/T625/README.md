# T625 · Installed sim-122 qualification

Use the [sim-122 recipe](../../../reproduction/sim-122.md) and
[paired runner](../../../../tools/differential/README.md).
Preserve the 1,924 [T621 recordings](../T621/README.md) and add the
[T622](../T622/README.md) ordinary and observed structure trials.
The historical installation plays back unchanged recordings without a layer.
The [recording list](recordings.tsv) binds each case to its script,
recording, batch and limit. Compare each case to sim-121.

## Opening structures

The [first difference](first.tsv) was UAB2301 entity 17, slot 5, X at
script tick 9, marker 1,052. Both [installed arms](attachments.tsv)
retain the same 126 states and views, four checks and 34,674 entries.
All 13,930 markers agree. The probe recovers 605 selected readings and
16 parent readings. Both recordings [read](attachments-loads.tsv)
the nine changed models and four actions once each. The 45
[observations](exercises.tsv) cover 5,729 event rows.
A load alone cannot establish an action's contribution to a reading.

The [comparison](comparison.tsv) matches all 1,926 recordings in
963 pairs through their live limits. The ordinary control had already
matched on sim-121. Only the additional observed comparison gains
ordered agreement. The [shutdown audit](shutdown.md) preserves the
strict verdicts and missing reports.

## Remaining scope

The [operation table](operations.tsv) covers 675 registered IDs.
610 have observed operations. Of the applicable operations, 2,420
match, 100 are blocked and 3,613 are untested. The [inventory](sim-122.json)
retains 202 candidate paths grouped at 170 first unequal ancestors
and 98 observed action paths with unequal channels. These counts
identify cases to investigate. They do not count desyncs.

The [transport suite](verified-totals.json) separately matches
[69 ordinary recordings](unique-ordinary.tsv) with 31,809 states
and views, 690 checks, 387,534 entries and 546 markers. The 20
probes match 4,385 poses and 72 projectile births. Keep the
[shared XRL0302 activation errors](quarantine.tsv) outside that set.
These local checks leave service and unrestricted simulation open.
