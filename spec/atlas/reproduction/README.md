# Independent rebuild of the 61 local maps

On 26 December 2026 a second implementer produced **1,037 matching files** from the written specification. This covers the 54 Atlas and seven Relay fields. It does not reproduce any installed stock map.

| Output | Files matched | Bytes generated |
| --- | ---: | ---: |
| Terrain | 61 | 1,296,072,324 |
| Scenario, save and script | 183 | 6,009,771 |
| Local textures | 793 | 397,903,560 |
| Total | 1,037 | 1,699,985,655 |

## Procedure

A separate agent working on the same computer received a new brief and permission to read only Markdown, JSON and TSV specification files. The agent reports no use of implementation code, original installation, engine, prototype binaries, reference assets, JavaScript readers, other lab data or outside sources. This was procedural separation on a shared machine with the same model family. It provides evidence of specification sufficiency, without a human attestation of isolation or distribution rights.

The independent Node 24.24.0 implementation used a catalog row, palette and ordered player labels to create marker lists and height words, then wrote both the Lua text and binary streams in memory. A separate consumer checked the resulting bytes against the published digests. The first three fields were Relay Plain, Lichen Court and Evening Locks. All matched. The implementer identified a gap in the supplied checks. [Per-file texture digests](../desktop/materials.tsv) were then added for validation. No generation instructions had to change. Separate passes for each family followed by one combined pass matched the same bytes. The [fingerprints](fingerprints.tsv) identify the text inputs and private laboratory scripts at the time of the repeated check. The first submission retained the [per-file results](all.tsv) and identities here. The later [combined check](../../reproduction/contract.md) adds the six independent writers listed in the fingerprints. Only the relative path of the specification root in [common.mjs](common.mjs) changed when the writers moved to this folder.

The independent reader verified record lengths, titles, image references, height data, opacity, material masks, decal centers and exact end of stream. It checked army order, reciprocal navigation links, resources, water flags and extrema. It parsed DDS headers and recomputed each mip level. For rejection tests, a single changed bit in each Relay Plain file failed its hash check. A truncated level, trailing byte, displaced start and damaged mip failed structural or content checks. The independent run executed no Lua or game code.

## Notes for a new implementer

Read [the desktop contract](../desktop/terrain.md) first. Give each army key its own line in the save. Extra home routes on two-slot banks, wheel and fan layouts stay out of the resource junction list. Paint using the stored binary32 samples. Evening Locks writes ARMY_8 first and ARMY_1 last. The elevated dry fields A46 and A47 have water enabled without flooded ground.

Run `node --test results.test.mjs` here to check the evidence against the specification. Run `node ../desktop/inspect.mjs MAP_ROOT` with a generated maps folder to verify another output. These checks cannot establish a match result, FAF 3840 interoperability or the appearance of rendered frames.
