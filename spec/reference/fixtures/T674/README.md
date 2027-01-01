# T674 · Installed sim-129 qualification

Build [sim-129](../../../reproduction/sim-129.md) independently.
Confirm the [four changes](../../../reproduction/sim-129-changes.tsv)
and verify every file before and after the run. Use the same inputs
as [T667](../T667/README.md) plus sixteen recordings in two new
[batches](recordings.tsv). Use [synchronous logging](../T654/README.md).
No intervention is mounted on either installed reader.

## Target acquisition during release

In [T672](../T672/README.md), weapon 2 selects slot 6 on the Cybran
commander at tick 261. The shot at 262 uses the moving left arm.
Restoring that motion corrects both the ordinary and instrumented
recordings. Together they previously differed at 82 states, two
checks and 112 ordered entries. Both earlier attack controls remain
in agreement. [T670](../T670/README.md) still matches on live state.

The eight probes now match all 10,496 [previously unequal events](first.tsv).
The [sixteen primary recordings](focus.tsv) cover 6,096 states, 128
checks, 217,826 entries and 60,206 markers. They include 42,297 point
readings, 4,484 target readings and 71 births. One early Aeon probe
lacks a report at beat 350. Its [separate repeat](../T670/repeat-reference.tsv)
includes that report. Keep both attempts. The [per-case totals](attachments.tsv)
use only the primary recordings. All sixteen load both [changed actions](attachments-loads.tsv)
for their rider. The [52 operation observations](exercises.tsv) include
repeat coverage.

## Playback

All 2,088 [comparisons](comparison.tsv) agree through playback. The
[shutdown analysis](shutdown.md) separates missing reports from later
differences and repeats each pair whose strict verdict changed.

## Coverage

The [inventory](sim-129.json) covers 675 registered IDs, with 610
exercised. Of the [applicable operations](operations.tsv), 2,592
match, 100 are blocked and 3,441 remain untested. 199
candidate paths group under 170 first unequal ancestors. 94
observed action paths retain unequal channels. Test these candidates
at actual consumers before inferring any play differences.

The [transport suite](verified-totals.json) matches
[69 ordinary recordings](unique-ordinary.tsv) with 31,809 states
and views, 690 checks, 387,534 entries and 546 markers.
Twenty probes cover 4,385 poses and 72 projectile births.
Retain the [shared XRL0302 fault](quarantine.tsv) separately.
These local tests leave service and unrestricted simulation open.
