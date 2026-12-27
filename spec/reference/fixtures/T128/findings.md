# T128. Swapping starts changed the fault count on Ferryman Steps

Moving the fifth mass marker across the proposed 30-cell boundary
never changed the build warnings or faults through beat 233. Swapping
the starts of seats 2 and 6 did. The result held on both the server
and the reader under the [planned conditions](method.md).

## A start position predicts the spatial result

Each row kept the same factions, teams, seed and six occupied positions.
EE02 requests `adaptivecheat` in seat 2. R exchanges that personality
with `easy` in seat 6. S exchanges the two start coordinates.
Each cell reports the number of target faults on **each** role.

| Starts | EE02 | R |
| --- | ---: | ---: |
| 00 | 1 | 0 |
| S | 0 | 1 |

The two positive cases placed the adaptive request at (413, 322).
Each had two build warnings. The two cases at (131, 331) had none.
The seat-only rule got two of these four cases right. The spatial
rule got all four. The logs do not identify the army that faulted.

Changing only the starts changed all 234 live state digests.
Exchanging the personalities changed the selected archetypes in
seats 2 and 6 and the 233 state digests at beats 1 through 233.
Each of these four comparisons changed checks 50, 100, 150 and 200.
Check zero stayed the same.

## Moving the markers failed to change the diagnostic

Both 16-case grids gave two target faults and four build warnings
per role in every cell. Even on 33, both fifth centers lie outside
the circle and the square. On 22 their squared distances are 900.5
and 926.5. Both exceed 900 while each horizontal offset stays below
30 cells in absolute value.

The held single-personality changes EE02 and EE16 each gave one
fault and two build warnings on 33, as on 00. All six seats requested
`adaptivecheat` in U. All five U variants gave two faults and four
build warnings. This includes I1 and I6, which each brought a different
fifth center inside the circle, and I16, which brought both inside.

All 55 [marker comparisons](comparisons.tsv) changed just the state
digest at beat zero. These comparisons cover 48 grid edges, two held
singles, U on 00 versus 33, and four U edges with the inward moves.
The other 233 state digests, all five checks and the six selected
archetypes matched on each edge. The table gives right minus left
deltas for both roles. A dash marks the absence of a difference.

| Prediction | Correct presence | Correct fault count | Correct build warning count |
| --- | ---: | ---: | ---: |
| Circle | 34 | 16 | 16 |
| Square | 39 | 24 | 24 |
| Keep the 00 prediction on marker moves | 45 | 45 | 45 |

Each column scores 45 cases on one role. The other role gave the
same scores. The fixed rule retains the assignment of starts on S.
The square also counts home positions 3 and 6 on 00 when a request
includes them. The sealed plan carried a seat-only value of 1 for
EE02-33. Only the four planned spatial cases enter that comparison.

The [runs](runs.tsv) list the three predicted fault counts and the
observed diagnostics separately. The AI column lists the selected
archetypes in army order. The [variant table](variants.tsv) gives
the save digest and two six-seat lists for each fifth mass center.
The lists give squared horizontal distance and the larger absolute
coordinate offset. The minimum Chebyshev separation of starts and
resource centers was eight cells. Each resource had a level footprint
at height 22.5. The test reused the original visual marks.

## Live history and playback

| New pairs | Cases | Live states matched | Reports matched | Extra reader states | Faults per role |
| --- | ---: | ---: | ---: | ---: | ---: |
| Controls | 5 | 1,170 | 25 | 63 | 6 |
| Additional spatial cases | 3 | 702 | 15 | 36 | 1 |
| Additional EE18 cells | 15 | 3,510 | 75 | 187 | 30 |
| Additional DD63 cells | 15 | 3,510 | 75 | 194 | 30 |
| Held cases | 7 | 1,638 | 35 | 88 | 12 |
| Total | 45 | 10,530 | 225 | 568 | 79 |

All five [controls](controls.tsv) matched the corresponding [T127
trials](../T127/method.md) on the live histories, checks, selected
archetypes and diagnostic counts. All five recordings differed from
their predecessors. Report delivery also differed, so the new map
prefix alone cannot account for the byte differences.

All 90 [processes](processes.tsv) exited zero. Each server stopped
at 233 with no outcome. No reader reported a crash, desync or
mismatch. On each role 42 cases had a target fault. Each role logged
158 build warnings and 79 faults in `GetBuildLocation`. Each process
also logged the known `GetPreference` fault and six routine warnings.
The review checked the target traceback through the platoon caller
at line 4878. It found no other fault or unclassified warning.

The [histories](histories.tsv) share nine sequences of states 1
through 233 and checks at 0, 50, 100, 150 and 200. Use each run's
own state zero. The [reader tails](tails.tsv) start at 234.
They add 11 to 16 states per reader and no checks. The process
digests cover decimal beat, one space, the hexadecimal digest and
CRLF for each line of the complete stream.

The [recordings](reports.tsv) contained one selection of source 0
each, 10,963 unit advances in total and five reports per case.
The prior and offset lists give earlier advances and zero-based byte
positions in scheduled order. All 45 startup reports came before
any advance. Of 180 later reports, 15 arrived at the referenced
beat and the rest one to 14 advances later. Every payload matched
the computed check.

**Two sets of different saves produced identical recording bytes.**
One set contained EE18 variants 01, 13, 20, 21 and 32. The other
contained EE18 variants 03, 23 and 30. Direct byte comparison
confirmed both sets. Within each set the state at beat zero differed
for every member. These 45 trials produced 39 distinct recordings.
The virtual map ID and recording digest alone cannot select the
correct save. Keep the variant digest with the recording.

Each [reader trace](access.tsv) showed the selected terrain, save,
script, recording and four assigned commander models. Readers
reported 1,082,088 trace rows in total. Each matched all 5,334
ordered [registrations](../T02/registry.tsv). Both roles logged the
expected 12 mounts. Only readers provided disk and registry traces.

## Independent check

A separate reviewer rebuilt the four files for each variant with
the [published writers](../../../atlas/reproduction/README.md)
before opening the trial results. All 80 digests matched. The
reviewer checked the plan against the 45 requested matches and
reopened the five old controls and all 45 closed trial pairs.
Two complete offline reviews produced identical observations.
The private checker rejected 40 altered inputs or records, including
a displaced marker, wrong mount, changed source, crossed warning,
missing outcome and partial report. No native process ran during
the independent review.

Run `node --test evidence.test.mjs` from this directory with Node 24.
The [offline test](evidence.test.mjs) rebuilds the variants and
checks the screened tables, forecasts, command digests and
comparisons. It does not reopen private logs or authenticate the
installation. This study tests declared marker positions. It leaves
live deposit availability, the internal AI decision, later construction
and the final match outcome open.
