# T89 · Check five unequal shutdown tails

The initial [paired test](README.md) stops its live comparison at
beat 75. A second reviewer checked the matching later rows on all
five pilots. Applying the same expectation to the other 49 stops
on SCMP_016 at 76. An offline census flags all 33 later rows on
SCMP_016, SCMP_018, SCMP_020, SCMP_029 and SCMP_035. There are no
missing rows. Across the full sample each original-data R file is
byte-identical to its earlier private T02 reader output. The T02
server has no counterpart for any of these later samples.

## Competing explanations

If the late effect follows data selection, repeating each pair with
the fixed recording should reproduce both different tails, including
their first inequalities. An unstable stop, unintended inputs or
scheduling effects could instead cause a different tail on one side.
A first difference at 76 does not identify a new gameplay cause
when the same pair still differs at 75.

## Repeat without changing the cap

Use fresh R and M profiles on each flagged recording in T02 order.
Keep all mounts, seed, options, version, focus and tools as in the
first pair. Recheck every input, live state, check, registration,
warning, first unequal beat and shutdown sample. The requalified R
must reproduce its own earlier stream. Require M to reproduce its own
stream and the [retained comparison](../T25/continuation.md).
Independently check the two AI grid faults on each of SCMP_013,
SCMP_018 and SCMP_036 against both the original server and the earlier
candidate. These are additional to the session initialization fault.
Treat a different class, position, count, missing observation or
new input as a failed comparison. Retain every attempt.

A stable late difference remains a difference. Never advance the
live endpoint, remove a failed comparison or claim that the model
substitution explains the later rows without a separate experiment.
A new longer recording would supply live observations at these beats.
Keep that test separate from the repeated reads of the original files.
