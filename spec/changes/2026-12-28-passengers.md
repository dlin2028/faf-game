# Boarding controls on the UEA0107

Use the ordinary FAF 3840 boarding and release orders in the
[light walker test](2026-12-28-light-walkers.md#verification).
Replace the passenger once per run. Keep the aircraft, both
starting positions, seed, issue times, destination and 420 cap.
Each of the [twelve recordings](../reproduction/sim-55-recordings.tsv)
uses one aircraft.

## Selection

A passenger with `AttachPoint` rides on that socket. For the
class 1 cases ending in 0106, 0107, 0101 or 0104, the aircraft
selected `Left_Attachpoint_sml_02` at 19. URL0106 keeps the Land
fallback of −1. Only XSL0202 used the medium hook at 23. The
five remaining passengers used `Attachpoint_Lrg_02` at 24,
reserving four nearby small hooks. URL0301 is a support commander
and can travel on this carrier.

All twelve passengers boarded and left the aircraft once,
traveled with it and ended alive on Land closer to the destination.
Use these observations to check normal hook allocation. Never
pick a hook by passenger ID or mission time.

## Controls

Keep each existing independent hull, locomotion clip, movement
settings, aim and weapon controls. Change only the indicated
[static passenger sockets and folding actions](../inventory/passengers.json).
Use the listed slot count and existing parents except where
`point` places a new or corrected socket. Each point gives
slot, parent, case-sensitive selector, parent-relative XYZ in world
units and WXYZ. Divide XYZ by the decimal scale and round the
result to binary32. Round WXYZ directly, preserving negative zero.
XSL0104 uses parent 1 and XSL0202 parent 2. The rest use 0.

| Passenger | Socket | Fold controls on socket path | Frames | Updates | Socket change |
| --- | ---: | --- | ---: | ---: | --- |
| UAL0106 | 8 | 0 | 20 | 19 | Keep |
| UAL0303 | 16 | 0 | 76 | 26 | Place |
| UEL0106 | 13 | 0 | 41 | 14 | Keep |
| URL0107 | 11 | 0 | 51 | 17 | Place |
| URL0301 | 30 | 0, 30 | 18 | 17 | Place |
| URL0303 | 18 | 0, 18 | 61 | 20 | Place |
| XAL0305 | 16 | 0 | 66 | 22 | Place |
| XEL0305 | 12 | 0, 12 | 61 | 20 | Place |
| XSL0101 | 7 | 0 | 76 | 26 | Keep |
| XSL0104 | 12 | 0, 1, 12 | 11 | 4 | Place |
| XSL0202 | 12 | 0, 1, 2 | 71 | 24 | Place |

URL0106 keeps its earlier fold. Three actions replace folds
already observed in T23. Use the [T167](../reference/fixtures/T167/animation-timing.tsv)
and [T168](../reference/fixtures/T168/animation-timing.tsv)
durations for the eight new actions. Each of the eight ran on
four readers from `units.scd`. The XSL0104 walk already comes
from FAF's `units.nx2`. Leave it mounted. The folded Seraphim
units in T167 made no additional action read during release.

## Playback

The existing transport controller starts the folding action
after six ticks, without looping, at speed +1 and precedence 0.
Count uninterrupted advances to the end signal using binary32
time. When the shared controller reloads the action on release,
it sets the clock to zero before the change to −1. Preserve
that behavior. Do not reverse an independent animation in advance.

Bind the indicated controls for the whole fold. A held root can
take over from a walking root. An unbound one cannot. The live
socket can inherit that change without an animation track of
its own. Keep the unresolved `torso` for XSL0101 and
`AttacPoint` for XSL0202 separate from the exact model names.

For a stationary control start from local binary32 rest.
`adjust` lists mean component differences in model units and
WXYZ, keyed by slot. Every supplied correction has exactly zero
span across the entire action. Add it once and round to binary32.
Do not normalize the local result. In UEL0106 the XYZ corrections
are unused. The rotation is invariant even though height changes.

For the two moving paths use independent, smooth motions. No
time-indexed positions, sampled poses or reference keys enter
the design. Let s range from −1 to 1 by twice the cubic smoothstep
of elapsed fraction minus one.

* UEL0106 uses the whole-action mean local XYZ in `lift`.
  Add s times the measured half-span to Y. Keep X and Z fixed.
* XSL0202 uses `lean` for body 1 then torso 2. Each row gives
  mean local displacement in world units, Y half-span, mean yaw,
  pitch and roll in degrees, and angular half-spans. Raise 1,
  tip it forward and bend 2 back as the legs tuck. Apply local
  rotations in Y, X, Z order. The socket follows the two controls.

Design the leg folds around the generated pivots. Draw both knees
up together and counterrotate the foot sections. In the owner's
rest frame, bend knees behind the hip in the opposite direction
to knees ahead of it. Compare the vertical rise relative to the
hip. Check the lowest skin point on level ground at every key
and halfway between consecutive keys. Keep rotations on the
articulated supports independent of the socket
calculation. The chassis with no walking links can fold its side
panels. Varying poses are approximations.

## Checks

Start with sim-54. Eleven of the twelve rides differ, totaling
4,048 live states. URL0106 matches. Separate static socket placement
from animation changes, including the held root and the constant
corrections. Run all twelve recordings again on the packaged
edition. Compare ordered entries, states, scheduled checks and
views through the cap. Verify the actual delivery independently.
Retain both previous transport recordings and every earlier
combat result. Repeat the four ordinary replays in both orders,
the 229 AI runs and the two longer recordings.
