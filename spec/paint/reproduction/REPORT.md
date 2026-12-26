# Blind reproduction of the 3,535 texture designs

I implemented the sample surface and DDS encoder from the written rules. The only project inputs were the brief, its inventory and its supplied artwork programs. The runner calls `draw(row, Raster)` once per path in order, encodes each image in memory and records its file size and SHA-256.

Node.js 24.24.0 on x64 passed all 16 tests. The first complete run produced 3,535 rows representing 851,798,599 DDS bytes. A separate check confirmed each requested path and expected length, the header, ascending order, digest syntax and a single final LF. The 418,293-byte manifest has SHA-256 `30eb59c5634396c66e74eee8adc5b1b5c9a658b775215910d78516c2956f9929`. The target was withheld for separate comparison.

I interpreted “unique source” as one introducing label per path. Many paths share the same label. The runner accepts the paths and source labels in this inventory and never opens a source label. I found no unresolved drawing or packing choices.

Run these commands from `reproduction/` inside the brief. For a separate working directory replace `..` with the brief directory.

```sh
node --test reproduce.test.mjs
node reproduce.mjs .. fresh.tsv
```

The output filename must be new. Omit it to write to standard output. With no arguments the runner reads the parent directory.
