# F7 on the unchanged recording set

Use the [fixed seat](../../../changes/2026-12-26-off-axis-bearing.md) under [the same controls](findings.md) as F6. The [substitution table](offaxis.tsv) uses the original sim-8 comparison columns. The [direct comparison](offaxis-delta.tsv) gives F6 and F7 against the same recorded live samples. The live interval caps both streams. A missing value outside the common range can never count as a recovered or lost match there.

## Short tests

All 13 complete short matches remain complete. In **both** model-only and complete substitutions F7 restores 1,077 states and 21 checks on the common interval. No previously matching state or check is lost in the 19 short cases. Medium, tech and turtlecheat drop from 490 to 131 differences in the complete substitution, and from ten to three failed checks each. Their first state still differs at 61. Their first failed check moves from 100 to 450. Adaptive, random and techcheat retain the earlier first failures at 61 and 100.

| Short recordings | Cases | Live states | Differing states | Scheduled checks | Differing checks |
| --- | ---: | ---: | ---: | ---: | ---: |
| F6 model alone | 19 | 6,983 | 2,933 | 158 | 59 |
| F7 model alone | 19 | 6,983 | 1,856 | 158 | 38 |
| F6 complete | 19 | 6,983 | 2,940 | 158 | 60 |
| F7 complete | 19 | 6,983 | 1,863 | 158 | 39 |

## Long test

Both F7 variants first differ at 62 and fail the check at 100. Replacing only the model ends at 10,611. It recovers 133 common state samples but **loses the check at 2,650**. F6 matches that check despite earlier differences. The complete F7 substitution ends at 6,423. Its extra 572 states above F6 all disagree, and 4,390 live states are still absent. The later stop establishes no recovery of the expected end at 10,815.

All four long rows use observed reader lengths, including two shutdown samples when available. In the direct comparison, prior and next count observed differences on the common prefix. The two common changed columns distinguish a discrepancy whose content changed from one with the same content. Added and removed count availability changes. A dash indicates no first change on the common interval. The main substitution table counts missing samples among differences, unlike T25.

Run `node --test proposals.test.mjs` here. The [stationary and moving test plan](../T34/offaxis.md) keeps off-axis geometry checks separate from these outcome measurements.
