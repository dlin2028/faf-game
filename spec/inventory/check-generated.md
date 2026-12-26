# Check an authored inventory

Run with Node 24 from the directory containing `spec`. Use an ordinary, stable, local directory containing the authored files. Keep the engine and retained packages outside this directory.

```text
node --test spec/inventory/check-generated.test.mjs
node spec/inventory/check-generated.mjs path/to/content
```

The checker compiles the [pinned catalog](README.md) and compares the directory against every authored path, including presence-only entries. Exact spelling matters even on Windows. Extra entries, missing files, links and file kind mismatches stop the check before it opens any payload. Run on a trusted local path. Portable directory enumeration cannot detect hidden NTFS streams or protect against concurrent changes.

For a mixed tree, append `--exclude-root maps` to skip a separate top-level `maps` directory. Repeat the option only for other known out-of-scope directories. No exclusion can cover an authored or retained root. The checker reports each directory it skipped. It never opens an unlisted file.

The command exits with code 1 on any issue, unsupported layout or read failure. A successful result lists the number of checked files per family, any excluded directories and an empty `issues` array. The checker uses no candidate file hashes.

| Family | Static checks | Limits |
| --- | --- | --- |
| [DDS](../reference/textures.md) | Header, dimensions, encoding, masks, levels, declared pitch or linear size and minimum storage for blocks, layers, faces and slices. Legacy DDS and corresponding DX10 formats. Cursors require a single 2D image. | Uses file length and headers. Leaves decoding, intended resource type, pixels, hit tests and hotspots to the client. |
| [SCM](../reference/models.md) | Version, ordered sections, unique ASCII names, slot count, measured hits, misses, numeric ranges, derived split labels, parent order, inverse rest agreement, skin bindings and triangle references. | Checks the simple rigid package convention. Optional extra sections and multiple skin bindings are unsupported. No fixed layout for names at unobserved slots. |
| [SCA](../reference/timings.md) | Version, exact binary32 duration, frame count, unique track names, complete frame-major data, initial transform, frame prefixes, finite keys and continuous normalized rotations. | No clip assignment is supplied. The checker cannot compare a clip to its active skeleton or predict motion. |
| [Wreckage](../reference/rules.md) | One literal `PropBlueprint` call, exact authored categories, module, class, extents, health and reclaim mass. Checks explicit box, collision offsets, density, footprint, selection, life bar, display and energy values where supplied. | Reads a literal table with quoted strings, numbers and booleans. Executes no Lua. Other syntax can require separate review. Defaults, inertia, final registration, ordinal and effects require native checks. |

The model checks allow `1e-4` error for squared quaternion length and basis components. The rest translation tolerance scales by the greater of one and the position length. Adjacent quaternion dot products below `-1e-6` fail. These are numerical tolerances for this check. Timing comparisons are exact.

Keep the [evidence boundary](../reference/rights.md) and run the separate [provider tests](../reference/provider.md) for native claims. A structural pass cannot establish authorship, usable rendering, mounted winners, gameplay compatibility or permission to distribute.
