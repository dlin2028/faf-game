# Seven of nine failures cleared on new recordings

All [twelve repeats](fresh.tsv) at 25 ms reached a result with the original match bytes and provider. **Ten met the strict standard.** The six fields with missing final reports produced complete recordings. Crowfoot Inlet also passed. Moonwash and Peridot Yard again recorded a report one tick after the result. The three cases selected as prior successes continued to pass. No earlier recording has been altered or reclassified.

| Measure | Selected T52 captures | New captures |
| --- | ---: | ---: |
| Strict passes | 3 | 10 |
| Live states compared | 112,176 | 112,176 |
| Required checks | 2,250 | 2,250 |
| Checks covered by reports | 2,244 | 2,250 |
| Additional reports | 3 | 2 |
| Reports in files | 2,247 | 2,252 |
| Advances in files | 112,233 | 112,181 |

Every live state and check in the new matches matched the corresponding earlier producer and the new reader. All 24 additional reader states and three computed checks at shutdown also matched. The cases had identical winners, end times, build counts and [results for all 52 armies](armies.tsv), including the result beats. All twelve pairs had identical sync dump and lane file lengths and hashes. The warning categories matched in both roles.

Moonwash ended at 6,699 and recorded a report for 6,700. Peridot Yard ended at 9,299 and recorded 9,300. For both repeats this last report followed the same number of advances as its own beat. Even though that last command was in the file, it had no corresponding live check. Crowfoot Inlet ended at 9,095. The earlier recording had a report at 9,100. The repeat ended its reports at 9,050 with 9,098 total advances. None of the 12 repeats had a missing report. The [largest measured report lag](runs.tsv) was ten advances.

The [sample](README.md) deliberately included nine failures. It does not give the distribution of results under other conditions. The [earlier 25 ms run](../T49/findings.md) also had a shortened capture. Keep the default settings unchanged.

Inspect [per-game verdicts](outcome.tsv), [the live comparison](compare.tsv), [shutdown comparison](tails.tsv) and [warnings](fresh-warnings.tsv). Run `node --test spec/reference/fixtures/T60/*.test.mjs` to check the screened results against the [complete series](../T52/findings.md).
