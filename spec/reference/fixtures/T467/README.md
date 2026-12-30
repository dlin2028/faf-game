# T467 · S52 launch support

Use [the smaller control](../../../changes/2026-12-30-satellite-socket.md#smaller-control)
and the screened [input](../T462/target/305-inputs.tsv),
[bindings](../T462/target/305-bindings.tsv) and
[local values](../T462/target/305-values.tsv). Recompute the
generated clip and [its digest](intervention.tsv). Replace
binding 1, numeric slot 4, leaving the root and slot 5 as
installed on sim-102. Check the two positive reads in the
[ordinary replay](replay.tsv). No observer was injected.

The [interval comparison](intervals.tsv) recovers both states at
21,502–21,503 and both at 28,088–28,089. No previously matching
state or check changed. Both providers match all 690 checks and
eight timed results. With the single changed action all 34,460
live states match, as do both additional reader states. Sim-102
alone still has four unequal live states.

This test establishes sufficiency for this recording. It does
not establish that every phase of slot 5 agrees, or that a
second application of the correction is safe. Verify the next
installed edition on S50 and S52 as separate regressions.
