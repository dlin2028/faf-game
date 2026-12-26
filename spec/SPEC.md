# faf-game data provider specification

Revision 2, 24 December 2026. Target an independent replacement for the installation data actually used by `scfa-re` with FAF 3840. A user should be able to remove the original installation, launch a skirmish, host or join through the existing lobby and exchange replays with an unmodified peer. Every simulation outcome must agree.

**Can a fresh developer implement that entire target from this handoff alone? No.** This revision gives the observed data boundary, the construction and test contracts and a reproducible plan for an independently playable provider. The [open requirements](#open-requirements) identify what still prevents a claim of stock compatibility. A file catalog or a matching sequence of checksums cannot tell an implementer how to derive an unknown terrain surface or unit transform.

## How to use this handoff

An implementer can work from this folder, the [specified executable and FAF packages](reference/runtime-inputs.tsv), and the pinned public engine interfaces. All paths in this specification are relative to this folder unless qualified. `game` denotes the operator's original reference installation and `faf` the supplied FAF stack. Keep the former exclusively in the assessor's environment. Never use the former as a build dependency. References to that installation in facts and acceptance tests identify the measured inputs. No reference source tree, program archive, recording, private transcript, user profile or media belongs in a release.

The observed unit of compatibility is the combination of peer and engine versions, package order and content, game version and fixes, scenario and map revision, launch options and seat order, seed, command stream, and comparable time base. Published state also depends on the observer's focus. Use the same identity for every comparison. The tested stack is Windows x64, engine commit `3478e1617c8d20e97d5ec1789c58b70ebf759406`, game version 3840, reported game commit `d0f37b8a19aa1e6986edbe009a43652a25b37ab6`. The original binary's separate version is in the [inventory](v1/inventory.md).

1. Read the [provider requirements](reference/provider.md), [assembly contract](reference/assembly.md) and [US and California provenance controls](reference/rights.md). Create separate working and output directories. Validate all declared dependencies before assembly.
2. Implement the provider using the [file resolution rules](reference/dependencies.md), [residual prop and build predicates](reference/rules.md) and the asset contracts below. Reuse the external engine, the supplied game rules and existing launcher integration. Do not implement a separate game simulation.
3. Build a four-file scenario under its own ID using the [fresh duel](reference/scenario.md) and [test input](reference/scenario-duel.json). Respect placement, player ownership and setup ordering. Keep unverified stock IDs out of the playable list.
4. Run local installation and play checks. Separately compare each controlled replacement against the [reference experiments](reference/experiments.md). Retain negative controls and the first divergence in every comparison lane. Follow the [verification plan](v1/verification.md) and record the precise coverage.
5. Gate any compatibility or release claim on the acceptance criteria below. Recheck service terms, entitlement, distribution rights and source availability before external deployment.

## Interface index

| Subject | Implementer documents and machine-readable facts |
| --- | --- |
| Active inputs | [Mount precedence and omissions](reference/dependencies.md), [3,330-path example](reference/fixtures/T01/access.tsv), [all-map lookups](reference/fixtures/T02/access.tsv), [runtime manifest](reference/runtime-inputs.tsv) |
| Maps | [54-map inventory](reference/map-index.md), [map records](reference/maps.json), [loader and file contract](reference/map-contract.md), [terrain and placement](reference/terrain.md), [scenario writing](reference/scenario.md) |
| Lobby choices | [Option and slot rules](reference/settings.md), [33 option definitions and AI keys](reference/fixtures/T01/settings.json), [choice trials](reference/fixtures/T04/runs.tsv) |
| Rules and resources | [Build and prop observations](reference/rules.md), [construction trials and procedure](reference/construction.md), [blueprint registration](reference/blueprints.md), [native field schema](reference/catalog/blueprint-fields.tsv), [registry order](reference/fixtures/T02/registry.tsv), [footprints](reference/footprints.md) |
| Live behavior | [Command matrix](v1/simulation.md), [entity callbacks and execution](reference/entities.md), [economy samples](reference/fixtures/T04/economy.tsv), [timed AI units](reference/fixtures/T04/units.tsv) |
| Movement and models | [Binary model and animation contracts](reference/models.md), [lookup behavior](reference/model-queries.md), [timing and count bounds](reference/timings.md), [natural match queries](reference/fixtures/T03/model-queries.tsv), [creation queries](reference/fixtures/T06/model-queries.tsv) |
| Native desktop | [Launch paths](reference/direct.md), [UI and renderer](reference/desktop.md), [texture behavior](reference/textures.md), [dimensions](reference/texture-dimensions.tsv), [effect bindings](reference/effect-bindings.tsv) |
| Multiplayer | [Adapter bytes and lifecycle](reference/adapter.md), [peer messages, seats and launch](reference/peer.md), [synthetic wire vectors](reference/wire-vectors.json), [private two-client observation](reference/fixtures/L01/adapter.md), [native peer events](reference/fixtures/L01/peer.md) |
| Recording and equivalence | [Raw and wrapped replays](reference/replay.md), [controlled experiments](reference/experiments.md), [10,816-beat natural finish](reference/fixtures/T03/samples.tsv) |

## Acceptance and falsification

| ID | Pass condition | Evidence that cannot establish a pass |
| --- | --- | --- |
| S1 | Play a complete game in a relocated installation with no original files, directories, caches, user mods, registry discovery or runtime download. | Starting the process, substituting only one file family or having the reference installation available as fallback |
| S2 | The selected scfa-re build owns the simulation, gameplay command path, synchronized state and recorded stream. | A second simulator, fabricated orders or results, a static mockup |
| S3 | Through the existing multiplayer lobby, an unchanged original client joins a replacement host and hosts a replacement guest. Both finish with correct reports. Neither peer requires an add-on. | Two instances of one build, a local adapter, occupied slots, an isolated server or socket-only tests |
| S4 | Match all reachable simulation effects under every eligible base scenario, faction, order, opponent, supported player count, option combination and transition. Compare the entire eligible interval including startup and terminal beat. | A registry count, a finite sample alone, equality in one observation channel, a replay runner's exit code or an empty trial |
| S5 | Each client consumes the other's untouched recording and agrees on the command sequence, state, terminal tick and outcome. | Shared readers on a single build, a converted recording, a forced stop or playback shutdown inferred as victory |
| S6 | All inputs have verifiable origins, applicable rights, notices, independent authorship records, and any required corresponding source. | A digest, a public repository, ownership of a copy or an engineering clean-room procedure alone |

For S4 any difference rejects the affected tuple. Record inconclusive, failed and unexecuted cases separately. Provide a finite measurement with its actual coverage. Do not infer universal equivalence or guarantee future zero desyncs from the number of passing samples.

## Open requirements

| Missing independent specification or evidence | Required next evidence | Consequence |
| --- | --- | --- |
| Exact physical terrain, obstacles, starting positions, resource and prop arrangement, paths, trigger results and other authored scenario state per reference revision | Lawfully usable independently established functional representations, precise input provenance, legal review of expressive content and matching native queries for all 54 maps | Their descriptors and test samples cannot generate a matching battlefield. Substituting a similar layout would change play. |
| Required attachment transforms, hierarchy, motion over time, collisions and timing on unobserved paths | Named functional results for every exercised operation, including weapon aim, transport, effects that influence timing, upgrades, wreckage, capture and callbacks. Show equivalent physics and approved origin. | The tables establish bounds and observed requests. They leave many possible poses and outcomes. |
| Eligibility of every action, hidden dependency, RNG choice and interaction outside the pinned external FAF stack | Retain the approved ruleset exactly, or provide an authorized independent behavioral handoff for any dependency to be replaced. Test every relevant transition and combination. | The requested scope is the original installation layer. A developer cannot rewrite FAF itself from these samples. |
| Retail peer identity, complete application message shapes, launch and service admission | An authorized, build-matched unchanged peer and actual adapter. Observe private starts, both live roles, disconnections, completion and reciprocal replays. | L01 used two copies of the supplied x64 binary and stopped in staging. |
| Standalone distribution clearance | Review the [rights record](reference/rights.md), client terms, each dependency and any expressive work with qualified counsel. Verify corresponding source, notices and operator admission. | A private development configuration has no implied permission for redistribution or public service access. |

The [FAF repository](https://github.com/FAForever/fa) describes its own ownership-verification process. A runtime that does not open an installed game remains subject to service requirements. This project makes no representation of endorsement or official client status.

## Verification and history

Run `node --test spec/reference/audit.test.mjs` for the positive and negative checks. Run `node spec/reference/audit.mjs` from the repository to validate the principal tables without any installation or network. Run `node tools/blueprint-catalog.mjs ../scfa-re spec/reference/catalog --check` to compare the structural field catalog against the pinned engine checkout. None of these commands launches a game or makes a legal assessment.

[Revision 1](v1/SPEC.md) is preserved byte for byte. Its acceptance objectives, rights controls and negative tests remain applicable. Its proposed standalone rules, browser interface and custom simulation host are superseded. The measured resolution order showed that a separate ruleset would change the registered blueprints and a separate desktop would discard an already usable native lobby. Revision 2 therefore targets a new data provider. Further changes need a dated evidence record, a revised contract and a test of the affected behavior.
