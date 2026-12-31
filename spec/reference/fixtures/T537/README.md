# T537 · Three- and four-seat games on Syrtis Plateau

The [roster procedure](../../../changes/2026-12-31-neroxis-rosters.md)
used [Neroxis 112](../T536/README.md) and the reference provider.
The two providers used the same tools, settings, seed and generated
field. The [mounts](mounts.tsv) identify their independent inputs.
The reference already had the map in the vault.

## Results on 31 December 2026

| Case | Last beat | Live states | Computed checks | Stored | Reports moved | Winning armies |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| [teams](teams.json) | 8807 | 8808 | 177 | 176 | 144 | 1, 3 |
| [rematch](rematch.json) | 6999 | 7000 | 140 | 140 | 107 | 1, 3 |
| [ffa](ffa.json) | 7679 | 7680 | 154 | 154 | 129 | 1 |

Across both writers, all 23,488 pairs of live states and 471 pairs
of computed checks agreed. Each recording was replayed by its own
provider and the other provider. All twelve readers reproduced
the states, checks, registration order, ordered results and Sync
bytes, including two states after each end. The rematch readers
computed one additional check at 7000 during shutdown.

The first report placement difference was at 150 in all three cases.
Headers and advance commands through the end agree. The free-for-all
reference has one additional advance after the result. Neither teams
recording stored the report at 8800. The [live rows](teams-live.tsv)
contain that value. The [report table](teams-reports.tsv) keeps
it absent. Changing only the seed to 4166 produced the separate
four-seat rematch. Its success leaves the first omission unresolved.

Every process logged one unavailable AI location lookup. The first
team case also logged an invalid MAIN location. [Log order](log-order.tsv)
uses the most recent phase print, which only bounds the incident.
See the [actual field loads](field-operations.tsv), [reader access](access.tsv)
and [process identities](identities.tsv). These private trials do
not establish live service delivery or general AI compatibility.

## Repetition

Use a fresh directory per variant. Keep both output streams when
the strict check returns a failure for a missing source report.
Use the same arguments and append `--review` to review retained data.

```powershell
node tools/neroxis-rosters.mjs 'out/Neroxis 112' 'out/teams-1' teams
node tools/neroxis-rosters.mjs 'out/Neroxis 112' 'out/teams-2' rematch
node tools/neroxis-rosters.mjs 'out/Neroxis 112' 'out/ffa-1' ffa
node --test tests/neroxis-rosters.test.mjs
```
