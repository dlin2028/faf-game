# Lacuna Basin before and after the fourth effect

The [sim-25 correction](../../../../changes/2026-12-26-lacuna.md) replaced only one joint in one level-zero file among 6,481 installed files. The [paired lookup](../verified-sim-25.tsv) now returns slot 7 on the ordinary model lookup path. The original creation test still differs from the reference at state 5 and check 50.

The [sim-24](before.tsv) and [sim-25](fresh.tsv) eight-player games ended at beat 13,347 with team 2 victorious and identical per-seat production, 2,546 units in total. The two recordings have different file digests. Both passed strict validation with all 267 reports, and the [direct comparison](revision.tsv) found equal live states and checks throughout. See [the original warnings](before-warnings.tsv) and [the later warnings](fresh-warnings.tsv).

## One change can alter a different history

Compare the earlier [T45 readers](../../T45/matches/history.tsv) with [these readers](history.tsv) of the same sim-11 input. Each comparison uses the same six monitored files, either as selected overrides on sim-11 or in a complete installation. This historical comparison uses the sim-22 and sim-25 editions. The fresh comparison above uses sim-24 and sim-25.

| Observation | Six overrides | Complete installations |
| --- | ---: | ---: |
| UEB2304 reads per reader | 1 | 0 |
| First differing state between readers | 11,539 | None |
| Differing states in common interval | 1,771 | 0 |
| First differing check between readers | 11,550 | None |
| Differing checks in common interval | 36 | 0 |
| Old and new end beats | 13,515 and 13,307 | 13,347 and 13,347 |
| Old and new mismatches with recorded checks | 40 and 36 | 238 and 238 |

The [mounted files](mounts.tsv) differ only at UEB2304. The [two override readers](readers.tsv) have different end times. The new one lacks 208 states and four computed samples relative to the old one. Fewer reported mismatches do not show better agreement. Relative to the sim-11 live game, [the new override](differences.tsv) still diverges at state 11,533, six beats before the two override readers diverge. The whole installation first differs at 62. Its identical playbacks across the two newer editions did not exercise this model.

The isolated [warning count](history-warnings.tsv) stays at one missing selector, now a different name. See [the D09 test](../../T53/README.md). No selector failure occurred in the complete reader or either fresh case. The [tests](results.test.mjs) verify the older baseline, report rules, reads and both kinds of comparison.
