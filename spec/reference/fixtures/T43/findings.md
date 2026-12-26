# Command lead changed replay completeness

Sixteen of the 26 recordings passed strict verification. Every native game and reader finished normally. All 193,548 live states, 3,886 computed checks, winners and per-seat build totals matched the corresponding original game in this sample. Five captures missed a final report and four included an extra one. One capture stopped a command earlier than the strict rule permits.

| Lead | Trials | Pass | Extra report | Missing report | Short command stream |
| --- | ---: | ---: | ---: | ---: | ---: |
| Original defaults | 6 | 2 | 2 | 2 | 0 |
| 20 ms | 9 | 8 | 0 | 0 | 1 |
| 40 ms | 5 | 4 | 1 | 0 | 0 |
| 150 ms | 6 | 2 | 1 | 3 | 0 |

The six originals are the same cases as the explicit 150 ms set. A13 had an extra report in the first game only. A21 missed one in the repeat only. Identical pacing settings do not guarantee identical recordings. The 20 and 40 ms subsets have different compositions. Do not rank the options by the pass proportions alone.

## Boundary cases

On A18, a 3,447-beat result, both 20 ms repeats retained exactly the 69 scheduled reports. At 40 and 150 ms an additional report at 3,450 failed the strict check. In contrast A47 and A21 ended three beats after checks at 7,400 and 12,300. Their 20 and 40 ms tests included those reports. Both 150 ms repeats missed the last one. Counting all captures gives 3,885 report records. Only 3,881 are scheduled checks covered by a report.

The first 20 ms test of A02, l20c, stopped with exactly 13,203 advances at a result of 13,203. The reader matched all 13,204 live samples and 265 checks. Its first additional state at 13,204 differed from the historical reader. There were no other changed reader samples. This test predated the size receipt. The [boundary observation](terminal.md) is retrospective and does not certify the completeness of an arbitrary replay. The second run, l20d, had one further advance and passed strict verification.

## Verification

The [capture table](captures.tsv) records provider, match, replay, time parameter, receipt type and game results. [Intervals](intervals.tsv) separate original and current live streams, playback and shutdown rows. [Warnings](warnings.tsv) include all processes, including those that passed. Run `node --test spec/reference/fixtures/T43/facts.test.mjs` from the repository root. An independent recheck of the underlying private streams verified every stage identity and all mapped inputs.

No change to the default timing is justified. [T49](../T49/README.md) adds a separate 25 ms experiment. These runs use the local AI server and the same engine for playback. They cannot establish replay interchange with an ordinary FAF 3840 installation.
