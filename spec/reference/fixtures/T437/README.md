# T437 · Conditional water timers

Follow the [test design](../../../changes/2026-12-29-conditional-impact.md)
and the [paired runner](../../../../tools/differential/README.md).
Set the generation seed through each named family. The runtime
match seed is 9821. For each row, use a new private reference
workspace with the pinned FAF 3840 runtime. Generate both jobs
per prelude. Keep the original recording and compare candidates
on the same jobs. Score through the specified tick inclusive.

| Plan family | Earlier losses | Field | Through | Folder |
| --- | --- | --- | --- | --- |
| `foldPilot` | 0–1 | flat | 500 | [fold](fold/paired.tsv) |
| `foldTimers` | 2–16 | flat | 500 | [legs](legs/paired.tsv) |
| `trailPilot` | 0–1 | beach | 450 | [trail](trail/paired.tsv) |
| `trailTimers` | 2–16 | beach | 450 | [exhaust](exhaust/paired.tsv) |

[Reference observations](observations/README.md) describe the
[23 selected slots](observations/coverage.tsv) and the unresolved
pitch fit. The [windows](observations/windows.tsv) pin each plan
and receipt list. Published tables retain the timer reads,
ordered draws, seat path and intermediate poses at the consumers.
Four large cargo diagnostics remain private under their recorded
hashes in each receipt list. These are `body-time`, `clocks`,
`stages` and `transitions`. Both group 86 tables are at the root.
The summary README's receipt includes the final CRLF, normalized
to LF here. Paired summaries exclude the terminal sample.
Use `through-cap.tsv` for inclusive totals.

## Differential result

[Trials](trials.tsv) join the script, observation manifest,
native recording, installed kit and optional [candidate layer](layers.tsv)
by SHA-256. To reconstruct a layer, serialize its rows in order
as compact JSON arrays of path, integer length and digest in an
outer array with a final LF. All four layers use sim-97 with
independently generated provider files.

| Candidate | Runs | Live matches | Ordered matches | Both |
| --- | ---: | ---: | ---: | ---: |
| sim-97 | 68 | 34 | 21 | 17 |
| f | 4 | 4 | 2 | 2 |
| g | 38 | 18 | 18 | 17 |
| h | 4 | 4 | 4 | 4 |
| k | 68 | 68 | 68 | 68 |

The first aircraft probe reads slot 2 at tick 11. State 19 and
check 50 differ on sim-97. Including slot 4 alone still fails.
Layer h includes 1 and 2 as well and passes both pilot pairs.
The cargo pilots match live with layer f but still differ in
observed controls. Layer g covers the continuing fold and group
87. The extended cargo cases also select group 86. Layer k
includes both death actions and all four aircraft children.

Across the same 68 recordings k resolves 7,662 state rows, 160
checks and 14,444 ordered entries. All 32,368 states, 714 checks,
32,368 views and 315,836 entries agree through the cutoff.
Post-cutoff rows still differ. No trial establishes complete
playback agreement. No timer selected a point deeper than one
unit below the surface.
