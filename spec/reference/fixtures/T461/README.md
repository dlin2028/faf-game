# T461 · Installed charge and structure controls

[Sim-101](../../../reproduction/sim-101.md) retains all 1,348
[T452](../T452/README.md) recordings and adds three ordinary and
probe pairs. The [recording table](recordings.tsv) identifies every
script and replay. Compare the same reference and case roots with
the [paired runner](../../../../tools/differential/README.md),
using installed sim-100 as the previous candidate and installed
sim-101 as the current one. Both use the same pinned runtime.
No intervention layer was present.

## Live comparisons

Across [131 batches](comparison.tsv), 1,352 of 1,354 trials match
live and 1,353 match ordered events. All 677 pairs agree on common
behavior within each provider. Of 630,654 live states and views,
216 differ in each stream. Four of 13,876 checks differ, and 850
of 8,213,526 ordered entries differ. Six scheduled reports are
absent from the original files. Keep the computed checks separate
from stored reports.

* [T454](../T454/README.md) recovers 438 numeric and 24 named
  charge observations. The first prior difference was forward Y
  at tick 10, slot 15.
* [T457](../T457/README.md) recovers 471 numeric and 118 named
  structure observations. The first prior difference was X at
  tick 5, slot 6.
* [T460](../T460/README.md) retains the XRL0403 difference. The
  probe diverges at tick 66, root X. Both live streams first
  differ at 83, with 108 unequal states and two unequal checks
  each. The four native mismatch reports belong to this pair.

The [first differences](first.tsv) record the observer event
independently from the first live state. The [verdict changes](changes.tsv)
include 21 strict regressions and five strict recoveries. Eighteen
trials agree through both tails. Beyond the limits, 9,116 view
and 68,014 entry rows differ. No live verdict regressed.

## Transport and scope

All [69 distinct recordings](unique-ordinary.tsv) match 31,809
live states, 690 checks, 31,809 views, 387,534 entries and 546
script markers. The [20 separate observer cases](verified-totals.json)
match 4,385 points and 72 projectile births.

[Coverage](sim-101.json) includes 408 exercised IDs among 675.
The [per-ID operations](operations.tsv) record 1,734 matched,
one different, 100 blocked and 4,298 untested. There are 628
structural paths in 434 groups and 135 observed action paths
with unresolved differences. A mounted action can be present but
inactive on a particular read. Require a measured contribution
before changing the provider.
