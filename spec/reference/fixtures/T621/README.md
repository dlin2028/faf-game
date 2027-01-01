# T621 · Installed sim-121 qualification

Use the [sim-121 recipe](../../../reproduction/sim-121.md) and
[paired runner](../../../../tools/differential/README.md).
Preserve all 1,918 [T614 recordings](../T614/README.md) and add the
ordinary and observed trials from [T617](../T617/README.md),
[T618](../T618/README.md) and [T620](../T620/README.md). The historical
installation reads the original recordings without diagnostic overrides.
The [per-case list](recordings.tsv) binds each script, recording, batch
and limit. The [comparison](comparison.tsv) uses the earlier sim-120
read of the same recording.

## Damage effects

The [three first differences](first.tsv) are resolved. UAL0303 accounts
for 1,272 readings, two structures for 135 and four mobile units for 181.
The six [installed reads](attachments.tsv) agree on 1,108 states and
views, 26 checks, 100,326 ordered entries and 25,908 markers. They
[load](attachments-loads.tsv) all eleven changes. All 53 requested
[observations](exercises.tsv) agree across 5,998 rows. A loaded action
alone cannot prove that a particular controller affected a reading.

All 1,924 recordings in 962 pairs match through their live limits. There
are no new live or ordered differences. The three corrected comparisons
were diagnostic events. All three ordinary controls already agreed.
The [shutdown audit](shutdown.md) preserves the stricter verdicts.

## Remaining scope

The [coverage table](operations.tsv) covers 675 registered IDs.
610 have observed operations. Of the applicable operations, 2,417
match, 100 are blocked and 3,616 are untested. The [inventory](sim-121.json)
retains 249 candidate paths grouped at 215 first unequal ancestors
and 100 observed action paths with unequal channels. These counts
guide further tests. They do not predict the number of desyncs.

The [transport suite](verified-totals.json) separately matches
[69 ordinary recordings](unique-ordinary.tsv) with 31,809 states
and views, 690 checks, 387,534 entries and 546 markers. Its 20
probes match 4,385 poses and 72 projectile births. Keep both
[shared XRL0302 activation errors](quarantine.tsv) outside that set.
These local checks leave the service and unrestricted simulation
requirements open.
