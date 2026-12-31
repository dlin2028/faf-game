# T535 · Supply lobby choice 01 to the local host

The [T533 game](../reference/fixtures/T533/README.md) reached the
score screen with both clients. The x64 host requested a menu
painting that the [T529 installation](../reference/fixtures/T529/README.md)
did not supply. Use the [screened resolution](../reference/fixtures/T533/menu-01.md)
and [independent image recipe](2026-12-31-host-paint.md).

## New installation

Accept only a fully checked T529 installation. Start in a new
directory outside it. Add the single shared path
`content/textures/ui/common/menus02/background-paint01_bmp.dds`.
Neither the faction-specific nor the short path may exist. Keep
the image in the normal content mount. Do not redirect the request
or control the random menu selection.

Serialize the new file row in T529 key order using the measured
byte count and SHA-256 of the generated image, source `local`,
reference `spec/paint/neroxis/host.mjs` and revision `2.0.0`.
Sort by path in code unit order. The 62 scenarios and all 6,623
earlier entries remain byte identical. The installed inventory
excludes the manifest and has 6,624 entries totaling 3,530,048,041
bytes. Require the new pinned manifest and recheck every entry,
including the seven generated field files. Preserve T527 and T529
profiles and their commands as controls.

## Verification

Both raster implementations must give the exact file and dimensions
in the recipe. Reject a changed base manifest, extra alias, altered
DDS or mismatched source profile. Check a planned Syrtis Plateau
launch and both native recording paths from T533. For actual visual
coverage distinguish a load of choice 01 from a run that used a
different choice. An absence of warnings cannot prove an image load.
The local comparison does not establish service admission.
