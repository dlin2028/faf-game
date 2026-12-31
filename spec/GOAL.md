# faf-game compatibility goal

Effective 26 December 2026. **FAF 3840 is the sole compatibility target.** This is the controlling scope for development, tests, milestones and release claims. In the [frozen specification](SPEC.md), “original client” means an ordinary unmodified FAF 3840 client with its original game data. Earlier work on a retail executable without FAF is historical. Other FAF versions are outside this target.

Build an independent Windows x64 provider for only the installation inputs that [scfa-re actually consumes](reference/dependencies.md). Use scfa-re for simulation, player commands, networking, rendering and replay. Keep the existing FAF lobby and game rules. A player must be able to install and play faf-game without the original installation or any file taken from it. Their opponent must be able to use an ordinary FAF 3840 setup without installing or changing anything for faf-game.

## Neroxis maps

Effective 31 December 2026 UTC, at the project owner's direction, **use
Neroxis-generated maps for FAF 3840 multiplayer and replay compatibility**.
This replaces the requirement to reproduce or support the 54 original
multiplayer maps. Skip work on supplying those maps. Games and replays
that require them are outside the release target.

Keep the Atlas maps for local play and tests. Preserve earlier measurements
and allow private stock-map recordings as regression controls. Neither set
counts toward Neroxis acceptance. Never substitute a different map under
an existing map ID.

Specify the supported Neroxis versions and options. For each case record
the full map name, generator version, seed, options and actual map inputs.
Verify that both clients and replay readers resolve the same simulation
inputs through their normal workflows. The FAF peer must need no manual
map transfer or special setup. A map name alone cannot establish agreement.

## Work from the specification

1. Read this goal, [revision 2](SPEC.md), its [supplements](UPDATES.md) and the [FAF 3840 specification](FAF3840.md) in that order. Use the newer, narrower rule where requirements differ. Preserve the [frozen file list](BASE.sha256) and earlier measurements.
2. Specify each new behavior before implementing it. Include inputs, output types and units, ordering, boundary cases, rejection conditions, independent reconstruction steps and a test that would expose a wrong implementation. Record unknowns explicitly. A reference hash can check a recipe but cannot replace one.
3. Specification agents may inspect the original game, including its code and data, read-only for reference work. Record functional requirements, sources and uncertainties in the specification. Implementation agents must not inspect original game code. Give them the specification and screened observations. Keep original code and raw game assets out of the repository, implementation handoff, build and distribution. Preserve the neighboring `game`, `faf` and `scfa-re` trees. Keep logs, profiles, caches and generated files outside them.
4. Use the [pinned runtime inputs](reference/runtime-inputs.tsv). The current reference uses scfa-re commit `3478e1617c8d20e97d5ec1789c58b70ebf759406` and the FAF 3840 game packages identified in [revision 2](SPEC.md). Record identities for the actual reader, writer, peer, ordered mounts and variant used in every comparison.
5. Record provenance and negative results with each milestone. Run the applicable tests and verify a clean export before publishing a milestone commit. Publish original work and sanitized measurements only. Keep private binaries, raw captures, credentials and profiles out of Git.

## Simulation-critical attachment transforms

Effective 28 December 2026 for new work. This guidance supersedes earlier
instructions to use only aggregate statistics or exclude time-indexed
measurements for simulation-critical attachments. Keep those instructions
for reproducing the earlier editions. Preserve their measurements and recipes.

Specification agents should give implementers the exact functional transforms
the simulation consumes. Include position and rotation throughout an action,
including ordered samples by phase, fractional phase, event or tick as needed.
This applies to moving and stationary points, their contributing parents and
transitions. Implementation agents may use these values directly to implement
and verify behavior. Averages, ranges and hashes are useful diagnostics.
Do not substitute them for available exact values.

Use the [measurement and handoff procedure](changes/2026-12-28-simulation-attachments.md).
Keep original game code, raw assets and unscreened captures separate under
the role boundaries above. Scope a limitation to the reason it actually
applies. Record missing measurements as open tasks for specification agents.

## Acceptance criteria

The following requirements refine S1 through S6 in [revision 2](SPEC.md#acceptance-and-falsification). All six must hold for full compatibility. Use the [project status table](../README.md#project-status) for the current evidence.

| ID | What a pass requires |
| --- | --- |
| S1 · Standalone | A fresh implementer builds from the published specification and declared external dependencies without looking at the original installation. Relocate the package and finish a Neroxis game and replay without access to original files, pre-existing caches, personal mods, registry fallback or a runtime download. Check the complete input inventory, including map generation dependencies. |
| S2 · Engine | The pinned scfa-re engine performs the actual simulation, issues normal orders, synchronizes state and writes native replays. Limit new provider work to observed engine needs. Preserve existing application, version and integrity checks. |
| S3 · FAF lobby | Through the existing FAF lobby, faf-game hosts an unmodified FAF 3840 guest and joins a game hosted by one. Both games use Neroxis maps, accept ordinary player commands and finish with matching results. The peer uses the ordinary FAF setup and data without an extra patch, adapter, mod, override or special launch procedure. Confirm the actual service path, declared game version, default negotiated settings and peer identities. |
| S4 · Simulation | Match simulation across supported Neroxis maps and every supported combination of factions, units, orders, AI opponents, seat counts, settings and transitions. Compare initialization, all applicable states and scheduled checks, commands, terminal tick and outcome per army. Require zero desyncs and identical results. |
| S5 · Replay exchange | For both S3 roles, keep each writer's untouched native recording, verify its identity before and after playback and play it in the other ordinary client on the same Neroxis map. Require agreement on order stream and authority, observed states, scheduled checks, terminal tick and every outcome. A conversion, shared reader, missing sample, forced stop or successful process exit alone cannot pass. |
| S6 · Provenance | Maintain [US and California review records](reference/rights.md), independent design and implementation records, notices, applicable permissions and required source for each component. The [GPL version 3 only](../LICENSE) grant covers this project's original work. Check service terms and rights separately before any external deployment or distribution of dependencies. |

## Evidence boundaries

Keep four kinds of evidence separate. A same-build test checks internal consistency. A test with original data on both sides checks the reference setup. A locally controlled match with an installed FAF peer checks only its measured configuration. Only a verified service match under S3 can establish lobby interoperability. Report added maps, explicit overrides, harnesses, special mounts and incomplete coverage with the result.

Record the first divergence for each tested configuration. Separate a failed comparison from a test that never reached the comparison, and both from an untested case. Passing finite samples establishes only that measured coverage. Never infer complete simulation compatibility from map counts or matching outcomes alone.
