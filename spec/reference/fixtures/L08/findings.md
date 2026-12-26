# L08 · What the recording establishes

The normal reader rejects the game signature at byte **21**. The separate inspector accounts for all **6,553 bytes** of the [pinned input](README.md). Its [JSON observation](observation.json) records both the signature rejection and a separate command-policy rejection. Neither check grants playback.

## Header

The exact version token is `v1.60.   6`, with three spaces before the final digit. The following v1.9 banner, four-byte terrain separator, empty mods, length-delimited tables, source list, cheat flag, terminated authority lists and signed seed fit the documented framing. The first command starts at byte 2,025.

The initial terrain check matched the operator's chosen scenario. The file pin preserves that input for subsequent runs. Its internal scenario filename differs from the terrain-based spelling only by ASCII case. The source budget and scenario timeout differ. The human and AI have distinct army labels but identical start fields. These discrepancies prevent inferring placement, timeout policy or content equivalence.

The recording lists the AI before the human and then two civilians. Only the human has the single command source. The participant order differs from the operator's lobby observation. A source index, serialized army ordinal and lobby slot serve different purposes.

## Orders and closure

| Observation | Byte offset | Sum of earlier advances |
| --- | ---: | ---: |
| Position move | 3,979 | 255 |
| Self-destruct request | 4,329 | 294 |
| Last stored report | 6,299 | 550 |
| Last Advance | 6,546 | 582 |

The two requests refer to the same unit. The callback has a nested selection and an empty external list. The existing local skirmish command check rejects this shape at byte 4,329 when applied independently to the stream. The inspection cannot establish the unit class, current ownership, handler behavior, damage or result.

The 600 records comprise one source selection, one Resume, one information pair, two requests, 12 stored reports and 583 advances of one beat each. The last seven-byte Advance ends exactly at physical EOF. There is no EndGame record. A structurally intact tail cannot distinguish a completed game from a stop on a record boundary.

## Report timing

All 12 reports refer to beats 0 through 550 at intervals of 50. Each equals the sum of advances preceding that report. The supplied engine's `src/moho/sim/SimChecksum.inl` accepts references from the current beat minus 128 up to, but excluding, the current beat. Using the preceding advance sum as the comparison clock would place all 12 reports outside that window. This is a calculation on recorded fields. No native comparison, actual simulation clock or checksum agreement was observed here.

## Reproduce

From the project root, run `node --test tests/vanilla-inspect.test.mjs tests/replay.test.mjs tests/skirmish-replay.test.mjs`. The tests use synthetic records and public examples. For the authorized closed input only, run `node tools/vanilla-inspect.mjs FILE`. Compare its parsed output with [observation.json](observation.json). The CLI verifies the file before and after inspection. It never writes a replay, launches the game or changes admission policy.
