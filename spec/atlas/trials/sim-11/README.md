# Atlas trials for sim-11

The full run used manifest SHA-256 `4cb87cddcb3e6f1214da1055f7a09e013417ebeba7d13599068307748c7db1d7`.
The server stopped at beat 75. Each recording ran in a fresh, unfocused reader.
These runs test startup and replay through that beat. They establish no natural winner or peer compatibility.

## Native replay

| Mode | Worlds | Seats | Matching states | Matching checks | Shutdown states per replay |
| --- | ---: | ---: | ---: | ---: | ---: |
| Capacity | 54 | 277 | 4104 | 108 | 3 to 16 |
| Duel | 54 | 108 | 4104 | 108 | 3 to 16 |

## Two-seat comparison with T02

0 of 54 worlds matched both T02 sequences throughout the live interval.
The [per-world table](handoff.tsv) gives the first differing values.

| Sequence | Matching samples | Worlds matching throughout | First differing beat and world count |
| --- | ---: | ---: | --- |
| states | 0 of 4104 | 0 | Beat 0 on 54 |
| checks | 48 of 108 | 0 | Beat 0 on 6, Beat 50 on 48 |

## AI marker caches and warnings

The [marker table](markers.tsv) lists each native process. Counts below include all warning lines.
Rally generation warnings and missing GetPreference calls are subsets of those totals.

| Mode | Process | Warnings | Rally warnings | GetPreference faults | Empty expansion | Empty rally |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| capacity | server | 378 | 0 | 54 | 0 | 0 |
| capacity | reader | 378 | 0 | 54 | 0 | 0 |
| duel | server | 378 | 0 | 54 | 0 | 0 |
| duel | reader | 378 | 0 | 54 | 0 | 0 |

Each list includes a world if any tested process reported the condition.

* Empty expansion cache. None.
* Empty rally cache. None.
* Missing cache evidence. None.
* Rally warning. None.

See the [trial procedure](../../../changes/2026-12-26-atlas-trials.md) and [column definitions](../README.md).
