# Boarding and release in motion

Use the [single-passenger procedure](2026-12-28-passengers.md#selection)
for the remaining ten base models on the boarding screen.
These are ordinary transport orders on the FAF 3840 test field.
Do not add a command path, force an attachment, or change load
eligibility. The four commander trials use one additional completed
commander alongside the two starting commanders. These trials
cover the simulation after launch.

## Orders

Use one passenger at (112,16,84), an empty aircraft at (112,25,80),
and seed 9821. Keep the [same order sequence](2026-12-28-light-walkers.md#verification).
Request unloading toward (160,16,96) at tick 200. Compare through
beat 420 with the same player and camera focus.

* UEA0107 carried DRL0204 on medium hook 23 and each of the other
  five [T169 passengers](../reference/fixtures/T169/access.tsv)
  on large hook 24. UEL0303 continues to use the FAF walk.
* URA0104 can carry commanders. All four [T170 passengers](../reference/fixtures/T170/access.tsv)
  used `Attachpoint_Lrg_01` at slot 42. Its own landing, opening
  and takeoff actions already exist.

Require a single boarding, travel in cargo and a single release.
At completion the passenger is alive, on Land and closer to the
destination. The carrier is empty. Carrier slot observations apply
to this setup. Do not force the controller to choose those slots.

## Interfaces

Preserve the model hierarchy and each existing walking action.
Place the seven missing `AttachPoint` sockets in unused slots.
The [inventory](../inventory/transport-motion.json) uses the same
point format as the [earlier boarding controls](2026-12-28-passengers.md#controls).
For each animation the table gives the number of frames and
the number of binary32 .1-second advances to completion at +1.

| Unit | Socket path | Point | Fold | Separate release |
| --- | --- | --- | ---: | ---: |
| DRL0204 | 0, 1, 7, 19 | Keep | 76 / 26 | 91 / 31 |
| UAL0001 | 0, 19 | Place | 81 / 27 | 17 / 6 |
| UAL0301 | 0, 15 | Keep | 81 / 27 | 17 / 6 |
| UEL0001 | 0, 19 | Place | 77 / 26 | 17 / 6 |
| UEL0301 | 0, 18 | Keep | 51 / 17 | — |
| UEL0303 | 0, 22 | Place | 56 / 19 | — |
| URL0001 | 0, 18 | Place | 81 / 27 | 17 / 6 |
| XSL0001 | 0, 1, 3, 18 | Place | 81 / 27 | 81 / 27 |
| XSL0301 | 0, 1, 2, 12 | Place | 76 / 26 | 11 / 4 |
| XSL0304 | 0, 1, 12 | Place | 76 / 26 | — |

The aircraft uses the existing transport delay. All ten passengers
load `afold`. Seven load a separate `aunfold` at +1. UEL0301
and UEL0303 reverse the same fold. XSL0304 had no separate read
or usable release clock. Generate only the [nine T169](../reference/fixtures/T169/animation-timing.tsv)
and [eight T170](../reference/fixtures/T170/animation-timing.tsv)
observed actions, all nonlooping. UEL0301's pod stays at 19,
distinct from passenger socket 18.

Match animation controls against the model by exact name. A missing
parent in an action leaves the model parent intact. In particular
XSL0001 retains `Body` at 1, `Torso` at 3 under 1 and the socket
at 18 under 3. Its fold misses lowercase `torso` and leaves 1
unbound. Its release binds 1 and misses `Right_Exhaust`. UEL0001
misses `Right_Attachpoint` and `Left_Attachpoint` in both actions.
Retain these misses without aliasing them. Bind the XSL0301 socket
during both actions. Its movement comes mainly from its parents.

## Independent movement

Each action describes the controls on the path to the passenger
socket that actually bind. Use parent-relative translation changes
in unscaled model units and relative yaw, pitch and roll in degrees
in Y, X, Z order. Pairs give whole-action mean and half-span.
A correction array gives the signed differences from binary32
model rest for individual XYZ and WXYZ components proved invariant
over the whole action. Zero preserves rest exactly. A null denotes
a varying component. Add only proven corrections and round once to
binary32. Do not normalize fixed quaternion components.

Author the motion from those aggregate constraints. Use an eased
rise and tuck for boarding and an independent eased descent and
extension for the separate release. Choose direction along the
mean displacement for lateral travel and rotations. Limit vertical
travel near ground to keep the supports clear. For a lift shared
by two actions choose a common stowed height. Use the lower
of their two mean-plus-half-span limits. Interpolate up from
the fold's independent lower limit and back to the release's.
Do not let either lower limit sink below rest. Ignore submillimeter
variation when establishing the shared height. Use the generated
rest vectors from the hip to the knee to choose the plane of each
bend. Lift both sides together, turn the lower sections back and
keep the terminal sections level. Compensate for any loss of hip
height under a tilting pelvis by increasing the bend until the two
segments no longer reach below their resting depth. Use both
link lengths and the horizontal projections. Check the visible surfaces on
level ground, including intermediate poses. No reference keys,
pose sequences or synchronized motion samples enter these designs.

## Comparison

Start with sim-55, where all ten recordings differ. Across 4,210
states, 3,815 differ. There are 80 missed checks out of 90.
The passenger entry first differs at 40 on each recording.
URL0001 also differs on a second entry from beat 35. Report it
separately. Compare ordered entries, states, views, scheduled checks,
transfer outcomes and active action reads. Count matches regained
and lost by key and beat. Separate changes in release behavior from
a fully matching ride. Retain every earlier transport and weapon
control and repeat the ordinary, AI and long recordings.
