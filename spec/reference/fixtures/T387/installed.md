# T387 · Extended stock-field games

Follow the [setup](method.md) and [reference checks](verification.md).
For the installed comparison use the [T358 reader procedure](../T358/installed.md).
Keep the exact six native recordings private. Each row identifies the
recording and manifest. Match by case and digest, since a field number
alone also names games with different settings and durations. These
games use a separate approved reference field mount.

[Sim-93](sim-93.tsv) and [sim-94](sim-94.tsv) both reached the
recorded end on S12, S45 and S03 with the same results. Only sim-94
also agreed on S46, including all 16,460 live states and the four
ordered events. The reference omits its report at 16,450. The
computed check at that point agrees.

| Result | Sim-93 | Sim-94 | Total |
| --- | ---: | ---: | ---: |
| Games matching through the end | 3 | 4 | 6 |
| Equal live states | 79,176 | 84,325 | 99,380 |
| Equal computed checks | 1,583 | 1,690 | 1,991 |
| Verified stored reports | 1,583 | 1,689 | 1,989 |
| Ordered event rows | 13 | 20 | 32 |
| Same result and beat by army | 12 | 16 | 32 |

Count equal states even after an intervening difference, keeping the
first difference and each [interval](sim-94-windows.tsv) separately.
Sim-93 lacks two states on S46. The S09 recording omits the report
at 26,300. The new edition records 300 reader desyncs across the two
unresolved recordings, down from 406 across three.

* S50 first differs at 15,627 on sim-93 and 17,509 on sim-94. The
  first unequal computed checks move from 15,650 to 17,550. The
  ship reclaim appears 67 beats late. Neither reader reaches the
  recorded ending at 23,791.
* S09 first differs from the reference at 17,532 on both editions.
  Their first unequal check is 17,550. Comparing one candidate to
  the other would locate a later change at 17,574 and miss the
  earlier failure. The reference ends at 26,303.

The [diagnostic read counts](pairs-reads.tsv) cover 215 distinct
case and path combinations across 58 of the 80 changed inputs.
[Sim-94 control comparisons](sim-94-controls.tsv) confirm that the
temporary layer over sim-93 and the installation produced identical
state, check, sync and lane streams on all six cases. Evaluating the
reference against the installed reader remains necessary.

Consult [timed outcomes](sim-94-timed.tsv), [terminal counters](sim-94-counters.tsv)
and [warnings](sim-94-warnings.tsv) independently. Counts can differ
even when part of the event stream agrees. Neither a successful
process exit nor the absence of an attack in one field establishes
compatibility on another field.
