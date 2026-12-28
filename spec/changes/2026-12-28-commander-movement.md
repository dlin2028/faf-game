# Commander movement and construction controls

## Scope

Replace the four main commander LOD0 models and their four walking
clips from [sim-51](../reproduction/sim-51.md). Keep all other
paths and the existing simulation scripts. The approach recordings
below read these eight inputs. The purpose is to supply the controls
used by the game when moving, aiming, building and planting feet.

The specification team measured rest controls in the active 3840
models, checked 100 named T06 queries, 44 selector checks and 46
movement controls, and reviewed the FAF controllers and scfa-re
at `3478e1617c8d20e97d5ec1789c58b70ebf759406`. This supplement uses
the screened 28 December commander review and two live reference
runs per approach. No reference surfaces, vertex weights, keyframes,
phase samples or arrays of per-tick transforms are inputs to the
implementation. Use independent artwork, timing within each cycle
and joint trajectories.

## Rest controls

Merge [commander movement](../inventory/commander-movement.json)
over the [earlier frames](../reproduction/sim-42.md) by unit and
zero-based slot. Each row in `frames` gives the index, its parent,
the exact selector, XYZ in parent axes in world units and the local
WXYZ quaternion. Divide XYZ by the stated decimal scale. Round the
quotients and WXYZ once to binary32. Keep all other earlier controls
and the existing number and order of slots. The 53 replacements
cover 371 components. The other 203 examined components agreed.
Keep the extra art pivots independent and the missing XSL0001
`Head` absent. Reject a conflicting selector, a parent that
does not precede its child, a duplicate index or a missing link.

In the inventory the first arm is the builder on positive X and the
second carries the main weapon. Each path starts at a shoulder and
ends at the outlet. The legs are in the same side order, from hip to
watched point. XSL0001 uses body 1 under root 0. Torso 3 and both
hips descend directly from 1. Its knees reach the feet through
10 and 14 on the left and 13 and 17 on the right.

| Unit | Weapon | Yaw, pitch, aim | Builder yaw, pitch, aim | Effect | Rate |
| --- | --- | --- | --- | ---: | ---: |
| URL0001 | RightRipper | 2, 15, 22 | 2, 14, 0 | 21 | 1.45 |
| UAL0001 | RightDisruptor | 1, 15, 23 | 1, 14, 22 | 22 | 2.5 |
| UEL0001 | RightZephyr | 1, 16, 26 | 1, 15, 25 | 25 | 1.7 |
| XSL0001 | ChronotronCannon | 3, 12, 21 | 3, 11, 20 | 20 | 1.1 |

UAL0001 and UEL0001 both need elbow 10 under shoulder 5. UEL0001
pod sockets 20 and 21 inherit 5 and 6. Preserve hatch 12 and
launcher 22 as siblings. The URL0001 construction effect uses
outlet 21. Its two construction helpers spawn relative to animated
root 0, using owner orientation, .1 more height and .5 horizontal
separation from the center. Builder aim also reads numeric 0.
Keep these uses distinct.

## Animation and contacts

Use the inventory walk suffix with the existing unit prefix. Emit
`intervals + 1` poses over `intervals / hz` seconds, rounded to
binary32. Bind the named controls in ascending `bindings` order.
The first pose repeats at the end. Keep unbound points on their
animated parents. For example, both UAL0001 exits are passive.
UEL0001 binds both exits and both contact points. XSL0001 holds
root 0 steady while body 1 moves. The nominal rates in the table
belong to the controller. Applying them again to the file would
change the clock. Preserve the existing UEL0001 completion animator.
When reused for the first walk, it advances by rate times .1 per
tick without a motion goal.

Give each faction an independent gait with alternating steps.
Compose parent transforms from the root. Use a smooth weight
transfer at one cycle per loop and two vertical load changes.
Keep the sockets attached to their own supports during recoil and
turning. Solve each leg toward its floor contact using its own
link lengths. Keep knee motion continuous, avoid singular extension
and allow each foot to lift above .1, then drop below .1 to trigger
the detector. Both feet should cross in both directions. The engine
plants at precedence 10 and tests at 99. The level-ground reference
ranges before planting were as follows, in world units.

| Unit | Left Y | Right Y |
| --- | --- | --- |
| URL0001 | −.0164 to .1731 | −.0163 to .1780 |
| UAL0001 | .0038 to .4343 | .0046 to .4343 |
| UEL0001 | .0009 to .3307 | −.0057 to .4146 |
| XSL0001 | −.0006 to .4017 | .0010 to .4020 |

The URL0001 beam exists even with collision disabled. Its origin
uses 7 under 2 under 0. All three rest transforms already agree.
The earlier walk gives the root half the required fore and aft
travel (.0217 versus .0429). The torso local mean yaw and roll
are both zero against −3.273 and −3.286 degrees. Its roll half-span
is 1.482 against .242 degrees. Keep the existing local beam offset
within .0001 per component of (.0005, −.0589, −.01304). Correct
the root travel and lean without relocating the parked beam.

Compare the following whole-cycle summaries in identity owner axes
before planting, aiming, interpolation or recoil. Apply binary32
scale and normalize rotations. Exclude the repeated endpoint.
Half-span is half the difference between the maximum and minimum.
Reduce the aggregate errors in position and excursion and check
beam slot 7 separately. Neither these statistics nor an equal
position can establish an equal transform at a given beat.

| Unit | Slot | Mean XYZ | Half-span XYZ |
| --- | ---: | --- | --- |
| URL0001 | 7 | 0.0079, 1.3654, 0.17134 | 0.06657, 0.04578, 0.02905 |
| URL0001 | 21 | 0.51509, 0.98852, 0.86876 | 0.04501, 0.08868, 0.05447 |
| URL0001 | 22 | -0.46935, 1.0326, 0.80016 | 0.04653, 0.09102, 0.05193 |
| UAL0001 | 22 | 0.36252, 1.2582, 0.47265 | 0.03215, 0.02084, 0.05199 |
| UAL0001 | 23 | -0.30683, 1.2219, 0.87688 | 0.02491, 0.0386, 0.03917 |
| UEL0001 | 20 | 0.3298, 1.873, 0.04207 | 0.04366, 0.04801, 0.00971 |
| UEL0001 | 21 | -0.32167, 1.8655, 0.06781 | 0.04379, 0.05051, 0.01175 |
| UEL0001 | 25 | 0.61796, 1.2556, 1.0083 | 0.061, 0.04455, 0.02037 |
| UEL0001 | 26 | -0.69592, 1.261, 0.85821 | 0.05663, 0.0502, 0.02238 |
| XSL0001 | 20 | 0.52293, 1.7329, 0.59689 | 0.01778, 0.03259, 0.01158 |
| XSL0001 | 21 | -0.50853, 1.639, 0.94159 | 0.02279, 0.02928, 0.01088 |

## Stabilizing the moving outlets

Give the Seraphim gun and builder separate two-link supports.
Use a small independent oval in owner axes for each outlet around
the measured mean. Bound its horizontal, vertical and forward
travel by the corresponding half-spans. Solve from each moving
shoulder with the elbow below the shoulder. Preserve both link
lengths, with the tip itself rigid on the forearm.

Give the other three units their own balance motions. A downward
weight shift can reinforce a forward lean at the end of a stride.
Align the Cybran vertical motion with that lean to recover the
vertical excursion of both outlets. On UEF allow the torso yaw
to lead the load transfer slightly, so root sway and the held
weapon move together. Keep the durations, rate and post-stop
controller unchanged.

Test the entire settling period. The engine computes aim from a
moving muzzle, so the value reached after the animator stops can
still depend on the previous motion. In the first independent UEF
walk the last 80 observations alternated between the same two
positions as sim-51, in reverse order. Their separation was
2^−19 world units. All eight later projectile histories changed.
Reject a walk that loses those matches. Preserve the ordinary
comparison at full precision.

### Ground support

Begin on the transfer between feet. Both markers must start below
the .1 detector threshold and every encoded pose must keep at least
one below it. The initial Aeon cycle left four of its 28 intervals
without support. Use a single swing foot per half-cycle and flatten
its vertical motion at the top. Retain the horizontal alternation
and preserve the endpoint. These design choices are independent
of recording start times and orders.

For the Cybran commander the earlier .52 stride reaches at most
.52 world units in each direction before leg constraints. The
reviewed footprint half-spans in Z are .625 and .626. Increase
the reach, lower the root between steps to keep both links
within reach, and transfer load through the ankles. Keep the
feet level and the independent soles above ground throughout.
The detector position may extend below ground by about .016
without the sole touching the floor. Allow .028 from the sensor
to the bottom of the independent boot. The earlier .022 gap
cleared the encoded poses but left the sole .0042 below grade
between them. Interpolate each local translation linearly and
normalize the shortest linear blend of the local quaternions.
Test the midpoint as well as the endpoints and check nominal
motion in tenths of a second before planting.

Use the project's independent sim-46 timing for Cybran weight
transfer. In that design the upper body leads the new legs by
one eighth of a cycle. Its twice-per-cycle lean and its arm
counter-rotation have separate clocks. Keep this timing while
correcting the measured ranges. The first trial with body and
legs in phase increased the full walking RMS error of the beam
from .05534 to .06390 world units in T06. Compare that error and
the full-cycle excursion independently.

The Cybran gun and builder rose by .116 and .123 on either side
of their means when both lean and height followed the same load
signal. Their reviewed half-spans are .091 and .089. Separate
pitch from height. Lean as the root descends and return upright
at the low point. Use the derivative of the vertical wave for lean
and offset its fore and aft effect at the root. Keep the lateral
transfer on the independent sim-46 clock. Check the gun, builder
and beam together and recheck the two long runs.

## Approach recordings

Reuse the [T113 ground attack](2026-12-28-walking-weapons.md#two-approaches)
with a single additional commander at (112,16,43) at tick 5.
Keep the initial commanders on hold fire. Issue the attack after
three ticks and run through beat 220. Both reference runs per
case agreed. No attacker reported moving when a projectile appeared. Direct
observation of the UEF and Cybran positions showed both still
travelling for the first two shots. Travel and the animator ended
at observation tick 134 in both repeats. The UEF barrel direction
and outlet then settled into a two-tick cycle. URL0001 became
stationary. The observed ten-tick fire interval can repeatedly
sample the same side of a two-tick cycle.

| Recording | Unit | Shots | First projectile | First loss tick | Total loss |
| --- | --- | ---: | ---: | ---: | ---: |
| ivory | UAL0001 | 10 | 121 | 128 | 1,000 |
| metal | UEL0001 | 10 | 121 | 128 | 1,000 |
| carbon | URL0001 | 10 | 121 | 128 | 1,000 |
| indigo | XSL0001 | 10 | 125 | 132 | 900 |

Compare all ordered live entries, state and view streams and
scheduled checks. On sim-51 the first two projectile histories
differ in every case, even though the first three factions start
firing at the same beat. The Cybran beam also differs from 10
through 137. Isolate rest changes before testing walks. Repeat
T114, T03, T07 and the T04 sweep, preserving the earlier combat
checks. Do not use a recording or its digest to select a pose.
