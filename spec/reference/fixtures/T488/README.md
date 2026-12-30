# T488 · Installed sim-105 results

Run the [paired comparisons](../../../../tools/differential/README.md)
against a freshly verified [sim-105 installation](../../../reproduction/sim-105.md).
Use the existing private recordings with their original script,
engine, settings and field. Reuse the 1,462 [T483 cases](../T483/README.md)
and add 22 [upgrade runs](../T484/README.md) and 112
[ground firing runs](../T485/README.md). Verify each [script and replay
digest](recordings.tsv) against the preceding result. No layered
intervention was mounted on sim-105.

## What changed

All 798 ordinary and observed pairs agreed on common behavior through
the cap. All 1,596 comparisons matched live states, computed checks,
views, ordered entries and event markers. The [three earlier
differences](first.tsv) were all on observed attachment points.

| First earlier observation | Script tick | Field | Sim-104 unequal | Sim-105 unequal |
| --- | ---: | --- | ---: | ---: |
| UAB1302 slot 1 | 13 | Y | 16,479 | 0 |
| UEB4202 slot 0 | 14 | Forward Y | 4,785 | 0 |
| URL0101 slot 14 | 25 | X | 40 | 0 |

These counts cover the respective recordings, including later points
on other actors. The [controlled trials](../T486/README.md) separate
rest pose, play order and animation paths. No unequal state or check
was present in either arm.

The [group totals](comparison.tsv) cover 720,116 live states and views,
15,860 checks, 9,796,506 ordered entries and 5,486,377 script markers.
Seven scheduled source reports are missing. The corresponding computed
checks are included, with the missing reports retained as gaps.

## Reader tails and coverage

Twenty recordings retained strict agreement, four regained it and
four lost it. Each [new loss](tails.tsv) starts after the cap with
an extra or missing view and entry. Twenty-five pairs of reader tails
agree. Twenty-four recordings pass the full strict comparison.
Across all recordings, 11,055 view rows and 89,871 entry rows differ
after the cap. See [the changes](changes.tsv).

The [675-ID inventory](operations.tsv) counts 2,246 matched operations,
100 blocked and 3,787 untested. At least one operation was exercised
on 596 IDs. The [coverage report](sim-105.json) groups 454 structural
candidates under 370 first unequal controls. Of these groups, 73 cover
23 models loaded in T246. The 129 observed action paths with non-exact
channels remain leads. Neither a load nor a structural difference
establishes a gameplay failure.

## Transport

The [69 distinct ordinary replays](unique-ordinary.tsv) matched
31,809 live states and views, 690 checks, 387,534 ordered entries
and 546 script markers. The [20 observed recordings](verified-totals.json)
matched all 4,385 pose samples and 72 projectile births. These checks
use the recorded intervals and leave terminal outcomes open.
