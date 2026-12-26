# DDS requirements for the desktop client

Supply a usable Windows cursor before the first UI frame updates its visibility. Keep the source size of each file-backed UI bitmap. The engine uses that size to lay out controls and to place textures in its own atlas.

## What the table covers

[texture-dimensions.tsv](texture-dimensions.tsv) lists 3,046 distinct DDS paths from the installation's `.scd` providers. It covers successful lookups and data accesses across eight trace tables.

| Trace | DDS paths | New paths in this order |
| --- | --- | --- |
| [D01](fixtures/D01/access.tsv) | 2,826 | 2,826 |
| [T01](fixtures/T01/access.tsv) | 1,745 | 43 |
| [D03](fixtures/D03/access.tsv) | 1,175 | 177 |
| [T02](fixtures/T02/access.tsv) | 1,694 | 0 |
| [T03](fixtures/T03/access.tsv) | 1,694 | 0 |
| [T06](fixtures/T06/access.tsv) | 1,694 | 0 |
| [T06 actions](fixtures/T06/actions-access.tsv) | 1,694 | 0 |
| [T04](fixtures/T04/access.tsv) | 1,694 | 0 |

Of the 177 paths that D03 adds, 120 had data access and 57 had only a UI lookup. The [desktop observations](desktop.md) describe the desktop runs. These traces cover specific sessions. They cannot identify every future request.

The UTF-8 table has one header row and six tab-separated fields. Join it to the traces on `vpath`. The trace supplies the provider.

| Field | Meaning |
| --- | --- |
| `vpath` | Lowercase path with a leading slash in the mounted file system. |
| `role` | `load` for 822 paths with a `map`, `read` or `open` event in any included trace. `stat` for 2,224 paths with a positive existence check alone. A data event takes precedence over a lookup. |
| `width`, `height` | Source level zero in pixels, including any border. |
| `mip_count` | Levels in the file including level zero. An absent or zero count means one level. |
| `format` | Source encoding. The decoder can change the format or number of levels. |

A load event does not establish successful decoding or display. A positive lookup can populate a mesh definition even before rendering. In `src/moho/resource/blueprints/RMeshBlueprint.cpp`, `RMeshBlueprintLOD::Init` calls `ResolveExplicitOrFallbackPath`. An implicit texture name depends on file presence. Preserve those paths and supply valid files for later use. See [resolution rules](dependencies.md). All source paths here start at the root of `scfa-re`.

## Windows cursor

All 205 paths under `/textures/ui/common/game/cursors/` have the same contract. The traces show 186 loads and 19 lookups alone. Each file is **32 × 32, one level, uncompressed B8G8R8A8**. A tightly packed row has 128 bytes. The four bytes of each pixel are blue, green, red and alpha in that order. For a legacy DDS header, `LegacyDdsPixelFormat` in `src/scfa/gal/backends/common/ImageCodec.cpp` maps `DXGI_FORMAT_B8G8R8A8_UNORM` to RGB with alpha, 32 bits per pixel. The red, green, blue and alpha masks are `0x00FF0000`, `0x0000FF00`, `0x000000FF` and `0xFF000000` respectively.

Use the hotspot supplied by the caller. Place the active point of the new pointer design at that coordinate. A hotspot change alone leaves the texture handle unchanged. `CMauiCursor::SetTexture` marks an update only when that handle changes.

| Engine source | Behavior |
| --- | --- |
| `src/moho/ui/CMauiCursor.cpp` | `cfunc_CMauiCursorSetDefaultTextureL` and `cfunc_CMauiCursorSetNewTextureL` take a filename and integer hotspot coordinates. `CMauiCursor::SetDefaultTexture` and `CMauiCursor::SetTexture` request the resource with fallback disabled. `CMauiCursor::ResetToDefault` restores the default hotspot when switching back from a different texture. |
| `src/moho/ui/CUIManager.cpp` and `src/moho/ui/CMauiCursor.cpp` | `CUIManager::UpdateFrameRate` calls `MAUI_UpdateCursor`. A pending update sets the cursor if a texture exists, then requests visibility even if the texture is absent. |
| `src/moho/render/d3d/CD3DDevice.cpp` | `CD3DDevice::SetCursor` requires a ready device and a usable texture. `CD3DDevice::ShowCursor` forwards the visibility request separately. |
| `src/scfa/gal/backends/d3d12/DeviceD3D12.cpp` and `src/scfa/gal/backends/d3d12/ResourcesD3D12.cpp` | `DeviceD3D12::SetCursor` delegates to the Windows backend. `TextureD3D12::Lock` can read the texture back from the GPU. `IsRgbaTexture` identifies the RGBA formats that need red and blue swapped. |
| `src/scfa/gal/backends/common/WindowsCursor.cpp` | `BuildCursorIcon` reads 32 rows of 32 four-byte pixels at level zero. It uses the row pitch and reverses row order for Windows. It performs no scaling or block decompression. `WindowsCursor::ShowCursor` throws at line 218 if no icon is set. `WindowsCursor::InitCursor` has the same precondition. |

The archive omission trial reached that visibility error. The error identifies a missing initialized icon. It cannot identify a unique missing filename. A compressed or undersized cursor can make the fixed read unsafe. A file that exists but fails to decode can also leave the client without an icon.

## Bitmap dimensions and atlas allocation

The table covers 1,211 paths under `/textures/ui/`, including the cursors. Of these, 650 had data access and 561 had only a lookup. Each row describes an individual file. The viewport creates its atlas in memory.

1. `CD3DBatchTexture::FromFile` in `src/moho/render/textures/CD3DFileBatchTexture.cpp` keys a bitmap by filename and border. `SBatchTextureDataFactory::FromImageBytes` in `src/moho/render/textures/SBatchTextureDataFactory.cpp` calls `DeviceD3D12::GetTexture2D` in `src/scfa/gal/backends/d3d12/DeviceD3D12.cpp`. This route requests one BC3 level, pads to whole blocks and reports the original dimensions.
2. `cfunc_CMauiBitmapSetNewTextureL` in `src/moho/ui/CMauiBitmap.cpp` defaults the border to one pixel per side. `LayoutSize` in `src/moho/render/textures/CD3DRawBatchTexture.cpp` gives a file bitmap the dimensions `width - 2 × border` and `height - 2 × border`. A 48 × 48 file gives 46 × 46 with the default border and 48 × 48 with border zero. Both results must stay positive.
3. In `src/moho/ui/CMauiBitmap.cpp`, `CMauiBitmap::SetTexture` sets the size from the first frame and warns if later frames differ. `func_SetBitmapUvClamped` restricts UV coordinates to the interval from zero to one. `CMauiBitmap::DoRender` uses them for clipping or uses the texture dimensions for tiling. With alpha testing enabled and no explicit hit mask, `CMauiBitmap::HitTest` accepts a point inside the control only if its sampled alpha is nonzero. Test the clickable area after compression.
4. `WRenViewport::D3DWindowOnDeviceInit` in `src/moho/app/WRenViewport.cpp` creates a default 1,024 × 1,024 atlas. In `src/moho/render/d3d/CD3DTextureBatcher.cpp`, `CD3DTextureBatcher::AddTexture` rounds the file extent including the border up to whole 4 × 4 blocks. The allocated UV rectangle excludes the border.
5. For these file bitmaps, `CD3DPrimBatcher::SetTexture` in `src/moho/render/d3d/CD3DPrimBatcher.cpp` selects a separate sheet if either logical dimension reaches 512. `CD3DBatchTexture::GetTextureSheet` in `src/moho/render/textures/CD3DBatchTexture.cpp` rounds each dimension including the border up to a power of two. Keep the source dimensions in the table even when the allocated sheet is larger.

## File encoding and selectable detail

| Source format | Storage |
| --- | --- |
| `DXT1` | BC1, 8 bytes per 4 × 4 block. |
| `DXT3` | BC2, 16 bytes per block with explicit alpha. |
| `DXT5` | BC3, 16 bytes per block with interpolated alpha. |
| `B8G8R8A8` | Four bytes per pixel with alpha. |
| `B8G8R8` | Three bytes per pixel without alpha. |
| `A8` | One alpha byte per pixel. |

Each successive mip halves the previous dimensions, rounds down and keeps each side at least one pixel. For compressed levels, round the block counts up separately in each dimension. See `ComputeLevelLayout` in `src/scfa/gal/backends/dxgi/DxgiFormats.cpp`.

For ordinary file textures, `RD3DTextureResource::LoadTexture` in `src/moho/render/d3d/RD3DTextureResource.cpp` passes the requested quality setting to `DeviceD3D12::CreateTexture`. The device decodes the file and uploads each resulting subresource. `TextureQualityMipLevels` in `src/scfa/gal/backends/common/TextureQuality.h` allows the decoder to skip high detail on ordinary 2D chains while retaining at least one level. Cubes and volumes keep the top level. `ImageCodec::Decode` in `src/scfa/gal/backends/common/ImageCodec.cpp` can use `TryReadBlockCompressedDds` for complete power-of-two DXT chains with a block-aligned retained top level. Other files follow a separate decode path.

The source dimensions and mip counts are reference values. Higher detail on a world model is a visual choice where the material and quality settings permit it. Preserve channel functions and verify the consumer's resource type. Width, height and encoding alone cannot distinguish a cube, a volume and a 2D image.

## Scope of the handoff

The assessor matched the approved virtual paths against unencrypted stored ZIP entries and read bounded DDS header fields. The table contains no pixels, scripts, layouts or palettes. The implementer supplies independent designs and runs the replacement without the reference installation. These observations grant no license and establish neither redistribution rights nor legal clearance. The header checks do not test replacement assets in a running client.

