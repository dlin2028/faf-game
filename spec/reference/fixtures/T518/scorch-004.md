# T518 scorch splat load

The sim-108 Player desktop reported one failed load of `/env/common/splats/scorch_004_albedo.dds` in the b05 preflight on the original SCMP_012 map. It played the unchanged 32-bit host recording of the x64 guest control. The request followed the self-destruct event and the 10-second game-time message and preceded the first result. The log did not report its precise simulation beat or a requested GPU resolution. All scheduled comparisons and outcomes agreed. The x64 desktop with original mounts did not report this failure for the same file. A positive read of that specific texture in the latter run is unobserved.

## Provider and load contract

A case-insensitive lookup in the verified reference environment archive found one matching member. The Player manifest, loose content folder and all nine ordered packages have no provider. Only header metadata and package membership were inspected. The pinned environment archive SHA-256 is 30110a7314fadcfbd05b69c626d87dfd5cd23f309cfe19490421828809e95ac7.

The reference source dimensions are 128 × 128. This is an ordinary two-dimensional color DDS, legacy DXT5 (BC3), with interpolated alpha and eight complete mip levels down to 1 × 1. The top-level linear size is 16,384 bytes. The eight payload lengths are 16,384, 4,096, 1,024, 256, 64, 16, 16 and 16 bytes. A legacy 128-byte DDS header gives 22,000 bytes total. The source header has pixel-format size 32, FOURCC flag, standard DDS header size 124, flags 0xA1007 and caps 0x401008. There are no cube or volume faces. The renderer may select a reduced level at the active texture quality.

The pinned terrain effect uses source-alpha and inverse-source-alpha blending in its two splat passes. Alpha is opacity. Zero preserves the destination and one gives full coverage before any controller fade. Use independently authored, non-premultiplied color with a suitable transparent perimeter. Preserve alpha through mip generation. No reference pixel values or exact opacity profile were measured. An independently rendered texture may use a supported encoding preserving these functions. Reuse the provider's established scorch recipe where available.

Verify lookup on the exact lowercase path and a complete valid mip chain. Exercise the texture load itself in addition to playing the recording. An incidental replay can choose a different scorch variant. Record per-variant reads and retain absence of positive observations as unknown. Keep any display defect separate from gameplay state comparisons.

## Follow-up scope

The same original folder contains indices 001 through 011. The current generated splat files cover 001, 002 and 005 through 010. The absence of generated 003 and 011 is a structural lead. Their reference headers describe 128 × 128 DXT5 with one level and 256 × 256 DXT5 with nine levels, respectively. No runtime failure is inferred solely from their absence.
