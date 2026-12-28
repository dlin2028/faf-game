# XSL0401 turn in place

Use the [six heavy walker recordings](2026-12-28-heavy-walkers.md).
The aircraft target in giantair lands before the late shots.
Treat the anti-air volleys and subsequent ground fire separately.

## Distinguishing the weapons

Two specification observations and the independent instrumented
run on 28 December identify the change at the left arm. The
shooter stays in place. Its walk animator runs while turning.
Sample the target, alignment and permission signals before the
task waits for its next tick. These values may change within a
tick. Check the actual projectile arrivals independently.

| Action | Reference | Sim-63 |
| --- | ---: | ---: |
| Right battery loses target | 70 | 70 |
| Right battery loses alignment | 71 | 71 |
| Eye and right arm acquire | 81 | 81 |
| Walk animator present and running | 82–86 | 82–86 |
| Left arm acquires | 84 | 84 |
| Right arm aligns | 84 | 84 |
| Eye aligns | 85 | 85 |
| Right loses and regains alignment | 87, 88 | 87, 88 |
| Left aligns and can fire | 88 | 89 |
| Left projectiles appear | 88, 91 | 89, 92 |

The left arm has no charge delay. In the independent walk it
uses two full upward pitch steps on returning to rest and needs
a further correction. The declared pitch speed is 90 degrees
per second. The arm's position during walk can therefore change
the launch even after the walk has ceased. Keep the original
turntable and pitch controls, limits and speed. Do not change
target selection, flight, movement detection or the clock.

The eye is the sole weapon slaved to the body. Rotation
can activate horizontal motion in scfa-re without a waypoint.
The first alignment difference occurs after the turn.
The two left-arm projectiles are the first differences.

## Load exchange

The eye controller can turn the hull to a target without a
waypoint. The engine treats a turn as motion even if the
shooter does not translate. Keep the usual walker animator and
its short activation on the landing test.

Whole-cycle measurements show that hand heights follow the
pelvis but oppose the height of the higher foot. Each hand
has two vertical excursions per walk. The left hand moves
forward with the right foot, the right with the left. Each
has one forward excursion. The two oppose one another. Forward
extension on the left accompanies positive pelvis roll, on the
right negative roll. Neither is strongly associated with pelvis
yaw or forward displacement. Shoulder and elbow pitch each
have one dominant cycle on both sides.

The independent gait uses a cosine to lift the right foot and
its opposite for the left. Apply a vertical load of minus the
cosine of twice the leg angle to the pelvis and both hands.
This puts the higher foot opposite the raised hands while
retaining the existing heights, reach and cadence. Keep the
leg targets and existing elbow planes. Check the launch and
state comparison before changing the other axes. Verify the
contact counts, hand travel, flight and all six recordings.
Do not derive a walk phase from the time of a shot.

The input also controls a small pitch adjustment of ±.31
degrees. Isolate the vertical displacement before keeping
the pitch attached to the same load. The vertical change
alone recovered the firing and destruction times.

## Elbow travel

An alternative coupled hand extension to pelvis roll and
same-side foot lift. This experiment increased the RMS error of the
half-ranges to .05265 and delayed the first hit on approach.
Keep the earlier reach. At the two elbows its lateral travel
exceeds the observed half-ranges by .0847 and .0710 units.
Solve the elbows on a vertical plane. The left shoulder and
elbow have lateral centers 1.1849 and 1.4573, and half-ranges
.12310 and .09437. On the right use −1.1895 and −1.4732 with
half-ranges .12456 and .076801. Preserve the independent
hand and shoulder centers.

Let the elbow move in proportion to the shoulder's sideways
travel. Use three quarters on the left and five eighths on
the right. Account for the resulting lateral separation when
computing the projected upper and lower link lengths. Intersect
the two circles in the arm's vertical plane and choose the
intersection nearest the existing bend guide. Preserve the
full link lengths and neutral wrist rotations. Check the arm
ranges, foot and knee clearance, firing time and target damage.
Retain the improved height without this constraint if the
intersection fails or introduces a regression.
