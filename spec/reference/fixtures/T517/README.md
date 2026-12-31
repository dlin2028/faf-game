# T517 · XSL0104 carrier loss on sim-110

Run the [paired suite](../../../../tools/differential/README.md)
on the [installed edition](../../../reproduction/sim-110.md).
Keep the [1,734 earlier scripts](../T515/README.md), add both arms
of the two [T516 pairs](../T516/README.md) and compare each against
the same reference inputs with no layer on the installed provider.

## Live behavior

All [1,738 recordings](recordings.tsv) agree through their caps.
The 869 pairs in 183 batches match on common behavior. The full
[comparison](comparison.tsv) covers 812,582 states and views,
17,842 computed checks, 10,798,534 ordered entries and 6,135,564
script markers. Ten stored reports are missing. There are no
live or ordered regressions.

Two live failures and three ordered failures are resolved. With
two scouts the first observed difference was the root X position
at script tick 265. States diverged at 274. The ordinary script
first exposed the difference on removal at 441. With three scouts
the probe disagreed on forward X at 265 without a state loss.
The [changes](changes.tsv) resolve 334 unequal states and views,
six checks, 374 entries, 1,591 markers and 17 point comparisons.
The [eight carrier runs](cargo.tsv) include both earlier controls.
All 198 observed calls agree.

## Shutdown

Of 22 earlier strict passes, 21 remain and five other cases gain
strict agreement. [XES0205](tails.tsv) gains six view rows and
twelve entries beginning at 471 after the 450 cap. Across all
trials the shutdown differences cover 11,877 views and 94,427
entries. State and check streams agree through shutdown. Of 27
runs with exact tails, 26 pass all strict conditions. A capped
trial does not establish a terminal outcome.

## Remaining coverage

The [roster](operations.tsv) includes 675 IDs, of which 605 have
a tested operation. Of 6,133 applicable operations, 2,309 match,
100 are blocked and 3,724 remain untested. The [audit](sim-110.json)
groups 364 structural candidates into 305 first differences.
T246 loaded ten models with 18 groups. Another 124 observed action
paths have channel differences. These counts guide new tests.

All [69 ordinary transport cases](unique-ordinary.tsv) and
[20 observed runs](verified-totals.json) agree on their tested
behavior, including 4,385 poses and 72 births. The subsequent
[URL0106 and XAL0305 tests](../T519/README.md) first diverge at
beat 272 and are outside the 1,738 recordings here.
