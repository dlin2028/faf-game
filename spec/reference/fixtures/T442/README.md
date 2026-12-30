# T442 · Installed sim-98 comparisons

Each row of [comparison](comparison.tsv) compares the same jobs
on the pinned sim-97 and sim-98 installations. The first row
retains all [1,086 earlier cases](../T425/README.md). The other
rows add T426, T429, T433 and T437 for 116 new jobs. The plan
includes 601 ordinary/probe pairs. Require neutral common
behavior on each side and the same native replay for each
before/after comparison. [Changes](changes.tsv) records every
changed live, ordered or strict verdict, including the first
unequal operation on the prior installation where observed.

| Scope | Sim-97 | Sim-98 |
| --- | ---: | ---: |
| Live through each case limit | 1,152 | 1,202 |
| Ordered observations | 1,143 | 1,202 |
| Strict through the reader tail | 23 | 20 |

Sim-98 matched 545,982 live states and views, 12,034 computed
checks and 7,003,958 ordered entries. The comparison recovers
9,216 state rows, 204 checks, 25,262 entry rows and 52,613
event differences. Six reports remain absent in the source
recordings. See the [recordings](recordings.tsv) for their
labels. The other comparison columns preserve the distinction
between computed checks and recorded reports.

The [tail changes](tails.tsv) include six gains and nine losses.
All first unequal rows in those comparisons follow the live
limit. Including unchanged strict failures, the reader tails
still differ on 8,164 view rows and 63,847 entries. There are
no tail state or check differences in this suite. Do not infer
a change in live behavior from the strict count.

## Coverage

The [inventory](sim-98.json) covers 675 IDs and exercises 400
in the paired suite. Across applicable operations there are
1,650 matched observations, 100 blocked and 4,383 untested.
The 719 structural leads group by 474 first differences.
They include 84 groups on 27 models read in the T246 recordings.
A structural difference alone does not establish an effect
on a command or result.

## Transport checks

The separate [ordinary set](unique-ordinary.tsv) deduplicates
recordings across base, landing and mixed loads. Each of 69
matches all states through 460, for 31,809 states and views,
690 checks, 387,534 entries and 546 markers. The first mobile/aa
attempt missed a final marker. Its retained live streams match
the complete retry. Count the latter once. The [totals](verified-totals.json)
include separate observers and tail comparisons. The 20 observer
runs cover 4,385 points and 72 births. The end of a capped
recording does not establish a natural result.

Use the [paired comparison commands](../../../../tools/differential/README.md)
with the [sim-98 installation](../../../reproduction/sim-98.md).
These checks use private recordings and controlled field inputs.
They cannot establish service play or playback between two ordinary
clients.
