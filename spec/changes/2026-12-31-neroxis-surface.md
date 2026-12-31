# T528 · Syrtis Plateau surface materials

For the [T525 map](2026-12-31-neroxis-input.md) in the
[Neroxis Player](2026-12-31-neroxis-player.md), join the screened T525
[texture](../reference/fixtures/T525/textures.tsv) and
[terrain-effect](../reference/fixtures/T525/terrain-textures.tsv)
tables to the [T526 b01 Player requests](../reference/fixtures/T525/b01-fallbacks.tsv) by
lowercase virtual path. Keep only missing provider entries with a real
fallback. The 57 fallback events at start, simulation initialization
and after destruction identify 38 unique paths. Omit the unrequested
single-tree LOD2 and 14 unrequested particle images. The screened
b02, m01 and m02 requests give the same 38 missing paths. Preserve the
existing providers, all seven map files, models, simulation and rules.
This selection applies to this measured case.

## Interface

The [inventory and drawing programs](../paint/neroxis/index.mjs) specify
original artwork. T525 supplies path, use, dimensions in texels, encoding,
level count and alpha classes. The specification reviewer confirmed the
channel uses below from the pinned FAF effects. The independent provider's
tree faces determine the UV layout. No pixel data, visual sample,
game installation, generator output or profile is a drawing input.

| Surface | Count | Layout and alpha |
| --- | ---: | --- |
| Erosion, rock, crater and geothermal normal decals | 17 | DXT5, 256² through 1024², graded strictly between 0 and 255 |
| Five albedos and six terrain normals | 11 | Opaque 512² DXT1 except rock02 albedo, opaque 1024² B8G8R8A8 |
| Tree albedos | 6 | 512² DXT5, alpha includes 0, 255 and intermediate values. Redtree group 2 uses 588², binary at level zero, graded across its chain |
| Water ramp | 1 | 256 × 4 DXT5, graded including both endpoints |
| Wave normals | 2 | 256² DXT3, zero alpha for 000 and graded including both endpoints for 001 |
| Background | 1 | 1024² DXT5, opaque |

## Reconstruction

1. Use the frozen `surfaces` in ascending ASCII path order. Draw only
   these rows. For each, call `draw(row)` to get the full-size image of
   packed AARRGGBB words. Use ECMAScript Number arithmetic, pixel centers
   and a private [seeded sequence](../paint/art/colors.mjs) per design.
   The drawing modules fix all palettes, coefficients and sampling order.
2. Tile periodic fields for mineral veins, broken clay, wet sand and
   island rock. Derive normals from wrapped height differences. Layer
   and wave RGB are signed-biased unit directions with blue up. Retain
   the bare sandwet albedo even with declared scale zero. The map pairs
   it with the cracked normal. Keep map layer order and scales intact.
3. Give each decal a local relief, tapering to a flat, invisible perimeter.
   Store horizontal components X and Z in alpha and green, red for blend
   strength and blue unused. Keep decoded X² + Z² ≤ 1 so the shader can
   recover positive Y. Wave alpha contributes to crest detection. Repeat
   one shallow-to-deep color and opacity ramp across four rows. Use a
   low-contrast sky for the background.
4. Paint two leaf swatches across the top half, with lighter canopy
   caps at upper right, and opaque ridged bark below. The project mesh
   maps sides, caps and trunk to squares of width 0.42 centered at
   (0.25, 0.25), (0.75, 0.25) and (0.25, 0.75) respectively.
5. Pass a [DDS encoder](../paint/dds.md) to `neroxisSurfaces(dds)`.
   It yields each virtual path and byte buffer. Generate all levels
   down to 1 × 1, flooring each halving, except for the single-level
   ramp and background. Preserve two T525 header conventions locally.
   Set raw count at offset 28 to zero for those two single-level files.
   The raw rock02 image declares linear size like the block images,
   flags 0xA1007 and 4,194,304 bytes at offset 20. Keep its BGRA masks.
   Write no padding or additional faces.

## Checks

Run `node --test tests/neroxis-surface.test.mjs`. Reject a changed
path set, wrong header, mip length, alpha class or nonrepeatable
painting. Check decoded direction bounds, decal borders, foliage
coverage, ramp direction and equal rows. Expect 20,654,676 bytes.
Use the [second encoder](../paint/reproduction/reproduce.mjs) for
standalone reproduction. In a fresh installation repeat the original
requests, check for remaining fallbacks and compare simulation inputs
separately. These file checks establish neither display quality on
a particular GPU nor multiplayer or replay compatibility.
