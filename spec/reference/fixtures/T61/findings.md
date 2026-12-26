# T61 findings on residual warning events

The sim-26 trials reported no failed model loads or assignments. Both roles still reported 1,840 failed selector requests and 1,550 operations on discarded objects. The trial counter also put 244 server and 203 reader adjacency failures in `otherWarning`. Matching live and replay states can coexist with these faults.

## Where the roles differ

| Edition | Server warnings | Reader warnings | Matched in order | Fields with a server suffix | Extra server events |
| --- | ---: | ---: | ---: | ---: | ---: |
| sim-11 | 33,450 | 33,523 | 33,415 | 15 | 35 |
| sim-26 | 4,177 | 4,244 | 4,136 | 19 | 41 |

Every reader began with two warnings about an unreadable preferences file and a fallback to empty preferences. After these two events, the entire reader sequence matched the beginning of the server sequence by screened code. Every additional server event was a failed `OnNotAdjacentTo` callback. Sequence position alone does not establish its simulation beat or cause.

Five sim-11 fields and eight sim-26 fields had equal warning totals. Each of those servers had two extra callbacks. The two reader settings warnings hid that difference in the totals. No pair had identical counts by code across the full logs.

## Operations to check independently

The following counts apply to each role unless a row separates them. A warning counts one reported event. Several events can describe the same underlying problem. They cannot establish the number of affected players.

| Observation | sim-11 | sim-26 |
| --- | ---: | ---: |
| Model load failure | 15,486 | 0 |
| `SetMesh` failure | 4,115 | 0 |
| Failed selector request | 11,027 | 1,840 |
| Discarded object | 2,003 | 1,550 |
| `OnAdjacentTo` with a nil table index | 155 | 188 |
| `OnNotAdjacentTo` with a nil table index, server | 54 | 56 |
| `OnNotAdjacentTo` with a nil table index, reader | 19 | 15 |
| Missing `GetLocationCoords` method | 109 | 101 |
| Invalid main location | 83 | 41 |
| Invalid naval location | 4 | 12 |
| Aborted transport load | 37 | 6 |
| Unclassified warning | 0 | 0 |

**Selectors.** The six affected sim-26 fields were A07 with 2 events, A14 with 11, A28 with 2, A29 with 1,100, A30 with 634 and A52 with 91. Of 1,685 `CreateTrail` failures, 1,259 named `Contrail_Right`, including 998 for `uea0304`. Another 34 warnings identified `Buildpoint_Center` without an actor or named native call. The review found no further explicit model or selector failures outside the two original groups. The logs cannot establish that all dependencies resolved.

**Callbacks.** All 830 adjacency failures across the four sets of logs reported a nil table index. The callback recipient was explicit. The key and the other participant were unknown. On sim-26, `OnAdjacentTo` failed on 22 fields per role. The most frequent recipients were `ueb1201` with 73 events, `ueb4202` with 56 and `ueb1301` with 31. Test these recipients with known neighbors and observe both callbacks separately before changing adjacency behavior.

**AI and script faults.** The naval location warnings, aborted loads and three cases per edition with a missing initial build location or target fell under `otherWarning`. On A29 in sim-26, a missing `GetNumCategoryFactories` method counted as `aiFault` because a caller was `PlatoonDisband`. A29 also showed a nil string argument to `find` during `UseTransports`. A24 showed a nil argument to `ParseEntityCategory` during `EngineerTryRepair`. Both editions reported a missing `SetupEngineerCallbacks` field on A50 and an unavailable build template on A29. The sim-11 A29 fault in `AssignUnitsToPlatoon` gave no specific cause. A classified event can still have an unknown cause.

## Evidence and verification

This offline review used one completed game per field in [T33](../T33/fresh.tsv) and [T52](../T52/fresh.tsv). The manifest receipts, closed match and recording hashes, field, player order, winner, build counts and end beat identified each game. A51 retained its reversed start labels. The review excluded timeouts, capped runs and other sessions. It retained terminal games with failed recording checks, four on sim-11 and nine on sim-26. The [edition comparison](../T52/compare.tsv) records diverging simulations. Differences in counts cannot identify a provider change as the cause.

Each warning header started one event. Indented diagnostics ended at the next unindented line. The original priority was checksum, mesh, selector, AI, preferences, discarded object, location, other fault, then other warning. Only the original AI rule extended its search to indented diagnostics for script faults. Every group matched the published [T33 counts](../T33/fresh-warnings.tsv) and [T52 counts](../T52/fresh-warnings.tsv) for each field and role. A separate pass used the header and its diagnostics to identify the operation and reason.

* [Operations](operations.tsv) compares the editions and retains a separate unclassified row. Zero means each observed header matched a category. It says nothing about unlogged conditions.
* [Codes](codes.tsv) adds the recipient and functional key when available. A dash indicates an absent or inapplicable value. For selector failures, the context names the callback or a reported caller. The operation names the failing call when available.
* [Field counts](counts.tsv) lists every observed field and code pair. Omitted pairs have zero events in both editions. Columns ending in `11` and `26` give the separate role totals.
* [Order](order.tsv) preserves the screened code sequence per role. A code followed by `*` and a number repeats that many times. [Role comparisons](roles.tsv) shows whole-log equality and the reader prefix, matched sequence and server suffix lengths.

Run `node --test spec/reference/fixtures/T61/verify.test.mjs` from the project directory. The verifier checks the selected identities, event definitions and order against fixed digests. It recomputes all counts and role comparisons from the screened sequences. It cannot recover private logs or verify their interpretation independently. Keep these observations within the [project evidence boundary](../../rights.md).
