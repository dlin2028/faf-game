# A stop and a completed long match on sim-21

The [two new projectile bindings](../../../../changes/2026-12-26-beacon-projectiles.md) were tested separately and as part of the entire sim-21 installation. Each field used maximum seating, seed 4165 and the same pinned settings on the project terrain.

| Field | sim-11 recording and two replacement models | sim-11 recording on sim-21 | New sim-21 recording on sim-21 |
| --- | --- | --- | --- |
| March of Terns | All 24,486 states and 490 checks agree. End at 24,483. | 424 reported mismatches. End at 24,431. | Team 2 won at 24,431. All 24,432 live states and 489 reports agree. |
| Outer Beacon | All 28,004 states and 561 checks agree through a capped recording. | 519 computed checks differ. The recording has no report at 28,000, leaving 518 reported mismatches. | Still active at 56,000. All 56,001 live states and 1,121 computed checks agree. The report at 56,000 is absent. |

[Historical comparisons](differences.tsv) on both full installations first differ at state 62 and check 100. [Recorded warning counts](history-warnings.tsv) differ considerably even when a model substitution leaves the measured state unchanged.

The [fresh completed game](fresh.tsv) includes 3,862 builds. Both passes reported 427 selector warnings. The [longer capped attempt](stopped.tsv) had defeated armies 2, 6 and 8. Armies 1, 3, 4, 5 and 7 remained. Both processes reported 8,217 selector warnings, one AI fault and four other faults. Neither the increased limit nor the agreement at 1,120 reported checks establishes a winner. This remains a failed completion test. Keep this attempt separate from [the sim-11 run](../../T33/outer-beacon.md) and [later observations](../../T52/README.md).
