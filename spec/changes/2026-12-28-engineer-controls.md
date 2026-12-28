# UEL0208 transport socket and build arm

The UEA0104 ride with UEL0208 first differs on the passenger at
beat 40. The same carrier agrees with UEL0105. Check both again
with UEA0107 after fixing the design. Check the build arm separately.
A matching ride only tests a small part of this model.

## Model

Use the [local controls](../inventory/uel0208-engineer.json)
for LOD 0. Each row lists the slot, parent, exact name, XYZ in world
units and WXYZ. Divide distances by decimal 0.08 before rounding
to binary32. Round the rotation directly. Retain the subnormal
Y component on slot 13. Keep all 15 slots. Preserve the independent
hull, the two moving covers, wake and exhaust controls and LOD 1.

AttachPoint at 9 hangs from the root. Neither action binds the
socket. The yaw and pitch controllers act on Turret at 2 and
Turret_Barrel at 5. Insert Pivot at 4 between them. Both beam ends
follow Muzzle_Pivot at 6 under the barrel. Keep Turret_Muzzle_01
and Turret_Muzzle_02 at 13 and 14 in their rest controls. Reject
occupied pivots, wrong parent chains and any mismatch in timing.

## Actions

In both actions drive 0, 2, 4, 5 and 6 with their exact selectors.
Keep the two existing cover tracks at 1 and 3. Use binary32 rest
values, add corrections in model units and round the result to
binary32. Retain rest orientation except for the three independent
build hinges. The two actions use different corrections.

| Control | Build aopen | Water awheels |
| --- | --- | --- |
| Root Y | Hold at zero | Move between zero and −1.5 |
| Pivot X | −0.01875508058583364 | −0.01875508058583364 |
| Pivot Y | −0.00048661231994628906 | Hold at rest |
| Pivot Z | +0.00017571449279785156 | +0.00000035762786865234375 |
| Barrel X | +0.04443639516830444 | +0.04443639516830444 |
| Barrel Y | +0.000486799 | +0.000000476837158203125 |
| Barrel Z | −0.000175214 | +0.0000002384185791015625 |

Hold very small variable translations at rest or, for the barrel,
apply the whole-action mean offsets above. Do not change the resting
height of the model to obtain the active root height.

Use 61 frames over 2 seconds for building and 51 frames over
binary32(50/30) seconds for water. Let t run from zero to one
inclusive. Clamp progress within each movement interval, then
ease it with u²(3−2u). Move the water root through its full range
over the entire action. Independently design three X hinges for the
build arm. Turn Pivot from 70 degrees to rest over [0,0.8] and the
barrel from −80 degrees to rest over [0,0.75]. Open the muzzle
from 105 degrees to rest over [0.32,1]. Compose each pitch on the
right of the local rest rotation. The opening sequence lets the
forearm clear the hull before the tip extends.

These travel ranges use whole-action half spans of 0.286788,
0.321394 and 0.396677 for quaternion X. The root water displacement
has mean −0.717548 and half span 0.75 model units. The curves,
movement intervals and sequence are independent choices. Check travel,
resting endpoints and decoded beam separation, including intermediate
positions in both directions. No timing or blend order follows from
the aggregates. Check both complete actions against both encoders.

## Evidence

On 28 December 2026 a separate specification reviewer recorded
eight static controls, five common action ancestors and their
constant and aggregate properties. All 56 static components and
2,628 constant comparisons round-trip. There are 17 variable
components in the build action and five in the water action.
The [T03 queries](../reference/fixtures/T03/model-queries.tsv)
identify both beam ends. [T06](../reference/fixtures/T06/access.tsv)
identifies the model and build action. See the [build timing](../reference/animation-timing.tsv)
and [water timing](../reference/fixtures/T23/animation-timing.tsv).
No sampled motion or original game files enter the build.
