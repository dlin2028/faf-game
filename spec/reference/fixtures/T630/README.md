# T630 · Installed sim-123 qualification

Build [sim-123](../../../reproduction/sim-123.md). Use the
[paired runner](../../../../tools/differential/README.md) on the
1,926 [T625 recordings](../T625/README.md) and both arms of
[T626](../T626/README.md) and [T629](../T629/README.md).
Keep the [recorded script and replay identities](recordings.tsv)
and the original live limits. Compare the historical installation
with sim-122 directly, without an override.

## Torpedo launches

The [first unequal events](first.tsv) on the earlier installation
depend on the observer. The state differences are present on both
arms. The [installed correction](attachments.tsv) recovers all four
live results and all 2,073 unequal markers, including 1,843 points.

| Trial | First state beat | First observed difference | First ordinary difference |
| --- | ---: | --- | --- |
| URS0201 water entry | 187 | Tick 184, slot 11 X | Tick 220, UAB0103 health |
| XRL0403 activation | 78 | Tick 15, slot 25 forward X | Tick 112, XRL0403 health |

All 920 states and views, 22 checks, 12,806 ordered entries and
5,764 markers in the four [comparisons](comparison.tsv) agree.
Within those recordings each URS0201 run [reads](attachments-loads.tsv)
its changed action twice. Each XRL0403 run reads its changed action
once. The 42 [observations](exercises.tsv) cover 6,004 event rows.
All earlier live results agree. See the [separate shutdown
comparison](shutdown.md) for differences past the live limits.

## Remaining scope

The [operation table](operations.tsv) covers 675 registered IDs.
610 have observed operations. Of the applicable operations, 2,425
match, 100 are blocked and 3,608 are untested. The [inventory](sim-123.json)
retains 202 candidate paths grouped at 170 first unequal ancestors
and 98 observed action paths with unequal channels. These counts
identify cases to investigate. They do not count desyncs.

The [transport suite](verified-totals.json) separately matches
[69 ordinary recordings](unique-ordinary.tsv) with 31,809 states
and views, 690 checks, 387,534 entries and 546 markers. The 20
probes match 4,385 poses and 72 projectile births. Keep the
[shared XRL0302 activation errors](quarantine.tsv) outside that set.
These local checks leave service and unrestricted simulation open.
