# T84 · Idle comparison on the creation fields

At tick 8 both disabled gameplay objects differed from their reference
in **position and orientation in the owner's frame**. For each
[eligible pair](idle-gates.tsv), the owner's position and heading matched
at [ticks 5 and 8](idle-protocol.md). Owner readings at 8
agreed between arms. Both objects had the expected owner as parent
and launcher. URL0001 supplied events only.

The [event records](idle-events.tsv) agreed between arms on every
sampled tick. Each move was accepted at 9. Each owner and object
remained present and correctly linked through tick 60. None of the
objects activated. The owners reported no attacks or building.

| Owner | Moving ticks | First idle after move | First idle with order complete | At 60 |
| --- | --- | ---: | ---: | --- |
| UAL0401 | 10–48 | 49 | 50 | Complete |
| URL0402 | 10–60 | Unobserved | Unobserved | Pending |
| URL0001 | 10–52 | 53 | 54 | Complete |

## Movement and file effects

Movement and [walk sensitivity](intervals.tsv) have different boundaries.

* UAL0401 and URL0402 began moving three ticks before their first
  walk-sensitive update at 13. URL0402 was still moving at the cap.
  UAL0401 remained sensitive through 54, including the five ticks
  with idle and completion both true from 50 to 54. Its final six live
  differences involved the model alone.
* URL0001 began moving two ticks before its first walk-sensitive
  update at 12. Sensitivity continued through 58, again including
  five ticks with idle and completion both true. Substitution 02C
  left the URL0001 key unchanged against R.

Of 137 live updates previously sensitive to both inputs, 125 coincided
with movement and 12 followed the last moving tick. Six of 22 live
model-only updates coincided with movement. Keep the later rows
outside this activity comparison. A movement flag alone cannot
determine the affected interval.

## Verification

Each of the four [observed passes](idle-passes.tsv) matched its own
[T76 plain control](../T76/interventions-streams.tsv) byte for byte
across states, checks, views, ordered entries and all 5,334 registrations.
The [reader](../T76/interventions-controls.tsv), replay, field and
actual model reads were verified. The only new script behavior was the
observer. All eight passes had eight ordinary warnings, one traceback,
no script error, no crash and no natural end. Total access log lengths
varied. Normalized provider data operations agreed on each field.

The isolated substitutions changed computed check 50 and preserved
check 0. Only final2 stored the report at 50. Its 01B readers exited
1 with one mismatch. The final3 02C readers exited 0. Reported
mismatches and computed differences are counted separately.

An event row applies from its tick until the next row for that owner
or through 60. The two identity columns cover the owner and linked
object. A dash in the completion column precedes the move. No spatial
value is published. Run `node --test idle-evidence.test.mjs` here to
verify the tables. The [perpendicular control](perpendicular.md) tests
whether the observed differences persist on another heading before
any new design.
