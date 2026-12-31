# T526 · Player scorch 003 request

The m03 Player guest failed to load `/env/common/splats/scorch_003_albedo.dds` during the live game. Player failed the same load when reading the unchanged 32-bit host file. Neither log explicitly announced a fallback for that request. Both observed failures followed the guest commander's self-destruction and preceded the first defeat message. See the [ordered requests](m03-requests.tsv) and [log identities](m03-desktop.json).

| m03 desktop | Self-destruction line | Failed load line | First defeat line |
| --- | ---: | ---: | ---: |
| Player guest | 571 | 581 | 583 |
| Player reading host | 504 | 515 | 516 |

The native source was 1 after 109 advances. The comparison reader reports army 2 defeat at beat 185, army 1 victory at beat 237 and game end at beat 267. No exact simulation beat, requested GPU size, positive original desktop operation, fallback success or pixel result is established for the texture. The 32-bit host and its reciprocal playback logged no corresponding failure.

## Header and providers

A case-insensitive full-name check found one matching archive member across the eleven reference archives, nine reference FAF packages and nine retained Player packages. It is `env/Common/splats/Scorch_003_albedo.DDS` in env.scd, archive SHA-256 `30110a7314fadcfbd05b69c626d87dfd5cd23f309cfe19490421828809e95ac7`. The Player manifest and loose content have no match. The member check included the exact central and local filenames and lengths.

The original member is 16,512 bytes. Its legacy 128-byte DDS header describes a 128 × 128 color image, DXT5 (BC3) with interpolated alpha, top-level linear size 16,384. It contains exactly one level. Raw mip count is 0 with the mip-count flag absent. Header size 124, pixel format size 32, FOURCC flag 4, header flags 0x81007, caps 0x1000 and caps2 0. Preserve opacity in the independently authored splat. The terrain passes use source alpha with inverse source alpha as described in the T518 scorch contract. No pixel data was included in this observation.
