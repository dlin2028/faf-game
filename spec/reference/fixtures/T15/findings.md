# T15 results on sim-4

Of 429 T06 units, 257 supplied no target slots. The remaining 172 units supplied 611 entries on 159 models. The reference resolved 607 entries. Sim-4 resolved 508 at the same indices. Its 99 missing entries represent 86 distinct model and selector pairs on 36 models. All 99 failures involved models that T06 read from `units.scd`. The 378 calls on `units.nx2` models agreed.

Both providers missed `UES0202` on `ues0201`, `Attachpoint09` on `ues0401`, `B29` on `urb0303`, and `Head` on `xsl0001`. Preserve these four absences. Keep the repeated `B15` entries at positions 3 and 4 on `urb0201`. Both resolved to index 6. The four commanders matched the 25 T14 target checks on both sides.

[Counts](counts.tsv) follow T06 registration order. The [ordered requests](targets.tsv) give each unit's one-based array position, the reference model index, and the prior sim-4 result. A dash means the validity test failed. [Grouped queries](model-queries.tsv) collapse repetitions and units that share a model. These 584 rows include 580 hits and four misses. Keep the provider of each model fixed when applying the results.

For each observed call the native lookup used the logged unit ID, a unique loaded model basename, `cfunc_EntityIsValidBoneL`, argument 2, rule `test`, type `string`, and the exact selector. All matching calls agreed with the logged validity and with each other. Every registration matched its T06 unit and loaded model. No selector mapping required inference.

In all eight comparisons the observer matched the plain reader on the 5,334 registry entries, 61 consecutive states, and both checks at beats 0 and 50. The plain reference runs also matched the live T06 samples. The [run summary](runs.tsv) compares the two providers. The first state difference occurred at beat 1 for final3 and beat 5 for the other three. All four checksum streams differed at beat 50. The sim-4 reader for final3 reported no desync, so compare the streams directly. The survey establishes lookup results only.

Run `node validate.mjs` in this directory to check the tables against T06 and T14. Reproduce the native comparisons with the [survey procedure](README.md).
