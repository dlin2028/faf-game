# UEL0301 upper body while walking

The current walk leaves the carrier root level to protect the
docked child. The torso turns separately. The measured whole-cycle
position of the pod socket is about 0.061 world units farther forward.
The build point and muzzle are 0.060 and 0.081 lower, respectively.
All three share the torso. Keep the leg, head and arm mechanisms
and the unanimated transport socket under the root.

Use the [existing walk](2026-12-28-walk-supports.md#uel0301) of
31 frames over three seconds and scale 0.17. Calculate the upper body about
the root origin to carry an additional forward lean without tilting
the chassis. For the desired pose, rotate the torso's local offset
and orientation by the same X rotation. Compose in the order forward lean, torso yaw
and local pitch. Keep the two socket controls passive. Keep all
16 tracks. The loop ends exactly where it starts.

## Design measurements

On 28 December 2026 the specification reviewers measured these
statistics in the unenhanced UEL0301 model axes, with the unit
at the origin, identity orientation and no aim override. Positions
are in world units. Average the 30 distinct action frames without
the repeated endpoint. Half range is half the maximum minus half
the minimum along each axis.

| Control | Mean XYZ | Half range XYZ |
| --- | --- | --- |
| Pod 19 | .30948, 1.58992, .09181 | .03703, .02508, .05536 |
| Builder 23 | .36859, 1.10193, .68047 | .07008, .04848, .05236 |
| Muzzle 24 | −.45328, 1.11677, .89265 | .08675, .06063, .05679 |

Use the whole-cycle root shift (.04466, −.04488, .32276) and
amplitudes (.036, .02396, .03384). The measured root pitch in
degrees has mean 5.74165 and half range 1.3468. The torso has
mean pitch 2.51777 with half range 2.96665 and zero mean yaw
with half range 4.99997. Round angles to the nearest hundredth
of a degree. No reference timing or pose samples enter the design.

## Balance

Let a run once from 0 to 2π. At the last frame use 0 again.
Keep the leg clock. Use sin(a) for lateral displacement, −cos(2a)
for vertical displacement and cos(2a − 3π/8) for forward travel.
The low point starts the forward stroke. Let the waist yaw trail
the lateral velocity by π/16 using 5 cos(a − π/16) degrees.
Pitch the torso by 2.52 + 2.97 cos(2a) degrees. Rock its support
the other way with a delay of π/4 on the double-frequency motion.
Use 5.74 − 1.35 cos(2a − π/4) degrees for that rotation.

Use ordinary local torso pitch and yaw before applying the support
rotation. Rotate the local pivot offset by the same support rotation
to keep the shared armature rigid. This timing is an independent
design. The legs retain the level chassis.

## Stabilize the dock

The free rotation reduced the distance error but lost the seven
matching states after walking. A split test applying the changed
root shift alone preserved all seven. Replacing only the torso
angles lost all seven. Changing only the pivot lost one. In the
free turn, the pod agrees again on stopping and the child still
differs. A position-only test misses this distinction.

UEA0003 attaches at 19 by its own root. ZXA0003 attaches to its
body anchor through a second root connection. Each parent updates
before its attached child. Ending the walk removes the animator
without resetting either attached unit. Prior orientation may
therefore affect a later nested transform. The trials do not
establish which intermediate value persists.

Keep the earlier torso orientation as a stabilized support. Use
the new torso calculation to move the mount and drive the arms.
Let S be the local vector to 19. Compute the target offset of
the socket from the hip as the new pivot plus the rotated S.
Subtract the stabilized rotation of S to obtain the new torso
translation. Drive the shoulders at 6 and 7 and the head at 9 around
the socket by the rotation from the stabilized orientation to
the desired one. Other descendants keep their local drives.
Check both encoded playback and actual stop behavior before
accepting this variant.

Use conjugation to invert each rotation. Rotate a point by
sandwiching its pure quaternion between the rotation and its
conjugate. Keep the existing order of multiplication and round
components to binary32 on encoding.

The reviewer confirmed the two attachment paths from T06 and
the engine ordering in the pinned Entity and UnitMotionTick
implementations. The view and state digests both publish current
and previous transforms. A difference can propagate by one update
even after a pose matches.

The [tests](../../tests/support-balance.test.mjs) should expose
any loss of the earlier dock orientation, detached arm controls,
an open seam or a regression in point statistics. Recheck all
matching entries on the ordinary field after the observer test.

## Selection

Compare independent motions using the Euclidean error of
the mean and half range of the three points. Preserve all previous
matching states, checks and entries in the ordinary replays.
Check inactive and moving socket errors separately. Reject a
change if it disturbs the stopped child or increases moving
root mean square distance. Check combat, transport and construction
recordings as well as the long games. The statistical checks
do not establish exact synchronization.
