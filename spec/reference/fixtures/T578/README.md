# T578 · Installed defense launchers and engineering pods

Compare the installed [sim-116](../../../reproduction/sim-116.md)
with the [previous 1,840 recordings](../T567/README.md) and ten
more from [T573](../T573/README.md) and [T577](../T577/README.md).
Use the [paired runner](../../../../tools/differential/README.md)
on the same native recordings, seeds, settings and maps. Require
the installed provider, with no diagnostic override.

## First differences

The [two defense probes](first.tsv) first differed at script
tick 5 on X at UEB2108 slot 1 and UEB4302 slot 2. They account
for 1,361 point and 95 wreck-point differences. The two later
XEA3204 probes first differed on X at slot 1 at tick 373.
They account for eight effect-point differences. All [1,464
unequal markers](emitters.tsv) now agree, restoring four ordered
comparisons. The ordinary recordings already matched live.

All five changed files were [loaded](emitters-loads.tsv).
The ten runs cover 13,430 live states and views, 278 computed and
stored checks, 114,420 ordered entries and 57,951 markers.
Of 157 [declared observations](exercises.tsv), 132 match.
Keep 25 unobserved, including the special numeric argument,
unselected damage points and missing repair transitions. The
[XRL0302 fault](quarantine.tsv) on both providers remains
separate from all counts.

## Coverage

All [1,850 recordings](recordings.tsv) in 231 batches match
through their limits. The [comparison](comparison.tsv) covers
899,894 states and views, 19,696 computed checks, 11,505,068
ordered entries and 6,502,470 markers. Eleven stored reports
are absent. The [transport control](verified-totals.json)
keeps 69 ordinary and 20 observed runs with all 4,385 poses
and 72 births aligned.

Across 675 IDs, six additional [operations](operations.tsv) match.
The current totals are 2,373 matching, 100 blocked and 3,660
untested. The [structural comparison](sim-116.json) groups
303 candidate paths by 255 first differences. Of the ten
previous groups on models loaded in T246, one remains at
XEA3204 slot 3. Neither 3 nor 6 was selected in T577.
There are 115 observed action paths with differences.
A model load does not demonstrate a specific slot read.

## Shutdown results

Twenty-five recordings match strictly. After the test limits,
12,721 view rows and 99,391 ordered entry rows differ.
No state or check tail differs. Of eight [changed strict
verdicts](changes.tsv), three improve and five regress.
The [five losses](tails.tsv) add a total of 19 views and
457 entries. The first extra row in fire-1-p is at 215 after
a limit of 200.

Repeat both arms of each of these eight setups. The [16
repeats](tail-repeat.tsv) match live and in event order.
The same five runs reproduce their surplus counts. None
retains a strict pass on repetition. Neither arm in these
setups loaded a changed model or action. The source of
variable shutdown lengths remains open.
