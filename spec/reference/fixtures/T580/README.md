# T580 · Three Neroxis fields on sim-116

Build [sim-116](../../../reproduction/sim-116.md) through each
independent route in the [installation specification](../../../changes/2026-12-31-three-fields-116.md).
The generated map inputs come from [Plateau](../T525/README.md),
[Six](../T538/README.md) and [Eight](../T547/README.md).

The [inventory comparison](verification.tsv) verified 19,903
distinct file IDs including three manifests. Each file has one
hard link. The earlier Player remains available. The new Player
changes exactly the [14 files](../../../reproduction/sim-115-changes.tsv)
from sim-115 and [five files](../../../reproduction/sim-116-changes.tsv)
from sim-116 compared with the [previous Player](../T552/README.md).

After relocation both installations agreed on all 6,624 shared
paths, sizes and SHA-256 digests. They include 191 external inputs,
6,370 generated base files, 42 surfaces and 21 generated map files.
Player adds 14 local files for launch, selection and session support.
Fields 62 through 64 follow the 61 local choices in `Maps.cmd`.
Both Windows PowerShell 5.1 and PowerShell 7.7 passed the picker
and replay selection checks.

## Reproduction

Use Node 24 on Windows. Set each map root to the folder containing
its one generated directory. Use new distinct output locations
and check the source and destination of the relocation.

```powershell
node tools/neroxis-library.mjs install-116 $Player $Base $Plateau $Six $Eight
node tools/neroxis-library.mjs verify-116 $Player
node spec/reproduction/syrtis.mjs install-116 $Independent $Plateau $Six $Eight $New
Move-Item -LiteralPath $New -Destination $Relocated
node spec/reproduction/syrtis.mjs check-116 $Relocated
node --test tests/neroxis-116.test.mjs spec/reproduction/syrtis-116.test.mjs
& .\tests\neroxis-eight.ps1 -Root $Player
```

The [recordings](../T581/README.md) cover the three fields.
The [access preflight](../T586/README.md) could not establish
a machine without access to an original installation. Ordinary
service delivery and negotiation remain unverified.
