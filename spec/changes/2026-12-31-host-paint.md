# Automatic lobby background 01

T533 m02 host, screened request rows 310–311, records a failed UEF
lookup followed by a failed short-name load for choice 01 during
automatic lobby setup. This is one request before simulation. The
[T518 resolver review](../reference/fixtures/T518/menu-03.md) identifies
the shared 01 provider and its single-level layout. Choice 01 had no
observed selection then. The [choice 03 check](2026-12-31-player-loads.md)
establishes the same fallback sequence for another choice. The
[T530 trials](../reference/fixtures/T530/README.md) did not identify
which backgrounds were selected.

## One additional Player file

Use [hostSurfaces(dds, Raster)](../paint/neroxis/host.mjs) with the
project [encoder](../paint/dds.md) and [raster](../paint/surface.md).
Yield exactly one pair of virtual path and byte buffer. Preserve both
negative lookups and supply only the shared file.

| Virtual path | Provider |
| --- | --- |
| `/menus02/background-paint01_bmp.dds` | absent |
| `/textures/ui/uef/menus02/background-paint01_bmp.dds` | absent |
| `/textures/ui/common/menus02/background-paint01_bmp.dds` | new load |

Retain the [existing Player inputs](2026-12-31-neroxis-desktop.md)
and prior editions unchanged. No map, simulation, random draw, UI
resolver or game rule changes apply. A fresh installation must reject
a duplicate destination, aliases, case changes or altered bytes.

## Paint and encode

Draw **Cloud Steps** from project primitives at 1024 × 768 texels in
packed AARRGGBB. Use the local sequence seeded by `cloud-steps`.
Layer an indigo sky and luminous planet at upper left, cloud banks,
then distant and near aerial terraces with illuminated rims and spires.
Keep the middle quiet under the lobby controls. The drawing program
specifies geometry, palette, order, noise and final shading. No reference
imagery or original pixels are inputs. Full opacity is a design choice.

The T533 screened `menu-01.md` review of nine FAF packages and eleven
reference archives finds the sole matching provider in textures.scd,
mount 19. Its screened header confirms a single level.
Write a 128-byte legacy DXT5 header, flags 0x81007, caps 0x1000,
caps2 zero, one 786,432-byte image and no trailing data. Total length
is 786,560 bytes. Encode one level then set the raw mip count at offset
28 to zero as measured, following the [T528 single-level recipe](2026-12-31-neroxis-surface.md).
The GPU sampling level remains unmeasured.

Run `node --test tests/neroxis-host-surface.test.mjs`. Compare both
raster and DDS implementations. Verify path, header, length, digest
and opaque decoded pixels. In the rectangle [322,702) × [178,590)
keep (R + 2G + B)/4 below 100 as in D11. Reject damaged and truncated
images. Verify the actual automatic selection and successful shared
load separately on a fresh installation. The request pair and static
checks alone cannot establish a live mapping or a service match.

Both project raster and encoder pairs independently produced
`b1628922dec74bdabf8dcaa4a4f9be25c7bcea8504d516225d9fe4dbf31fd776`
(SHA-256). The decoded center peaked at 83.75. These checks apply
only to the new painting.
