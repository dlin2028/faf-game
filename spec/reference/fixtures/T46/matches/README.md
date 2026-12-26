# March of Terns and the two shoals after the sim-24 changes

[sim-24](builds.tsv) passed both fresh eight-player games on the two shoals. The third fresh game, March of Terns, reached the observation limit with five armies active. The [historical checks](history.tsv) show why these tests must stay separate.

| Field | sim-11 original end | sim-11 recording with 14 files replaced | sim-11 recording on full sim-24 | New sim-24 server and reader |
| --- | ---: | --- | --- | --- |
| Albatross Cut | 16,559 | Same end and checks | 330 mismatches, no end | Team 2 won at 18,371. 368 reports passed. |
| Whelk Shoals | 17,923 | Same end and checks | 314 mismatches, end 17,071 | Team 2 won at 17,071. 342 reports passed. |
| March of Terns | 24,483 | 129 mismatches, end 24,195 | 425 mismatches, no end | Stopped at 28,000. No winner. |

The 14 [replacement paths](reads.tsv) combine the measured models from T46 A30 and T48 A11, including the lower detail of XSA0203. Some files were never read. Each full-provider reader first differs from the old server at state 62 and check 100. The smaller substitution on A30 first differs at state 17,725 and check 17,750. The 24,198 replacement reader states on A30 include two shutdown states. Comparing all of them to the old server at the same beats, 6,473 differ. All 129 unequal checks generated reports. [State and check intervals](differences.tsv) include the aligned part of each server and reader and the [warning table](history-warnings.tsv) records all categories.

The two [completed games](fresh.tsv) together have 35,444 live states, 710 checks, 710 reports and 7,007 recorded builds. No computed state or check differed. Whelk Shoals still had 11 lookup errors in each process, [among other warnings](fresh-warnings.tsv).

The [stopped A30 match](stopped.tsv) had lost seats 2, 6 and 8. All 28,001 live states and 561 calculated checks matched. Only 560 reports were present. Beat 28,000 is uncovered. The reader supplied three additional shutdown states. Each [warning record](stopped-warnings.tsv) includes 627 lookup errors. This is a failed trial without a winner. The [later series](../../T52/README.md) uses a different installation and a separate recording.

Run `node --test results.test.mjs` here to check the saved comparisons and rejection cases.
