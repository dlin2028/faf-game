# Verification plan

Define the expected trials before running them. Count each distinct fixture, seed, direction, role, and version once. Keep skipped and failed trials in the denominator. Store the tested executable and data digests, settings, inputs, focus, expected observation set, actual observation set, exit code, and earliest discrepancy per run. Artifacts may contain local names and paths. Keep them private and publish only the permitted summary.

## Verdicts

* **Verified** means the named test reached its positive observation, every required sample was present, and the accompanying negative control failed in the expected way.
* **Failed** means an observed discrepancy, invalid result, crash, missing required dependency, or incorrect admission.
* **Inconclusive** means absent, ambiguous, truncated, untrusted or internally conflicting evidence. Treat a timeout as incomplete and retain the cause.
* **Unrun** means no attempt with the required input. A missing original opponent is unrun for that comparison.

No nonverified row can become a pass by excluding it from a total. Each result names the profile, test and version it actually covers.

## Required trials

| ID | Positive observation | Negative control |
| --- | --- | --- |
| T1 | Resolve the pinned engine revision. Scan the packaged file inventory. Read the native file trace and run a relocated copy from an unrelated working directory. | Add a forbidden path, remove a required resource, or provide an empty trace. Detect each separately. |
| T2 | Load each arena through the simulation, verify dimensions, starts, distinct heights, and native unit creation, then reach live ticks. | Try an absent or invalid scenario, invalid options, and an unregistered unit. No synthetic match may start. |
| T3 | Issue a real human move with a changed destination and observe engine positions. Exercise production, construction, acquisition, combat, repair, queue clearing, and defeat. | Attempt a foreign order and a stale target. Neither may affect the victim. An invalid build may not consume funds. |
| T4 | Run seeded opponents at each available setting. Check starts, teams, resource and cap behavior, no-order completion, victory, surrender, and a draw. | Use a forbidden seed, unsupported slot count, or invalid combination. Never quietly substitute a default. |
| T5 | Record a completed match with actual orders. Replay it in a fresh process. Require matching samples at each comparable beat, identical results and final tick, and ordinary completion. | Test a modified sample, missing beat, empty sample set, duplicated beat, truncated file, missing end marker, wrong result, and incompatible version. |
| T6 | Use a real TCP stream for both GPGNet roles, fragmented messages, and shutdown. Follow with real peer command exchange and replay checks. | Reject a malformed frame, impossible transition, duplicate seat, missing peer, and stale configuration. No result after failure. |
| T7 | Start a browser session or native view, change setup, select a unit, issue an order, see progress and a result, review the replay, then launch another match. Check desktop and narrow windows. | Reject an order from a stale match or an unauthorized local origin. Stop a child during play and verify recovery. |
| T8 | Obtain the pinned reference client's eligible content and the full settings matrix through approved procedures. Verify all reachable entities and orders. | Leave an eligible case unmeasured. The coverage report must stay incomplete. |
| T9 | Host and join with a real unmodified peer through the existing lobby. Require actual inputs from both sides, per-army results, and a received recording. | Test an incompatible map or rules package in private. Do not try to persuade a stock peer to accept it. |
| T10 | Replay each T9 recording under both clients. Compare the entire agreed stream plus terminal match outcome. | Refuse partial coverage, a changed winner, a different terminal tick, or a live split. |
| T11 | Review the dependency, license, and provenance record against the actual package. | Unapproved resources, missing notices, or absent source required for distribution keep release open. |

## Evidence model

A case includes the two client identities, direction, content revision, configuration fingerprint, seed, ordinary or abnormal end, victor or draw by army, terminal tick, and a strictly increasing list of beat and digest pairs. The expected sample grid comes from the independent reference. Do not compute the expected values with the code being tested. Require exact coverage through the last expected beat. Compare native recorded checksums separately from extra diagnostic state digests. Preserve all participants' samples. Never choose a convenient majority when the live peers disagree.

A same-build replay experiment supports local reproducibility only. Require several checksum intervals and at least one verified human input that changes the world. Compare the playback result with the captured live run. Confirm a discrepancy by changing a controlled copy of an observation, never a live peer. A score, last frame, unchanged launch header, or printed word alone cannot prove equal execution.

For the target profile, expand all eligible map and configuration pairs, legal counts, active factions, reachable unit and command pairs, opponents, settings and roles. Record why any declared non-applicable case is unreachable. Preserve a distinct unidentified bucket for unresolved catalogs. A coverage report may not declare the target complete until the expected set is independently identified and checked.

## Review and handoff

Retain the original specification digest separately from later addenda. Record design alternatives, verification commands, manifests and blockers. A reproducible issue should name the observed behavior, expected result, evidence, and next necessary input. Keep open legal and operational questions visible alongside engineering results. Do not publish, contact live players, or modify an installed game in a verification run.
