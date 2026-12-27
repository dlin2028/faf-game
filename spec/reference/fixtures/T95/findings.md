# T95 · Rounding along an independent chain

The [three frozen predictions](predictions.tsv) matched the scfa-re
server and its reader. **Moving an offset to the parent can change the
result by one binary32 step even with identity rotations.** A zero
offset between the same two links had no effect. This conclusion is
about the [authored fixture](METHOD.md) in a fixed pose and at unit scale.

| Heading | Direct minus split in adjacent binary32 steps, X Y Z | Tip Y |
| --- | --- | ---: |
| Level | 1 1 1 | 1.1250009536743164 |
| Oblique | 0 1 1 | 1.125 |
| Reserved negative yaw | 0 1 0 | 1.125 |

The direct and padded readings agreed at all headings. At level, a
single world addition predicts the direct values on the split path.
That prediction failed on all three axes. At the quarter-turn tip,
normalizing at the pivot would put Y sixteen representable steps lower
at level. The observed value agrees with the prediction that keeps
the intermediate rotation. The oblique trial cannot distinguish those
two rotation rules. The reserve was opened after both earlier trials
passed. It rejected pivot normalization independently.

## Scope of observation

[The point rows](events.tsv) contain the two independent API readings
for each of nine slots at ticks 8 through 12. Convert the nine-digit
decimals to nearest binary32 and compare exact bit patterns. The names
are local to the test object. Each of 270 rows represents a named XYZ
and an indexed vector. The private verifier also checked the precision
sentinel, origin, orientation, owner identity, event order and end
marker in each 55-row log.

Each [recording](runs.tsv) reproduced the 33 live state rows and
the scheduled check at 0. The state signatures differ across headings
and the check values agree. The table gives the receipt, recording,
advance count and SHA-256 of live state lines with LF and final LF.
Then come live packet and entry counts, three shutdown counts, the
check, warnings per role and the signature of the allowed startup
exception. All six processes had the same pre-start preference fault,
qualified against the [clock control](../T90/review.md). Each reader
registered 5,344 IDs and used the experimental mesh. The server
recorded its launch and measurements without a disk access trace.
Preserve the extra shutdown records separately.

[Repeat the procedure](RUN.md) on new directories. Use
`node --test findings.test.mjs` here for the screened comparisons.
The table establishes functional readings on an original object.
It leaves active control, motion, other scales, production actors
and complete match outcomes open. Require a different actor and
a moving consumer before proposing a change.
