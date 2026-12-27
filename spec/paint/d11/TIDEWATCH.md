# Tidewatch · D11

FAF 3840, design 2. This independent set replaces the exploratory menu and
material choices in design 1. Only the screened D11 table supplies paths, load
roles and header fields. No reference image, palette, layout or mark was used.
The earlier original harbor concept informs the scene. Existing project art
supplies the color primitives, panel materials and ground mark procedure.
Keep the design under the project's terms for its original work. The measured
tokens identify consumers and imply no clearance to redistribute anything.

## Inputs

Read the approved `textures-extra.tsv` as UTF-8. Normalize CRLF to LF. Require
one final LF and a tab-separated header of `vpath role width height mip_count
format` in that order. Require all 17 distinct paths below in ascending ASCII
order. Reject missing, reordered, repeated or extra rows, extra fields, aliases,
padding, noncanonical decimal numbers or any other layout. Each row has role
`load`. Set `source` to the literal label `fixtures/D11/textures-extra.tsv`.
Map vpath to path, convert width, height and mip_count to positive numbers
w, h and levels, and set name to the final component without the trailing
`.dds`. Never open a path from this table.

In the table below, U means `/textures/ui/common/` and M means U followed by
`scx_menu/`. Append `.dds` once. Expand C to ll, lr, ul, ur and I to urc1101,
urc1301, urc1401, substituting the same I twice. Sizes are texels, levels
include the first, and byte counts include the legacy header.

| Stem | Size | Levels | Format | Bytes each |
| --- | --- | ---: | --- | ---: |
| /env/common/splats/scorch_010_albedo | 128 × 128 | 8 | DXT5 | 22,000 |
| U faction_icon-lg/cybran_ico | 60 × 60 | 1 | DXT5 | 3,728 |
| U menus02/background-paint05_bmp | 1024 × 768 | 1 | DXT5 | 786,560 |
| M gameselect/map-panel-glow_bmp | 260 × 260 | 1 | DXT5 | 67,728 |
| M panel-brackets/bracket-glow-C_bmp | 120 × 180 | 1 | DXT5 | 21,728 |
| M panel-brackets/bracket-C_bmp | 120 × 180 | 1 | DXT5 | 21,728 |
| /units/urb5101/urb5101_lod1_albedo | 64 × 64 | 7 | DXT1 | 2,872 |
| /units/urb5101/urb5101_lod1_specteam | 64 × 64 | 7 | DXT3 | 5,616 |
| /units/I/I_lod1_specteam | 256 × 256 | 9 | DXT3 | 87,536 |

Expect 1,324,936 bytes before packaging. The two promotions in
`textures-promotions.tsv` are existing URB5101 base albedo and normalsts.
Change only their role from stat to load for inventory purposes. Preserve
`texture-dimensions.tsv` as their source. Route them to the earlier program.
Their DDS files must stay identical. Supply no alert, skin alias or extra LOD.

## Paint

Put `tidewatch.mjs` beside the original project modules `colors.mjs`,
`materials.mjs` and `blast.mjs` in the art directory. The named export
`draw(row, Raster)` takes exactly the row fields above including name and
source. Reject any wrong value before constructing a surface. The drawing
program supplies the exact paths, color formulas, seeds and order of operations.
Use the paint specification's `surface.md` and `dds.md` in Node 24 x64.
Use native dimensions and encoding scale 1 throughout. Coordinates in texels
start at the top left. All rectangles below exclude their high bounds.

* **Evening crossing.** Paint the entire 4:3 background at one sample per
  texel. Start with a deep marine sky, a warm eastern cloud bank and a teal
  inlet below y=512. Place the bright amber crescent at (845,199), outer
  radius 79. Cut it with the sky through a radius 83 disk at (815,178).
  Send a fine elliptical orbital track through the upper right. Layer stars,
  windblown wisps, small aerial silhouettes and three receding rocky ridges.
  Break the reflection into horizontal strokes near x=856. Put a faceted
  signal tower on the left breakwater with a top lamp at (128,234),
  illuminated gallery, ribs, wires and smaller lamps. Keep the central
  [322,702) × [178,590) field quiet for overlaid controls. Use a continuous
  falloff toward that field. Finish with deterministic monochrome grain
  spanning about 12 code values and low-frequency mottling to break up 565
  steps in the sky. Set every alpha to 255. Add no lettering.
* **Two currents.** Make a new asymmetric symbol at 4× sampling on both axes.
  Center a dark plum disk of radius 27 at (30,30) with a coral rim. Set a
  small warm sun at (20,16) above two staggered bent ribbons. The upper
  ivory ribbon occupies y=20 through 35, the lower coral one begins ten
  texels lower. Both turn upward on the right. Keep gaps and lit strokes
  at least three texels wide along the left stem. The entire middle is
  opaque for hit testing. Clear the exterior. Distinguish it at small size
  from the project's blue six-sided beacon by silhouette and interior.
* **Rails.** Sample at 3× per axis. Work first in the upper-left tile.
  Define d = min(x−11, y−11, (x+y−46) × sqrt(1/2)). Along this line paint
  a beveled ink and steel strip of half-width 6, a cyan guide, an amber
  clasp around (23,23), inset vents and cut ends at x=112 and y=172.
  Make a separate light wash along the same line with quadratic alpha
  falloff over nine texels. Keep [32,120) × [32,180) clear in both.
  Resolve before reflecting words with column 119−i on the right and
  row 179−j at the bottom. For the square map light replace x and y by
  their distances to the nearest parallel edges. Use offsets 9, 9, 34
  in place of 11, 11, 46. Close all four arms and fade over eight texels.
  Keep the preview [23,237)² clear. Leave at least one transparent outer
  texel around every non-background UI tile.
* **World.** Pass the unmodified row and supplied Raster to `scorch` for
  the ground mark and `armor` for the five material maps. The literal name
  seeds irregular char. Each material's unit key aligns its four panel
  regions, optics and vents with the previously authored designs. Preserve
  RGB even where team alpha is zero. Use the entire mip chain.

## Reproduce and challenge

The table identifies loads. It leaves display, placement and dependence
on those files open. Test the cheapest distinction first. A wrong row
should fail at dispatch. A drawing error should already be visible on the
resolved ARGB surface. A compression or atlas error can appear later.

1. Give a fresh implementer the table, this design, its four art modules
   and the public surface and DDS text alone. Withhold renderer, compressor,
   previous outputs, digests and all reference data. Render in both orders.
   Record an ascending UTF-8 ledger with tab-separated `path bytes sha256`,
   one header and final LF, decimal sizes and lowercase SHA-256 of each whole
   DDS. Compare against a second implementation per `verification.md`.
   Preserve first differences. Check each path, format, header, mip extent,
   byte count, digest and exact EOF. Reject duplicate payloads, order
   dependence or any earlier file change. Flip one payload bit, omit a
   level and append a byte in separate trials. Each must fail comparison.
2. Delete, repeat or swap two table rows. Reject each table. At each row
   change each of path, name, source, role, w, h, levels and format in
   isolation. Reject each before Raster allocation. Also try a different
   skin, sibling menu number, earlier mark, both promotions and a URC
   albedo. No lookup token, prefix or suffix alone selects a design.
3. Test the probes below on the resolved surface and after independent
   block decode at level zero. Use zero-based indices. For UI test both
   the full and one-texel-cropped image, translating surviving probes by
   (−1,−1). Test outer padding before cropping. Channels range from 0 to
   255. Luma here means (R + 2G + B)/4. Check decoded art at native size
   over light and dark mattes. Reject visible broad gradient steps,
   clipped accents, a filled map center or an indistinct symbol.

| Design | Required observations |
| --- | --- |
| Evening crossing | Fully opaque. Red above 200 at (907,200) and (128,234). Luma below 100 across the quiet field. At least four distinct green values in each 64 × 16 sky patch starting at (240,80) and (488,112). A flat fill or loss of the bright crescent must fail. |
| Two currents | Zero alpha outside radius 28. Alpha 255 throughout radius 20. Red above 180 at (20,16), (16,27) and (16,37). Luma below 95 between ribbons at (16,33). |
| Rail pairs | Zero alpha throughout the clear rectangle and at (2,2). Alpha at least 150 at (11,83), (68,11), (23,23) in every canonical pair. Red above 175 at (23,23) on solids. Each glow covers more nonzero texels than its solid. Require exact reflection before encoding. After encoding compare probes on reflected indices, allowing endpoint quantization. |
| Map | Alpha at least 150 at (9,130), (130,9), (250,130) and (130,250). Zero alpha in the entire clear square. |
| Scorch | Alpha above 80 at (64,64), zero at all four corners and intermediate values in the annulus of radii 20 to 50. Distinct from all earlier project marks. |
| Panels | Varying opaque DXT1. In each DXT3 mask require alpha above 180 somewhere in the upper left quadrant and zero elsewhere outside that quadrant. In the lower right require at least one blue value above 90 even at zero alpha. |

4. Stop on the first mismatch in each comparison. Keep the failing input,
   stage and first difference. Test a missing event separately. It cannot
   establish that the design works or that the file is necessary. An
   independent assessor can check provider selection, visibility after
   atlas conversion, clipping, hit behavior, both detail levels and
   alternate viewport sizes in a separate controlled run. Withhold one
   new file in another run to challenge the necessity claim. Identical
   successful resolution there would refute that claim. Do not change a
   running trial or the frozen evidence. A reproduction pass covers only
   independent artwork and serialization. Runtime behavior, service use,
   simulation agreement and rights review remain separate.
