# Rebuild sim-33 from the specification

Sim-33 adds 19 independently drawn images for the [D11 requests](../reference/fixtures/D11/README.md).
The [design and acceptance rules](../paint/d11/edition.md) preceded
the implementation. Two other images previously checked for existence
were actually loaded. Retain their bytes. Use the sim-32 model edition
and the same 61 scenarios. Keep the base selections in [editions.md](editions.md).

## Generate the data without an installation

Start from the [34 input files](current.md#input-boundary) for the
[sim-32 rebuild](sim-32.md). In particular, use `forms/sim-32/changes.jsonl`
instead of the sim-30 table. Leave `forms/current.txt` unchanged.
Stage only the following three additional files. The two tables
lose the `reference` prefix in this brief.

| Path under spec | Destination under brief |
| --- | --- |
| [Extra images](../reference/fixtures/D11/textures-extra.tsv) | `fixtures/D11/textures-extra.tsv` |
| [Promotions](../reference/fixtures/D11/textures-promotions.tsv) | `fixtures/D11/textures-promotions.tsv` |
| [Paint program](../paint/d11/tidewatch.mjs) | `paint/d11/tidewatch.mjs` |

Place a copy of [assemble.mjs](assemble.mjs) alongside `brief`.
Use 37 regular files in the brief, the assembler and an empty
`results` directory. With Node 24 x64, clear `NODE_PATH` and
`NODE_OPTIONS` for this invocation. From that directory run

```powershell
node --permission --allow-fs-read=. --allow-fs-write=./results assemble.mjs brief results/tree results/files.tsv --edition sim-33
```

The assembler receives no expected output identities or existing
installation. Keep the production generator, earlier results and
runtime files outside the allowed directory. Check access restrictions
before both runs. Use two new directories and an independent sim-32
control. Compare each [ledger](contract.md) and all corresponding
files after generation. A path, byte count or digest difference
from the selected production tree fails the comparison. Only
`init.lua` and `content/` outside `content/field/` enter the ledger.

## Verify the installation

Start with a clean assessor directory. Preserve the relative paths
under `spec` for just [desktop.mjs](desktop.mjs), [sim-24.tsv](sim-24.tsv),
[sim-32-changes.tsv](sim-32-changes.tsv), [sim-33-additions.tsv](sim-33-additions.tsv),
[runtime-inputs.tsv](../reference/runtime-inputs.tsv) and
[fields.tsv](../atlas/fields.tsv). From the parent of `spec`, with
authorized runtime inputs and a new destination, run

```powershell
node spec/reproduction/desktop.mjs --edition sim-33 install ../exercise/results/tree ../scfa-re/build/clang-x64-release/src ../faf/gamedata ../exercise/standalone
node spec/reproduction/desktop.mjs --edition sim-33 check ../exercise/standalone
node spec/reproduction/desktop.mjs --edition sim-33 list ../exercise/standalone
```

The [edition record](../paint/d11/edition.json) pins the two distinct
manifests, catalog and generated ledger. The LF additions table has
SHA-256 `d7c91bcfd46e73cdd1e820969466f35565a87ac5f29bdd7f587ed37723ca9770`.
Verify its 19 extra rows against the parent independently. Preserve
the 41 model replacements in the sim-32 table. A missing or replaced
parent file, alias or unlisted addition fails the installation.

## Results on Windows x64

Node 24.24.0 denied parent reads, writes to the brief, worker threads
and child processes in the generation checks. Both builds produced
the following counts. Installation totals exclude each manifest.

| Scope | Files | Bytes |
| --- | ---: | ---: |
| New images only | 19 | 3,160,248 |
| Generated data | 6,295 | 2,667,240,233 |
| Independent installation with 191 external inputs | 6,486 | 3,467,030,566 |
| Production including 14 launcher files | 6,500 | 3,467,217,834 |

All 6,481 production files from sim-32 retained their paths and
bytes. The first comparison found an existing runtime diagnostic
in the used parent. The assessor retained that file and repeated
the scan excluding only the recognized diagnostic from the parent.
The isolated generated data matched production throughout. It includes
1,037 map files, 1,436 models, 266 motion files, 3,554 DDS files,
one blueprint and the mount script. An independent decoder checked
all 72 mip levels of the 19 new images.

Two separate installations gave the same independent manifest.
One used relocated inputs and the other used the direct pinned
runtime directories. Both checked successfully. Listing returned
61 scenarios. For each of sim-24, sim-30, sim-31 and sim-32, the verifier
rejected the sim-33 installation under the earlier selector and
the earlier installation under the sim-33 selector.

[T102](../reference/fixtures/T102/findings.md) separately verified two
offline Arsenic Ford games. Both installations played both recordings
to completion and agreed with the earlier simulation controls.

The [desktop tests](../reference/fixtures/L31/findings.md) used this
independent build. Their recordings require one original field.
They cannot demonstrate standalone play on that field or service
interoperability.
