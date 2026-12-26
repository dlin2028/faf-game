# Every Atlas field reached a result on sim-11

All 54 [completed games](fresh.tsv) finished with team 2 winning. The fixed rushcheat versus easy roster filled 277 positions and recorded 88,929 builds. These opponents and starting choices are a stress test. They cannot measure player balance or demonstrate every AI policy.

**50 recordings passed every strict check.** Each native reader matched every live state and computed check through the result. Across the 54 games that is 636,440 live state comparisons, 12,754 computed checks and no differences. Each reader wrote two more states at shutdown. The recorded reports cover only 12,752 of the 12,754 required checks. Two later reports bring the raw count back up to 12,754. Checking that total alone would hide all four failures.

| Case | Last live beat | Advances | Unreported beat | Additional beat |
| --- | ---: | ---: | ---: | ---: |
| A13 | 4,043 | 4,057 | — | 4,050 |
| A18 | 3,447 | 3,457 | — | 3,450 |
| A46 | 7,803 | 7,804 | 7,800 | — |
| A47 | 7,403 | 7,404 | 7,400 | — |

## Longer games

The [attempts](attempts.tsv) include two watchdog expirations. At 900 seconds the A29 producer left 22,031 complete state rows and 425 checks plus two incomplete lines. The A30 producer reached its result but the reader timed out after 22,922 complete state rows and 425 complete checks with an unfinished check. Both complete prefixes match later runs. An unfinished line contributes no comparison. The later A30 producer and reader both reached beat 24,483. The recordings from the two producers have different file digests despite the same match request and live values.

A29 initially reached [both beat limits](cutoffs.tsv) with no winner. The capped runs matched every live state and computed check up to those limits. Both readers produced three shutdown rows and both recordings lack the report scheduled on the last beat. The ordinary checker rejected the row count first. Keep the failure and the additional [stop diagnosis](stops.md). Neither is a completed game.

The [fourth attempt](outer-beacon.md) began again at beat zero with a higher safety limit. Its server and reader ended normally. The result at 58,371 took about 90 minutes on the server and 87 minutes on the reader. All 58,372 live states, 1,168 computed checks and 1,168 reports agreed. The longer matches share the earlier prefixes including both configured stops.

## Scope and reproduction

The [warnings](fresh-warnings.tsv) on each side include 19,601 missing model messages, 11,027 failed name lookups and 96 AI faults. A consistent simulation of those faults is still a fault. Later revisions test targeted fixes. A result applies to one build, a single seed, a specific lineup and an original field. No reader in this series was an installed FAF 3840 client.

Use the [original protocol](README.md) and [timing extensions](timeouts.md) with the [reporting procedure](reporting.md) to repeat the native experiment. Run `node --test spec/reference/fixtures/T33/long.test.mjs` from the project directory to check retained counts, field order, attempt history, cutoff relationships and rejection cases without a game installation.
