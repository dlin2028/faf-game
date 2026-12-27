# T123. An extra pitch joint matches some headings

No choice in the [specified family](method.md) matched the eight
distinct headings. The last front candidates failed at fixed tick
50. The last aft candidates failed at west tick 8. The [T83
single-joint exclusion](../T83/direction.md) occurred earlier, at
east tick 43. These tests use the published directions of four
disabled objects on XES0307.

Each column below counts (helper, terminal) rotation pairs on
the 65,537-point grid. Each row requires every earlier row too.
The mesh columns use the stored rotation bound. The tighter columns
restrict the terminal squared-length error to 2⁻²².

| Last required reading | Front mesh | Front tight | Aft mesh | Aft tight |
| --- | ---: | ---: | ---: | ---: |
| Fixed 8 | 1,388,472 | 101,743 | 8,338,584 | 335,554 |
| East 43 | 583 | 172 | 91,286 | 32,941 |
| Fixed 43 | 56 | 15 | 1,927 | 1,389 |
| Fixed 50 | 0 | 0 | 35 | 35 |
| Near 50 | 0 | 0 | 24 | 24 |
| East 8 | 0 | 0 | 10 | 10 |
| West 8 | 0 | 0 | 0 | 0 |
| West 43 | 0 | 0 | 0 | 0 |

The ten aft candidates at east 8 used the same helper, j = 20,932.
At fixed 8, the extra pitch control had zero front and 16 aft
solutions under the mesh bound. The conjugate control had 25 in
each pair. Neither control had a solution at east 43 after requiring
fixed 8.

## Reproduce

Run these commands in this directory with Node.js 24. The first
runs direct checks on the arithmetic, slot choices and witnesses.
The second recomputes the whole grid and compares the complete
[count table](counts.tsv) in memory.

```powershell
node --test rotations.test.mjs
node search.mjs --check
```

[The search](search.mjs) uses [inclusive float intervals](rotations.mjs).
The `first` column gives the first j or named control. The four
component columns describe its terminal rotation. A dash denotes
no solution. A separate implementation reproduced all 96 rows
including the first choices of A and B for the 24 nonempty rows.
The [T82 frame calculation](../T82/frame.mjs) independently checked
the witness directions for both objects and all repeated readings.
No installation or new control was needed.

The family constrains the axis, grid and normalization factor at
one placement. It leaves other choices open. An output at a single
heading cannot establish the next one. We made no change to the ship
and inferred no position, firing, ordered update or match result.
