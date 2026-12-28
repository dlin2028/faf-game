# Experimental walkers, tractor arms and side guns

## Inputs and limits

T06 final2 and final3 read the LOD0 models and the two walks in
[the control table](../inventory/experimental-frames.json).
Also update the two [falls](#death-and-wreckage) on the revised
supports. The 28 December specification review covered 81 T06 names,
31 inventory selectors and 40 movement controls. It also
identified two tractor sliders and a barrel rotator through the
FAF 3840 controllers. Keep the earlier
[main beams](../reproduction/sim-46.md) and the rest of the
installed files. Use independent hulls and walks. No original
shapes or animation keys enter the design.

Merge each `frames` row by slot over sim-52. The fields are
zero-based slot, parent, case-sensitive name, local XYZ displacement
in world units and WXYZ rotation. Divide XYZ by the decimal scale
and round once to binary32. Round WXYZ directly. All 392 components
on the 56 changed controls round-trip. The previously measured
beam paths keep their eight original calculations.

Reject a slot collision, wrong parent, duplicate selector, altered
bone count, clock or active channel. Preserve the two independent
active labels `Lug7` and `Lug8` on the Aeon rig. For the two arm
pairs, positive owner X denotes the left side. Use the named leg
paths separately. Determine the side from its declaration.
The engine composes parent transforms in order and drives active
weapons. The two main beams exist before firing with collision
disabled. Keep both attached at their own origins.

## UAL0401

The eye points at 18 under 5. The beam originates at 5, whose
chain is 0, 2, 5. Eye range is 2 through 40. The first path in
`arms` serves the right side and the second the left. Match each
extra outlet in `clamps` by that order. Both arms reach from 2
through 30 world units. They share torso 2. The right arm
turns at 9 and pitches at 13. The left turns at 6 and pitches at
12. The right arc is −35 ± 41 degrees and the left is 35 ± 41.
Both have pitch limits ±80 degrees.

| Arm | Aim and initial effect | Slider and gripped unit | Parent of both outlets |
| --- | --- | --- | ---: |
| Right | Right_Arm_Muzzle01 at 22 | Right_Arm_Muzzle02 at 23 | 13 |
| Left | Left_Arm_Muzzle01 at 20 | Left_Arm_Muzzle02 at 21 | 12 |

The old model lacks both 02 selectors and puts the two arms on
opposite sides from their declarations. Each 02 outlet is a
sibling of 01. Build the slider along local Z at precedence 0.
The first goal is the target distance with speed −1. When it
finishes after at least one tick, the target attaches by child
index −1 and loses its orders. Retraction speed for tech 1, 2 and
3 is 16, 13 and 10 world units per second. The other cases use 13.
Crushing requests 240 damage every 11 ticks while health is at
least 241. Detachment then starts a fall. The existing controller
owns all these actions.

Acquisition masks the active walk at 13 or 12 and descendants.
Restore that branch on target loss. Exclude structures, commanders,
support commanders, experimentals and naval units. Preserve the
miss for unsuffixed `Right_Arm_Muzzle`. Do not move the grip
to 17, 16 or 15. These incoming target controls descend directly
from torso 2.

## URL0402

Keep the origin at 35 through 0, 1 and 10. The main gun uses
10 for yaw and pitch. Supply `Center_Turret_Barrel` at 19 under
10. Firing starts a local Z rotator at 500 degrees per second,
accelerating at 200 degrees per second squared. The stop rate
is 90 degrees per second squared. Keep 35 a sibling of 19 so the
spin cannot move the exit.

Both side guns have range 64. The right gun follows 0, 2, 11, 36.
The left follows 0, 3, 12, 37. Each pitches on the penultimate
joint. Yaw arcs center on −45 and 45 degrees with ±90 degrees of
travel. Pitch limits are −10 ± 45 degrees. Each gun fires bolters
at speed 35 on a nominal .7 second period. The main beam has
range 4 through 30. An isolated target beyond 30 and within 64
can expose misplaced side guns without firing the main beam.

The right and left anti-air pairs are 27, 26 and 29, 28. The
torpedo rack uses all four in that order. All four are direct
children of 0. Exhausts 31 and 33 also serve as incoming targets.
Preserve the absence of `Exhaust04` and keep the other independent
exhaust positions.

## Foot contact and animation

Each leg in the inventory runs from the first support through the
watched point. The last three entries are the planting hip, knee
and foot in order. The engine uses straight legs, precedence 10
and maximum fall −.25. A sensor at precedence 99 triggers below
owner Y .1 and rearms at or above .1. On Land the experimental
footfall can inflict damage within radius 1 around that point,
3,500 on the Aeon unit and 1,500 on the Cybran unit. Friendlies
are excluded.

The earlier unplanted foot heights stay above 3.86 and 2.04,
respectively. All eight reviewed ranges cross .1 before planting.
Design new alternating steps with supported contact through the
whole cycle. Preserve the distance between adjacent joints and
place the independent soles clear of the ground. Verify each
marker crosses in both directions and measure live contacts
separately from the offline ranges.

| Point | Minimum Y | Maximum Y |
| --- | ---: | ---: |
| UAL0401 24 | -0.0321 | 1.1261 |
| UAL0401 19 | -0.0392 | 0.8418 |
| URL0402 40 | -0.0808 | 0.6046 |
| URL0402 39 | -0.0148 | 0.4740 |
| URL0402 38 | -0.0865 | 0.5700 |
| URL0402 41 | -0.1852 | 0.8589 |
| URL0402 42 | -0.0586 | 0.8695 |
| URL0402 43 | -0.0517 | 0.6893 |

Use the inventory suffix under the unit's existing path, one key
at each end of every interval at 30 Hz. Repeat the first pose at
the end. Keep duration in binary32. Drive the UAL0401 loop at
the existing controller rate 2 and URL0402 at 3.7. Reverse travel
can reverse the second clip. Keep actuator rates out of the keys.

The Aeon head's mean angular bias from rest is −8.312, −.541
and 2.131 degrees in local yaw, pitch and roll, with negligible
variation. Most arm variation is in pitch at 12 and 13. Slot 22
moves by about (.0513,.0159,0) relative to rest. Keep 20, 21 and
23 passive. The Cybran walk drives its leg support paths and
leaves the six contact markers passive. Keep all other channels
on their named parents. Use whole-cycle mean offsets and ranges
only. Exact poses at individual beats remain unknown.

## Attack recordings

Repeat the [two ground approaches](2026-12-28-walking-weapons.md#two-approaches)
with the following replacements. All positions are (X,16,Z) on
Land. Use the same spotter. The first two cases order the walker
to attack the target. In `spider` allow automatic acquisition
without an attack order. In `spiderwalk` issue the attack.
Run each through beat 220.

| Case | Attacker at X, Z | Target at X, Z | Reference result |
| --- | --- | --- | --- |
| gripminus | UAL0401 at 112, 57 | XEL0305 at 96, 71 | Right grip |
| gripplus | UAL0401 at 112, 57 | XEL0305 at 128, 71 | Left grip |
| spider | URL0402 at 112, 34 | UEB1301 at 116, 82 | 60 projectiles from beat 10 |
| spiderwalk | URL0402 at 112, 8 | UEB1301 at 116, 82 | 42 projectiles from beat 56 |

Both grip runs first reduced target health at observation tick 17.
The target reported the attacker as parent in 21 observations
starting at 34 and was gone at 65. Only the intended arm held it.
The stationary bolters first reduced target health at tick 24,
the moving bolters at 75. All 42 moving shots overlapped the walk
animator. None of the 60 stationary shots did. The movement state
flag stayed false in both cases.

Two native reference passes per case agreed. The observer
preserved all ordered live entries, states, views and scheduled
checks. Require the same comparisons of the candidate and retain
the [ordinary replay benchmark](../reference/fixtures/T114/method.md).
Treat a missed grip, missing samples or any divergent digest as
a failure.

## Grounded travel

Use the reviewed path length divided by clock travel to estimate
body travel per cycle on level ground. The steady test distances
round to 4 world units on UAL0401 and 3 on URL0402. During the
flat half of a step, move each foot back by half that distance
at constant speed in owner coordinates. Keep the lateral position
fixed until lift. Ease forward during the lifted half and match
velocity at both boundaries. Test successive grounded samples
after adding back the nominal body travel. Skip the repeated
endpoint when measuring an entire period.

The front Cybran knees must turn outboard of the side gun pivots.
Clear both the yaw and pitch pivots through the cycle. Keep the
body motion independent of this correction. Compare weapon and
target controls by the [whole-cycle method](2026-12-28-commander-movement.md#animation-and-contacts)
using the twenty aggregate measurements from the 28 December
review. Keep per-control mean position error below .009 world
units and half-range error below .035. These tolerances check
the independent design. Exact agreement is required for replay
compatibility.

## Contact checks

The simulation checks owner-local height once per update while the
detector is enabled. The first sample below .1 reports a contact
when the foot is armed. The detector stays latched until that foot
reaches .1 again. A motion observer sampling once per simulation
tick need not see every transition the detector sees.

Repeat the [three movement cases](../reproduction/sim-46.md#positions-during-movement)
and the moving bolter recording. In the two experimental cases,
observe each unit from its creation report through tick 60. In
`spiderwalk` observe the attacker from the order through tick
220. Wrap the Land collision callback, count by selector and
forward all arguments and return values unchanged. Count sampled
drops from at least .1 to below .1 separately. Total the horizontal
distance over consecutive positions. Sum the smaller absolute clock
distance around the unit circle over adjacent active samples only.

Two reference runs agreed per case. The observer preserved every
ordinary state and scheduled check. Use the leg order in the
inventory, right then left on UAL0401 and left 01, 02, 03 then
right 01, 02, 03 on URL0402.

| Case | Samples | Active | Travel | Loops | Land callbacks | Sampled drops |
| --- | ---: | ---: | ---: | ---: | --- | --- |
| final2 | 52 | 41 | 6.66927004 | 1.66432989 | 2,3 | 2,2 |
| final3 | 52 | 47 | 5.36369228 | 1.83843017 | 2,2,2,2,3,2 | 2,1,2,1,3,1 |
| spiderwalk | 214 | 195 | 46.00601196 | 15.25872707 | 16,16,15,16,15,16 | 16,15,16,15,16,15 |

The sim-52 models gave zero callbacks in all three cases. Reuse
the independent body timing from sim-46 where it keeps beam travel
closer. Let the leg supports carry the load in alternating groups.
Allow adjacent feet to roll onto the ground in succession while
maintaining support. Keep ground clearance through interpolation.
Use totals only. Do not select a pose from a recording or inject
contact events. Matching these counts cannot establish contact
position, timing or damage.

## Death and wreckage

The specification reviewers checked [animation presence](../reference/animation-presence.tsv),
[T06 access](../reference/fixtures/T06/access.tsv), the 3840 unit
declarations and kill controllers, and the pinned scfa-re animation
player. Ordinary movement only checks availability. The unit
loader drops an unavailable death animation. Normal destruction
and scenario wreckage can play these two files.

| Unit | Suffix | Poses | Seconds | Completion fraction for playback |
| --- | --- | ---: | ---: | ---: |
| UAL0401 | adeath01 | 179 | 178/30 | greater than .5 |
| URL0402 | a005 | 171 | 170/30 | greater than .99 |

Round duration to binary32. Both animators run once at precedence
0 and rate 1 without movement scaling. UAL0401 waits for the
animation to end before applying death damage. URL0402 schedules
damage and removal independently. Both damage centers use the
owner position and heading. The playback thresholds are strict.
The manual damage checks include equality.

Use the resolved channels of each walk in ascending order. Keep
the unsuffixed right muzzle absent. The reference has 22 resolved
channels plus one miss on UAL0401 and 29 resolved on URL0402.
Avoid adding a missing selector to the independent rig. Use
independent falls with the new local axes. Start the body near
its resting position, release the supports and shift the weight
toward the ground. Preserve joint lengths. URL0402 must keep
all 18 leg translations fixed in their new parents' coordinates.
Keep its six footfall markers passive. The former `a005` ran a
loop using the old leg positions. Even with the correct names,
that loop would move six joints by 1.52 to 3.00 world units
on the first pose.

Repeat the attack setup above with a stationary unit at (116,16,74),
a UEB1301 at (116,16,82) and the same spotter. Keep everyone on
hold fire. After three ticks request a normal kill on the walker
with the UEB1301 as instigator and zero overkill. Run through beat
220. Call the Aeon case `eyeend` and the Cybran one `spiderend`.
Confirm the clip read and compare all states, views, entries and
scheduled checks. A matching clock alone does not establish the
effect on nearby targets.
