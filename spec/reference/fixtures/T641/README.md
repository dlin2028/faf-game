# T641 · Installed sim-126 qualification

Build [sim-126](../../../reproduction/sim-126.md) in a fresh directory.
Keep the [T639 recordings](../T639/README.md) and add the four
[T640](../T640/README.md) and two [T642](../T642/README.md) recordings.
Compare the installed sim-125 and sim-126 readers with no overlay.
Use the same pinned Syrtis field for every applicable case. Retain
the [script, recording and manifest identities](recordings.tsv).
Repeat with [synchronous logging](../T654/README.md). Reject an
incomplete event log even when the other streams agree.

## Water transition under fire

All six [live failures](changes.tsv) disappeared. Two different
effects of the same rear chain were observable. In the early beach
case the incoming torpedo reads an incorrect moving target at tick
194. In the delayed case the ship fires from a displaced rear muzzle
at 187. On Syrtis the rear projectile first touches terrain at tick
192 in the reference and at 193 in sim-125. The observed arms first
differ at script tick 184 on the beach and 179 on Syrtis. See the
[first operation](first.tsv) and [action loads](attachments-loads.tsv).

| Recording pair | Unequal states before | Unequal entries before | Unequal markers before |
| --- | ---: | ---: | ---: |
| Beach, tower at 160 | 60 | 60 | 131 |
| Beach, tower at 183 | 10 | 20 | 118 |
| Syrtis | 14 | 48 | 1,234 |

The [six reads](attachments.tsv) now match 1,518 states and views,
36 checks and stored reports, 31,158 ordered entries and 5,764 markers.
The 78 [exercises](exercises.tsv) cover 4,654 rows. See the
[complete comparison](comparison.tsv) and [shutdown results](shutdown.md).

## Coverage

The [inventory](sim-126.json) covers 675 registered IDs, with 610
exercised. Of the [applicable operations](operations.tsv), 2,429
match, 100 are blocked and 3,604 remain untested. 199
candidate paths group under 170 first unequal ancestors. 96
observed action paths retain unequal channels. These are investigation
leads and do not establish additional desyncs.

The [transport suite](verified-totals.json) matches
[69 ordinary recordings](unique-ordinary.tsv) with 31,809 states
and views, 690 checks, 387,534 entries and 546 markers.
Twenty probes cover 4,385 poses and 72 projectile births.
Retain the [shared XRL0302 fault](quarantine.tsv) separately.
These local tests leave service and unrestricted simulation open.
