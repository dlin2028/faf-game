# T547 · Syrtis Eight

Use the [eight-start specification](../../../changes/2026-12-31-neroxis-eight.md)
and [pinned runtime and generator](../T525/README.md). The map seed
is the exact signed decimal string `384000000000000008`. Keep that
field separate from the match seed. Two fresh generations produced
the same [seven files](map.json) totaling 4,709,320 bytes.
The generator echoed [these parameters](parameters.json).

## Field

The playable area covers the 512 × 512 field. Adjacent odd and
even [starts](starts.tsv) sum to 512 on both horizontal axes.
Each start has no-rush radius 50 and zero offsets. The save lists
ARMY_1 through ARMY_8 and no initial units. The [112 picker points](markers.tsv)
include 96 mass deposits and eight hydrocarbon deposits. Preserve
the [map label and both sets of eight expansion records](marker-hints.tsv)
in order. Their repeated keys give 129 entries and 121 distinct keys.

The [placements](props.tsv) include 926 tree groups, 1,908 nonblocking
boulders and [16 blockers](blocking.tsv). The last two introduce
boulder01. Its [root rotation](blocker-roots.tsv) differs between
providers. A model read and a simulation consumer observation are
needed to assess the effect. Check actual loading, reclaim timing and
each army result in the [seven- and eight-seat games](../../../changes/2026-12-31-neroxis-eight-games.md).
All [43 terrain texture names](textures.tsv) recur from Syrtis Plateau
after substituting the map ID.

## Player installation

Use a verified [sim-113](../../../reproduction/sim-113.md) installation
and separate directories containing the single generated fields for
[T525](../T525/README.md), [T538](../T538/README.md) and this case.
Use unused output paths.

```powershell
$id = 'neroxis_map_generator_1.23.0_avkd35zjyaaaq_baeaeaajcucqagkz'
$Eight = '.\out\T547-fields'
$Kit = '.\out\Neroxis Eight'
node tools/neroxis.mjs generate $Eight $id $JavaHome $Jar
node tools/neroxis.mjs verify $Eight $id
node tools/neroxis-library.mjs install-eight $Kit '.\out\sim-113' $Plateau $Six $Eight
node tools/neroxis-library.mjs verify-eight $Kit
node --test tests/neroxis-eight.test.mjs
& .\tests\neroxis-eight.ps1 -Root $Kit
```

Verification covered 6,638 files and 3,539,614,400 bytes excluding
the manifest. Manifest SHA-256 is
`be7a8711165843c8a822e04e493df16b6a8d3a3bc9ac46445242e39703b8cca1`.
Both Windows PowerShell 5.1 and PowerShell 7.7 resolved all three
fields at positions 62–64 and their replay prefixes. Keep the
61 local scenarios separate from release coverage. These checks
leave ordinary service admission and peer delivery open.
