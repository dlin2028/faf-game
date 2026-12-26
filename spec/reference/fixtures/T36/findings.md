# Which player changes the result

The [complete survey](../T25/sim-13.tsv) still has three short disagreements. Each starts at 62 with faction 4 in the second seat. Substituting only that faction's commander model changes all three at 62. The [first independent construction tests](../T37/findings.md) also show a directional timing difference.

## Two views

In [the results](summary.tsv), `own` observes the faction 3 player. `other` observes the opposite seat while testing the same generated files. `four` observes faction 4 while substituting its own files. Each observed replay was checked against an ordinary pass. All global state and check streams in the two views of the same substitution agreed. The 5,334 registry entries were unchanged. The trials are on private unchanged fields with the pinned scfa-re tools, not a mixed executable test.

* `empty` adds no provider data. An empty control in the first view can be reused from [T31](../T31/results.test.mjs).
* `model` uses only the level-zero model, `walk` only the generated walk and `both` those two files. Faction 3 uses F8 with the unchanged generated walk and faction 4 uses the sim-11 files. Each true column identifies an actual read through the test layer.
* `full` adds F8 and the unchanged walk to sim-11. The resulting global comparisons agree with sim-13 in every selected case. The full provider differs from the isolated pair in other files. In [direct comparisons](adjacent.tsv) the faction 4 pair is compared with the matching opposite view when both trials are available.

For each condition compare global states with the original live interval, using every sample the reader returned up to that limit. A shorter reader can end with two states beyond its own end. The view comparison stops at the earlier game end inclusive, so those two states are excluded from its counts. Use the columns for raw sample totals, common length and absent rows separately. For packet [classes](classes.tsv) group by lane, first hexadecimal digit, next two owner digits and a small number of already identified roles. “Nonbeam” excludes only the observed army's own primary beam. It can still include another army's beam.

## Six short faction 3 orders

* With F8 alone the medium, tech, turtlecheat, adaptive and random inputs agree on all 551 states and 12 checks. The same five match with the generated walk as well.
* In techcheat F8 alone changes 113 primary beam entries beginning at 399, with three differing checks starting at 400. With both files, 114 beam and 132 other entity entries differ. The other entries start at 453. The full build differs earlier, at 62, so analysis of that build alone would miss this effect.
* On the complete candidate, adaptive and random first change the other view at 62 and the faction 3 view at 429 and 366 respectively. Techcheat changes both views at 62. The global difference starts at 62 in all three cases.

## Separate faction 4 test

The walk was read on all six isolated walk trials, which reproduced all measured intervals. The three cases in which faction 4 played first also matched with the model alone or paired. When it played second, the model alone changed 489 states and ten checks on each recording. Unit creation entries appear among the differences at 62. Adding its walk changed no rows relative to the isolated model. The faction 4 pair reproduces the complete candidate's adaptive and random results. Techcheat first differs from the complete candidate at 399, the same onset as the faction 3 experiment.

## Natural game

The expected T03 game ends at 10,815. With F8 alone the first disagreement remains at 62. The first changed entry outside the faction 3 primary beam in that player's view is at 5,610. The reader ends at 10,611. It reports 158 mismatches despite 159 differing computed checks. Both counts are retained.

The generated pair first changes a nonbeam entry in that view at 104 and ends at 6,123. The full run ends at 6,423. Those two first diverge from each other at 1,356, with the first differing check at 1,400. None reproduces the reference result. T03 has a different opponent from the three remaining short tests.

Run `node --test results.test.mjs` to check the 73 interval summaries, 243 class rows and 30 direct comparisons against their inputs, including twelve altered-table cases.
