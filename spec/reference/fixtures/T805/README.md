# T805 · Open water on a generated Syrtis field

Two isolated generations and a third run through the project CLI
reproduced the same seven files, 15,258,413 bytes in total. The [recipe](map.json) has a
different terrain style and name from [Syrtis Plateau](../T525/README.md).
The new field is independent of the seven-map Player catalog.

The [depth survey](depth.tsv) joins each row by the map SHA-256.
The first seven rows use a two-unit cutoff on the existing Player
fields. The last uses a four-unit cutoff. On the new field 251,832
interior vertices are submerged and 206,912 have at least four
units of water. The first maximum square extends from (497, 280)
to (604, 387), inclusive. The water level is 25. Both saves give
AREA_1 from (160, 160) to (864, 864). These numbers select a test
site. They do not measure navigation, ship clearance or AI behavior.

## Reproduce the map

Use the [pinned runtime, jar and isolated working folders](../T525/README.md)
and the [selection procedure](../../../changes/2027-01-02-deep-water.md).
Use fresh destinations for each generation. Keep the 64-bit seed as
decimal text. Parsing with the full name gave byte-identical parameter
text to the following selection on the pinned generator.

```text
--seed 452609573432825669 --spawn-count 4 --num-teams 2 --map-size 704 --terrain-symmetry POINT4 --terrain-style FRACTAL_NAVY --biome SYRTIS --prop-style BASIC --resource-style ONE_HYDRO_FOUR_MEX --reclaim-density 0.19685039 --parse
```

```powershell
$name = 'neroxis_map_generator_1.23.0_azd74asom6luk_aqfqeaqjcycqaglz'
node tools/neroxis.mjs generate $First $name $JavaHome $Jar
node tools/neroxis.mjs generate $Second $name $JavaHome $Jar
foreach ($Root in $First, $Second) {
    node tools/neroxis.mjs verify $Root $name
    node tools/neroxis-water.mjs (Join-Path $Root $name) 4
}
node --test tests/neroxis.test.mjs tests/neroxis-water.test.mjs
```

For the first seven rows pass the corresponding complete generated
directory and minimum depth 2. The scanner checks the terrain file.
Use the verifier for the whole generated input. Keep the files local
and retain the [rights and dependency review](../../rights.md).
