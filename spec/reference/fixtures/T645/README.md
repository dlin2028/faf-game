# T645 · Installed sim-127 qualification

Reproduce [sim-127](../../../reproduction/sim-127.md) in a fresh directory.
Retain the [T641 recordings](../T641/README.md), then add six
[T644](../T644/README.md) and four [T646](../T646/README.md) recordings.
Pin the generated Syrtis Plateau field for the cases that use it.
Compare the installed sim-126 and sim-127 readers without overlays and
retain [the recording and command identities](recordings.tsv).
Use [synchronous logging](../T654/README.md) and reject partial event logs.

## Launcher opening and reload

All five [observed cases](attachments.tsv) now agree, recovering 3,432
ordered readings. The five ordinary controls also match. The two
[changed actions](attachments-loads.tsv) affect points used by damage
effects. The [first unequal readings](first.tsv) in sim-126 occurred
without a live state difference. None of the 138 observed projectile
births changed. Keep these effects separate from a live desync.

The [ten installed recordings](focus.tsv) agree on 1,610 states and
views, 42 computed and stored checks, 71,990 ordered entries and 16,225
markers. This includes 8,610 slot observations in T644 and 386 point
reads in T646. The [90 exercises](exercises.tsv) cover 9,566 rows.
See the [full comparison](comparison.tsv), [changes](changes.tsv) and
[playback limits](shutdown.md).

Two attempts stopped on file monitor notifications during live reads.
Neither contributed a result. Preserve those attempts separately.
Both fresh whole-installation checks matched all 6,575 files under
monitoring. Run both groups again from scratch. The cause of the
notifications remains unknown.

## Coverage

The [inventory](sim-127.json) covers 675 registered IDs, with 610
exercised. Of the [applicable operations](operations.tsv), 2,429
match, 100 are blocked and 3,604 remain untested. 199
candidate paths group under 170 first unequal ancestors. 94
observed action paths retain unequal channels. Test these candidates
at actual consumers before inferring any play differences.

The [transport suite](verified-totals.json) matches
[69 ordinary recordings](unique-ordinary.tsv) with 31,809 states
and views, 690 checks, 387,534 entries and 546 markers.
Twenty probes cover 4,385 poses and 72 projectile births.
Retain the [shared XRL0302 fault](quarantine.tsv) separately.
These local tests leave service and unrestricted simulation open.
