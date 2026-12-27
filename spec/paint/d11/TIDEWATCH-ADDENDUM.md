# Tidewatch · D11 final additions

FAF 3840, design 2 supplement. Apply this after [Tidewatch](TIDEWATCH.md).
Use the final screened D11 tables. The complete set now contains 19 distinct
loads and two promotions. Preserve every earlier drawing. Insert these two
rows before background-paint05 in the original list, in this order. Both
paths start with `/textures/ui/common/menus02/` and both have source
`fixtures/D11/textures-extra.tsv`. Every new scene is an opaque 1024 × 768
DXT5 texture. The table below includes the header in each byte count.

| Filename | Design | Levels | DDS bytes |
| --- | --- | ---: | ---: |
| background-paint02_bmp.dds | Frostline | 11 | 1,048,752 |
| background-paint04_bmp.dds | Copper pass | 1 | 786,560 |

Together with the earlier 17 rows expect 3,160,248 bytes. Keep the two
URB5101 promotions unchanged. Use the earlier 17-row rejection and dispatch
rules with this complete list. The sibling-number negative case now uses
paint03. Reject paint04 in another skin. The drawing API, seeds of the
first designs, imported project modules and reproduction boundaries stay
as specified. The revised `tidewatch.mjs` gives the precise sequence,
geometry and colors for all 19 rows.

## Inputs and rights

* **Frostline.** The screened lookup and fixed header supply only the
  identifier, load role, extent, chain length and format. I designed the
  two pale moons, aurora field, ice, skyline, tram and gantry from scratch.
  I used the project's own palette, noise and control-field shading.
* **Copper pass.** The same categories of screened facts constrain this
  second row. I designed the eclipse, sandstone formations, ground curves
  and receiver array independently. They use the same project palette,
  noise and control-field shading.
* **Evening crossing and the first 16 companion images.** Preserve their
  original design record. They use earlier independent project concepts
  and the project's own color, material and ground-mark procedures. The
  upgraded roles introduce no additional art.

No artwork came from another dependency, game installation, screenshot,
reference image or outside asset. These designs are original project work
under the project's GPL version 3 only terms. Screened names identify
functional consumers. This record supplies no separate rights to branding,
third-party content, deployment or distribution of dependencies.

## Geometry and light

Use the original sampling and serialization rules. Both new scenes use
one sample per texel at encoding scale 1. In each scene draw the sky first,
then distant relief, ground, machinery and shadows in overlapping planes.
Finish with the same smooth central darkening and monochrome grain as
Evening crossing. The [322,702) × [178,590) control area remains quiet.
Keep all alpha at 255. Add no type or emblems.

* In **Frostline**, seed the independent sequence with `Frostline`. Flow
  green and cyan auroral curtains across a midnight sky. Put an ivory moon
  of radius 37 at (164,163) and a radius 10 companion at (231,137). Layer
  angular pale glaciers above a teal ice field beginning at y=520. Cut
  dark foreground floes across the lower edge. Suspend a faceted cabin
  from two sloping cables with a lit window around (776,383). Anchor the
  cables to a dark gantry on the right with a warm lamp at (914,242).
  Use broad light and dark masses for recognition at reduced size.
* In **Copper pass**, seed with `Copper pass`. Place a dark eclipse at
  (170,195) with a 73-texel blackened core, a bright copper annulus out
  to radius 82 and a soft corona. Scatter wind streaks against a violet
  and rose dusk. Layer tablelands and rust cliffs above a winding bright
  track across the sand below y=510. Paint three parabolic receivers on
  the right. Give the largest a rim centered at (892,311), an inclined
  concave surface and a bright focus at (824,241). Use facets of pale
  blue steel against the warm rocks and a dark support truss.

## Evidence and rejection

The first risk is accidental reseeding of the original drawings. Compare
every resolved ARGB word for all 17 original rows against the frozen
program, then require byte equality of the original DDS files from the
same serializer. Check both promoted rows retain their original layouts
and source, change only from stat to load and remain outside this drawing
program. Verify promoted file digests separately in the build. Repeat the
full 19 rows in reverse order. Run all original negative table, tuple and
file tests. Also swap the two new mip counts. Reject both changes before
allocating any Raster.

For each new scene require the original full-opacity, central luma, two
sky patches and one-texel crop checks. Replace the original crescent and
tower probes with the following level-zero checks before compression and
after independent block decode.

| Design | Required observations |
| --- | --- |
| Frostline | Luma above 180 at (164,163) and (231,137). Red above 180 at (914,242) and (776,383). Luma below 100 at (914,490) inside the gantry. |
| Copper pass | Luma below 85 at (170,195). Red above 200 at (247,195) in the annulus and (824,241) at the receiver focus. |

For Frostline check all levels individually. Starting with the header
already consumed, the level offsets in bytes from the start of the DDS
must be 128, 786560, 983168, 1032320, 1044608, 1047680, 1048448, 1048640,
1048704, 1048720 and 1048736. Require the last four sizes to be 8 × 6,
4 × 3, 2 × 1 and 1 × 1. The 8 × 6 level needs four whole blocks.
Preserve the floor rule on the 3-to-1 reduction. Require opaque alpha
throughout. At 128 × 96 the moon at (20,20) must still exceed luma 145.
Dropping the final block must fail verification. A second level for
Copper pass must also fail. Stop at the first mismatch per comparison,
record its stage and retain the first outcome. A pass establishes local
design reproduction only. Atlas behavior and the need for each file
remain independent runtime questions.
