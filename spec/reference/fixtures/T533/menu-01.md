# T533 automatic lobby background 01

During m02 host setup, the x64 Player logged one missing texture twice, before simulation. See m02-requests.tsv, host rows 310 and 311. The UEF lookup failed at `/textures/ui/uef/menus02/background-paint01_bmp.dds`. The resulting short load failed at `/menus02/background-paint01_bmp.dds`. Both literal paths are absent from the original mounts too. Preserve these absences.

The only matching fallback is **`/textures/ui/common/menus02/background-paint01_bmp.dds`** in `textures.scd`, reference mount 19. The nine FAF packages and eleven original archives were checked in m02-mounts.tsv order. The Player manifest has common 02–05 only. Neither the older menus directory nor the separate art background in textures.nx2 supplies this request.

| Reference member | Measured value |
| --- | --- |
| Kind | 2D color DDS, DXT5 (BC3), interpolated alpha |
| Dimensions | 1024 × 768, depth field 0 |
| Header | flags 0x81007, caps 0x1000, caps2 0, raw mip count 0 |
| Stored levels | One 786,432-byte base level, no lower levels. File size 786,560 bytes including the 128-byte header. |

The mip-count flag is clear. The independent common 04 and 05 files use raw count 1 with that flag clear and the same one-level layout. Use the existing single-level design with independent artwork. No runtime GPU mip generation or displayed opacity was measured.

FAF 3840 automatic lobby choice 1 uses the short name. The UEF skin falls back to the default common directory on a miss. The T522 directed 03 check observed this same route with two metadata queries and a successful common archive mapping. For 01, the source path and header are verified statically. A successful desktop read of 01 is unobserved. Test with UEF active, check the two literal paths remain absent and verify the resolver returns the common 01 path and the bitmap loads there.

The identities are in inputs.tsv. The inspected Lua package is `94cb77c250085670054d7e01610083648567692d99628a76a1a0fb74615dc4a5` and textures.scd is `5f48e3e283759cb71b65e6501063d0d4bd586fe67fc1cfa27672250d1a4f8ffd`. No new desktop launch or simulation change.
