# T10 · Replacement comparison on controlled terrain

The provider **fails compatibility**. Even with the correct maps supplied as a private control, it cannot reproduce either full reference match. An unchanged registry and a successful process exit both miss real differences.

Use the [controlled map procedure](../../../changes/2026-12-24-map-control.md) and [experiment inputs](../../experiments.md) with the T02, T03, T04 and T07 recording identities. For this run the install manifest was `489fe54900ade8298021e4d222e1225520304d2c48f2a8114add358f504f16ee`. It contains the [updated stationary bearing](../../../changes/2026-12-24-bearing.md) and texture observations through D05. Use the [independent reader and empty tool manifest](../L02/builds.tsv) with the pinned packages. On the assessor side, substitute the paths to this specific installation in the relative init. Append the original maps directory as the last mount at `/maps` on all tests except T07. No other original directory or archive is present. The installer cannot discover those reference maps. Recheck every recording's SHA-256 before and after replay.

| Fixture | Inputs | Matching scheduled checks throughout | Matching every published state | Both lanes |
| --- | ---: | ---: | ---: | ---: |
| T02 starts through beat 75 | 54 | 41 | 12 | 12 |
| T04 settings, opponents and seat counts | 229 | 209 | 209 | 209 |
| T03 extended reference match | 1 | 0 | 0 | 0 |
| T07 extended new-map match | 1 | 0 | 0 | 0 |

The [observations](control.tsv) retain the source identity, map data operation, exact registration sequence comparison, exit status, reader-reported mismatch count, first differing beats, earliest observed replacement values, per-lane counts and end beats. A dash in a first-difference field means no difference through the full source interval. A dash for an end beat means there was no natural completion. Count different samples over the common interval and missing samples over the uncovered source suffix. Preserve post-stop packet counts separately. The reference values live in the original fixture tables. The reader's `game-over` status at file exhaustion does not imply a win.

* Every process opened the intended map and matched all 5,334 registrations. SCMP_006 already differed in published state at startup. It matched the next state and both scheduled checks. In total 25 of its 76 states differed.
* All twelve 551-beat AI trials differed. Each of the eight player-count cases also differed at state beat 1 and scheduled beat 50. Those eight exited 0 with no reported mismatch. The short recording carries only the earlier check. The other 209 trials establish the compared prefixes, mostly 53 packets each.
* T03 first differed at state beat 1 and scheduled beat 50. The replacement reader reported a game end at 5,739 in place of 10,815. It could compare only 115 of 217 expected checks. Of those 115, 114 differed.
* T07 used the independent field on both sides. The replacement first differed at state beat 62 and scheduled beat 100. It reported game end at 6,255 in place of 6,427. The observed 124 unequal checks and three absent checks preclude interchangeable results even on a shared new map.

These trials hold the scenario constant and replace many other inputs. A mismatch cannot identify which of those inputs caused the failure. Narrower variants, such as [T09](../T09/README.md), can test individual hypotheses. Keep all recorded failures when adding a new measured profile.
