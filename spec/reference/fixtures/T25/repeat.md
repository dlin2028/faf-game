# Later model changes leave these private controls unchanged

All [285 sim-28 results](sim-28.tsv) match [sim-14](sim-14.tsv) row for row. Comparing the [actual reader outputs](compare-14-28.tsv) also found identical file hashes for the 38,406 states, 944 checks and every registry. This includes reader shutdown and unwon games. The trial with each input uses exactly the same private scenario across revisions. These are different tests from the [independent Atlas fields](../T52/findings.md).

| Control | Compared with the earlier reference |
| --- | --- |
| T02 short map starts | All 54 matched the two sampled checks. Only 19 matched every state. There were 486 state differences on 35 fields. |
| T04 option and AI cases | 228 of 229 matched every state and check. The techcheat case differed in 152 states starting at 399 and four checks starting at 400. |
| T03 full game | The reader ended at 6,423 against 10,815. Of the shared rows, 6,364 states and 127 checks differed. A further 4,390 states and 88 checks were absent. |
| T07 observation | The reader did not announce an end. The reference ended at 6,427. There were 6,366 unequal states and 127 unequal checks. |

Both long cases first differed at state 62 and check 100. The [tree observation](../T29/findings.md), [T04 analysis](../T39/README.md) and [separate six-field trial](../T58/findings.md) have narrower scopes. They do not isolate a common explanation for both long cases. See the [repeat protocol](continuation.md) and [prior series](findings.md).
