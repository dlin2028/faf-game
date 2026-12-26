# What the five projectile models changed

[All five isolated requests](verified-sim-15.tsv) loaded their designated models. This resolved the missing files on those operations. The scene with a temporary projectile entity still differed from the reference at state 5 and check 50. The native comparison returned status 1 and one mismatch on each request. The operation and the enclosing game have distinct results.

## Old recordings

The original A11 and A14 games used sim-11. In the isolated test, the reader used the same resources except for the five new generated model files. In the full test the reader used the sim-15 installation with its other changes. Each test used the unedited original recording, including its command horizon. See [identities](matches/builds.tsv), [outcomes](matches/history.tsv) and [complete interval lists](matches/differences.tsv).

| Field | Resources | First changed state | First changed check | Changed checks | Original end | Reader end |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Albatross Cut | Five new files | 14019 | 14050 | 47 | 16559 | 16363 |
| Albatross Cut | Full sim-15 | 62 | 100 | 330 | 16559 | No end |
| Whelk Shoals | Five new files | None | None | 0 | 17923 | 17923 |
| Whelk Shoals | Full sim-15 | 62 | 100 | 311 | 17923 | 16911 |

The isolated Albatross Cut test reproduced all states through 14018. It changed the next 2,347 common states and ended 196 beats earlier. Its two reader shutdown samples leave 194 original server samples and four scheduled checks without a corresponding sample. The isolated Whelk Shoals test matched all 17,924 live states and 359 scheduled checks, as well as both prior reader shutdown states.

[Disk observations](matches/reads.tsv) show positive reads of four distinct replacement paths on Albatross Cut and three on Whelk Shoals in isolation. Neither produced a missing mesh warning. The complete sim-15 reader made **zero** reads of these five files on Whelk Shoals. That run lost the original course of play before it could demonstrate coverage. [All historical warning groups](matches/history-warnings.tsv) include selector failures and native mismatch counts.

## New recordings

Both eight-player matches on sim-15 reached natural victories for team 2. [The new recordings](matches/fresh.tsv) reproduced 34,556 live state rows and 692 checks with all 692 expected reports and two extra shutdown states each. The tests cover the same seed and setup. They do not recover the earlier sim-11 timelines. The new matches also retain [11 and 145 failed effect or bone lookups](matches/fresh-warnings.tsv), plus AI and other runtime warnings.

Use [the reporting rules](../T33/reporting.md). Run `node --test matches/summary.test.mjs` here to check cross-table consistency and the 14 altered cases. The tables identify private evidence and contain no recording or model body.
