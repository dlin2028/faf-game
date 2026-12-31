# T567 · Installed production and damage controls

Compare [sim-115](../../../reproduction/sim-115.md) with the
[T545 set](../T545/README.md) and 24 paired controls from
[T560](../T560/README.md), [T563](../T563/trials.tsv) and
[T566](../T566/trials.tsv). Use the unmodified installation
with the [differential runner](../../../../tools/differential/README.md).
Match engine, commands, settings, map and native recording by
digest. Keep one ordinary and one instrumented arm per setup.

## First observed change

The earliest prior differences occur at script tick 5. On
XSB2401 the first differing value was world X on slot 4.
The two silo probes account for 8,392 differences. Five power
probes account for 5,880 and one wreck probe accounts for 793.
The [first differences](first.tsv) all involve a position.
The [installed comparison](production.tsv) eliminates all
15,065 unequal markers including 15,003 point markers. This
recovers eight ordered comparisons. All ordinary runs already
agreed on live state. Every one of the 14 changed files was
[loaded](production-loads.tsv).

The 24 recordings match on 34,804 states and views, 718 checks,
220,242 ordered entries and 196,758 markers. Of 228 [individual
observations](exercises.tsv), 224 agree. No independent position
getter was observed in the wreck test for URB1201, XSB1101,
XSB1201 or XSB1301. A transfer sample does not prove such a call.
The diagnostic [XRL0302 pair](quarantine.tsv) retains its script
fault on both sides and stays outside all passing totals.

## Coverage

All [1,840 recordings](recordings.tsv) in 227 batches agree
through cap. The [totals](comparison.tsv) cover 886,464 states
and views, 19,418 computed checks, 11,390,648 ordered entries
and 6,444,519 markers. Eleven stored reports remain absent.
The independent [transport controls](verified-totals.json)
retain 69 ordinary and 20 observed runs, 4,385 poses and
72 births. These are local, bounded tests.

Across 675 IDs the [operation inventory](operations.tsv) counts
2,367 matching operations, 100 blocked and 3,666 untested.
This adds 46 verified operations. The [structural screen](sim-115.json)
groups 313 candidate paths by 264 first differences, down
from 341 and 285. T246 accounts for 10 remaining groups on
three models. There are 117 observed action paths with structural
differences. These are candidates for a direct test.

## Shutdown and repeat checks

Twenty-seven recordings pass every strict check and 28 have
exact tails. Five gained strict agreement and one lost it.
No state or check tail differs. The full comparison records
12,643 unequal view rows and 98,641 unequal entry rows after
the measured intervals. In the [XRB2309 ordinary case](tails.tsv)
the first extra view and entries occur at 215, beyond the cap
of 200. Both attempts supplied five more views and 185 more
entry rows than the reference.

Repeat both arms of all six setups whose strict results changed.
All [12 repeats](tail-repeat.tsv) match live and in event order.
None passes every strict check on repetition. Eight load a changed
model or action. The XRB2309 run loads the URB1201 model, but
the [earlier sim-114 repeat](../T545/tail-repeat.tsv) also lost
strict agreement before that change. The first-run results stand.
The source of the variable shutdown lengths remains open.
