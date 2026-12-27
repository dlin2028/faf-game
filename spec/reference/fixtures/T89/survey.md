# T89 · All 54 map-only starts on sim-32

**All 108 scheduled checks agreed. Only 19 of 54 starts matched
every live state.** Across the 4,104 live comparisons there were
486 unequal states in the other 35 starts. These are original-map
controls at a fixed seed and focus. Both readers used the same
original map folder. The comparison does not test a replacement
map, the desktop or a natural result.

## One pair per field

The [five pilots](findings.md) and the [remaining pairs](pairs.tsv)
use distinct recordings in [T02 order](../T02/starts.tsv). Counts
exclude repeats and isolating substitutions. Each original-data R
reader reproduced all 76 T02 rows and the earlier private reader
state file, including its shutdown rows. Each sim-32 M reader reproduced
the corresponding [sim-28 file](../T25/sim-28.tsv). Both agreed with
the report sequence, source, placements and computed values for their
own recording. The ordered registry contained 5,334 identifiers.

| Selection | Starts | Live rows | Unequal live rows | Scheduled checks | Later rows | Unequal later rows |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| First in each class | 5 | 380 | 42 | 10 | 26 | 0 |
| Remaining starts | 49 | 3,724 | 444 | 98 | 272 | 33 |
| Total | 54 | 4,104 | 486 | 108 | 298 | 33 |

The [T29 prediction](transfer.md) held for the first unequal live
beat and number of differences on every field. Only the five pilots
had fresh GC and converse substitutions on this build. A match to
the earlier comparison is insufficient to attribute the remaining
49 fields to that mechanism. The [prop timing analysis](../T91/README.md)
gives a separate test involving damage timing on an authored field.

## What the audit caught

* The pilot assumption of one traceback per reader failed on
  SCMP_013, SCMP_018 and SCMP_036. Both readers on each field
  retained a session initialization fault and two further AI
  grid arithmetic faults. These occurred on the original server
  and the earlier candidate too. Requiring both additional faults
  on exactly those fields preserved every earlier exception.
* A rule requiring the same later rows in both readers failed.
  [Five repeated pairs](tails.md) reproduced the individual tails.
  Twelve rows per field differed on SCMP_016 and SCMP_018 and three
  each on SCMP_020, SCMP_029 and SCMP_035. All were after beat 75.
  There were no unmatched row positions. No server evidence exists
  for these 298 later samples.
* A path set cannot predict the number of reads. After removing
  the five reference-only mod descriptors, SCMP_038 had 56 positive
  data operations on R and 59 on M, using the same distinct paths.
  Seven palm models were read twice on R and ten on M. No other
  field had a different count for a shared provider data path.
  To reconstruct the operation list use the [T02 paths](../T02/access.tsv)
  and the extra default wreckage mapping in [the pilot rules](findings.md).
  On SCMP_038 add one more model read for `palm01_s3`,
  `palm01_s4` and `palm02_s1` through `palm02_s5` on both sides.
  Add the remaining three `palm01` reads on M only. Use
  `/env/tropical/props/trees/` and the suffix `_lod0.scm`.
* Four pairs differ by a mapping of one FAF script, identified in
  the [read test](reads.md). It was present only on M for X1MP_003,
  X1MP_005 and X1MP_017 and only on R for X1MP_012. Repeating all
  four pairs and SCMP_038 reproduced those findings. The initial
  historical path check recognized the later package root only.
  Correcting it to recognize the earlier FAF data root recovered
  the X1MP_012 R mapping. The earlier logs agree with the current
  ones on every field. All other positive FAF operations match as
  multisets within each pair. The operation order and timing remain
  separate questions.

These warnings, repeated operations and unequal tails prevent a
blanket claim of complete equivalence. State differences were
preserved even when short recordings or checks agreed. A field with
a matching prefix still needs a longer game and a separate roster.

## Recheck

Reapply [the reader procedure](README.md) and [the two-stage plan](transfer.md).
Use [pilot attempts](pilot.tsv) and [their sparse rows](changes.tsv)
for five fields. For the rest, [pairs.tsv](pairs.tsv) preserves 98
first attempts and 20 repeats on the two disjoint five-field sets.
[reserve.tsv](reserve.tsv) lists both values at every unequal live
position and every later position. Fill omitted live positions from
[T02](../T02/states.tsv). Reconstruct each native file in increasing
beat order with one space between beat and digest, CRLF and final CRLF.

Use [the pilot column definitions](findings.md). The additional
`threat` and `old_threat` columns count that one mapping.
`faf_without_threat` and `old_faf_without_threat` cover the
remaining positive operations including repetitions. Compare
`unique_operations` on the same normalized provider subset as
`residual_sha256`, retaining each distinct operation once. The full
trace hashes identify the private observations, including metadata,
directory enumeration and local profile accesses. They cannot be
reconstructed from the screened columns.

Each recording and all four map files were checked around the native
reads. Both setups retained their pinned package identities. Original
game data, raw trace rows and recordings remain outside the project.
