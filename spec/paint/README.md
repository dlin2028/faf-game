# Painting the 3,535 independent designs

This specification describes the provider's **new artwork**. It does not describe any retail pixels. The handoff consists of this text, the [surface rules](surface.md), [DDS rules](dds.md), a [plain inventory](images.tsv) and the project-authored [drawing programs](art/illustrations.mjs). An implementation supplies a raster surface and an image encoder. No prebuilt pixels, model or map files, game, generated output, rendering library or access to the release generator is needed. The [manifest comparison](verification.md) is a separate step.

## What constitutes a design

The program bundle is an executable art input in ECMAScript modules, including the choice of panel, mark, emblem, gradients, palettes, effects, figures, fields and seeded noise. These are the normative paths, geometry and color formulas of the new assets. They are required inputs for an exact rendering, just as the tables of joints and primitives are required for [models](../forms/README.md). An implementation using only a list of image dimensions would be free to paint something else. The programs have no engine, game directory, file, network, renderer or compressor dependency. Do not depend on the package's generators.

Start in `art/illustrations.mjs`. Its named export `draw(row, Raster)` dispatches by path at the literal prefix `/textures/ui/` and returns a rendered image. Pass an implementation of [Raster](surface.md) as the second argument. The UI programs cover cursors, icons, player controls, loading scenes, menus, the lobby, replay and result displays. Other paths use the world programs including materials, ground marks, emissions and particle strips. Keep the name, role, spelling and introducing table in the row. Treat the introducing table as a label. Never open it to draw the picture. Marks promoted from presence checks to loads keep their original introduction. Some program branches deliberately reject unfamiliar layouts.

## Input table

[images.tsv](images.tsv) is UTF-8, with one header, one row per path, no escaping and no surrounding whitespace beyond spaces inside a path. Normalize CRLF to LF. Stop on a repeated, unsafe, unordered or absent path, wrong row count, malformed row or illegal layout. A path is a virtual identifier. Do not interpret it as an absolute filename.

| Column | Argument for draw and the writer |
| --- | --- |
| path | Exact lower-case identifier starting with a single slash and ending in `.dds`. Preserve spaces. |
| role | Literal `load` or `stat`. Both need complete image data. |
| w, h | Positive decimal integers, requested full size in texels. |
| levels | Total mip level count including the first. From 1 through 1 + floor(log2(max(w,h))). |
| format | Exact label from the table below. |
| source | Literal identifier of the introducing table, including the suffix. |

Set the additional property `name` to the last path component with just the trailing `.dds` removed. Pass dimensions and levels as numbers and all other columns as strings. Use ascending ASCII path order for the result set. Require a unique source and reject an extra output that was never requested. There are 1,550 UI paths, 1,985 other paths, 1,680 loads and 1,855 presence-only entries. Of all paths 1,787 have more than one mip level.

| Format | Files | Storage |
| --- | ---: | --- |
| A8 | 1 | 1 byte per pixel |
| B8G8R8 | 1 | 3 bytes per pixel |
| B8G8R8A8 | 232 | 4 bytes per pixel |
| DXT1 | 393 | 8 bytes per 4 by 4 block |
| DXT3 | 322 | 16 bytes per 4 by 4 block |
| DXT5 | 2,586 | 16 bytes per 4 by 4 block |

The path table can also be compiled from the [resource evidence](../inventory/README.md). Take all DDS entries, map vpath to path, width to w, height to h and mip_count to levels, replacing absent or zero mip count with one. Preserve role, source and format. A renderer need not repeat that work.

## Reproducibility

Use Node.js 24 on x64 for the reference comparison. Preserve ECMAScript binary64 evaluation and integer semantics including signed shifts and unsigned typed array coercions. Evaluate the programs in declaration order and evaluate per-pixel callbacks in scanline order. Calls are synchronous, including supersampled operations. Do not replace field functions, compute them at a different resolution, run callbacks speculatively, seed them again, gamma correct or apply automatic blending. Use the returned logical dimensions to derive the [encoding scale](dds.md) separately from the surface sampling scale.
