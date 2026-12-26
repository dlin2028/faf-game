# Reproduce a local AI match

The trial entry point takes an installation path, a new run path and optionally a local JSON plan path. Omission selects one instance of the [T07](../reference/experiments.md) duel with the replacement content. A plan is a nonempty array of closed records. No paths, Lua, mods, scenario scripts, profile or controller settings may come from the plan. Use only this schema.

| Field | Allowed values | Default |
| --- | --- | --- |
| scenario | Exact installed scenario ID | relay_plain |
| seed | Integer 1 through 2147483647 | 4165 |
| limit | Positive signed 32-bit integer, beats | 28000 |
| players | Ordered array from two to the scenario seat count. Each entry supplies faction 1 through 4, an exact personality key and a positive team up to 9. | Fill all slots. Use factions 1, 3, 2, 4 in that cycle. First AI rushcheat, all others easy. Odd slots team 2, even slots team 3. |
| options | Object of exact T01 keys and typed wire values | 33 [default options](../reference/settings.md) |

Use the [native setup](../reference/experiments.md) in recorded field order. Encode one-based numeric slots in order and use `Test` plus decimal slot for the name. Make no inference of omitted options from a prior run. Forbid conflicting names and paths before starting a process. Keep every trial separate. A valid request may produce a stopped or unresolved game. It still fails the [win and replay criteria](2026-12-24-trial.md). Report the failure and keep all artifacts collected. Do not retry until a preferred result is obtained or exclude failures from an aggregate.

Reconstruct the expected package manifest and verify the entire installation before play. Ensure no file is added under its mounts or edited during testing. Require the exact recorded installation and match identities when replaying captured evidence. Stage the three native test files in a separate tool directory with locally observed hashes and no adjacent game content. Record their identities per run rather than presuming a compiler produces the exact L02 binaries. Preserve real exit status and separate logs. No execution from an archive, an output recording or text copied from an opponent. Pass arguments directly. Each invocation gets an empty working directory and private home for cache, vault and preferences. Clear inherited SCFA switches. Keep the test command line and the recording local.

Check both launch identities, [positive file resolutions](2026-12-24-access.md), ordinal order, [source and fresh replay](2026-12-24-trial.md). Before and after inspection or native playback compare the recording hash and size with the freshly produced file. Keep recorded evidence, exit statuses and checks separate from the verdict. A retry uses a new output path. A failing test returns failure even if earlier tests passed. A passing test establishes only the measured replacement versus itself at that configuration.
