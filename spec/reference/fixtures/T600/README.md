# T600 · Seven generated fields on sim-118

Use [sim-118](../../../reproduction/sim-118.md) with the
[seven-field specification](../../../changes/2026-12-31-seven-fields-118.md).
The supported profile uses Neroxis 1.23.0 and only the exact names
and options in [T525](../T525/README.md), [T538](../T538/README.md),
[T547](../T547/README.md) and [T599](../T599/README.md).

## Installation and relocation

The [physical comparison](verification.tsv) checked 19,959 distinct
files, including all three manifests, with a single link each.
Reconstruct the independent sim-118 tree before adding the seven
fields. Recheck both boundaries after relocating it. All 6,652
files in the extended independent installation match the Player
by path, bytes and SHA-256. Of these, 191 are declared runtime inputs,
6,370 are generated base files, 42 are local surfaces and 49 are
generated map files. Player adds 14 files for selection, launch
and session support.

Compared with [T580](../T580/README.md), Player adds 28 files and
changes six unit inputs from [sim-117](../../../reproduction/sim-117-changes.tsv)
and [sim-118](../../../reproduction/sim-118-changes.tsv). The other
six changes are the map browser script and layout, Play script,
skirmish planner, session setup and field list. The previous
installation remains usable.

The picker places the fields at 62 through 68 after the local
catalog. Windows PowerShell 5.1 and PowerShell 7.7 both passed
the actual picker, preview and final-seat plan checks through
sixteen starts. Keep the [headless rosters](../../../changes/2026-12-31-higher-rosters.md)
separate from desktop commands. No public listing, automatic map
delivery or access isolation is established here.

## Reproduction

Use Windows x64 and Node 24. Set `$JavaHome` and `$Jar` to the
verified generator dependencies in T525. Set `$Base` to the
sim-118 historical installation and `$Independent` to the separately
built sim-118 independent installation. Use a fresh parent directory
`$Work` outside either installation. Run from the project root.

```powershell
$Recipes = 'T525','T538','T547','T599/10','T599/12','T599/14','T599/16'
$Roots = @()
foreach ($Recipe in $Recipes) {
    $Map = Get-Content -Raw "spec/reference/fixtures/$Recipe/map.json" | ConvertFrom-Json
    $Root = Join-Path $Work ('field-' + $Map.parameters.spawnCount)
    node tools/neroxis.mjs generate $Root $Map.mapName $JavaHome $Jar
    if ($LASTEXITCODE) { throw 'Field generation failed' }
    $Roots += $Root
}
$Player = Join-Path $Work 'Neroxis 118'
$Extended = Join-Path $Work 'Independent 118'
$Moved = Join-Path $Work 'Relocated 118'
node tools/neroxis-library.mjs install-118 $Player $Base @Roots
if ($LASTEXITCODE) { throw 'Player installation failed' }
node tools/neroxis-library.mjs verify-118 $Player
if ($LASTEXITCODE) { throw 'Player verification failed' }
node spec/reproduction/syrtis.mjs install-118 $Independent @Roots $Extended
if ($LASTEXITCODE) { throw 'Independent installation failed' }
if (Test-Path -LiteralPath $Moved) { throw 'Choose a new relocation path' }
Move-Item -LiteralPath $Extended -Destination $Moved
node spec/reproduction/syrtis.mjs check-118 $Moved
if ($LASTEXITCODE) { throw 'Relocation check failed' }
node --test tests/neroxis-seats.test.mjs spec/reproduction/syrtis-118.test.mjs
```

Run `tests/neroxis-seven.ps1 -Root $Player` in each shell.
Open `Maps.cmd` in the Player folder for local play. The generated
files and installed binaries stay outside Git.
