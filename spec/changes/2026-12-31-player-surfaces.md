# Two Player surface additions

Use the positive [T522 measurements](2026-12-31-player-loads.md)
for exactly two legacy DXT5 color images. The original desktop mapped
the [scorch](../reference/fixtures/T518/scorch-004.md) on two diagnostic
replays. A directed UEF lookup after score mapped the shared
[menu image](../reference/fixtures/T518/menu-03.md). On T526 m01,
automatic lobby selection on the host again exposed the missing image
at log rows 312–313. These observations establish demand. Neither
the GPU level nor the original pixel values were measured.

Apply these two additions separately from the [38 map requests](2026-12-31-neroxis-surface.md).
Keep all prior inventories, rejection cases, generated files and
resolvers unchanged. There are no promotions. In particular D11 by
itself still excludes choice 03.

| Virtual path in order | Size in texels | Levels | Top bytes | File bytes |
| --- | --- | ---: | ---: | ---: |
| `/env/common/splats/scorch_004_albedo.dds` | 128 × 128 | 8 | 16,384 | 22,000 |
| `/textures/ui/common/menus02/background-paint03_bmp.dds` | 1024 × 768 | 11 | 786,432 | 1,048,752 |

## Reconstruction

Call [playerSurfaces(dds, Raster)](../paint/neroxis/player.mjs) with
the project's [encoder](../paint/dds.md) and [surface](../paint/surface.md).
The two arguments are required. Emit virtual path and byte buffer
pairs. All paths use lowercase, forward slashes and a leading slash.
Produce only the two paths above. Leave both the UEF-specific and
short names absent. Case changes, aliases or new siblings fail.

1. Pass the literal name `scorch_004_albedo` to the existing
   [scorch design](../paint/art/blast.mjs). It seeds on the stem
   `scorch_004`. Retain straight color, transparent perimeter,
   partial-opacity ejecta and denser core.
2. Paint **Kite Fields** as an opaque menu background. Draw a banded
   planet and ring in an indigo sky over layered plains, a winding
   luminous river and tethered collector wings. Preserve open space
   through the center. The drawing program supplies the exact new
   palette, geometry, seeds, noise and paint order. No original
   imagery or external art enters either design.
3. Encode from full-size words, flags 0xA1007, caps 0x401008, one
   face and no depth. Halve both dimensions down to one, dropping an
   unpaired edge. For the menu the last four levels are 8 × 6, 4 × 3,
   2 × 1 and 1 × 1. Average alpha as a separate channel at each level.

Run `node --test tests/neroxis-surface.test.mjs` to check the ordered
paths, missing alternatives, full headers, levels, decoded opacity
and agreement against an independently rasterized and encoded build.
Reject altered content and truncated levels. Verify natural desktop
selection and event loads on the integrated Player separately. The
file checks alone establish no live resolution or simulation result.
