# T84 · UAL0401 and its two aim inputs

Use the [two qualified fields](settled-findings.md) only. The
independent model on final2 has a distinct design constraint. The
publicly selected Head slot is weighted. Two children have their
own consumers. Keep their neutral locations and orientations even
when testing a different head design. Never sample the animation
or the motion of a gameplay object.

## Separate two effects

Apply the [L01 comparison limits](location.md) to UAL0401 rather
than URL0402. Use the qualified R and 01B pairs on final2. As well
as the signed difference in owner-frame displacement, the assessor
may report a single signed **angle difference** for the independent
mechanism's pitch axis. For each public direction undo the normalized
owner rotation on the left. For unit-length results R and B use the
rotation R times inverse B. Keep the shortest representation by
choosing a nonnegative scalar component. For the project pitch axis X
use twice atan2 of X and W in radians. Reject an undefined projection.
Compare the projected angle between sites and measure the remaining
rotation about other axes. Give the designer only the first signed
difference and first projected angle, privately, after confirming the
second site's displacement difference within 0.00001 world unit and
the angle within 0.001°. Keep all other values private and report
the unrepresented angle only by size class. Do not try to obtain a
reference pose, controller or motion path.

Independently repeat the same scale test on the generated 01B
control with its own idle gate. Compare its five files and every
logged activity transition to the earlier observed 01B and require
a single positive finite scale. Confirm the exact owner, launcher,
object, heading and stationary interval. Reject an unexpected
additional script error or warning.

## Three mechanical designs

Start afresh from the [sim-32 recipe](../../../forms/editions.md)
for each of these diagnostics. Confirm the corresponding 01B model
and 01D walk digests. Use binary64 arithmetic, rounding exported
fields to binary32. Leave all vertices and weights untouched.

* H01 moves Head 5 under Torso 2 by the signed discrepancy divided
  by the scale. Round once when adding it to each local component.
  Keep the original rotation.
* H02 changes only the head pitch to the signed angle discrepancy.
  Use the unit X-axis rotation, cosine and sine of half that angle
  followed by two zeros. Round each component to binary32. Keep the
  original location.
* H03 combines the H01 translation and H02 rotation. Use both
  original discrepancies without feedback from the other runs.

Slot 2 has identity neutral direction. The absolute neutral point
of 5 is the sum of the slot 2 rest point and 5's new local position.
The absolute pitch of 5 is twice atan2 of the rounded X and W.
Keep the independent absolute rest records of Projectile01 at 17
and Head_Muzzle at 18. For each child subtract the new head
position from that child's rest location. Rotate the resulting XYZ
vector by the negative head pitch and round once per component for
the new local position. Use the inverse local head rotation for
both children. Keep zero components at positive zero. Use the
[usual pitch inverse binds](../../../forms/README.md) and require
the children's bind records to remain byte identical.

Verify parentage, skin indices, complete non-joint data, rotations,
finite values and all unchanged joint bytes. Verify neutral child
positions under the rounded chain within 0.00001 model unit and
exact neutral directions within 0.000001 per component. Preserve
the seven-channel authored walk on combined runs.

## Test and decision

Freeze all three before any native test. On the original final2
recording test each model alone and alongside the walk. Compare
each to R, 01B and 01BD. Use fresh plain readers and the same
[observation](idle-protocol.md) for each proposed improvement and
for the combined design even on a miss. Compare the idle readings
by distance, angle class, identity and order events, separately
from every state, recorded check, view and ordered entry. Keep
all five native files, access origins, warnings and incomplete
attempts. Separate beats through 60 from the later tail. Keep
independent evidence for both computed checks and both reports.

Only an improvement on each file selection with no newly differing
sample can advance to the [second heading](settled.md), independent
placement and [combat and regression checks](README.md).
Never promote a design from a measured distance alone. If no
proposal passes, leave the release unchanged. Rule out a proposed
design only within the coverage actually tested.
