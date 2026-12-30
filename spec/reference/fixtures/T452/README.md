# T452 · Bind the shared takeoff action only on its owner

The [shared takeoff specification](../../../changes/2026-12-30-shared-takeoff.md)
changes the generated UEA0104 model and one action used by
two carriers. See [binding counts](binding-counts.tsv),
[local inputs](local.tsv) and [world observations](world.tsv).
The shared action no longer moves XEA0306 slots 6 and 7.
The installed edition also recovers a long game with a different
roster. That game alone cannot identify the first projectile.

## Installed comparison

Run the [differential suite](../../../../tools/differential/README.md)
on the [sim-99](../../../reproduction/sim-99.md) and
[sim-100](../../../reproduction/sim-100.md) installations. Retain all
[T449](../T449/README.md) inputs. Append T445, T446, T448, T450 and T451
to both arms. Verify each [recording and script](recordings.tsv)
and its inclusive limit. Use the same private reference run for each
reader. Compare ordinary and probe runs separately. All 674 pairs
preserved the live comparison.

| Verdict | Sim-99 | Sim-100 |
| --- | ---: | ---: |
| Live | 1,348 | 1,348 |
| Live and ordered | 1,346 | 1,348 |
| Through the reader tails | 20 | 34 |

Both readers matched 629,728 states, the same number of views,
13,852 computed checks and 8,204,518 entries. The two
[first differences](first.tsv) in the prior shield probes began at
tick 30 on XEA0306 entity 1048580, slot 6, X component. All
2,640 active and 280 inactive differences recovered. See the
[verdict changes](changes.tsv) and [cohort totals](comparison.tsv).

Seven [initial attempts](attempts.tsv) lacked the terminal marker.
Two also lacked earlier markers. Their available script markers
form exact prefixes of the completed retries. The live states,
checks, views and ordered entries are identical through each cap.
Count only the completed runs. Six scheduled reports are absent
from the source recordings. Sim-100 still differs on 8,737 view rows
and 67,087 entry rows beyond the live limits. The [tail changes](tails.tsv)
include nine strict regressions and 23 recoveries. State and check
tails agree. These tests do not establish replay interchangeability.

## Transport and longer games

Across the [69 distinct ordinary recordings](unique-ordinary.tsv),
all 31,809 states, 690 checks, 31,809 views, 387,534 entries and
546 markers matched. Count overlapping runs once. The first
arrival/xsl0001 attempt was incomplete. The repeat matched.
The separate [observer runs](verified-totals.json) match 1,879 arrival,
546 mixed-load and 1,960 release points, with 22, 21 and 29
projectile births. All 252 mixed-load differences recovered.

The [alternate rosters](stock.tsv) keep S24 at 19,420 states,
389 checks and six timed outcomes. S34 recovers at 26,421 and
matches all 29,692 states, 594 checks and four timed outcomes.
See [T455](../T455/T455.md) for the first changed creation
counts and the limits of the attribution.

## Coverage

The [coverage report](sim-100.json) covers 675 IDs and records
404 exercised IDs. [Operations](operations.tsv) count 1,733
matched, 100 blocked and 4,300 untested. The 718 structural
paths in 473 groups and 135 observed action paths with unresolved
differences remain leads. The verdicts apply to the listed trials
only. Further scenarios and longer games can expose new failures.
