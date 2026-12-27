# Independent T71 and T73 recording check

Scope this check to the 54 local Atlas pairs on sim-30. T71 reports
eight missing checks and two extra. The T73 comparison reports that
every candidate matched. The prior comparison found 41 pairs with
unequal reader access totals.

## Freeze before examining the pairs

1. Use the eight T52 batch allocations in order. Reopen each untouched
   recording and server result. Parse the local source, unit advances
   and report commands to EOF without invoking either existing scanner.
   Derive the schedule from the server's last live beat E, including 0
   and each multiple of 50 through E. Match the recorded beat and payload
   to the server and reader. Count advances before each command. Reject
   a different source, a displaced, missing, extra or duplicate report,
   a payload mismatch or any trailing data for the T73 claim. Check
   E + 1 through 50 floor(E / 50) + 50 inclusive for the total advances
   and require a final advance. For T71 preserve displacement as an
   observation separate from ordinary strict status.
2. Recheck each army's last live outcome and update beat against the
   server result and the saved T51 observation. Compare the first live
   end and all results between arms. Reject a missing value or a
   disagreement. A post-end result cannot fill a gap. Compare the
   ordered update history too if the capture permits.
3. Read each access log in original order. Use the complete logged
   operation and operand as a key. Compare lengths, sequences,
   multiplicities, and distinct keys, first on the full trace and then
   with stat calls excluded. Separately retain only the first stat of
   each exact kind and operand. Do the same for path alone to detect
   operation substitutions hidden by a path comparison. Record first
   differences by ordinal and operation, without private paths.

The simplest explanation predicts that only repetitions of already
observed stat keys vary. Under that explanation all non-stat sequences
and stat key sets agree. The first-occurrence projection distinguishes
a pure repetition change from a reordering of first observations.
Another possibility is that non-stat commands change in order, count
or membership. Any such case rejects the corresponding equality even
if totals match. The log alone cannot prove an operation was inert or
identify the scheduling cause.

Stop after every pair or at the first invalid or unrecognized input.
Preserve the first mismatch. Before trusting the scanner, challenge it
on synthetic altered positions, payloads, outcomes, truncations, and
equal-sized access logs with changed operations. Check the resulting
counts against independent receipts. This work does not replace the
ordinary verifier, assess timing performance, or establish peer play.

## Extension after the first field

A29 has five additional reads of one model path and one additional
stat of a blueprint. Both paths occur in both arms. Freeze this
stronger test before the other 53 fields. Predict identical distinct
operands per operation, with changed counts confined to repeated
model reads and blueprint stats. Reject on the first new type of
difference and still enumerate the rest. Test whether order remains
different after keeping the first occurrence of each key. Report
losses and additions by exact key even when totals agree.

For comparison replace only the current run's exact logged batch
directory prefix with a shared token for tools, recording and reader
profile. Preserve every suffix, including the profile generation,
and every other byte of each operand. Record how many substitutions
occur. The operation key includes search arguments on list calls.
The operand projection strips just the operation. No path is opened
from a log. These observations describe requests only.
