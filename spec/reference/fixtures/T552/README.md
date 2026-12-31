# T552 · Rebuild and relocate three Neroxis fields

Follow the [three-field requirements](../../../changes/2026-12-31-three-fields-114.md)
with the [sim-114](../../../reproduction/sim-114.md) Player and
Independent inputs. The [inventory check](verification.tsv) compares
three separate installations after relocation. Byte counts exclude
the manifest. All 19,903 files including the manifests had distinct
file IDs and exactly one hard link each.

| Installation | Files | Bytes | Scenarios |
| --- | ---: | ---: | ---: |
| [Previous Player](../T547/README.md) | 6,638 | 3,539,614,400 | 64 |
| Player | 6,638 | 3,539,614,400 | 64 |
| Independent | 6,624 | 3,539,403,039 | 64 |

The two Players differ at [six models](../../../reproduction/sim-114-changes.tsv).
All 6,624 shared files in the new installations agree by path, size
and SHA-256. They include 191 external inputs, 6,370 generated base
files, 42 independently encoded surfaces and 21 generated map files.
The 14 remaining Player files supply the picker, launch scripts and
local session support. The specification builder uses the same field
inventories and pinned generation results. Independent generation
repeats are recorded for [Plateau](../T525/README.md),
[Six](../T538/README.md) and [Eight](../T547/README.md).

## Reproduce

Use Node 24 on Windows. Prepare the two sim-114 base installations
and three map roots following the recipes above. Each map root
contains one generated directory. Use separate new paths for each
output. Keep the previous installations and their replay readers.

```powershell
node tools/neroxis-library.mjs install-114 $Player $Base $Plateau $Six $Eight
node tools/neroxis-library.mjs verify-114 $Player
node spec/reproduction/syrtis.mjs install-three $Independent $Plateau $Six $Eight $New
Move-Item -LiteralPath $New -Destination $Relocated
node spec/reproduction/syrtis.mjs check-three $Relocated
node --test tests/neroxis-114.test.mjs spec/reproduction/syrtis-three.test.mjs
& .\tests\neroxis-eight.ps1 -Root $Player
```

Open `Maps.cmd` in Player. The three fields occupy positions
62–64 after the local scenarios. Windows PowerShell 5.1 and
PowerShell 7.7 passed the picker and replay selection checks.
The installed profiles passed a second verification with the
repository tools. The local test used a machine that also has an
original installation. Complete operating system access tracing
and delivery through the ordinary service remain open.
