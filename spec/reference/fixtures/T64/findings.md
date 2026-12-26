# Albatross Cut adjacency observations

All 23 `OnAdjacentTo` failures occurred in 17 one-tick intervals. In each interval exactly one observed structure finished construction. Its type matched the warning. The logs do not identify the other participant or the missing table key.

The public placement rule accepted at least one edge on the finishing structure in 10 intervals. **Seven intervals with 10 warnings had only partial edges.** No specific pair accounts for all the evidence. The measurements support isolated tests of a normal construction finish and of shifted placements.

## Candidates for a separate test

The [windows](windows.tsv) use consecutive observed ticks. The [offsets](contacts.tsv) give the partner center relative to the finishing structure, in world units. Each listed finisher belonged to army 1 on land. Each partner below was standing before and after the interval.

| Window | Ticks | Finisher | Partner | X, Z | What distinguishes this case |
| ---: | --- | --- | --- | --- | --- |
| 1 | 8513 to 8514 | UEB1106 | UEB1202 | −2, 0 | One target of that type and one contained edge. A second partial edge faced UEB4201 at −1, +2. |
| 2 | 8777 to 8778 | UEB0102 | UEB2104 | +2, +5 | One warning and one edge at completion. The gap was 0.5. Twelve registered structures shared the target type. |
| 4 | 10037 to 10038 | UEB4202 | UEB4202 | +6, 0 | One edge and two warnings. Either occupant fits the receiver type. |
| 5, 11 | 10359 to 10360 and 12924 to 12925 | UEB1201 | UEB4202 | +2, +6 and +2, −6 | Only a partial edge of length 4. The first interval had one warning and the second had two. |
| 14, 16 | 14721 to 14722 and 16685 to 16686 | UEB1301 | UEB0102 | +1, +8 | A partial edge of length 7 was the only facing edge both times. |

For a controlled reproduction, place the partner first. Complete the other unit through construction, then compare an aligned placement, the observed shift and a gap control. Compare against immediate creation separately. The engine calls the build completion handler before checking adjacency during ordinary construction. The order reverses for a unit created complete. See `UnitCollision.inl` and `UnitGuard.inl` under the public engine's `src/moho/unit/core`. The [T62 controls](../T62/pairs.md) exercise immediate creation on a different edition.

## What the reader reproduced

The [two readers](readers.tsv) used the original [T52 A11 recording](../T52/fresh.tsv), its matching sim-26 manifest and pinned headless runtime. Both used new private profiles, focus −1, the original trace and sync options, and a 7,200 second process limit. The plain run finished before the diagnostic run. Only the diagnostic profile mounted an instrumented copy of the project scenario script. Insert the [observer fragment](observer.lua) inside its empty `OnStart` function. Retain the original initialization and calls.

Both readers ended normally at beat 18,371 with no reported mismatches. [Stream comparisons](comparisons.tsv) found identical results against the original playback on all 18,374 state rows, 368 scheduled checks and 152 screened warning codes. Registry, lane and sync file digests also matched. The observer and plain reader agreed on all of these measures.

The original server wrote 18,372 matching states and the same 368 checks. Each reader added two shutdown states. The unsynchronized warning comparison differs at 65 positions starting at index zero. As in [T61](../T61/findings.md), each reader began with two settings warnings and the server ended with two additional `OnNotAdjacentTo` failures. The shared 150 codes matched in order. No reader observation dates those server-only failures.

## How to read the evidence

The observer queried each army's registered structures, including unfinished ones, and skipped dead or destroyed entries. It logged changes and marked the start and end of each sample. [Sampling](sampling.tsv) covered ticks 5 through 18,372 without a gap, missing method or duplicate handle. The warning order and the neighboring markers independently place each warning after one completed sample and before the next. No warning fell inside a sample. Counts of visible or skipped occupants accumulate across samples.

Each window lists one-based reader warning positions and the last measured construction fraction in parts per million. The next observation showed the finisher at full progress. `targets` counts nonmobile occupants of the reported type. `other_contacts` counts directed placements involving that type without a completion or other change. Two removals in window 6 and a new start in window 12 involved other armies. A separate unfinished UEB4202 already faced the finisher in window 12. Neither simultaneous changes nor repeat warnings establish a direction of delivery.

The [dimensions](shapes.tsv) apply on both axes. Each listed center lay on half-integer coordinates. Subtracting half the footprint gave an integer, so the native rounding step did not move that edge. Add the offset to obtain the lower edge and the skirt width for the upper edge. The test followed `RUnitBlueprint::GetSkirtRect`, `Unit::CollectAllOverlapping` and `Unit::OverlapsWith`. It selected living nonmobile structures of the same army and layer. Opposing edges must differ by less than one unit. One perpendicular span must contain the other. Corner-only meetings do not qualify.

The contacts table keeps positive facing spans, including shifts that fail containment. `type_fit` records which side matches the reported type. The possible receiver and partner counts refer only to contained edges involving the single completion. They describe candidates, even when both counts are one. The query cannot observe a unit that appears and disappears between samples, a native collision lookup or the actual arguments of the failing call. A partial edge alone does not prove a callback. These limits leave the discrepancy unresolved.

Run `node --test spec/reference/fixtures/T64/verify.test.mjs` from the project directory. The checks validate the screened reader evidence, intervals, dimensions, placement tests and multiplicities. The [evidence boundary](../../rights.md) excludes private handles, full occupancy and raw recordings.
