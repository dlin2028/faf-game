# T538 · Syrtis Six

On 31 December 2026 the isolated [generator trial](generation.json)
used the [T525 dependencies and procedure](../T525/README.md).
The separate parse and generation processes used the full
[map name and options](map.json). The signed seed is
`-452609573432825669`, encoded as `f9b801fdb19868bb` in big-endian
order. The option bytes are `06080200091505001959`. The ordered
ledger of seven files totaling 4,594,010 bytes has SHA-256
`1cff1f1a21576c9ca06bd812c8fea7cce8bb6bc8eb01a3783695e30b868f9281`.

## Screened field measurements

Use the [six-start setup](../../../changes/2026-12-31-neroxis-six.md).
The scenario lists ARMY_1 through ARMY_6 in one FFA team. No-rush
radius is 50 with zero offsets. Under enabled civilian rules append
ARMY_17 then NEUTRAL_CIVILIAN. The [84 picker points](markers.tsv)
retain world coordinates in save order. Keep the [label and eight
expansion records](marker-hints.tsv) separate. Rows 90–93 repeat
the keys and positions of 86–89 with different types. Runtime
iteration and random draw order were outside this static review.

The [SCMAP sections](sections.tsv) span 3,897,061 bytes. Read the
[revision 56 heights](terrain.json) X first on a 513 × 513 grid,
scaled by 1/128. All [262,144 cells](terrain.tsv) are playable.
The [placement counts](props.tsv) include 728 tree groups, 1,186
boulders and six further rocks. [Blocking placements](blocking.tsv)
record one-based ordinals, world XYZ and nine rotation components
in stream order. The three trailing scales are 1. The [additional
prop declarations](extra-props.tsv) precede rule adjustments.
The [44 terrain texture names](textures.tsv) recur from T525 after
map-local path substitution. Four [additional prop textures](extra-textures.tsv)
were present in sim-112. Actual reads and rendering require separate checks.

## Install alongside Syrtis Plateau

Use new output directories and the verified [T536 installation](../T536/README.md).
The published library retained both fields in order at positions 62
and 63. Verification covered 6,631 entries and 3,534,801,798 bytes
excluding the manifest. Manifest SHA-256 is
`8e3baac83b0e64aedc9f756eeb3385799e8c90aae09f25f0180db017abb7fd30`.
Launcher checks passed on Windows PowerShell 5.1 and PowerShell 7.7.
These checks leave gameplay, ordinary peer acquisition and service
admission separate.

```powershell
node --test tests/neroxis-library-538.test.mjs
$id = 'neroxis_map_generator_1.23.0_7g4ad7nrtbulw_ayeaeaajcucqagkz'
$fields = '.\out\T538-fields'
$kit = '.\out\Neroxis Library'
node tools/neroxis.mjs generate $fields $id $JavaHome $Jar
node tools/neroxis.mjs verify $fields $id
node tools/neroxis-library.mjs install $kit '.\out\Neroxis 112' $fields
node tools/neroxis-library.mjs verify $kit
& .\tests\neroxis-library.ps1 -Root $kit
```
