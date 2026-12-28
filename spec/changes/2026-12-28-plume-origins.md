# URL0402 collapse and plumes

Use the [two destruction tests](2026-12-28-experimental-walkers.md#death-and-wreckage).
The private specification review repeated on 28 December 2026
confirms that all 2,569 entries in the Cybran test were retained
with the effect observer active. The first four plumes agree.
Only the later four differ.

## Launches

| Projectile ID in hex | Selector | Slot |
| --- | --- | ---: |
| 10000004 | Right_Leg01_B01 | 7 |
| 10000005 | Right_Leg03_B01 | 9 |
| 10000006 | Left_Leg03_B01 | 4 |
| 10000007 | Left_Projectile01 | 29 |

All four are DestructionFirePlume01. Each selector is a direct
child of root 0. Directions depend on the relative origin of the
selector, normalized and subject to random scatter. The upward
launch displacement is .5 for the hips and −1 for the socket.
Changing the rotation of a hip does not move its own origin.
Keep the hips' local translations fixed and the socket passive.
Keep the loader, controller, effects, random inputs and weapon
data unchanged. The three hips and socket already have their
correct names and positions at rest.

## Travel

Whole-fall measurements of root displacement relative to rest
use parent-local world lengths. Rotations are relative YXZ
angles in degrees. SD denotes population standard deviation.

| Component | Minimum | Maximum | Mean | SD |
| --- | ---: | ---: | ---: | ---: |
| X | −.022171 | .140391 | .096612 | .057611 |
| Y | −.908534 | .343797 | −.480707 | .475621 |
| Z | −.014141 | 2.553547 | 1.652771 | 1.051283 |
| Yaw | −2.90917 | 8.62243 | 4.47834 | 4.12884 |
| Pitch | −14.71513 | 21.10733 | 7.76261 | 14.65327 |
| Roll | −5.74386 | 4.36729 | −1.65489 | 3.29442 |

The sim-65 design advanced .09, fell .68 and changed pitch
by five degrees. Pivot 1 has negligible displacement and the
same angular offset as in the walk. It does not affect any of
these four launches.

## Independent fall

Use two smooth changes of support. Extend the legs and pitch
back under recoil. Release the front pair, skid forward and fold
the body over the front supports. Use one rise over the first
18% of the action and one load transfer from 16% to 48%.
The difference is the transient recoil. Ease both with the
cubic smoothstep. Aim for .34 of rise, .82 of descent, 2.54
of forward travel and a pitch change from −14 to 18 degrees.
Allow smaller displacements where the hull needs clearance.

Turn the footprint with the chassis and let the toes slide.
Use two-link bends in the hip plane, lifting the ends of the
legs enough to clear the surface. Preserve the original number
of links, controls, poses and the playback clock. Use no
measurements at any phase of the fall.

Check the full motion, intermediate floor clearance and closed
leg lengths. Compare destruction and projectile removal times,
target damage, wreckage, state and scheduled checks. Reject
a change that trades previously matching checks or states
for better whole-action measurements.

## Weight transfer

The basic transfer initially leaves hip 7 below the ground.
Limit the descent to .77 world units. This gives more than
.014 world units of clearance with the 18 degree pitch.
The first design carries the chassis forward a little too
far on average and does not rotate far enough. Compare one
second design based only on the aggregate errors. Keep the
same maximum skid and descent.

Extend over one tenth of the action. Use a shorter transfer
between .24 and .44, with a 19 degree forward pitch, 14.5
degrees of recoil, four degrees of roll either way and yaw
between −2.8 and 8 degrees. Let height fall under load a
little earlier than fore-and-aft travel, between .17 and .41.
Select the design on ground clearance, whole-action means
and deviations, and changes in the ordinary runs. Do not
optimize individual release or disappearance times.

The initial lateral correction of −.02 during recoil brought
mean X to .08650, just outside the .01 tolerance around
.09661. Use equal lateral and longitudinal recoil of −.014.
Require the other two mean positions within .02 of their
observed values and a minimum ground clearance of .01
throughout the skid. Repeat destruction and the observer
test after the correction.
