# T57 · Historical and fresh outcomes

**Both fresh games reproduced their own server. The older A30 recording failed on both replacements.** On each field, the ten-model overlay and the full sim-29 reader produced byte-identical state and check files. Those files also matched the fresh sim-29 reader, including its two shutdown rows. All eight readers registered the same 5,334 entries in order. See the [file hashes](files.tsv) and [all pairwise comparisons](differences.tsv).

## Earlier recordings

The [original sim-26 matches](../../T52/fresh.tsv) each passed on their own reader. The table compares the two [historical readers](history.tsv) per field with their original server. Both modes gave the same measurements.

| Field | Old end | New end | Different state rows | Different checks | Native mismatches | Exit |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| A30, March of Terns | 24,283 | 23,855 | 5,977 | 120 | 120 | 1 |
| A14, Whelk Shoals | 17,071 | 17,071 | 0 | 0 | 0 | 0 |

On A30 the first different state was at beat 17,881. Every common state from there through 23,857 differed. This includes two reader rows after the earlier end at 23,855. Comparing only the two live servers gives **5,975** differences. The old server had 426 rows beyond the replacement reader. The old reader had 428 beyond it.

All 486 [original A30 reports](../a30-reports.tsv) are present. Each replacement computed 478 checks. At every 50th beat from 17,900 through 23,850, the two digest values in each native warning agreed with the replacement calculation and the original server respectively. This accounts for all 120 mismatches. The eight reports at 23,900 through 24,250 have no corresponding row in the shorter calculation. On A14 all 342 reports, checks and common states agreed. No original report was absent on either field. See [coverage](coverage.tsv).

## Model use and warnings

The [model hashes](models.tsv) match both editions. On A30 the original reader accessed all ten models in 11 operations. Each later reader accessed eight in nine operations. Ordinals eight and nine were unused. On A14 every reader accessed ordinals two, three and four once each. The [earlier A14 attribution](../a14-requests.tsv) covered only two and three because only those two had observed failed calls. An access need not produce a failed lookup. See [read counts](reads.tsv).

The [historical warnings](history-warnings.tsv) match the [fresh reader categories](fresh-warnings.tsv) after accounting for the 120 A30 checksum warnings. A30 selector errors fell from 634 to six. A14 went from eleven to zero. The six [remaining calls](residual.tsv) involved three distinct spellings, occurring twice, once and three times in first-appearance order. Both historical modes, the new server and its reader produced the same sequence. None matched an earlier A30 failure spelling, even ignoring ASCII case. The actor and cause remain unresolved. Ordinary negative tests are outside these counts.

## Fresh games

The [fresh trials](fresh.tsv) reproduced all 40,928 live state rows and 820 scheduled checks. All scheduled reports were present. The [result checks](outcome.tsv) verified 40,932 sync frames and the [sixteen army outcomes](armies.tsv). Team 2 won both fields. Each army retained its previous victory or defeat.

* A30 ended 428 beats earlier. Seven army result times changed. Total builds fell from 3,878 to 3,840. The live comparison lost 428 old state rows and eight checks beyond the new end.
* A14 retained every result time and all 3,545 builds. The sync and lane files were byte-identical across editions. The recording bytes changed. Three original and eight fresh reports arrived at their own beat. Maximum lag changed from 22 to 19 beats.

The [input and end comparison](compare.tsv) preserves match and capture identities. The [timing receipts](runs.tsv) record the fresh schedules. These results apply to these two matches and do not identify a causal model or establish compatibility with other games.
