# URL0001 turn under load

The [existing walk](2026-12-28-commander-movement.md) mounts
beam 7 on torso 2 under root 0. Keep that path. Leave the
measured mount and parked transforms, slots, gait period,
limb solver, action count and foot lift unchanged.

## Whole-cycle observations

On 28 December a specification reviewer checked the FAF 3840
walk and model at the existing binary32 scale. Use identity
owner axes, omitting the repeated endpoint. For 7, arithmetic
mean, half range and population standard deviation in world
units are as follows.

| Quantity | X | Y | Z |
| --- | ---: | ---: | ---: |
| Mean | .0079018 | 1.3654 | .17134 |
| Half range | .066573 | .045778 | .029051 |
| Standard deviation | .04914973 | .03073989 | .01965015 |

Slot 7 has a constant orientation relative to 2. Replacing
its translation with its own mean moves it by less than
.0000001 world units. The lateral movement follows root travel
and opposes roll and yaw. Root and torso yaw oppose each
other. Positive yaw at the root tends to accompany a rearward
left foot and advancing right foot. The lower foot and the
lateral shift of the root tend to be on the same side.

Root Y and Z translation and pitch have two dominant cycles
in a full stride. The three torso angles and the other root
channels have one. Root pitch cancels some of the forward
travel. Root height supplies most of the vertical travel.
Root roll and torso yaw increase lateral travel of the beam
while root yaw reduces it. These measurements describe movement
over the entire action. They contain no sample at any phase.

## Counterturn

Use the existing weight transfer and solve for all three
control points, 7, 21 and 22. Use the single lateral load
variable c of the independent walk for yaw on the pelvis and
the opposing turn of the torso. Let the head follow the
pelvis. The left foot is furthest back at the start of
the leg cycle. Positive root yaw pulls its hip rearward.
This couples yaw to roll and opposes lateral displacement.
Use the perpendicular single-cycle variable s for the torso
nod as the weight passes between the feet. Preserve the
double-frequency motion of the chassis.

First isolate that change at existing amplitudes. Retain the
old foot controls, existing extrema of the arms, relative local
translations and clock. Check the three point means, excursions,
beam standard deviations and both sole clearances. Verify the
active beam error over the ordinary observations, all prior
matches and idle controls. Do not select a different phase from
replay results. Reject an improvement in static statistics that
increases active error. Never reconstruct a sampled curve.

## Compliant support

The first counterturn improved the three means but increased
active beam error. Reject that motion. The largest error on
this observation was vertical. The reviewer found only weak
whole-cycle associations of pelvis height with foot separation,
highest foot lift, pitch and forward displacement. The high
foot and larger separation both tend to accompany a slightly
lower root. Use a compliant stance with the moving load
carried by the foot on one side, instead of fixing height to
the span between both feet.

Keep the counterturn and replace the double-frequency support
terms with one mechanism. Let s and c be the running variables
of the existing lateral transfer. Model extra compression with
the square of the lateral load. Normalize its extremes to
obtain q = c² − s². Use m = −2sc for the change in compression
per radian of the double-frequency cycle. Support at the
lateral extremes is lower, the centered position higher.
Pitch forward as the load builds on each side. Set local
height displacement to −.2655 − .043q and pitch to
1.075 + 3.36m degrees. Keep the existing fore and aft
compensation for lean and height, .0313 − .038m − .02q.
Use the same m and q replacements on the head. Compare
against the untouched design before considering a release.
Limit the comparison to whole-cycle and full-walk statistics.

## Selection

For the compliant stance, require both loaded feet to clear the
ground, one new downward contact per foot in each full cycle,
and an error in each control point's mean below .0008 world
units. Check the magnitude of the error in each point's three
half-ranges against .01. The beam's three standard deviations
should agree within .0016 in combination. Use the whole walk
without the repeated endpoint for these checks.

Only adopt the change if the moving beam improves over the
complete observation, every previously matching ordinary entry
survives and the build keeps its passing recordings. Record any
change to the lengths of longer games independently of those
checks. Preserve sim-62 for comparison.
