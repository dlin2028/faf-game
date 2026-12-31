# T591 · Carrier and station controls on sim-117

Use the [installed edition](../../../reproduction/sim-117.md)
and the [paired runner](../../../../tools/differential/README.md)
on all [T578 recordings](../T578/README.md) and the base cases from
[T585](../T585/README.md) and [T590](../T590/README.md). Check the
pinned manifest at each launch. No override is present.

## First differences

All [four probe sequences](first.tsv) now agree. The first
carrier differences were at URA0104 slot 36 on tick 274
and UEA0104 slot 38 on tick 265. One point and six reads
changed. The station differences were eight effect positions
at XEA3204 slot 3. The first in seed 9822 occurred at 111
and the first in 9824 at 112. These are script observations.
The ordinary arms already matched through their limits.

All four changed files have [observed loads](attachments-loads.tsv).
The [12 additional recordings](attachments.tsv) match 8,412 live
states and views, 180 computed and stored checks, 96,916 entries
and 65,128 markers. Of the [208 requested operations](exercises.tsv),
179 match and 29 remain unobserved on XEA3204.

## Coverage

All [1,862 recordings](recordings.tsv) in 233 batches match
through their limits. The [comparison](comparison.tsv) covers
908,306 states and views, 19,876 checks, 11,601,984 entries
and 6,567,598 markers. Eleven stored reports are absent.
The [transport screen](verified-totals.json) preserves 69
ordinary and 20 observed runs including 4,385 poses and 72
births. Keep the shared [XRL0302 activation error](quarantine.tsv)
separate from the passing totals.

The [675 IDs](operations.tsv) retain 2,373 matched operations,
100 blocked and 3,660 untested. The [301 structural candidates](sim-117.json)
group into 254 first differences. The two changes on XEA3204
remove the last group among models loaded in T246. This does
not establish every possible read. The observed action screen
has 112 non-exact paths. Further trials can expose other failures.

## Shutdown

Twenty-three recordings pass strictly. Beyond the limits,
12,735 views and 98,283 entries differ. No state or check
tail differs. Two [strict verdicts](changes.tsv) improve
and four regress. The [four losses](tails.tsv) include one
shorter recording and three longer ones.

[Repeat both arms](tail-repeat.tsv) of the six affected pairs.
All align through their limits. Neither improvement survives.
Only aim468-p reproduces the same surplus among the four losses.
No member of these six pairs loaded a changed file. The cause
of the variable shutdown lengths remains unresolved.
