# Rendering from the paint specification

An independent implementer received the [paint brief](../README.md), the two format documents, the pattern programs under `art/` and [the inventory](../images.tsv). The separate working folder contained no expected file, preliminary digest list or package renderer. The design programs are shared intentionally. They describe the pictures. The implementer wrote the sampling surface, pixel operations, format conversion and compressor separately. The exercise used a different agent in a shared workspace, with procedural separation and no claim of legal certification.

The [first run](REPORT.md) matched the [withheld build](../verification.md). All **3,535** paths, file sizes and SHA-256 values agreed on the first full comparison. They cover **851,798,599 bytes** in six encodings. The original introducing label identifies the inventory row's source. A label can occur on more than one path. No design or rule correction was necessary.

| Normalized input or result | SHA-256 |
| --- | --- |
| [Inventory](../images.tsv) | `e335520995c41e0ee5032d21a6d30ae7852d4bce35ce94ba54bc4d032cbe996b` |
| [First results](results.tsv) | `30eb59c5634396c66e74eee8adc5b1b5c9a658b775215910d78516c2956f9929` |

Use UTF-8 and LF for the two tables. To reproduce this comparison from the repository root on x64 Node 24, run the following. The tests render one file at a time and retain only the table.

```sh
node --test spec/paint/reproduction/*.test.mjs
```

For a separate output use `node spec/paint/reproduction/reproduce.mjs spec/paint fresh.tsv` with a new destination. The [package test](../../../tests/textures.test.mjs) checks the other renderer against the same table. This experiment does not compare any commercial image or evaluate how the engine simulates a match.
