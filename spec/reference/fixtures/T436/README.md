# T436 · Seven more alternate-roster games

Use [the roster rules](../../../changes/2026-12-29-stock-rosters.md)
and [case inputs](cases.tsv). Each case has a single original recording.
Compare the writer, original reader and each unmodified installed reader
through the inclusive result. [Coverage](coverage.tsv) records
source report gaps and recording hashes. The installation tables
record package selection, computed states and checks, reports,
army counters and timed results separately.

| Case | Sim-97 first unequal state | First check | Sim-98 |
| --- | ---: | ---: | --- |
| S20 | 19,571 | 19,600 | All live rows and six results, report 20,650 absent |
| S21 | 24,737 | 24,750 | All 36,212 states, 725 checks and eight results |
| Five other cases | None | None | Preserved |

[Sim-98](sim-98.tsv) matches 159,240 states, 3,189 computed
checks and 36 timed results. A total of 3,188 reports are stored.
[Sim-97](sim-97.tsv) had 923 unequal and 170 missing states on
S20, plus 11,475 unequal states on S21. S21 has a combined-build
recovery. No isolated cause is assigned.

The [S20 observation](../T438/S20-19571.md) identifies one beam
entry with unequal pose while both random cursors agree. The
[diagnostic layer](../T438/trials.tsv) over sim-97 also recovers
the long S51 recording from T414. Keep that intervention separate
from the ordinary results. The combined layer has 15 paths. Four
are read on S20 and five on S51.
