# T529 · Neroxis Player

Use [the installed map recipe](../../../changes/2026-12-31-neroxis-player.md)
and [the desktop additions](../../../changes/2026-12-31-neroxis-desktop.md).
This is a private local installation. The 32-bit peer in
[T526](../T526/README.md) already had this exact field. The tests
leave ordinary service admission and automatic map acquisition open.

## Build and play

Start in the project directory on Windows x64 with Node 24, the
[pinned scfa-re and FAF inputs](../../runtime-inputs.tsv) and
the [T525 runtime and command jar](../T525/README.md). Use new
output directories. Set `$JavaHome` and `$GeneratorJar` to the local
runtime root and jar file. The example uses the measured local FAF
client layout. The client does not have to be running.

```powershell
$JavaHome = Join-Path $env:ProgramFiles 'FAF Client\jre'
$GeneratorJar = Join-Path $env:ProgramData 'FAForever\map_generator\MapGenerator_1.23.0.jar'
$name = 'neroxis_map_generator_1.23.0_azd74asom6luk_aqfqeaqjcucqagkz'
$player = '.\out\Neroxis Player'
.\Install-Play.ps1 -Output '.\out\Base Player'
node tools/neroxis.mjs generate '.\out\Generated fields' $name $JavaHome $GeneratorJar
node tools/neroxis.mjs verify '.\out\Generated fields' $name
node tools/neroxis-player.mjs install $player '.\out\Base Player' '.\out\Generated fields'
node tools/neroxis-player.mjs verify $player
& "$player\Play.ps1" -Check
```

If a verified [sim-108 Player](../T512/README.md) already exists,
supply its directory in place of Base Player and skip Install-Play.
No generator runs during a match. The installation contains its
own map and uses the standard content mount.

Open **Maps.cmd** inside the new installation and search for
**Syrtis Plateau**. Choose a start and add opponents in **Custom
skirmish**. To inspect a four-seat launch plan without starting the
game, run the following command.

```powershell
& "$player\Play.ps1" -Map $name -Roster 'human:1:2,adaptive:2:3,rush:3:2,easy:4:3' -Seed 15201 -ShowPlan
```

## Inventory and limits

The build and full verification both produced the following inventory.

| Item | Result |
| --- | --- |
| Files excluding manifest | 6,623 |
| File bytes | 3,529,261,481 |
| Manifest SHA-256 | `05d70e4bd8430ba90148f47c5ec7042648ea5278b085c2fe5e13640e7af8ec84` |
| Extra images over [T527](../T527/README.md) | 41 files and 21,741,940 bytes |
| Extra row digest | `24095e3f917c43b1b36ef31decfcacaa42a680a430dcaca11e4ef584bc18bbdb` |

For the extra row digest, remove paths present in T527, preserving
the order and object keys from the new manifest. Hash the UTF-8
JSON array without whitespace or a final LF. All T527 entries,
scenarios, mount order and command behavior are retained.

The 38 [field images](../../../changes/2026-12-31-neroxis-surface.md)
cover the measured [fallback names](../T525/b01-fallbacks.tsv).
Two [additional images](../../../changes/2026-12-31-player-surfaces.md)
use [T522](../T522/README.md). The final image supplies the
[guest impact](../T526/scorch-003.md) with its single level.
Independent artwork and two encoders are checked by the
[surface tests](../../../../tests/neroxis-surface.test.mjs) and
[guest test](../../../../tests/neroxis-guest.test.mjs).
The build result measures file compatibility. Check actual loading
and playback separately. The private evidence does not establish
public service support or redistribution rights.
