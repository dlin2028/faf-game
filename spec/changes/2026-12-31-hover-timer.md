# T595 · UAL0205 water timer controls

Use the [T593 recordings](2026-12-31-hover-loss.md) on installed
sim-117. First pin each generated script and native recording.
The first pilot reached Water with an ordinate of 12 on spawn
and 12.25 when killed. The unmodified probe observed selection
15 at script tick 29. Sim-117 first differs there on X. Preserve
this run as the baseline. The earlier validator incorrectly expected
three cargo fields on the kill event. It emitted no verdict. Keep
that rejected attempt separate.

## Select the change

Read actual timer selections and their ancestors in order. Compare
the read result to the point under the same serial, separately from
any adjacent non-timer reads. Only accept rows with a valid random
draw, actual slot, complete path and offset in the same invocation.
On the reference and installed sides retain XYZ and forward, body
XYZ and WXYZ, timer draws and branch results. Compare the surface
height of 12 to the observed Y, and confirm any difference in the
following random calls directly.

Use the [V2 model and scale](../v2/attachments/roster.tsv) with
[local transforms](../v2/attachments/controls.tsv). These are signed
binary32 values. The five candidate joints on the 17-point model
are as follows.

| Numeric slot | Parent | Existing generated selector |
| ---: | ---: | --- |
| 4 | 1 | Lug4 |
| 6 | 2 | Lug6 |
| 7 | 2 | Lug7 |
| 12 | 9 | Lug12 |
| 15 | 10 | Lug15 |

Use only candidates which differ at a measured T593 timer read.
For the first intervention change 15 alone. For a second, if
necessary, add the remaining observed differing slots together
in ascending numeric order. Check the prior generated label
and root parent. Preserve labels, order and every other joint.
Rebuild the selected rest and inverse binds by composing the
unscaled measured XYZ and WXYZ with the generated parent. Retain
the parent and its aim controller, current geometry and materials.
Scale the local translation once by the binary32 word 3e000000
at evaluation. Slots 12 and 15 follow controlled parents.
Do not substitute the rest of a moving barrel for its live pose.

## Tests

Reject the wrong layout, scale, unit or profile. Require equal
lengths and identical bytes outside selected records. Verify both
arms of both sets on the final profile. Verify the first pair
on the isolated slot 15 profile separately. Require the same
script, native replay, command order, timer serials and parent
paths between comparisons. Include every live state, view, check,
stored report, ordered entry, marker, observed outcome and end.
Compare shutdown separately. Differentiate a changed position
from a changed offset, a changed effect lifetime or a change to
a random draw. Do not infer any of these from structural membership.
Keep unused candidates and prop-only reads out of the installation.
