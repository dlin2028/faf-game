# Earlier recordings with the sim-26 provider

The two [sim-11 recordings](history.tsv) used here are the completed A30 retry and the first closed A29 run with a 28,000-beat stop. Only the former has a result. This experiment precedes the final extended A29 control. The [fresh series](../findings.md) uses that later completed game for its live comparison.

The narrow change puts 27 level-zero and three lower-detail sim-26 models over sim-11. The whole change uses sim-26. The [measured reads](reads.tsv) separate files made available from files actually loaded. All four readers registered 5,334 blueprints. All four exited with status 1. The table compares reader output with the earlier live server over their common interval.

| Field and provider | Models read out of 30 | First differing state | First differing check | Different computed checks | Native mismatches | End |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| A30 narrow | 17 | 17,725 | 17,750 | 129 | 129 | 24,195 |
| A30 whole | 18 | 62 | 100 | 421 | 421 | 24,283 |
| A29 narrow | 23 | 12,879 | 12,900 | 303 | 302 | — |
| A29 whole | 25 | 62 | 100 | 519 | 518 | — |

A30 originally ended at 24,483. Both replacements ended earlier. For A29 the earlier recording [omits the 28,000 report](../../T33/cutoffs.tsv). The reader still computes that check. This accounts for one more different computed check than the number of native mismatch messages in each case. Neither A29 reader reached a result. The three reader rows beyond the server's stop are outside the live interval.

See the [build identities](builds.tsv), [complete intervals for both baselines](differences.tsv), [warning totals](history-warnings.tsv) and [case counts](notices.tsv). The mounted models, altered simulation path and missing original report limit the conclusions. No check was removed or replaced.
