# T633 · Installed sim-124 qualification

Build [sim-124](../../../reproduction/sim-124.md) in a new directory.
Use the [paired runner](../../../../tools/differential/README.md)
with the 1,930 [T630 recordings](../T630/README.md) and both arms
of [T631](../T631/README.md) and [T632](../T632/README.md).
Keep [script identities, recording hashes and horizons](recordings.tsv)
fixed. Compare sim-123 and sim-124 without a diagnostic layer.

## What changed

On sim-123 automatic satellite deployment diverged at beat 43 and
failed the check at 50. The [installed correction](attachments.tsv)
recovers seven states and 22 ordered entries on each recording.
The deployment probe recovers 1,595 readings, beginning at tick 6.
Only slot 5 of the second action was sufficient for the live recovery
in [isolation](../T632/arms.tsv). The other paths are checked separately.

The XEL0209 probe recovers 51 readings, first at tick 104 on slot 6.
All ordinary live results for that unit already matched.
The [four recordings](comparison.tsv) agree on 824 states and views,
20 checks and stored reports, 16,518 ordered entries and 10,555 markers.
These 26 [observations](exercises.tsv) cover 8,355 rows. Confirm
[reads](attachments-loads.tsv) of the three actions, [first unequal
events](first.tsv) and both [effect views](focus.tsv). Each view shows
24 deployment bindings with 522 emissions and three construction
bindings with 202 emissions. The [shutdown audit](shutdown.md)
retains the out-of-window differences.

## Coverage

The [inventory](sim-124.json) covers 675 registered IDs, with 610
exercised. Of the [applicable operations](operations.tsv), 2,426
match, 100 are blocked and 3,607 remain untested. 202
candidate paths group under 170 first unequal ancestors. 98
observed action paths retain unequal channels. These are investigation
leads and do not establish additional desyncs.

The [transport suite](verified-totals.json) matches
[69 ordinary recordings](unique-ordinary.tsv) with 31,809 states
and views, 690 checks, 387,534 entries and 546 markers.
Twenty probes cover 4,385 poses and 72 projectile births.
Retain the [shared XRL0302 fault](quarantine.tsv) separately.
These local tests leave service and unrestricted simulation open.
