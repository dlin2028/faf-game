# Building and testing the provider without the commercial installation

**The handoff was sufficient to regenerate all 6,276 specified provider files for sim-24.** Two independent assembly runs and a third using the published edition selector matched every path, length and byte digest. Both installations completed the same two native scenarios. Each played the other installation's recording, including all reported checks and both reader shutdown samples. These tests cover the two private builds of our own game. They do not demonstrate an ordinary FAF 3840 lobby join, original map substitution or commercial replay interchange.

The [sim-30 exercise](current.md) repeated the assembly with a restricted set of 34 inputs, compared every generated file and checked the specification's installer against the new edition. Select it explicitly in the independent desktop and LAN tools. The earlier native transfer tests still refer to sim-24.

## What the implementer had

The assembler received a limited brief containing the [contract](contract.md), the handoff data and three separately written encoders for [maps](../atlas/reproduction/README.md), [model forms](../forms/reproduction/README.md) and [textures](../paint/reproduction/README.md). The assembler had no need for the production generators, installed output, original game or expected result digests. [The first report](REPORT.md) describes the assembly. This was a procedural separation on one computer. It tests whether the specified data can be built without consulting the source installation. It does not establish legal independence, clear redistribution, recreate external dependencies or prove someone could derive the original game from this brief.

| Generated family | Files |
| --- | ---: |
| 54 Atlas and seven Relay fields, 17 files each | 1,037 |
| Other DDS images | 3,535 |
| Model files | 1,436 |
| Animation files | 266 |
| Wreckage blueprint and mount file | 2 |
| **Total** | **6,276** |

An assessor supplies 191 [pinned runtime files](../reference/runtime-inputs.tsv) from the separate engine and FAF packages for play. The Windows launcher, field chooser, session module and recordings browser are separate production features outside this experiment. See [the complete production instructions](../../README.md).

## Reproduce the test

Use Node 24 x64. From the project root use clean, nonexistent sibling destinations with sufficient space for two full providers. The commands follow this workspace's separate engine and package paths. Use the engine and packages only as authorized. Keep the original game unmounted.

```powershell
node spec/reproduction/assemble.mjs spec ../rebuild-24 ../rebuild-24.tsv --edition sim-24
node tools/reconstruction.mjs install ../rebuild-24 ../scfa-re/build/clang-x64-release/src ../faf/gamedata ../tree-24
node tools/reconstruction.mjs check ../tree-24
node tools/reproduction-trial.mjs ../tree-24 ../rebuild-trials spec/reproduction/trials.json --timeout-seconds 7200
node --test spec/reproduction/*.test.mjs
```

The [first ledger](sim-24.tsv) contains 2,664,072,457 bytes across the files. Its normalized SHA-256 is `3348566ec5a6547598a1c8c9f3d0daaef1e79b22760414df63c8907af9b8fdf5`. The administrator of the test compares this only after the independent assembly. Without the [edition override](editions.md), the writer uses the latest published design data. The assessor's native transfer harness accepts only the exact [sim-24 identities](pins.json).

For a reciprocal run the operator needs an unmodified production sim-24 tree as well as the reconstructed tree. Use the [native procedure](native.md). The recording remains in the producing trial folder and each consumer uses a new destination.

```powershell
node tools/transfer.mjs ../tree-24 ../rebuild-trials/001 out/sim-24 ../to-production-16
node tools/transfer.mjs ../tree-24 ../rebuild-trials/002 out/sim-24 ../to-production-11
```

The reverse order takes the production installation, its retained trial directory, the reconstructed installation and a fresh output directory as arguments. An ordinary build from later source has a different identity. Do not substitute it for the pinned production producer.

## What was observed

| Field | Armies | End beat | Live states | Reports per game | Reader states | Winner |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Arsenic Ford | 2 | 4,123 | 4,124 | 83 | 4,126 | Team 2 |
| Albatross Cut | 8 | 18,371 | 18,372 | 368 | 18,374 | Team 2 |

The [six captures](captures.tsv) used the same inputs within each field. Their live state and check streams, winners and per-seat production agreed. All six recording digests are distinct. For example the three Arsenic Ford captures carried 4,134, 4,138 and 4,136 advances. A byte-for-byte replay file comparison would miss their agreement in play.

The first two reconstruction runs stopped in the access audit after native playback. The audit recognized the production model source label only. Both originals retain `source-label` in the table. The assessor verified the independent label against the exact ledger and manifest, reran all checks on those saved files and repeated both games from scratch. All six strict rechecks passed. The [ten playbacks](readers.tsv) include those six local reads and four transfers. Every receiver loaded 5,334 registry entries and agreed with the producer through game end. The two readers of each transferred capture matched through shutdown. The [warnings](warnings.tsv) include preferences, location lookups and discarded objects. None concerns a missing mesh, selector or checksum in these cases. The [army outcome study](../reference/fixtures/T51/README.md) independently checks both production captures.
