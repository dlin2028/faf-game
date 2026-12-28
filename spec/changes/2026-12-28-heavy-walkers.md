# Moving weapons on XRL0305 and XSL0401

## Decision and test

Resolve three [absent selectors](../inventory/attachment-reference.tsv).
XRL0305 needs the submerged outlet on slot 17. XSL0401 needs the
barrels on 21 and 24 between the anti-air turntables and their
muzzles. The [T06 access results](../reference/fixtures/T06/access.tsv)
also confirm both LOD0 meshes and both walks in final3 and final4.
Use only the existing nine FAF 3840 packages and generated content
at runtime. Preserve earlier editions and the four short replay
results, including every previously matching entry in final4.

Repeat the [walking weapon setup](2026-12-28-walking-weapons.md#two-approaches)
on the T113 field. Keep the ground target and spotter. Move only
the approaching attacker's start to (112,16,16). Use the same
aircraft case with XSL0401 in place of XSL0104. For the submerged
attack place XRL0305 on Seabed at (112,4,172) and its UES0103
spotter on Water at (100,12,190). The target is UES0302 on Water
at (112,12,192). Spawn the attacker, spotter and target in order.
Hold all three, wait three ticks, release the attacker and issue
the attack. Leave the target and spotter on hold. All cases stop
at beat 220.

| Attacker | Test | Action | Reference projectiles | First beat | First target health loss |
| --- | --- | --- | ---: | ---: | ---: |
| XRL0305 | spike | Close | 52 | 13 | 16 |
| XRL0305 | spikewalk | Approach | 16 | 155 | 165 |
| XRL0305 | deep | Seabed | 12 | 10 | 38 |
| XSL0401 | giant | Close | 14 | 10 | 13 |
| XSL0401 | giantwalk | Approach | 18 | 92 | 107 |
| XSL0401 | giantair | Anti-air | 17 | 13 | 30 |

The reference recorder and ordinary and instrumented players
agreed on 1,326 states, 30 checks and 15,426 live entries.
The standard event observer stops at tick 218. A final read at
219 confirmed the twelfth XRL0305 torpedo on both recordings.
These are creation counts from the attacker. They establish
firing and health changes. Only the declarations and the
controller paths identify the relevant slots. The attacker
never reported movement when the observer saw a launch.

Sim-48 differs on 932 states and 18 checks across the six cases.
Each case first differs on the first projectile beat. Compare
all four streams on every case after replacing the controls.
Preserve the earlier projectile, support and settings results.
Check the two longer games and report early termination separately.

## Static controls

Use [these functional frames](../inventory/heavy-mounts.json)
with the [same units and quaternion order](2026-12-28-support-commanders.md#rest-controls).
The 28 December review checked the original unit archive and both
FAF packages against [T01](../reference/fixtures/T01/pins.tsv).
All 315 components round trip to binary32. Leave the unlisted
slots available. Preserve the upper and lower case in all names.

| Weapon | Yaw, pitch, aim | Rack, exit | Degrees per second, yaw and pitch |
| --- | --- | --- | --- |
| XRL0305 gun | 2, 18, 18 | 2, 18 | 90, 60 |
| XRL0305 torpedo and interception | — | 2, 17 | — |
| XSL0401 eye | 8, 8, 8 | 8, 8 | 70, 70 |
| XSL0401 left arm | 11, 15, 25 | 25, 25 | 90, 90 |
| XSL0401 right arm | 12, 17, 26 | 26, 26 | 90, 90 |
| XSL0401 left anti-air | 16, 16, 29 | 21, 29 | 180, 180 |
| XSL0401 right anti-air | 18, 18, 30 | 24, 30 | 180, 180 |

Use the existing aim controllers at precedence 10. The underwater
racks require Seabed and have no aim controller. The torpedo
salvo requests two uses of 17 at an interval of .8 seconds.
Interception requests the single listed muzzle without a delay.
Keep the XSL0401 eye under the pelvis. Both anti-air batteries
travel with the shoulders. Each uses three launches .4 seconds
apart. Keep the charge manipulators on 22 and 23 separate from
the right hand exit. They are siblings under 17. Use Top_Claw
and Bottom_Claw on independent pivots 78 percent of the way to
26 in local coordinates with a vertical spread of ±.17 units.

## Walk and contact constraints

Use the existing winning XRL0305 walk from the FAF units package.
It runs for 39 intervals over 1.3 seconds at declared rate 1.5.
Give the four leg chains their functional names under torso 1.
The four movement effects terminate at 14, 13, 12 and 11. They
have no foot strike or planting request. Both weapons inherit
the torso's lateral travel through turret 2. Its measured X
half range is .092226 world units. Keep the outlets free of
additional tracks.

XSL0401 uses the independent action over 120 intervals in four
seconds at declared rate 1.6. Keep both native clocks and the
start and stop transitions. The following cycle summaries exclude
the repeated endpoint, controller activity, planting and terrain.
The measurements use owner-relative world units. No source
key or phase-dependent measurement belongs in this procedure.

| Slot | Mean XYZ | XYZ half range |
| --- | --- | --- |
| 8 | -0.0084139, 6.8775, 0.95051 | 0.2206, 0.073499, 0.036363 |
| 16 | 1.8432, 6.4651, 0.2115 | 0.16772, 0.19933, 0.19967 |
| 18 | -1.9235, 6.3517, 0.15141 | 0.16711, 0.25069, 0.17488 |
| 25 | 1.7241, 4.3696, 3.2334 | 0.0028212, 0.24926, 0.26386 |
| 26 | -1.5508, 4.4346, 3.5658 | 0.0013666, 0.24896, 0.26186 |
| 27 | -0.70715, 0.53175, -0.31364 | 0.0066701, 0.61218, 2.1544 |
| 28 | 0.7536, 0.54525, -0.14533 | 0.0099767, 0.54451, 2.1826 |
| 29 | 2.1163, 6.4717, 0.19369 | 0.16772, 0.19933, 0.19967 |
| 30 | -2.1951, 6.4356, 0.11271 | 0.16711, 0.25069, 0.17488 |

Use right 27, 9, 3 and left 28, 10, 4 for the foot, knee and hip.
Planting runs at precedence 10 with straight legs and maximum
fall −.25. The detector at precedence 99 watches the right foot
first. On Land each marker entering owner-relative Y below .1
requests 3,500 damage within radius one, excluding friendlies.
It rearms at or above .1. Leave this to the existing engine.
Keep the marker separate from the underside of the shoe. The
right marker ranges from −.0558862 to 1.16848 and the left from
−.0146085 to 1.07441 before planting. These heights alone
cannot establish a live damage event.

## Independent design

Keep the generated slot counts of 19 and 31. Give XRL0305
four short angled supports in two pairs. Draw each rail from
its hip to the bend and from there to the end marker. Mount the
hull on 1 and a concentric saddle on 2. Connect the facing gun to
18, with the side port on 17. Let the existing action bind the
four chains without another generated clip. Neither of the other
turret slots is an exit requested by these weapons.

Give XSL0401 a segmented chassis above a low pelvic ring, fixed
shoulder braces, two independent long arms, short shoulder guns
and broad skid shoes. Use joint centers for the connectors and
the actual outlet for the far cap of each barrel. Give the right
charge pieces independent pivots relative to 17. Keep the eye at
8. Weight each moving segment to its own driver. Move successive
rear vanes forward by .011 body lengths along the sloping armor.
End the barrel sleeves inside the illuminated tips so the forward
cap of each sleeve stays behind the glowing face. Keep the project's
existing palette. Only change the highest detail mesh and
the walk. Preserve other actions and deployment behavior.

For the independent walk, make one complete turn in four seconds.
Use a twice-per-turn rise around .123 world units with .072
amplitude on the pelvis. Move it forward .078 with a .04 swing.
Add a twist of about five degrees and a three-degree lean. Use
opposed steps on a sine arc with the forward reach taken from
the observed whole-cycle bounds. Keep the shoes level and the
marker spacing fixed. Lift each marker with a half cosine between
its bounds, using a small quadratic correction for unequal stance
time. Use the right leg first and the opposite leg half a turn
later. This choice sets an independent phase.

Solve each leg down to the ankle, holding the ankle-to-marker
offset fixed. Bend the knee forward, then the next hinge back.
Use two triangle solves. Increase the effective knee-to-ankle
span if the thigh would otherwise have to stretch. Limit travel
at reach, keeping both soles clear. Seat the ankle brace inside
the upper shoe plate and taper the last hinge link to keep the
rim above the floor through the independent motion. Preserve segment lengths
and local translations. Convert each solved direction to a
rotation relative to the joint's parent. Do not add a track
on either foot marker.

Use an opposing forward swing on the arms, each about .26 units
from the center. Add a vertical excursion of .25 around the
measured hand heights and stabilize lateral displacement. Solve
the elbow as a two-link bend from the moving shoulder to the
outlet. Keep the anti-air pivots with the upper arms and compensate
their tilt independently. Avoid moving muzzle tracks. Preserve the
same key count and close every cycle. Reject duplicate tracks,
a broken or missing branch, nonfinite results and occupied new
selectors. Check actual firing after both approaches and all six
attacks with the unchanged orders. No timing or damage changes
belong in the model.

## Arm guidance

The first independent solve leaves the elbow plane and the twist
around each link underdetermined. It brings the six cases to 87
differing states, but the left shoulder yaw averages .97 degrees,
the right shoulder roll −3.4 and the right anti-air elevation
−2.82. Use the following rounded whole-cycle local means as
neutral rotations. Compose yaw, pitch and roll in that order
after each joint's rest orientation. These measurements describe
the unopposed walk alone.

| Slot | Yaw | Pitch | Roll |
| --- | ---: | ---: | ---: |
| 11 | 5.54 | −8.36 | −1.85 |
| 12 | 6.55 | −16 | −7.55 |
| 15 | −.48 | −3.65 | .1 |
| 16 | −1.41 | .6 | 9.19 |
| 17 | −.48 | 2.98 | −.15 |
| 18 | 2.07 | .87 | −17.26 |

Use the direction from mean shoulder to mean elbow as the bend
guide. It is (.272, −1.023, −.47) on the left and (−.284, −1.094,
−.225) on the right, in owner axes. Start from each neutral rotation
under its moving parent. Apply the shortest rotation that directs
the link toward the solved endpoint. Keep the anti-air sights
near their neutral world orientations during the swing. Keep
the same independent phase, hand displacement, leg motion and
clock. Retain the change only if the aggregate results improve
without costing exact replays or checks.
