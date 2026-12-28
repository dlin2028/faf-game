# Moving attachment paths

Apply the [V2 contract](../v2/README.md) to the [four simulation points](../v2/data/test-points.tsv).
Keep the sim-71 models. The review matched all 91 components
of the 13 local rest frames. Change only the four loaded walks.

| Unit | Controls from the root | Consumer | Frames | Seconds |
| --- | --- | --- | ---: | ---: |
| [UEL0301](../v2/actions/uel0301.json) | 0, 3, 19 | Engineer pod | 31 | 3 |
| [UAL0401](../v2/actions/ual0401.json) | 0, 2, 5 | Head beam | 101 | 100/30 |
| [URL0001](../v2/actions/url0001.json) | 0, 2, 7 | Turret beam | 21 | 2 |
| [URL0402](../v2/actions/url0402.json) | 0, 1, 10, 35 | Center beam | 135 | 134/30 |

The specification review of 28 December 2026 identified these
consumer paths in the [T06 reads](../reference/fixtures/T06/access.tsv)
using the T01 mounted unit models and actions from units.scd, with
FAF 3840 definitions and no overriding unit action. The records
contain only the contributions of the simulation controls above.
Keep the independent models, leg solvers and other visual actions.
Keep all source files and unscreened captures outside the handoff.

## Input records

Check case, slot, immediate parent, scale, clip path, frame count
and binary32 duration. Each `rest` vector contains unscaled local
XYZ and WXYZ in Y-up, Z-forward model axes. Each `channels` field
is null for no contribution or has the same component order. Each
member is a held scalar or the values of a varying component across
the entire motion. The first and last index describe the two ends
of the duration. Decode components to binary32 without changing
their signs. Require finite values, valid rotations and matching
bind frames. Reject missing, duplicate or extra controls on the
measured path. An inactive socket may inherit motion through its
parent. Do not generate a local track for such a socket.

Drive the independent support solvers from the moving body frame.
Sample each component at its native integral phases for the writer.
Keep all four endpoints distinct from their starts on URL0402.
The other three paths close exactly. At UAL0401 retain the original
torso origin, the active constant root Z and the two non-bind head
rotation components. Preserve the separate aim child at 18. At
URL0001 translate slot 7 relative to 2, even though the slot's
rotation remains fixed. At UEL0301 keep 19 attached to 3. At
URL0402 keep the four constant rotational corrections on 1.

## Native playback

Use the existing looping walk with full masks and precedence zero.
Leaving Stopped starts or reuses the animator. On a fresh start
begin at phase zero. Entering Stopped removes the walk. The
ordinary aim controller follows at precedence ten. Preserve later
aim, IK, recoil and effect operations. Use the actual signed
travel. In particular the first two active URL0402 clocks decrease
despite the positive displayed rate.

For each [observation](../v2/data/observations.tsv) read the
time at the script stage before motion with no extra advance.
A dash denotes an absent walk. Zero is active. Round the number
of intervals divided by the duration to binary32, multiply by the
recorded seconds and round again. Interpolate between neighboring
phases using the native engine. Keep endpoints when less than .001
from them. Interpolate translation by adding the weighted delta.
If all four rotation differences are at most .000001 use the
earlier rotation. Otherwise align quaternion hemispheres by dot
product, blend linearly and normalize. Round intermediate operations
to binary32.

Compose the contribution with the inverse unscaled bind, multiply
only its resulting translation by the display scale and apply it
to the current parent-local transform. Start at the scaled rest
frame when no preceding controller wrote the slot. Preserve the
engine order of operations and roundings, including quaternion
multiplication and rotation. Accumulate down the hierarchy from
the owner. Do not cancel the inverse bind or substitute replay
coordinates. Leave the simulation clock to the engine.

The offline comparison omits aim. It must reproduce all 126
moving and 30 inactive positions of the first three points. For
URL0402 first reproduce the same pre-aim predictions for all
52 readings. Its first Y discrepancy occurs at script tick 9
before walking starts. All six foot contacts sit just below
the same flat surface. The discrepancy first appears at slot 10.
An enabled weapon can write aim without a target. In the recorded
setup, MainGun on URL0402 writes heading zero and pitch
+0.000027835369110107422 radians at slot 10. This changes the
position of 35. EyeWeapon on UAL0401 writes heading zero and
pitch +0.000027805566787719727 radians at 5. This changes
direction there without moving its origin. Leave both to the
engine. Do not add either offset to the measured walk.
On these two shared controls right-multiply the incoming local
rotation by heading about Y and then negative pitch about X.
Preserve translation. At tick 9 the rotation on 10 raises 35 by
58 steps in binary32 Y and lowers Z by three steps.
No aim correction occurs along the two other paths in this test.

Compare world XYZ and forward at every point of the four chains.
The reference observation covers 676 points across script ticks
9 through 60. It directly measures position and forward. The
remaining rotation and intermediate local frames are predictions
from the controller sequence. Do not report them as live reads.
Compare the full live observations and the ordinary recordings
without observers. Reject a lost match or a missing sample.
Test both writers, the inactive socket, fractional travel and
the unequal endpoints. Keep earlier releases reproducible.
