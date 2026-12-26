# Revised pitch order in F8

F8 uses the independent [stationary trim](../../../changes/2026-12-26-stationary-trim.md) proposed after [F7](offaxis.md). The signed rotation tests failed on F6 and passed on F8. Sim-13 uses the unchanged generated gait and changes just the two URL0001 model files from sim-12. F7 was never put into the player package. The [independent field results](../T34/f8/README.md) include the held movement regression from F7 and the check against F6.

The [substitution table](trim.tsv) has 40 comparisons with the earlier complete sim-8 baseline. Direct comparisons with [F6](trim-delta.tsv) and [F7](trim-f7-delta.tsv) use the [same column meanings](offaxis.md). These are separate private model-only and complete experiments. The other independent package changes after sim-8 require a separate survey.

| Short cases | Fully matched | Differing states of 6,983 | Differing checks of 158 | States restored from F6 | Checks restored from F6 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Model only | 18/19 | 113 | 3 | 2,820 | 56 |
| Complete | 16/19 | 1,467 | 30 | 1,473 | 30 |

The short tests lose no previously exact state or check against either baseline. The model-only exception is techcheat at 399. The complete substitution changes adaptive, random and techcheat at 62, then fails the first check at 100 in each. The same three cases have faction 4 in the other seat. [T36](../T36/README.md) tests this separately.

In T03 model-only playback, F8 restores 2,531 states and 51 checks on the common prefix with F6. **Nine previously matching states regress** on this already divergent recording. No matched check is lost, and the F6 check at 2,650 which F7 missed is restored. The end moves from 10,615 to 10,611. With the complete substitution the end moves from 5,851 to 6,423. The extra 572 states and 11 checks all disagree with the live game. Both F8 runs still first fail at state 62 and check 100. Neither matches the intended 10,815 ending.

Run `node --test proposals.test.mjs` here to check all three tables, input identities and comparison totals.
