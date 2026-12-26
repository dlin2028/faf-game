# Thirteen of fourteen new recordings passed

Both 25 ms batches preserved the winners, individual build counts, all 118,152 live states and all 2,372 computed checks of the seven originals. The new recordings had complete, correctly ordered report coverage, with no extra report. Both Whelk Shoals games passed. The second Foghorn Crown game was one advance short. The project default remains unchanged.

| Set | Games | Strict passes | Extra | Missing | Short |
| --- | ---: | ---: | ---: | ---: | ---: |
| Seven selected originals | 7 | 2 | 2 | 3 | 0 |
| First 25 ms series | 7 | 7 | 0 | 0 | 0 |
| Second 25 ms series | 7 | 6 | 0 | 0 | 1 |

The short recording has 12,303 advances. The live result requires 12,304 for strict acceptance. The final report at 12,300 follows 12,301 advances. All 247 reports matched. The last live state matched, while the first shutdown state at 12,304 differed from the original reader. The [result-boundary check](../T43/README.md) succeeded separately. [A new read of the identical recording](../T51/outcomes.tsv) confirmed all eight final army outcomes, and the first true game-end event at 12,303. Keep the strict failure.

The original group includes earlier failures deliberately. It cannot estimate a general failure probability. These are observations of private AI games on our machine. They cannot establish a universal timing setting or a guarantee of recording completeness.

See [capture identities](captures.tsv), [comparison intervals](intervals.tsv), [durations](durations.tsv), [warning counts](warnings.tsv) and [tests](facts.test.mjs).
