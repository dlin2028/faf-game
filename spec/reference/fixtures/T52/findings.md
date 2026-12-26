# All 277 army outcomes agreed on sim-26

Every [game](fresh.tsv) reached a winner and every reader reproduced the last result of each [army](armies.tsv). Team 2 won all 54 matches, with 141 victorious armies and 136 defeats. All 614,148 live states and 12,310 scheduled checks agreed with the reader's computations. The fixed rosters recorded 86,115 builds. The [independent outcome check](outcome.tsv) verified 614,256 frames in separate binary captures, including shutdown. It also checked the first true game-end marker in each reader.

**45 recordings passed the combined test.** Native recordings covered 12,304 of the scheduled reports and added three after the result. Six lack a final report. This accounts for all 12,307 reports. The [maximum observed lag](runs.tsv) was 90 advances on Longswale, below the strict limit of 128. No recorded checksum value differed in a same-build run. The missing and additional reports still fail the test.

| Field | Last live beat | Advances | Missing report | Additional report |
| --- | ---: | ---: | ---: | ---: |
| A48 Sea of Reed | 13,151 | 13,152 | 13,150 | — |
| A35 Narwhal Roads | 10,355 | 10,356 | 10,350 | — |
| A39 Moonwash | 6,699 | 6,712 | — | 6,700 |
| A32 Teal Anchorage | 13,255 | 13,256 | 13,250 | — |
| A47 Redglass Hills | 6,759 | 6,760 | 6,750 | — |
| A02 Glasswater Narrows | 13,203 | 13,204 | 13,200 | — |
| A04 Brass Escarpment | 7,907 | 7,908 | 7,900 | — |
| A38 Peridot Yard | 9,299 | 9,310 | — | 9,300 |
| A43 Crowfoot Inlet | 9,095 | 9,109 | — | 9,100 |

The [follow-up](../T60/README.md) tests command lead separately. The recording, interval and report identities here remain fixed.

## Compare the two editions

The [sim-11 comparison](compare.tsv) uses the same match bytes for each pair. All 54 first differed in state at beat 62 and in a scheduled check at beat 100. Across the common live intervals 546,399 of 585,464 states and 10,912 of 11,735 checks differed. A further 50,976 states and 1,019 checks occur only in sim-11. Another 28,684 states and 575 checks occur only in sim-26. [T58](../T58/findings.md) separately identified one contributing file on the six fields it examined.

The winning team stayed the same in every pair. The end changed in 53 games. Even A37, which ended at 4,187 on both builds, differed in 4,009 states. Outer Beacon ended at 39,383 instead of 58,371. Neither the team result nor the end beat can establish equivalent simulation. [Replaying earlier recordings](history/findings.md) reaches a similar conclusion by another route.

## What the warning counts mean

The [same classification](fresh-warnings.tsv) on the two sides found no missing meshes and 1,840 selector errors on each. [T57](../T57/findings.md) covers the 645 on A30 and A14. [T59](../T59/README.md) covers the remaining 1,195 on A29, A52, A07 and A28. Each side also has 54 warnings in the AI category, 101 location errors, 1,550 discarded-object warnings and 15 other faults. Compare the [independent warning review](../T61/README.md) before drawing conclusions from the category names.

These trials use a single seed, the same opposing AI policies and our own fields. They do not include an ordinary FAF 3840 installation, human multiplayer, or every game option. The [protocol](README.md) describes the native run. The [recheck](reporting.md) describes the independent comparison. Run `node --test spec/reference/fixtures/T52/*.test.mjs spec/reference/fixtures/T52/history/*.test.mjs` from the project for table consistency and rejection tests.
