# T710 · Native reports for the remaining partial recordings

Start with the 13 incomplete recordings in [T684](../reference/fixtures/T684/recordings.tsv).
Retain each original byte stream, missing beat, script commitment and
strict result. Both readers already agree on computed checks. Measure
whether the same scenario can be recorded with every scheduled report.

## Selection and trials

Pair each missing job with its ordinary or observed counterpart, with
the same cap, commands, map, positions, settings and seeds. Require the
original script digest for each arm. Reuse the complete native repeats
from [T410](../reference/fixtures/T410/repeat-native.tsv),
[T443](../reference/fixtures/T443/README.md),
[T656](../reference/fixtures/T656/README.md),
[T665](../reference/fixtures/T665/README.md) and
[T670](../reference/fixtures/T670/README.md) where available.

For the other pairs generate the original pinned jobs unchanged.
Try UAB2109 east first. Then take URL0303 variants 0 and 3, URS0201
variant 7 and UAL0111 variant 4. Use the existing paired writer and
reference reader, synchronous event logging and an unused private
directory. End the session normally. If a report is again absent,
retain that trial and allow one independent repeat of that pair.
Never insert a report or modify the ending.

## Comparison

Verify each repeat against its own native recording, on the ordinary
installed sim-131 reader with no overlay. Require both arms, an equal
command recipe, a matching simulation input digest and a neutral
observer for paired credit. Compare the two readers and compare
against the prior run through the declared cap. Check every state,
view, ordered entry, event, timed result and computed check. Keep
event equality per arm distinct from common behavior across arms.
Retain the actor, stage and field of the earliest difference when
available. Record the exact native identity and the number of
advances before each newly observed report.

A complete writer supplies beat zero and each multiple of 50 through
the cap exactly once, in order, with the computed digest. Reject a
wrong beat, changed value, missing arm, reordered or repeated report,
conflicting live row or changed script. Test these errors. Keep later
output and unresolved results separate. These short trials establish
report coverage for the cases exercised. They cannot repair a missing
observation in an earlier recording or demonstrate service parity.
