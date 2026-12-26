# Sim-30 marker checks

[The sealed edition](../../../forms/sim-30/edition.json) contains 6,481 installation files totaling 3,464,057,497 bytes. Relative to sim-29, the [18 affected files](models.tsv) are 16 level-zero models plus the shorter models of URA0104 and XEA0002. The independent encoder regenerated all 1,702 meshes and clips from the design records. The inventory checker validated the 1,436 meshes, 266 clips, 3,535 textures and one generated prop definition outside the map and field directories.

In the design records, 25 panels moved to the root. Two clamp blocks changed owner on each of URA0104's two levels. At level zero their new owners are 22 and 23 and both have the previous clamps' positions. At level one they follow the root. In the binary files, 1,248 vertex owner bytes changed. Every other vertex byte and all triangle lists agreed. All motion files agreed. Verify the changed records against [the previous edition](../../../forms/sim-29/edition.json) with `node --test spec/reference/fixtures/T71/models.test.mjs`.

## Reference comparison

All [20 controlled lookups](verified.tsv) returned the required index. The [seven repeat tests](coverage.tsv) use four different T06 recordings. Five tests include both scheduled reports. Two use final3, which lacks beat 50. Each observed reader had an ordinary counterpart with identical states, computed checks, native status and warning counts. The shorter report list on final3 explains the two zero exits despite a differing computed check.

**The new lookups did not correct the simulation differences.** Every comparison retained the previous provider's 61 states and two checks. Against the reference, the 56 states at beats 5 through 60 and the check at 50 still differed in each comparison. Repeated use of a recording does not increase the number of distinct recordings tested. Run `node --test spec/reference/fixtures/T71/markers.test.mjs` to check the receipts against T59, T63 and T06.

The [full-game protocol](README.md) checks a separate question. A same-build playback result on our own maps cannot establish a match with the original game.
