# Standalone settings and AI starts on sim-29

The second complete [matrix](README.md) passed all 265 cases in a single batch. On the [sim-29 installation](../../../forms/sim-29/edition.json), the native reader matched 44,140 consecutive live state digests and 1,010 scheduled checks, including startup. Each scheduled check also matched the corresponding server report in the closed recording. Every server reached its requested cap with no game result.

| Case group | Cases | Occupied seats | Last live beat | Live states | Checks |
| --- | ---: | ---: | ---: | ---: | ---: |
| Default settings | 1 | 2 | 75 | 76 | 2 |
| First start for each personality | 12 | 24 | 575 | 6,912 | 144 |
| One through eight players | 8 | 36 | 75 | 608 | 16 |
| Single setting changes | 208 | 416 | 75 | 15,808 | 416 |
| Remaining personality and faction pairs | 36 | 72 | 575 | 20,736 | 432 |
| **Total** | **265** | **550** | | **44,140** | **1,010** |

The [plan test](../../../../tests/matrix.test.mjs) compares the first 229 setups by label against the screened [T04 roster and settings](../T04/runs.tsv). All trials here used the project's fields. The player-count cases used Kestrel Reach, including one solo sandbox. All others used Lichen Court. The default trial and the first AI trial used identical match bytes and different caps.

The 33 settings account for all 241 [typed choices](../T01/settings.json), including 208 individual changes from defaults. Each of the twelve personalities started as the first player with each of four factions against an adaptive AI.

Of the 208 single changes, 194 had the same live state digest sequence as the default through beat 75. The 14 differences were nine `UnitCap` choices, `PrebuiltUnits` set to `On`, three `TeamSpawn` choices and `TeamLock` set to `unlocked`. This tests setup and bounded playback. It leaves open how settings affect strategy, how combinations interact, how full games end and whether any state agrees with a reference game.

## Attempts and header handling

| Attempt | Passed | Live states matched | Checks matched | Exit | Failed case |
| --- | ---: | ---: | ---: | ---: | --- |
| First pilot | 5/6 | 880 | 20 | 1 | `matrix-s12-1` |
| Second pilot | 6/6 | 956 | 22 | 0 | — |
| First complete batch | 264/265 | 44,064 | 1,008 | 1 | `matrix-s21-1` |
| Second complete batch | 265/265 | 44,140 | 1,010 | 0 | — |

The ordinary parser stopped the two failed cases before their native reader launches. The [header supplement](header.md) records each failure and the exact typed request that permits each diagnostic in matrix mode. The [prior attempts](attempts.tsv) retain both failures. Both cases passed fresh native playback in the second complete batch. Every recording in that batch contained only a source selection, unit advances and checksum reports.

## Playback and observations

The [case records](runs.tsv) include each roster, the changed option as JSON, match and recording hashes, ordinary header diagnostics and live and shutdown counts. `states_sha256` covers the ordered live state digests in lowercase hexadecimal with one LF after each digest. It excludes beat labels and shutdown.

All 265 startup [reports](reports.tsv) preceded the first advance. Of 745 later reports, 82 arrived at the scheduled advance count. The rest arrived up to 14 advances later. Across 46,432 recorded unit advances, the reader emitted 3,087 states beyond the live intervals and zero extra checks. Counts in the coverage table exclude those states.

The server and reader agreed on army order and all 550 AI archetype selections. The logs show 273 `TechSmallMap`, 213 `NormalMain`, 40 `ChallengeMain`, and eight each of `RushMainLand`, `TurtleMain` and `TechMain` per role.

Both roles logged the same [marker counts and warnings](markers.tsv). Lichen Court cached one expansion area, zero large expansion areas and 16 rally points. Kestrel Reach cached 16, eight and 171 respectively. No rally generation warning appeared.

Each of the 530 processes logged seven warnings, including a fault calling the missing `GetPreference` function. The other six concerned the application data directory, unreadable and empty preferences, two notices about skipping pregame data, and the prop count. Each role logged 265 preference faults and 1,590 other warnings. No checksum, selector, mesh or AI fault appeared in those categories.

The [reader access records](access.tsv) show data operations on only the selected map among the installed fields. Each reader accessed the required commander models and between two and fifteen distinct generated models in total. Every registry matched all 5,334 entries in order.

## Verification

The [summary](summary.json) identifies the installation manifest, pinned tools, attempts and table hashes. Run these checks at the project root. They require no native launches.

```text
node spec/reference/fixtures/T66/validate.mjs
node --test --test-concurrency=1 tests/atlas*.test.mjs tests/trial.test.mjs tests/matrix*.test.mjs
```

To run a new complete batch with the [pinned tools](../../../reproduction/pins.json) and installed sim-29 provider, use a fresh directory.

```text
node tools/atlas-trials.mjs --matrix INSTALLATION NEW_DIRECTORY d79bc87db85d97dbb585e6e1aa774f94541bfa7af6ee48500d1c8e55bca13d32
```

The private [report generator](report.mjs) reconstructs this specific sequence of attempts. It rechecks the original inputs, launches, process results, logs, recordings, sample streams, registry, accesses, verdicts and batch summaries. The two earlier failures are required for the historical report. They are excluded from the final batch totals.

```text
node spec/reference/fixtures/T66/report.mjs INSTALLATION FIRST_PILOT SECOND_PILOT FIRST_FULL SECOND_FULL NEW_DIRECTORY
```
