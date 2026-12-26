# faf-game multiplayer replacement specification

Revision 1, 24 December 2026. This is the target contract. A requirement here describes the acceptance test for a future or current build. Consult the verification report for results.

A player with no original game installation can start a skirmish, host or join through the existing lobby, finish a game with unmodified peers, save a recording, and play a recording made by either client. Every participant sees the same outcomes. The player can install this client without downloading game data through an updater. Other participants keep their existing client and content.

## Scope and evidence

The unit of compatibility is a tuple of engine build, peer executable, lobby adapter, featured mod and patch, simulation settings, map revision, and command stream. Prove each supported tuple separately. In particular, the supplied retail executable, the FAF game package, and the replacement game form distinct test configurations. A version field cannot establish equivalence.

The target includes the union of base multiplayer maps, eligible armies, commands, computer opponents, start configurations, player counts, and settings that the selected reference stack actually uses. Include a dependency only if an observed multiplayer session or an engine interface consumes it. Record the caller and test that exercises it. Do not rebuild campaign missions, tutorials, editors, cinematics, unrelated content hidden in archives, or a new game engine. Launch, discovery, staging, and verification belong to the product where play or evidence requires them.

| Record | Purpose |
| --- | --- |
| [Reference inventory](inventory.md) | Pin the input versions, map candidates, and limits of the inventory. |
| [Development and rights](provenance.md) | Control what can enter the specification and distribution. |
| [Engine contract](engine.md) | Define the data shapes, ownership rules, and native loading sequence. |
| [Simulation](simulation.md) | Define the observable behavior and order catalog. |
| [Networking and replays](interop.md) | Define peer, lobby, recording, and playback acceptance. |
| [Local playable profile](local.md) | Specify independent content, controls, defaults, and limits for exercising the engine. |
| [Verification](verification.md) | Define conformance tests, controls, failure handling, and evidence. |

## Acceptance criteria

| ID | Required result | What falsifies it |
| --- | --- | --- |
| S1 | A clean machine can play using only the packaged program, its documented system prerequisites, and the authored data. | Any dependency on installed game files, an installation path, a registry search to locate them, a fallback download, a user mod, or data cached by a previous run. |
| S2 | The chosen build of `scfa-re` runs the match, consumes its commands, advances its world, and writes its recording. | A parallel application decides the match, feeds precomputed results, or substitutes a second simulation when startup fails. |
| S3 | The same installed client hosts and joins through the existing multiplayer lobby. Both mixed-client directions run to completion without changes to peers. | An additional peer plugin, altered reference executable, alternate lobby required by a peer, missing result, or incompatible build or data. |
| S4 | All supported states and transitions produce the reference result for the same inputs. | Any divergent checksum at any comparable beat, outcome, winner, completion tick, army ownership, order result, or gameplay state. |
| S5 | Each client replays live recordings produced by the other, without conversion or simulation edits. | A lossy rewrite, skipped input, unsupported map, malformed stream, premature stop, or a missing or conflicting reference sample. |
| S6 | A reviewer can trace the origin, scope and license of every shipped input. | Unreviewed game data, copied expression, unknown license, unverifiable origin, or a missing source offer where required. |

The user requested zero desynchronizations. One mismatch rejects a claim for the affected tuple. A finite successful run supports only its recorded coverage. A missing trial remains open. Publish counts for missing, inconclusive, rejected, and completed cases separately.

## Release behavior

Use an independent content identifier for the local profile. The menu must identify local play and any unverified protocol or map. Never advertise a public match with unverified content. Report unauthenticated, incompatible, unavailable, and unsupported states before entering a match. Preserve valid recordings and the first mismatch diagnostic after failure. Do not hide, change, or suppress a peer's check to make a session appear compatible.

Local installation and offline play require no public account. A lobby can impose independent account and ownership conditions. Respect the service's authorization rules even when the runtime has no file dependency. If the service cannot admit a standalone client, keep S3 open and document which admission step failed.

## Implementation order

1. Capture the reference boundary and freeze the specification before writing runtime code.
2. Establish the negative controls and verify that the staged process uses only its approved files.
3. Load a new map and new rules through the engine. Check real session creation, army ownership, input, simulation progress, and exit.
4. Deliver a playable local match and its native recording. Replay it independently and compare the result.
5. Exercise the real lobby and game network paths in an isolated test. Test transport and simulation separately.
6. Expand coverage by verified dependency. Compare both peer roles and both replay directions. Report all missing coverage and licensing decisions.

Keep the specification baseline intact. Record later changes in a dated addendum with the triggering observation, the new contract, and the affected tests.
