# T134. The three mesh edits left every child update and check unchanged

All three treatments matched the baseline on the 14 child updates
at beat 113, state 113 and zero-based field 9 of army 0’s view.
All 24 [blind forecasts](checks.tsv) predicted equal checks and
all 24 checks were equal. **There were no positive predictions.**
This trial leaves open whether a changed update predicts a later
change in the check.

## The split at beat 113

The [method](method.md) fixed the site and changed all three child
models together. E used an empty extra mount and read the installed
files. B put byte-identical copies on that mount. The
[generator](family.mjs) built each treatment from the same three
sim-32 meshes. Each had 12,596 bytes, 174 vertices, unit scale and
one identity root.

| Arm | Edit to each file | Changed bytes per file | Changed updates S1, S2, S3 |
| --- | --- | ---: | --- |
| M | Cycle the root digit 1 → 2 → 3 → 1 at byte 77 | 1 | 0 of 4, 0 of 4, 0 of 6 |
| H | Raise vertices 138–173 by 0.125 along Y | 36 | 0 of 4, 0 of 4, 0 of 6 |
| I, held | Raise vertices 102–137 by 0.125 along Y | 36 | 0 of 4, 0 of 4, 0 of 6 |

The [bounds and hashes](files.tsv) show that H raised maximum Y by
0.125 on all three files and increased each derived size. The other
five faces stayed fixed. M and I preserved all six faces and size.
The vertex indices are zero-based. Every byte outside the specified
edits matched B.

A positive split prediction required changes to all 14 updates, the
state and the specified view field. There was no partial response
or disagreement among these measures. Only the primary prediction
of no response survived. The independent review through H retained **all five**
predictions for I, including the four already contradicted.

| Split rule | Predicts a response on | Contradicted on |
| --- | --- | --- |
| No response | None | None |
| Every edit | M, H, I | M, H, I |
| Root label only | M | M |
| Both position edits | H, I | H, I |
| Extent only | H | H |

## The seventh erasure coincided with a check

The [script](../T108/queue.lua) completed the warp at tick 10, group
creation at 92, damage at 113 and 14 reclaim requests at 133.
Each reader recorded the parent creation and update at 92, deletion
at 113 and 14 distinct creations and updates at 113. The five
observers gave identical samples at every tick from 10 through 360.
The parent was present at 92–112. All four S1, four S2 and six S3
children were present from 113 through 133.

Each [queue row](queue.tsv) links an erasure to a creation and update
by private packet key. Recomputing 64-bit FNV-1a for each key, candidate
registered type and creation beat identified exactly one type per
parent or child. Each child type agreed with the single inventory
loss at its erasure. Q01–Q14 label the rows locally in measured
erasure order. M, H and I flag changed updates at 113 against B.

* Movement ran from 134 through 229 and reclaiming from 230 through
  271. Both onset predictions held. The predicted final stores of
  650 mass and 4,000 energy also held.
* Both offers fell at each of the 14 erasures, every third tick
  from 232 through 271. The remaining counts and offers in the
  table are those at erasure. No other counts or offers changed
  after the split.
* Both cumulative credits started at zero and rose one tick after
  each erasure, every third tick from 233 through 272. They reached
  20.0000019 mass and 160.000015 energy. No child remained.

Only Q07, an S2, disappeared at a scheduled check. Its erasure came
at 250 and its credits at 251. The ninth erasure came at 256 as in
[T108](../T108/findings.md). That earlier study stopped before an
observer could identify the types. Its two attempts stayed closed.

## What the forecasts tested

The [stage receipts](stages.tsv) record independent reviews of all
six pairs through B, 28 through H and 45 through I. The first review
confirmed all 14 joins before M. Each treatment ran clean first.
An independent checker received only the 33 entry lines at beat 113
from that reading and compared every ordered key and update with B.
Each forecast fixed all eight beats before opening the clean result
and running the observer. All three sets of entries had the same hash.
Each forecast had a distinct receipt tied to its arm, the clean
entries and the B stage receipt. The observers repeated the clean
outcomes. During a blind stage, the clean reading was complete and
withheld. The table excludes it from both admitted and unopened reads.

The primary check rule predicted inequality exactly when a child
with a changed update disappeared at that beat. The alternative
required an erasure at that beat and at least one changed child
update anywhere in the set. With empty sets both rules gave the same
answers as always predicting equality. There were zero mistakes and
zero distinguishing forecasts. A changed set containing Q07 would
also leave the two erasure rules tied here.

## Stored reports and native evidence

One fresh server used the [T108 inputs](../T108/inputs.md), seed 4165,
two idle human seats, the usual hooks and nine FAF 3840 packages.
The installation check covered all 6,481 manifest entries. The server
stopped by request at 360. All 361 states and eight checks matched
the [second T108 server](../T108/evidence.json) by file hash.
The new recording differed. Six of the eight report positions changed.

The 9,290-byte recording had a 2,057-byte header and 371 unit advances.
Each cycle selected sources 0, 1 and 2 in order. Only source 2 advanced
or reported. There were no player orders. The recording ended on
an advance with no natural game end. All eight stored payloads
matched the live checks by referenced beat.

In [checks.tsv](checks.tsv) the prediction and outcome columns use
1 for inequality against B. Index and byte offset start at zero.
Distance equals prior advances minus the referenced beat. Five distances
fell within 1–128. Beats 0, 100 and 150 had distance zero. Report 250
followed 252 advances. Each reader’s eight computed checks matched
the stored values. There were no ignored notices, mismatch warnings
or unreported differences. **Native delivery remains unconfirmed
for all 80 reader reports.** The engine uses its current simulation
beat. Neither the recording position nor an exit of zero proves a
native comparison.

## Coverage and tails

All [ten readers](readers.tsv) ran serially with fresh profiles,
tools and caches. Each registered all 5,334 entries in order and
read the installed group and each child model once. The absolute
child paths confirmed the installed files on E and the extra mount
on B, M, H and I. All eleven processes exited zero with the same
seven ordinary warnings, including the preferences fault. There
was no new lookup warning.

After checking the providers, all readers agreed on the 9,470 data
operations including 4,578 repeats. The three script operations, six
reader-local operations and 4,756 listing rows also matched by count
and multiplicity. Each reader made 9,113–9,115 metadata lookups on
9,105 distinct keys. In each of the 16 comparisons between E and
another arm, moving the three child lookups between providers
changed six metadata keys. Twelve of those pairs also differed
on a seventh key. Two lookups in the reader table, `stat_A` and
`stat_B`, account for all variation in repeats. Metadata differed
in 33 pairs.

Each reader reproduced the live interval and agreed on 13 more
states through beat 373. There were no extra checks. Through that
last state each wrote 374 packets and 1,483 entries. Another one
to nine packets followed, with two entries each.

Across [all 45 pairs](pairs.tsv), every shared state, check, packet
and entry matched. This covers 16,935 packet and 66,945 entry
comparisons including 105 shared packets beyond the state histories.
Eleven pairs had equal lengths. The other 34 left **105 one-sided
packets and 210 entries** outside the comparison. The table gives
the first unpaired beat and counts by side. A dash means absent.

These measurements cover one forced sequence on this site. They
cannot identify the active split routine, rule out silent lookup
effects or establish a reference layout, a compatible replacement
or a complete replay.

## Recheck the evidence

The [receipt](evidence.json) gives counts for 119 raw file signatures,
82 runner controls and 101 independent negative controls in sets
of 57 and 44. Run the [family](family.test.mjs) and
[evidence](evidence.test.mjs) tests with Node 24’s test runner.
They check the meshes, review sequence, report positions, predictions,
operation counts and pairs. They reconstruct the three forecast
receipts from the printed plan hash, arm, entries, baseline,
reviewer label, empty change set and eight decisions. Swapping
even two otherwise identical forecasts fails the hash comparison.
Verifying the order in which evidence was opened still requires
the private records.

One synthetic case shows how an equal check would refute a positive
forecast. Repeated binary32 addition of one fourteenth of 20 mass
or 160 energy reproduces the measured totals to nine significant
digits. This arithmetic check cannot identify the engine’s calculation.

The combined SHA-256 covers the five result tables and evidence.json
in filename order with LF endings. Native file and prefix hashes
retain original bytes. Sample and blind entry hashes use one LF per
line. Operation hashes use sorted normalized rows with repeats and
one LF per row. Verifying the raw measurements
requires the private evidence.
