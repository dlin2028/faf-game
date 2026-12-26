# T22 · Construction near a one-beat transition

The first frozen reflection candidate agreed with the earlier 61 scenes. A closer test near construction timing changes exposed 21 one-beat differences in 57 additional stationary builds. Eleven started early, all on the negative side. Ten started late, all on the positive side. The 36 agreements and 21 differences describe deliberately selected test inputs. They do not estimate failure rates in play.

## Measured intervals

Each pair below gives two signed inputs in degrees. The first produced a reference structure at beat 55 and the second at 56. The observed endpoints are 0.03° apart. Their exact scene IDs are in [brackets.tsv](brackets.tsv).

| Accepted separation | Positive pair | Negative pair |
| ---: | ---: | ---: |
| 6 | +44.88 → +44.91 | −49.63 → −49.66 |
| 8 | +46.41 → +46.44 | −49.95 → −49.98 |
| 11 | +47.67 → +47.70 | −50.24 → −50.27 |

The accepted site was (128.5, 16, 128.5) throughout and the builder stayed at its supplied position. Only a normal build order was issued on tick 30. These intervals constrain observable construction timing. They do not establish an exact crossover between tested inputs, a pose or a model dimension.

The [27 preselected tests](main/results.tsv) include six early starts and one late start with the reflected candidate. At range 8 the −50.16° pair gave reference 56 and candidate 55. Another 36° of negative heading gave 57 and 56. At range 6 the −49.96° pair gave 56 and 55, and −121.96° gave 58 and 57. At range 11 the corresponding pairs at −50.33° and −158.33° gave 56 and 55, then 59 and 58. The larger-magnitude member of each of those negative pairs agreed. At +116.91° with range 6 the reference started at 57 and the reflected candidate at 58.

The [30 adaptive tests](fine/results.tsv) exposed five more early and nine late starts. The late starts were easy to miss in the initial comparisons. For instance, at distance 8 both providers agree at +46.02° and +46.50°. At +46.41°, inside the same interval, the reference starts at 55 while the candidate starts at 56.

The first affected state, view packet and entity entries always appear on the earlier creation beat. Usage and the following projectile move by the same one beat. The first different scheduled check is 100. Check 50 is too early to catch any of these discrepancies. The earlier construction control showing opposite timing effects still applies. Matching onset on one side alone can leave new discrepancies on the other.

See [the measurement method](method.md) for the operator controls, sampling rule and column definitions. Run `node --test edge.test.mjs` in this directory for the portable checks. The additional reserved cases do not contribute to any of these counts.
