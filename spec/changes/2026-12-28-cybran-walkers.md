# Cybran rocket launcher and four-foot walker

## Scope and inputs

[T06 final3](../reference/fixtures/T06/actors.tsv) uses DRL0204
and XRL0403. Supply a 23-slot LOD0 model for DRL0204 and both
walks. XRL0403 uses the XRL0404 model from the pinned FAF 3840
`units.nx2`. Its root is XRL0403. Leave that package in place.
Do not add a substitute mesh, wake, fold or unfold.

The [rest controls](../inventory/cybran-legs.json) give slot,
parent, case-sensitive name, parent-relative XYZ in world units
and WXYZ. Divide XYZ by the listed scale, then round each result
once to binary32. Round rotations directly to binary32. The
independent specification review checked all 357 components
in 51 controls and all 45 [T06 lookups](../reference/fixtures/T06/model-queries.tsv).
Only `Missile_Turret` missed in that trace. Both that name and
`Missile_Muzzle` are absent in the [selector inventory](../inventory/attachment-reference.tsv).
The review used the [T01 inputs](../reference/fixtures/T01/access.tsv),
FAF 3840 unit declarations and controllers, and the pinned
scfa-re playback, planting and collision rules.

Use the [existing clocks](../reference/animation-timing.tsv).
The speed-scaled walk starts on leaving Stopped. Entering Stopped
destroys the animator. Target acquisition does not mask the walk.
The last sample repeats the first. DRL0204 has 45 intervals over
1.5 seconds at base rate 3.7. XRL0403 has 350 over 35/3 seconds
at rate 3.6. XRL0403 reverses only for a negative dot product
between velocity and facing. The Seabed speed multiplier is 1.25
and the Land value is 1.

Design each stride independently. Use only whole-cycle means,
ranges and event counts from the review. They exclude aim,
terrain, planting, recoil, interpolation and the duplicate endpoint.
They cannot establish the time of an individual step.

## Rocket launcher

The torso at 1 sits under the fixed root. Arm the turret at 7
under the torso, the pitch joint at 13 under the turret and
the three rocket exits under 13. The land controller aims from
22 with yaw and pitch speeds 130 and 100 degrees per second,
a firing tolerance of .1 and no random spread. The rack fires
22, 21, 20 without recoil. Space the exits across X with 22
positive, 21 negative and 20 below both. Ranges extend through
37 world units. Reserve 19 for the passenger attachment under 7.
Bind all 22 other controls. Keep this joint out of the walk.

Use four independently hinged legs. Move the old first hip
away from slot 1 before connecting the deck. Give the torso
a vertical lift near .054 with .030 variation and about .033
fore-and-aft travel either side of center. Balance five degrees
of mean torso yaw with a contrary turret yaw. Use a sliding
mount to absorb most of the deck's forward and lateral motion.
The measured turret rise relative to rest averages .014 and
its forward displacement .032. The barrel has a small fixed
roll near −.36 degrees. Whole-cycle mean exit heights are about
.84 for the upper pair and .68 for the lower outlet. Their
half-ranges are near .023. Use these to check the assembly.

Keep the sight on the turret outside the lower tube. A sight
radius of .048 penetrated the tube rim at zero elevation.
Use .034. Test the independent bind and every walk key at zero
and 45 degrees on level ground. All 59 pieces must stay connected
and no shoe may cut through the ground.

### Knee alignment

Independently aiming both links at their endpoints allowed up
to 30.4 degrees of twist out of the knee plane. Use the same
two-link constraint for both walkers. Turn the upper link
toward the knee, rotate its plane normal onto the solved plane
normal, then bend the lower link inside that plane. Each
rocket runner's hinge pin spans .082 world units on the common
normal, centered at the knee. Keep the feet level. Verify the
relative knee rotation axis is perpendicular to both rest
links. Preserve the deck and launcher motion.

## Four-foot walker

Bind the root, hips and knees and slots 25 through 41 by name.
Of 27 declared tracks, 26 resolve. Omit the unmatched channel
in the independent file. Preserve the gap at 24. The feet, guns,
and center target at 42 must inherit motion. None has its own
track. Use the mean flare offsets for 27–32, about .158 to .176
outward on X, with constant angular offsets. Keep the other
torpedo outlets at rest relative to the body.

Oscillate the root about an offset of (0, −.224, −.056) in
world units. Aim for half-ranges of (.163, .119, .057) with
about 1.53 degrees of pitch and 1.18 of roll. Solve each hip
and knee for a closed foot path with a low supporting stroke
and a high return. Keep segment lengths fixed. The following
whole-cycle measurements are in owner axes before planting.

| Foot, knee, hip | Mean X | Mean Z | Z half-range | Minimum Y | Maximum Y |
| --- | ---: | ---: | ---: | ---: | ---: |
| 9, 8, 7 | 4.41 | 2.33 | 1.94 | .002 | 1.801 |
| 12, 11, 10 | 3.96 | −2.19 | 1.59 | −.045 | 1.242 |
| 3, 2, 1 | −4.40 | 2.35 | 1.95 | .003 | 1.795 |
| 6, 5, 4 | −3.96 | −1.98 | 1.67 | −.045 | 1.243 |

Each foot should make one continuous excursion above 1 per
cycle. Count on a circle and ignore the duplicate key. The
Land solver plants in the listed order at precedence 10 with
a maximum drop of .25. At precedence 99 the detector notifies
on entry below Y .1 and rearms at or above .1. On Land a
notification requests 2,500 damage in radius 1 at the foot
without friendly damage. No Seabed damage is declared.
A high excursion alone does not establish a damage event.

The right and left proton guns use yaw, pitch and exit triples
20/21/22 and 16/17/18. Each fires both outlets, 22 then 23
and 18 then 19, and recoils one unit. Both require above-water
fire, have a firing tolerance of 2 and use .3 randomness. The
air gun uses 13/14/15 with .5 recoil. Do not alter those
rules or shift the torpedo selectors to close the track gap.

## Counterbalance

A first independent stride let the deck lean into its lateral
shift. The two motions canceled at several raised controls.
At the right outside muzzle (22), the X half-range was .058
against a measured .263. The center target should travel about
.237 on either side of its mean. Use the opposite roll and
let the bow rise as the deck moves up. Couple fore-and-aft
displacement to the same load cycle. The mean rear foot height
of .364 also fell below both aggregate measurements (.446 and
.454). Use a longer, smooth rear return. Check these statistics
over the whole cycle only. Recheck the number of entries below
the contact threshold and the high excursion count separately.

## Tracking and contact counts

Two passive repeats counted ten foot notifications in
`mantiswalk`. The right front (3) and left rear (12) each
account for three. The other two feet each account for two.
All live states, checks, views and ordered entries agreed with
the ordinary readings. A count gives no pose at any instant.

The sim-50 model registered one per foot. The first independent
stride reached ten but put three on both left feet. The
counterbalanced version reached only nine. Use a diagonal gait
with the right front and left rear sharing a stroke. Use a
smooth weight transfer between the two diagonals. At peak
clearance the deck rises. Start and end the lateral movement
with zero slope. Check totals for each foot as well as all
four movement envelopes. Do not script contact events.

Two separate observations identified seven attached sound
entities. Before the first shot, right gun tracking started
twice and left gun tracking once. The native controller starts
the loop above an absolute yaw step of .001 radians per update
and stops at or below it. Pitch alone does not trigger it.
The separate firing tolerance is 2 degrees on each axis after
tracking. Starting a loop changes the child list but consumes
no simulation randomness. Leave both controls to the engine.
The target disappeared at tick 138 after five four-shot volleys.
Check that separately from the attachment count.

### Support transfer

The first diagonal stride left its rear feet high at the support
transfer. It gave nine contacts, including only two on the left
rear. The target disappeared six ticks late. Use a longer raised
return on the rear pair, with both diagonals low and stationary
in Y at support transfer. Let the front feet draw in when extended.
Use smooth lateral weight transfer with limited peak speed and
zero slope at each reversal. Count notifications again on the
unchanged approach. The reviewed footfall path does not directly
change shot spread, acquisition or simulation randomness.

The first reach limiter contracted both horizontal axes near
full extension. Front foot X half-ranges grew to about .33.
Keep the track width within its .22 allowance by reducing
fore-and-aft reach first. Reach furthest ahead while the foot
is high. Reject a sliding knee axis or a skipped foot pulse.

## Existing falls

Keep the four [presence checks](../reference/animation-presence.tsv)
and the independent fall recipe. DRL0204's three variants start
on its new root, with 51 samples over 5/3 seconds. Bind the
XRL0403 fall to the retained model's root instead of the first
recognized hip. Use 76 samples over 2.5 seconds. Apply the old
independent translation and world rotation from each new origin.
No live death was observed in the six attack runs.

## Attack recordings

Reuse the [T113 setup](2026-12-28-walking-weapons.md#two-approaches)
with DRL0204 (`pack`) or XRL0403 (`mantis`). For the close land
run spawn the attacker at (112,16,57). For the approach append
`walk` and start at (112,16,8). Use XRL0403 for the
[aircraft and Seabed controls](2026-12-28-heavy-walkers.md#decision-and-test).
Run all six through beat 220. The two reference observations
agreed on 137 projectiles. No new projectile coincided with
a moving attacker in those observations.

| Case | Projectiles | First creation beat | First health loss tick |
| --- | ---: | ---: | ---: |
| pack | 18 | 10 | 21 |
| packwalk | 9 | 128 | 143 |
| mantis | 12 | 10 | 15 |
| mantiswalk | 20 | 66 | 77 |
| mantisair | 14 | 11 | 26 |
| mantisdeep | 64 | 10 | 31 |

Only the two approaches read attacker walks. Compare the close
rocket run before changing the walk. Reject a shared outlet,
lost selector, wrong parent or clock, a nonclosing stride or
a change to the earlier editions. Compare all states, scheduled
checks, views and ordered live entries with sim-50 and the same
six native recordings. Preserve the three exact XRL0403 controls.
Recheck T114, T04, T03, T07 and the earlier combat cases.
