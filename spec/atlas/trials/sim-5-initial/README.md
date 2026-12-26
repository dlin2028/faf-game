# Atlas trials for sim-5-initial

The full run used manifest SHA-256 `edb3325d8cb975e668d00259beb5c4e44a7205c544f731e5b1734e63dfa59503`.
The server stopped at beat 75. Each recording ran in a fresh, unfocused reader.
These runs test startup and replay through that beat. They establish no natural winner or peer compatibility.

## Native replay

| Mode | Worlds | Seats | Matching states | Matching checks | Shutdown states per replay |
| --- | ---: | ---: | ---: | ---: | ---: |
| Capacity | 54 | 277 | 4104 | 108 | 3 to 15 |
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
| capacity | server | 429 | 51 | 54 | 15 | 15 |
| capacity | reader | 429 | 51 | 54 | 15 | 15 |
| duel | server | 408 | 30 | 54 | 15 | 15 |
| duel | reader | 408 | 30 | 54 | 15 | 15 |

Each list includes a world if any tested process reported the condition.

* Empty expansion cache. A13, A17, A18, A19, A22, A31, A34, A36, A37, A38, A39, A42, A43, A44, A46.
* Empty rally cache. A13, A17, A18, A19, A22, A31, A34, A36, A37, A38, A39, A42, A43, A44, A46.
* Missing cache evidence. None.
* Rally warning. A13, A17, A18, A19, A22, A31, A34, A36, A37, A38, A39, A42, A43, A44, A46.

See the [trial procedure](../../../changes/2026-12-26-atlas-trials.md) and [column definitions](../README.md).
