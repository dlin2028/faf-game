# UAL0303 support transfer

The [existing walk](2026-12-28-line-walkers.md) uses two legs.
It creates the first projectile at 95 instead of 97 in thornwalk.
Test the independent suspension drive separately from the
weapon, path and target.

## Event observations

In the private approach observer, check the attacker on each
iteration immediately before the task waits one tick. On both
sides the movement query is true from 11 through 108. The
Moving state flag stays false. The weapon selects the target
at 94, drops it at 95 and reselects it at 96. Both first
report permission to fire at 97. Only the candidate also
reports the aim on target at 95. The reference first reports
it at 97. These task readings do not establish the order of
events within a tick. Both observers preserved the ordinary
streams through 220.

## Whole-cycle constraints

A specification reviewer confirmed four articulated supports.
Each hip is a child of root 0, each knee a child of its hip
and each sole a child of its knee. The ordinary movement
effect binds at root 0. No footfall selectors are required.

| Position | Hip | Knee | Sole |
| --- | ---: | ---: | ---: |
| +X front | 2 | 7 | 11 |
| +X rear | 3 | 8 | 12 |
| −X front | 4 | 9 | 13 |
| −X rear | 5 | 10 | 14 |

During the walk root pitch and the maximum instantaneous foot
lift have weak positive correlation. Root pitch and root heave
have weak positive correlation. Pitch of the barrel in its
parent coordinates strongly opposes root pitch. Its relation
to heave is inconclusive. Keep two main heaves and nods and
four smaller crests at the muzzle. Use the previous mean
positions and amplitudes, 121 frames, four seconds, scale .7
and playback rate 10. Use no action samples from the reference.

## Independent stride

Use a four-beat walking cycle with opposite legs on the same
axle half a turn apart. Lift the left foreleg first, then the
right hind leg, then the right foreleg and left hind leg. For
one turn a starting at the left foreleg lift peak, transfer
load across each exchange of support. Use the component of
the foreleg recovery stroke along the direction of travel to
tilt the body forward as support returns to the front. Use
the second harmonic of the leg cycle for the suspension.
Drive pitch with sin(2a), set the rising component a quarter
cycle of the suspension later with −cos(2a). Use the existing
opposing pitch and vertical stabilization with these two
signals. Keep the mean and half ranges over the complete cycle.
Observe the change in target and launch events and compare
the two existing recordings before redesigning the supports.

Use the same independent motion for all orders. Any variant
that loses previous matches, shifts the close recording or
leaves the early shot unresolved needs a new mechanical reason
before further change. Do not tune action timing to a shot.

## Controlled trial and model

The isolated suspension removed the early aim signal. The
advancing case recovered two scheduled checks and 110 states.
Use it on the same two recordings with all four supports.
Retain the two earlier fall actions, static outlets and socket.

Write u = sin(2a), v = −cos(2a). Root pitch is .636 + 1.74u
degrees and barrel pitch changes by .288 − .96u + .64v degrees.
Use no additional yaw or roll. Add to root XYZ in world units
(0, .018 + (.00335u + .0068v)(1 + .9(.897u − .443v)),
−.001 − .0238u). Use the existing rigid controller over this
motion. Preserve the operator order on existing skeletons.

Keep the 18 level-zero model slots in their existing order
with their earlier labels. Place the four hips relative to
root 0 at (.234X, −.052, .53Z) in world units. Use X of +1
for the first two supports and −1 for the other two, Z of
+1 in front and −1 behind. Use the existing outrigger design
with two parallel longitudinal beams on the chassis between
the pairs of hips. In the frame of the hip put each knee at
(.088X, −.47 × .746, −.26Z) and the sole in knee axes at
(0, −.53 × .746, .275Z). Keep identity local rotations.

Use the independent smooth foot travel function with 1.18
world units per complete cycle, based on forward speed 2.95
and playback rate 10. Subtract turns of 0, .75, .5 and .25
from the master clock respectively in increasing hip order.
Lift by .115 times the square of the positive part of the leg
cosine above a .095 pad center. Keep foot orientation level.
Use the existing two-link solver with the knee directed inward
along Z and slightly out along X. Reject crossed chains, changes
to unaffected controls, unreachable steps or a broken seam.

Fold the four legs with the existing three-joint tuck over
76 frames. Keep the [transport control](2026-12-28-passengers.md)
at root 0 and leave the socket at 16 unanimated. Check that
the carrier ride stays exact. The secondary detail model
retains its earlier simplified supports. Do not infer visual
continuity at a change of detail.

On the full stride check ground clearance at quarter frames
and verify the outlets, support positions, order and duration
on encoded playback. Compare both ordinary weapons trials
and the remaining combat, transport, T114, AI and long
recordings before accepting the changes.
