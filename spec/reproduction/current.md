# Reproducing the sim-30 provider from a limited brief

Repeat the [assembly contract](contract.md) with the [edition selector](editions.md) at sim-30. Preserve all results for sim-24. The specific question here is whether the changed model and attachment descriptions still suffice to rebuild all mounted files using the existing independent writers. This is an execution test of those writers. It does not establish a new independent design, a live replay exchange or agreement with the stock game.

## Input boundary

Create a fresh private directory. Use a separate `brief` subdirectory for the following copies from the revision under assessment. Preserve all relative names below `spec`. Use regular files only. Put a copy of `spec/reproduction/assemble.mjs` beside `brief`. Do not supply the generator, the installation, a prior reconstruction, manifests of generated outputs, expected checksums, a user profile, the original game, or the engine and its packages to this process.

* The map writer needs `atlas/catalog.tsv`, `atlas/palettes.tsv`, `atlas/desktop/relay.tsv`, `atlas/desktop/terrain.json`, `reference/scenario-duel.json` and the atlas, common, format, lua, painting and relay modules in `atlas/reproduction`.
* The model writer needs `forms/meshes.jsonl`, `forms/clips.jsonl`, `forms/current.txt`, `forms/sim-30/changes.jsonl` and `forms/reproduction/reproduce.mjs`.
* The image writer needs `paint/images.tsv`, `paint/reproduction/reproduce.mjs` and the fifteen authored art modules in `paint/art`.
* The mount writer needs `reference/runtime-inputs.tsv`, a description of external inputs. Do not supply the inputs themselves.

Run Node 24 x64 from that new directory. Verify the directory contains only the 34 brief files and the assembler at entry. Restrict the process to local reads in that directory and writes in a fresh empty `results` subdirectory. Pick the default edition. Preserve refused attempts, failures and complete outputs.

```powershell
node --permission --allow-fs-read=. --allow-fs-write=./results assemble.mjs brief results/tree results/files.tsv
```

## Acceptance

Require the assembler to reread all staged files before publication. After it exits, use a separate assessor to check the production manifest against the SHA-256 in the pinned [edition record](../forms/sim-30/edition.json). Select `init.lua` and every `content/` file except the launcher-only `content/field/` subtree. Sort by raw relative path, form the [specified ledger](contract.md) and compare it byte for byte with the independently emitted ledger. Recompute every file's size and SHA-256 directly from each tree. Reject extra, missing, aliased or different files. Count the families and compare sim-24 and sim-30 ledgers by path. Report provider agreement, external engine identities and desktop behavior separately.

## Turn a verified reproduction into a local installation

Retain the [original bootstrap](bootstrap.md) default. Support a leading `--edition sim-30` in the specification's desktop and LAN entry points. Explicit `--edition sim-24` must behave exactly like the default. Reject every other value, repeated flags and absent arguments. Choose the catalog before inspecting the installation. Never learn a pin from the supplied installation. Keep the custom duel, native transfer experiment and production launcher on their own contracts.

For sim-30, start with the pinned sim-24 ledger. Replace only the listed rows of an independently pinned change table, keyed by relative path. Its rows must be ordered, distinct, present in the base and actually changed. No path may be added or removed. Require the digest of the complete reconstructed ledger as well as its count and total byte length. Identify each provider row by the ledger supplying it. Assign the new revision name `reproduction-sim-30` to each generated file. Preserve the 61 fields, 191 external identities and all public launch and verification rules. Require an independently computed digest of the resulting complete manifest. Verify both old and new catalogs against the same negative tests, including mismatched installations. Use a fresh destination only. Verify the tree after assembly and recheck it from the command line. No stock files, new rule code, replacement recordings or private reader are part of this exercise.

## Results on Windows x64

The isolated process used Node 24.24.0. The permission checks denied reads of the game, engine, production repository and installed tree. The assembler completed in its new working directory. The separate assessor then read all 6,276 files in each tree. The two sets of paths, lengths and file hashes were identical. They totaled 2,664,079,949 bytes. The complete ledger SHA-256 was `d465c658ed76cff9f71279c082a742e54ec7eda24a78f62d1313e01b4645fa4f`.

The [33 changed files](sim-30-changes.tsv) since sim-24 were all models. The other 1,403 models, 266 clips, 1,037 field files, 3,535 other images, one wreckage blueprint and one init file were unchanged. The change table SHA-256 was `8aca40f48eb2abe21cbb8fbc252f6b4e7c7c8a329e15147284ee48d910e8ce00` with LF endings.

The separate installer copied 191 runtime files from authorized roots and verified the combined tree of 6,467 files and 3,463,870,282 bytes, excluding its own manifest. Its manifest SHA-256 was `17bfb662ec78f72ffba6d44b456e3c2b1954a0d6bb11bcc6a7ba04c1d8defe06`. The independent check reproduced that digest. The list command returned 61 scenarios. Both the default and explicit sim-24 checks rejected this sim-30 installation at the first changed model. Conversely, trying to install the earlier generated sim-24 tree as sim-30 failed before creating the destination.

From the project root, with the two dependency directories in their usual sibling locations and the isolated work under `../exercise`, run the following commands. Use a fresh directory for the installation and for each game.

```powershell
node spec/reproduction/desktop.mjs --edition sim-30 install ../exercise/results/tree ../scfa-re/build/clang-x64-release/src ../faf/gamedata ../exercise/standalone
node spec/reproduction/desktop.mjs --edition sim-30 check ../exercise/standalone
node spec/reproduction/desktop.mjs --edition sim-30 list ../exercise/standalone
node spec/reproduction/desktop.mjs --edition sim-30 play ../exercise/standalone ../exercise/game-01 relay_plain 1 173
```

The first three commands install and check the files. The fourth starts a visible game. The [desktop procedure](bootstrap.md) and [LAN procedure](lan.md) describe the remaining arguments. Include the edition selector before the mode for every sim-30 invocation. These commands are independent of the production PowerShell launcher.
