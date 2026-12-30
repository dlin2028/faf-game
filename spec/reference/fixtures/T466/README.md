# T466 · Installed action controls

[Sim-102](../../../reproduction/sim-102.md) replays all 1,354
[T461 inputs](../T461/README.md) and four [rear turret](../T463/README.md)
recordings. Compare the two installed providers against each of
the [same scripts and replays](recordings.tsv) using the
[paired runner](../../../../tools/differential/README.md) and pinned
runtime. There is no diagnostic layer in either installed trial.

## Live comparisons

In the [132 batches](comparison.tsv), both arms of 679 pairs
agree internally on common behavior. Sim-102 agrees with the
reference through every live interval on all 1,358 recordings.
All 631,298 states and views, 13,892 computed checks, 8,221,230
ordered entries and all ordered markers agree. Six scheduled
reports are absent from the source recordings. Preserve that
distinction when comparing the stored reports.

| Recovered arms | First state | States | First observed point | Unequal markers before correction |
| --- | ---: | ---: | ---: | ---: |
| XRL0403 ordinary and probe | 83 | 216 | 66 | 573 |
| URA0104 turning ordinary and probe | 11 | 6 | 8 | 17 |

See the [first event](first.tsv) and [changes by recording](changes.tsv).
The untimed stopping boundary matters. Of 1,358 comparisons,
32 match through both reader tails. Fifteen retain strict
agreement, 17 recover it and three lose it. The [three losses](tails.tsv)
are extra or missing views and entries after the requested cap.
An [incomplete docking attempt](attempts.tsv) lacked the last
11 markers, including the end marker. Its 4,446-marker prefix,
live states, checks, views and entries agree with the complete
retry. The table above uses the complete retry once.

[Coverage](sim-102.json) records 408 exercised IDs. The
[675-ID operation ledger](operations.tsv) has 1,738 matched
operations, 100 blocked and 4,295 untested. There are 628
structural candidates grouped under 434 first unequal controls.
A match on this finite suite cannot settle the untested cases.

## Transport

All [69 distinct ordinary recordings](unique-ordinary.tsv)
match 31,809 live states and views, 690 checks, 387,534 ordered
entries and 546 markers. The [20 observed runs](verified-totals.json)
also match the three measurement sets of 1,879, 546 and 1,960
poses and 22, 21 and 29 projectile launches.

## Longer matches

[S28](S28.tsv) recovers all 31,284 live states, 626 checks and
eight timed outcomes through the endpoint at 31,283. The prior
record missed 502 states and differed on 6,824. [S52](S52.tsv)
recovers 15 of 19 unequal states and its only unequal scheduled
check. Four unequal states remain between checks. The
[isolated activation](../T462/README.md) and
[satellite intervention](../T467/README.md) give the separate
comparisons. The latter is outside sim-102.

Run `node --test tests/sim-102-ledger.test.mjs` to verify the
published comparisons. Private stock fields remain necessary
for these long reference runs.
