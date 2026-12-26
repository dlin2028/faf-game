# Local provider assembly

Use this contract for independently implemented generator modules. The [provider](provider.md) defines the directory layout, playable modes and acceptance tests. The three generation modules use only the handoff and their own deterministic construction rules. They require no packages outside Node 24 standard modules. They operate without the original installation, a network connection or a running desktop.

## Module boundary

Expose one named synchronous generator per file. The argument is the absolute physical path of this reference directory. Each yield is a two-element array containing an absolute virtual path followed by a Node Buffer. Use the normalized spelling from the relevant table, preserve case-sensitive names inside data, and encode text as UTF-8 without an initial marker. Do not accept a path from a network client, script or launch parameter in a generator. Read no physical inputs outside this handoff. Let the assembler validate each path before writing it and reject any duplicate.

| Module | Function | Required path set |
| --- | --- | --- |
| `generators/textures.mjs` | `textures(reference)` | Each path in [the DDS table](texture-dimensions.tsv), once. Include cursor, interface, game and environment images. |
| `generators/models.mjs` | `models(reference)` | Union of the measured and presence tables for [SCM](model-limits.tsv), [other SCM](model-presence.tsv), [SCA](animation-timing.tsv) and [other SCA](animation-presence.tsv). Exclude files belonging to the retained NX2 layer. |
| `generators/maps.mjs` | `maps(reference)` | Four local files for [the duel](scenario-duel.json) and any additional declared independently authored skirmish scenarios. Any map-specific graphics live under the same map folder. |

Also export `scenarios` from the map module, an array of records with fields `id`, `title`, `scenarioFile`, `slots`. The first record is the duel. Use integer seats, positive version numbers formatted with four decimal digits, and distinct lower-case ASCII identifiers matching `[a-z][a-z0-9_]*`. A versioned folder uses `/maps/id.vNNNN/`. The companion filenames repeat the unversioned ID before `.scmap`, `_scenario.lua`, `_save.lua` and `_script.lua`. Register only tested scenarios with the user launcher. A scenario ID, a versioned directory and a virtual scenario filename have different roles.

The assembler also provides the one [registered prop](rules.md). Use a separate prefix for any independently authored interactive launch module. Give the user process no arbitrary console command or external script input. A fixed application string can invoke a known package-owned launcher if the direct route does not create an opponent. The [native route details](direct.md) describe how to test this. The generated scenarios must remain usable in the standard skirmish and private test interfaces.

## Determinism and diagnostics

Sort the final manifest by canonical file path in code unit order, using forward slashes. Include a format version and the generator revision. Record SHA-256 only as a file identity check. No personal name, local drive path, clock time or session ID belongs in deterministic content. Check size and digest before copying an external file and again on the new file. Reject destinations under either input folder, generated device aliases, alternate data streams, upward traversal and symbolic links. A manifest excludes itself. Fail validation if any ordinary file has been changed, added, renamed or removed in the assembled tree.

For each generated family, check structural consistency without the game. A broken image mask, an impossible record offset or a missing referenced map companion should fail the respective test. Do not require the same artwork or the same bytes from two independent implementations. Require the *same* implementation to reproduce its own output exactly. Keep new assets and their authorship documentation together in the source tree. Maintain the difference between the supplied ruleset's inputs and the new provider in all results.

Use [the trial contract](experiments.md) with private working files for native tests. The command and output directories must not identify the reference installation to the candidate. Record profile, seed, occupied slots, effective settings, selected dependencies and terminal evidence. In a separate comparative run an assessor can mount a held-out reference map or isolate a single family. Label all such comparisons explicitly and never package their mounts, recordings, output directories or calibration files.
