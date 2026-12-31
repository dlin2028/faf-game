# T515 · Installed sim-109

Use the [rebuild instructions](../../../reproduction/sim-109.md)
and [paired runner](../../../../tools/differential/README.md).
Take the same 1,732 recordings as [T511](../T511/README.md)
and both [T514 encounters](../T514/README.md). Require the same
script and recording digests, seed, field, settings and commands.
Check the installed manifest before running. Compare with the
sim-108 baselines without a layer. Preserve separate runs for
ordinary and observed play.

## What changed

All [1,734 recordings](recordings.tsv) match through the requested
caps. All 867 pairs agree on common behavior. Across 182 batches
the reference and candidate match on 810,578 live states and views,
17,798 computed checks, 10,779,348 ordered entries and 6,130,145
script markers. Ten stored reports are absent. No live or ordered
comparison regressed.

The [prior discrepancy](first.tsv) first affected the X coordinate
of the XEL0305 root at script tick 137. An ordered comparison sees
this control before the first unequal target position in the same
tick. The [140 observations](comparison.tsv) include 75 control
differences and 65 position readings by eight UEL0401 projectiles.
All 102 births, 164 flight and target samples and 114 control
samples now agree. The ordinary run had no state discrepancy.

An initial runner invocation selected the private subdirectory
instead of its parent and stopped before comparing a batch. The
new run used the verified recording identities and fresh output
directories. No partial trials count toward these totals.

## Shutdown and missing reports

Of 23 earlier strict passes, 21 remain. XES0205 gains a strict
pass. URA0107 and the [northbound wreck test](../T448/README.md)
[lose strict agreement](changes.tsv). URA0107 has one fewer view and
six fewer entries from beat 622 after a cap of 600. The wreck test
has four extra views and 272 extra entries from 1014 after a cap
of 1000. The [tail table](tails.tsv)
records the two affected streams on each loss. Across the suite
11,912 view rows and 94,938 ordered entries differ after the cap.
State and check rows agree through shutdown.

Twenty-three runs agree on all stream tails. The UAB2109 east
coast probe lacks the stored beat 200 check. That leaves 22 strict
passes. These capped tests do not establish complete outcomes.

## Coverage and controls

The [operation register](operations.tsv) has 6,133 entries across
675 IDs. The suite exercised 605 IDs and matched 2,309 operations.
Another 100 are blocked and 3,724 remain untested. The [structural
audit](sim-109.json) groups 364 unequal or unavailable paths by 305
first differences. T246 loaded ten models with 18 of those groups.
The audit identifies 124 observed action paths with channel
differences. These counts measure candidates for more tests.

The [69 ordinary air transport recordings](unique-ordinary.tsv)
matched 31,809 states and views, 690 checks, 387,534 ordered entries
and 546 markers. The [20 observed runs](verified-totals.json) matched
4,385 poses and 72 projectile births. No retries were needed.

The later [T516 experiment](../T516/README.md) selected two additional
XSL0104 death actions. Its two-scout case diverges at beat 274.
Those four new runs fall outside this comparison.
