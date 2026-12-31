# T520 · AI comparisons across three editions

Use the [sim-104 comparison](../T496/README.md) with the same
recordings and settings. Re-run each set on the pinned
[sim-106](../../../reproduction/sim-106.md),
[sim-107](../../../reproduction/sim-107.md) and
[sim-108](../../../reproduction/sim-108.md) installations.
Each row below gives the counts for one edition. The same
comparison totals hold on all three.

| Set | Recordings | Live states | Checks | Timed results | Scope |
| --- | ---: | ---: | ---: | ---: | --- |
| [T246](../T246/sim-108.tsv) | 54 | 566,688 | 11,360 | 117 | 25 terminal, 29 EOF |
| [T288](../T288/sim-108.tsv) | 54 | 606,376 | 12,150 | 277 | 46 strict |
| [T289](../T289/sim-108.tsv) | 54 | 659,136 | 13,210 | 277 | 47 strict |

The T288 and T289 tables agree with sim-104 in every field.
T289 requires private original maps. For T246, normalize line
endings to LF and remove terminal whitespace. The SHA-256 of
each state and check stream through shutdown matches its
[T496 digest](../T496/counts.tsv). EOF denotes an interrupted
recording. It cannot establish the final result.

## Historical reports

[Historical writer comparisons](historical.tsv) can vary without
changing the current state or check stream. For each case record
the number and last beat of lines beginning at the first
`DESYNC-LINE Beat` marker on each matching log line. Hash those
suffixes in order, joined with LF and no final newline. Take the
verdict from the historical recording comparison separately.

| Edition | Lines | Historical verdict | Changed line sequences from sim-104 |
| --- | ---: | ---: | --- |
| sim-104 | 11,249 | 11,247 | none |
| sim-106 | 11,249 | 11,248 | A07, A53 |
| sim-107 | 11,247 | 11,247 | A07, A42 |
| sim-108 | 11,249 | 11,247 | A07, A09 |

The observations do not determine the cause of the counter changes.
Keep the historical reports even where the current streams agree.

## Longer private stock runs on sim-108

The [T487 projection](../T487/README.md) of all 54 completions
and two capped prefixes exactly reproduces [the existing table](../T487/long-103.tsv).
Its UTF-8 SHA-256 with LF terminators is
`30a179e0dc2045202c7e3e6de8a31064808884e7cfd475b63fb9f215d032daf8`.
This includes the timed result digests. The two extra prefixes
do not count as finished games.

All 54 games agree through the terminal beat on 1,115,268 states,
22,332 computed checks and 277 army results. Of these, 42 also
match the source reports. Ten recordings lack the last scheduled
report and two have an extra report after the last live beat.
Both readers record 3,666 script faults. These controls still rely
on the original fields.
