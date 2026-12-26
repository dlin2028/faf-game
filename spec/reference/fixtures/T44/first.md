# T44 · First sample

All 89 location warnings on each side followed a commander kill in that log. Every disband warning preceded the first kill. The difference suggests checking the two failure modes separately. These logs cannot tie either warning to a particular army, establish causation, or place it at an exact simulation beat.

## Sample and coverage

The [pair ledger](first.tsv) covers 44 completed native pairs on 38 authored Atlas fields. The key combines the original Atlas case and provider version. Each row gives the field, seat count, provider manifest and replay SHA-256, natural end beat and any missing or extra report beat.

| Provider | Original cases | Pairs |
| --- | --- | ---: |
| sim-11 | Odd A01 through A47 except A29, even A02 through A32 except A30 | 38 |
| sim-17 | A02, A06, A09, A10 | 4 |
| sim-18 | A11, A14 | 2 |

The two fifteenth entries lacked a complete pair at the cutoff. Later repeats are outside this sample. All 44 native readers reached their corresponding game end. Live and reader state and check comparisons agreed. Forty pairs passed strict validation. The four strict failures remain failures.

| Case | Provider | End | Missing report | Extra report |
| --- | --- | ---: | ---: | ---: |
| A13 | sim-11 | 4043 | — | 4050 |
| A18 | sim-11 | 3447 | — | 3450 |
| A47 | sim-11 | 7403 | 7400 | — |
| A02 | sim-17 | 13203 | 13200 | — |

## Counts

The [role totals](warnings.tsv) apply two classifications to the same physical warning lines. The columns beginning with `trial_` preserve [ordinary trial categories](../../../../tools/trial.mjs). Each detailed category below also counts each line once. Commander kills count toward routine notices. A repair requires both the nil argument warning and its repair frame in the same indented continuation. An unfamiliar warning remains in the totals.

| Detailed category | Server | Reader | Server runs affected |
| --- | ---: | ---: | ---: |
| Location lookup | 89 | 89 | 38 |
| Invalid main area | 32 | 32 | 5 |
| Invalid naval area | 2 | 2 | 1 |
| Missing category method | 1 | 1 | 1 |
| Disband | 7 | 7 | 7 |
| Repair | 2 | 2 | 2 |
| Initial build | 3 | 3 | 3 |
| Transport load | 2 | 2 | 2 |
| Adjacency callback | 177 | 177 | 20 |
| Separation callback | 40 | 12 | 20 |
| Discarded object | 972 | 972 | 32 |
| Preference access | 44 | 44 | 44 |
| Failed selector | 188 | 188 | 13 |
| Missing mesh | 168 | 168 | 2 |
| Routine | 243 | 243 | 44 |
| Uncategorized | 0 | 88 | 0 |
| **All warnings** | **1970** | **2030** | **44** |

| Ordinary category | Server | Reader |
| --- | ---: | ---: |
| checksum | 0 | 0 |
| missingMesh | 168 | 168 |
| selector | 188 | 188 |
| aiFault | 39 | 39 |
| preferences | 44 | 44 |
| discardedObject | 972 | 972 |
| locationLookup | 89 | 89 |
| otherFault | 3 | 3 |
| otherWarning | 467 | 527 |

Each reader has two uncategorized warnings. Server logs retain 29 warnings after statistics, including 28 separation failures across 15 runs and one discarded object on sim-11 A26, line 301. Subtracting only those 28 separation failures gives the reader's separation count in each pair. Every other detailed count except uncategorized agrees pair by pair. All observed adjacency and separation receivers were in the UEB family.

## Order and exceptions

The [ordered events](events.tsv) retain 2,602 server and 2,390 reader events. Line numbers start at one in each role's own log. Each AI warning stores the latest earlier kill and defeat lines within that log. The reader has no server result lines. A dash means there was no observation or the field does not apply. Seat values on results are synthetic numbers. Cache values count markers, with repeated observations preserved in order. A kill interval starts with a kill notice and ends at the next such notice or log end.

- Each role reported 111 kills. Location warnings occupied 89 distinct kill intervals, one per interval. On sim-11 A12, the server logged a kill at 199, a location warning at 200 and the first defeat at 203. On sim-11 A19 seven main-area warnings at 240–246 fell between kill 239 and defeat 247. All 32 main-area warnings followed a kill.
- The two naval warnings and category warning occurred on sim-18 A14 at 347–349, following kill 344 and defeat 346. On sim-11 A14 those categories were absent. All six repeated fields have the same observed naval, expansion, large expansion and rally cache sequences across providers. Matching counts alone cannot establish which hints an AI used.
- Both transport warnings and all three initial build warnings precede the first kill. The sim-11 repair on A25 preceded it, while the one on A28 followed it. For the three initial build cases, the respective ordinary and large expansion counts were 0 and 3 on A15, 0 and 1 on A18, and 4 and 1 on A32. No run had both counts zero.
- Among the 31 pairs with neither a missing mesh nor a failed selector, 25 still had location warnings, four had disband warnings and 11 had adjacency failures. A model warning is therefore unnecessary for these observations.

These are observations about this fixed sample. For new games, flag a lookup before a kill, several lookups in one interval, a disband after a kill, a different receiver family, a new warning or a role difference for inspection. The [classifier](classify.mjs) records these outcomes without prescribing the old pattern. A new profile or a controlled game belongs in a separate comparison.

## Reproduce

From this fixture directory run `node first.mjs` for the portable checks and `node --test first.test.mjs` for the [tests](first.test.mjs). The [validator](first.mjs) independently recounts the ordered events and checks the fixed pair and event snapshots. To reproduce from the original private trial tree, run `node first.mjs <private-trial-root>` with its parent directory containing the four original batches. This reads existing trials only.

The private comparison reconstructs each original Atlas plan and checks the exact match bytes, seats, options, launches, provider identity, replay bytes, recorded command source, natural outcome and native comparisons using the [ordinary evidence checks](../../../../tools/evidence.mjs). It requires the original diagnostics and strict verdicts and compares every regenerated portable row. The public tables alone can verify their arithmetic and identities. Independent verification of the underlying play requires the original recordings and logs.
