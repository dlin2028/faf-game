# Support commanders

## Scope and test

Use the unenhanced UAL0301, UEL0301, URL0301 and XSL0301. The
[T06 reads](../reference/fixtures/T06/access.tsv) include each
LOD0 model and the corresponding walk. Resolve the functional
endpoints against the [slot checks](../inventory/attachment-reference.tsv)
and the [FAF declarations](../inventory/attachments.jsonl). Preserve
known missing selectors. Keep the clocks, foot positions, independent
parts, map, orders and controller code. Use only measured controls,
full-cycle aggregate motion constraints and independent motion.
The same models also serve variants. Base-unit tests cannot establish
agreement for their upgrades.

Repeat the [ground attack](2026-12-28-walking-weapons.md#two-approaches)
on the T113 field with one change to the approach. Start the
attacker at (112,16,38), with the close case still at (112,16,74).
Keep UEB1301 at (116,16,82) and the spotter at (104,16,82).
Use the same seed, armies, delays, hold-fire states, attack order
and 220-beat cap. Record the native game and compare ordinary
playback with and without the event observer. Measure shot counts,
first creation and the first reduction of target health. Do not
record time-indexed motion. Confirm the read of each changed path.
Check each state, scheduled report, view and live entry in order.
An approach can finish moving before the first shot. A field with
no projectiles needs its own evidence of attack activity.

| Unit | Close | Approach |
| --- | --- | --- |
| UAL0301 | azure | azurewalk |
| UEL0301 | pod | podwalk |
| URL0301 | coil | coilwalk |
| XSL0301 | arc | arcwalk |

Keep the [sim-46 pod attachment](2026-12-28-walk-supports.md#uel0301)
and its movement. Repeat T114 with special attention to final1.
Verify that the previous 59,875 matching entries remain equal.
Repeat the weapon cases, longer reads and settings sweep before
publishing any change.

## Rest controls

Two specification reviews on 28 December checked the
[T01 providers](../reference/fixtures/T01/pins.tsv) and the mount
precedence in T06. Use the [functional joints](../inventory/support-arms.json)
with the [walking weapon convention](2026-12-28-walking-weapons.md#weapon-controls).
Divide each parent-relative displacement in world units by the
unit's decimal scale. Round distances and WXYZ components once
to binary32. Do not normalize the stored rotation.

| Unit | Main yaw, pitch, sight | Rack, exit | Builder yaw, pitch, aim | Main range |
| --- | --- | --- | --- | --- |
| UAL0301 | 3, 14, 19 | 14, 19 | 3, 13, 18 | 1 to 30 |
| UEL0301 | 3, 15, 24 | 17, 24 | 3, 16, 23 | 1 to 25 |
| URL0301 | 3, 29, 41 | 29, 41 | 3, 28, 0 | 1 to 25 |
| XSL0301 | 2, 6, 14 | 6, 14 | 2, 5, 13 | 1 to 25 |

Use the native aim controller at precedence 10. All four primary
guns turn at 180 degrees a second and pitch at 90. None requests
a walking branch exclusion when acquiring a target. On UAL0301
and UEL0301 the guns use the left arm despite the weapon labels.
Keep the right arm available for building. UEL0301's native slide
at 17 takes outlet 24 with it. Its local Z goal is −.7 model units
at precedence 11. After one tick it returns toward zero at .875
model units per second. Keep slots 0, 3, 18 and 19 identical to
sim-47. The eye point at 9 belongs to the torso.

URL0301 builds with the root as the aim point and uses 40 as a
stationary effect. The NaniteMissileSystem enhancement enables
the launcher that aims through 39 on 24 but fires through 38 on
23. XSL0301 uses 14 for both overcharges. Its separate manual
missile needs the Missile enhancement and ammunition, and exits
through 15 under 7. Do not enable these channels on a base unit.

Reuse the authored geometry and leg bindings. For each assembly
retain the slot count. Check the previous parent and label before
placing an endpoint. Reject any occupied slot. Use the listed
parent relationships for every control. Keep the other joints
and their labels. Rebase their direct connections to the new
controls to preserve their independent rest positions. Leave
local leg segments connected to their own parent. Use the
updated leg origins in the walks. Initially keep the project's
existing sway relative to the new torso position and orientation
and the unchanged UEL0301 pod motion. Compare both approaches
before changing any independent swing. Require both encoders to
produce identical models, actions and an unchanged file inventory.

## Approaches

With the new mounts, all four close recordings match. The first
two projectile entries still differ on each approach. On azurewalk
both versions create the first projectile at beat 83. The reference
removes it at 100 without a target health change. The next shot
changes target health at beat 104. The candidate changes target
health at 95. Treat this as a launch geometry problem. Do not
change the order, damage, aim or projectile code.

The walking controller runs from leaving Stopped to entering
Stopped. A single motion flag on the first observed projectile
tick cannot establish when the controller released the arms.
Use the [sim-46 rotation convention](2026-12-28-walk-supports.md#walking-controls).
Keep the six leg tracks first. The observations used here are
full-cycle means and half spans, excluding the repeated endpoint,
before aim, recoil or building. The independent design uses
rounded offsets and a common weight transfer. It makes no
assumption about the phase of a reference motion.

Let a be one turn over the clip, s = sin(a), c = cos(a),
h = cos(2a) and b = sin(2a). The table gives all added tracks
in order. For each, add XYZ in the parent's axes in world units.
Convert by the same scale as the rest frames. Apply the listed
yaw, pitch and roll in degrees after the local rotation, in
Y, X, Z order. A dash means zero. Repeat the first pose at the
end. Check the joint names, immediate parents, timing and
uniqueness of every track. Preserve the rates already provided
by the engine.

| Unit | Slot | XYZ | Yaw | Pitch | Roll |
| --- | ---: | --- | ---: | ---: | ---: |
| UAL0301 | 0 | .042s, −.040 + .034h, −.013 + .045b | −5.38s | −.61 + 1.53h | 2.41s |
| | 3 | — | −2.9 + 5.3s | 4.4 − 1.8h | .3 − .8s |
| | 6 | — | 4.60 | −.44 | −.58 |
| | 7 | — | 1.84 | .96 | .63 |
| | 12 | — | .06 | −.08 | .02 |
| | 13 | — | — | .33 | — |
| | 14 | — | — | −.90 | — |
| UEL0301 | 0, 3 | Use both sim-46 pod tracks unchanged | | | |
| | 6 | — | −23.30 | 7.46 | 2.26 |
| | 7 | — | 21.32 | −21.91 | 2.28 |
| | 9 | — | −5c | −.11 | −2.5s |
| | 13 | — | −.06 | −7.55 | −.07 |
| | 14 | — | .01 | 4.87 | .01 |
| | 15 | — | .26 | −8.05 | −.01 |
| | 16 | −.0009, −.0036, −.0004 | −.01 | 5 | — |
| | 17 | −.031, .025, −.018 | — | — | — |
| URL0301 | 0 | 0, −.129 + .036h, −.148 + .011b | −.25 − 1.41s | 16.48 + 1.91h | .02 + .11s |
| | 11 | — | 12.49 | 8.09 | −1.67 |
| | 12 | 0, .0092, −.0197 | −3.50 | −19.02 | −.68 |
| | 17 | — | −.07 | −.85 | .28 |
| | 25 | — | −.33 | −2.50 | .99 |
| | 27 | — | −.04 | −21.28 | 1.30 |
| | 29 | −.00003, −.00374, −.00392 | 1.21 | 2.42 | .11 |
| XSL0301 | 1 | 0, −.046 + .062h, .013 + .035b | −2.3s | −3.5 + 3.5h | −.2 + 4s |
| | 2 | 0, 0, .017 | 10.2s | .5 − .4h | −.1 − 4.2s |
| | 5 | — | −7.9s | −3.4 + 2.5s | 1.1s |
| | 6 | — | .1 − 8s | 4 − 2.5s | −.6s |
| | 7 | 0, .044 − .012h, 0 | .5 + .1s | 2 − 3h | .3 − .2s |

Keep the slots omitted from this table at their linked local rest
pose unless the native controllers move them. In particular, keep
UEL0301 socket 19 under 3 and let the XSL0301 launcher ride on 7.
Use no additional mount for a projectile already carried by its
parent. Check the residual differences on the complete recordings.

## Skin assignments

The first arm trial retained the earlier visible arms. A joint can
move correctly while still driving the wrong parts. In the trial
XSL0301 has a weapon at negative X but its gun geometry at positive
X. URL0301's visible gun arm follows the optional launcher while
the housing above its head follows the firing arm. Correct the
bindings on the four linked assemblies. Keep the independent hull,
leg shapes, palette and plates. Let the connection lengths and sides
of the independent arms follow their controls. Leave the other
assemblies and detail levels unchanged.

| Unit | Gun shoulder, pitch, bore, exit | Builder shoulder, pivot, tip |
| --- | --- | --- |
| UAL0301 | 7, 14, 14, 19 | 6, 13, 18 |
| UEL0301 | 6, 15, 17, 24 | 7, 16, 23 |
| URL0301 | 11, 29, 29, 41 | 12, 28, 40 |
| XSL0301 | 6, 6, 6, 14 | 5, 5, 13 |

Use each control's rest position in model axes. Mount the joint
housing between the torso and the shoulder on the same side as
the outlet. Fit the upper link to the pivot. Where the shoulder
is the pivot, omit the upper link. Fit a tapered casing from the
pivot toward the outlet. Carry the barrel and front ring on the
bore so the native recoil motion travels with it. The last cap
is centered at the exit. Use a contrasting point and two open
jaws on the construction side. Keep the upper URL0301 housing on
16 with separate channels from 23 to 38 and 24 to 39. It must
not follow the gun arm. Do not draw a second arm using the former
turret recipe. Reject a crossed or degenerate branch. Check the
output of both encoders and the actual geometry attached to each
joint. Preserve all four combat results and their approach scores.

## Leg contact and foot placement

A first geometry check found a planted URL0301 foot tilted by over
18 degrees and a contact below the ground. The hip animation used
an absolute local rotation under a newly tilted root. URL0301 also
crossed the foot labels, and XSL0301 bypassed its pelvis. Use
the same T01 providers and T06 footfall calls for the following
functional constraints. Only the terminal point is measured. Keep
the independent proportions and determine knee flexion analytically.

| Unit | Foot | Parent path from 0 | Rest XYZ in owner axes | Walk Y range |
| --- | --- | --- | --- | --- |
| UAL0301 | Left | 1, 4, 9 | −.1780684, .05001485, −.0532121 | .04936 to .2458 |
| | Right | 2, 5, 10 | .17815682, .05001482, −.0532121 | .04962 to .24616 |
| UEL0301 | Left | 1, 4, 11 | −.28501493, .05862597, −.30745676 | .05745 to .17859 |
| | Right | 2, 5, 12 | .1934927, .05862609, −.30745673 | .05740 to .17859 |
| URL0301 | Right | 1, 4, 14, 20 | −.2110451, .1038537, −.05216257 | .09381 to .31213 |
| | Left | 2, 5, 15, 22 | .2110657, .1038514, −.05213386 | .09498 to .30148 |
| XSL0301 | Left | 1, 3, 8, 10 | .2277652, .1047064, .0742447 | .10575 to .29162 |
| | Right | 1, 4, 9, 11 | −.2293877, .1047064, .0742448 | .10473 to .29123 |

Positions and cycle bounds use world units. The detector watches
the left contact then the right at precedence 99. Check entry below
owner Y .1 and reset at or above .1. Only XSL0301 supplies foot
planting arguments. Use 10, 8, 3 and 11, 9, 4 for the foot, knee
and hip, with straight legs enabled, maximum fall zero, precedence
10. Keep that work in the engine. The bounds describe the action
alone and exclude terrain, planting and the repeated endpoint.

### Independent solver

Seat the soles at the measured X and Z. Support the raised markers
on the existing shoes. Add clearance equal to any drop between the
rest height and the bottom of the range. URL0301 has separate
ankles at 14 and 15. Place each at the center of its existing ankle
fitting and let its watched marker travel with it. Place the two
XSL0301 hips under the pelvis, preserving their rest locations.

Keep the independent alternating stride. Use the leg's existing
forward travel limit and sine for reach. Use the square of the
positive part of the cosine to move from low to high. Compute
the foot goal in owner coordinates. Transform the hip by its
moving parent. To avoid stretching a link, move the hip along
the line to the ankle only as needed to keep the distance within
the two link lengths' difference and 98 percent of their sum.
Keep a small clearance at the folded limit. Solve the knee by the
cosine rule in the plane containing that line and the forward
axis, bending forward. Rotate each bind segment onto its solved
direction by the shortest rotation. Express the hip relative
to the parent's current pose and the knee relative to the thigh.
Counterrotate the shoe to leave the sole horizontal.

Reject a missing or duplicate leg binding, zero length segment
or singular bend plane. Check each encoded key including closure,
both sides, clearance and angle. Require the capped replay streams
to preserve the gains of the first arm trial.

### Shin clearance

On UEL0301 the heel sits well behind the knee. On the first
independent assembly the lower rim of the shin extended through
the shoe. Keep the same pivot and marker. Seat the metal beam
.085 of body height above the base instead of .075. Check
the lowest transformed vertex of both shins at rest and at
every encoded key on all four walkers. Keep it above ground.
