# T119. Separate the late effects in Outer Beacon

The [short model substitutions](../T115/findings.md) predict the first
split at 21,518. A separate [replay intervention](../T110/method.md)
replaced only URS0201 in the newer build. It followed the older live
history through 31,631. Its first different state was at 31,632 and
first different computed check at 31,650. The recording reached EOF
without a winning result on this installation. This is an old
recording on a new provider. We need a fresh server to establish
where this version ends.

## Hypothesis before the remaining runs

Use the eight sealed [input choices](../T115/inputs.tsv). B is sim-33
with no model changes, T is sim-34 with all three changes. The letters
S, A and X mean the new URS0201, URA0104 and XEA0306 files respectively.
[T117](../T117/method.md) already covers B, T, S and AX. Retain those
attempts and every failed prediction. Both B and T have reproduced
their controls. This protocol precedes the four other full trials.

On the older ship background the first [previously observed](../T104/results.tsv)
remaining changed request in query order belongs to URA0104. Test
whether **A** explains the second split. Call order gives no beat.
On the newer ship background the previous replay intervention
followed the shorter game to its end. Test for any A or X effect
on this path too.

| Run | Prediction through 21,600 | Prediction for the later comparison |
| --- | --- | --- |
| A | B | Follows B through 31,631 then matches AX through 31,700 |
| X | B | Still matches B through 31,700 |
| SX | T | Matches T to its end |
| SA | T | Matches T to its end |

Use the [T117 full-trial rules](../T117/method.md) and the same
authenticated installations used for the short runs. Require an
exact prefix against each arm's own earlier trial. Before the four
new arms, require the B and T controls and comparison of the first
two full reversals to their own 21,600 prefixes. Require those
reversals to reproduce the 21,518 split in both directions.
A later difference in the controls is itself a result. Never replace
a changed terminal outcome with one from the original recording.
Use the same setup and 112,000-beat cap. Keep the unchanged ordinary
reader and execution limits. Run A and X first, then SX and SA.
Allow overlap within each pair. Use fresh, private paths.

## Tests

1. Check the 31,632 and 31,650 observations on the AX server
   against the independent old-recording intervention. Compare
   only its observed common interval. Check state at 31,631,
   checks at 31,600 and 31,650 and the next 50 states as a held
   test. Preserve all differences. If the predictions fail, keep
   the full design and report every affected comparison.
2. Compare every pair of full server histories through the last
   shared live beat. Report first, last, differing and unmatched
   states and checks, and any later return to equality.
   In particular compare the 12 single-model swaps, four
   backgrounds per file. Keep first differing time, equality
   through the earlier end, identical full histories and identical
   outcomes separate. Examine all four edges of each face before
   attributing an interaction.
3. Compare the setups, command streams, delivery positions,
   stored reports, AI outcomes, final build counts, event times
   and warnings. Check each game against its own unmodified
   recording and independently decoded results. Publish strict
   failures, incomplete trials and missing outcomes. Check all
   roles and intervals with an independent recount before
   interpreting the last split.
4. A result can identify a whole model's effect under a particular
   background. It cannot identify a single selector, assign a beat
   to an untimed query, recover a reference pose or validate a
   winner on the original game. These experimental installations
   remain private. No release choice follows automatically.
