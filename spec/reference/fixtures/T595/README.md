# T595 · UAL0205 on sim-117

Use the installed reader and the [T593 recordings](../T593/README.md)
with [one model at a time](files.tsv), following the
[intervention specification](../../../changes/2026-12-31-hover-timer.md).
Before the pilot, the validator expected cargo fields on the ordinary
kill marker. The rejected attempt produced no comparison. The reader
now checks the cargo fields only in their applicable cases.

| Scout count | First affected script tick | Timer slots with a different position |
| ---: | ---: | --- |
| 0 | 29 | 15 |
| 1 | 19 | 7, then 15 at tick 38 |
| 2 | — | None |
| 3 | 42 | 12 |
| 4 | 11 | 15 |

The installed hierarchy placed all three children at the root.
Each [unequal read](points.tsv) also appears at the end of the
sampled parent chain. The [ten differences](differences.tsv)
include five reads and five point observations. Each first
unequal component is X. The row number here starts at zero.

For the pilot alone, the one profile puts 15 under 10. Both runs
then agree on every marker. The three profile also puts 7 under
2 and 12 under 9. All ten [comparisons](exercises.tsv) now agree
on all 302 markers. Neither ordinary nor observed behavior changes
on the live streams. Each full profile covers 5,010 states and
views, 110 checks, all 110 stored reports and 29,386 ordered
entries. After the limit both profiles have 68 unequal views and
136 unequal entries. No strict comparison passes.

The corrected positions never cross the surface on these inputs.
This establishes an event correction. No desync, missed lifetime
draw, selection of slots 4 or 6 or underwater branch was observed.
