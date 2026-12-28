# UEF scout and tank

Use the [V2 control rules](../v2/README.md) and
[vehicle measurements](../inventory/vehicle-controls.json). Keep six slots
in the existing order on the loaded UEL0101 detail-zero model.
No action was loaded on either observed approach.

## Scout

The 28 December specification review used the pinned reference
setup and the existing [T03](../reference/fixtures/T03/pins.tsv)
and [T07](../reference/fixtures/T07/pins.tsv) recordings. In both,
the scout's body, velocity, target, target position, alignment and
readiness agreed with sim-72. Aim diverged on the tick after
target selection. Each of five observed projectiles traced back
to its launcher's muzzle at the preceding script sample when its
first reported velocity was subtracted from its first position.
Their lifetimes account for all 40 unequal army 1 entries in the
observed windows.

| Game | First shot | Shooter and target | Unequal intervals |
| --- | ---: | --- | --- |
| T07 | 1,108 | Scout 14 to URB1103 | 1108–1117, 1128–1135, 1148–1152 |
| T03 | 1,378 | Scout 11 to URB1102 | 1378–1387, 1398–1404 |

Each record gives slot, immediate parent, exact selector, unscaled
parent-local XYZ and WXYZ. Round once to binary32. Apply the .08
display scale to translation in playback only. Retain the small
root rotation and both opposed horizontal offsets on the weapon
path. Do not center the exit vertically. Reject a changed parent,
name, count or local frame.

Drive yaw on 1, pitch on 2 and MainGun launch on 5. The engine
selects the target, updates both controllers and constructs the
TDFMachineGun01 projectile. Leave cadence, trajectory and aim
entirely to it. The transport lookup in T16 case 007 selects 3.
Emitter lookups use 3 and 4. Neither is a weapon joint.

Keep the independent chassis. Lower its roof to expose the new
yaw bearing. Fit a swiveling housing and pitch cradle to the two
pivots, with a short barrel ending at 5. Limit weights to 0, 1
and 2. Keep lower detail and other vehicles unchanged.

Verify both writers and the signed components at each point.
Check that the static frame projects to the recorded scaled
coordinates. Compare the existing recordings without observation
hooks, including the whole state and check histories, first
difference, missing rows and outcomes. Retain earlier editions.

## Tank

With just the scout corrected, the first unequal shot in each
recording belongs to UEL0201. Keep its seven selector slots.
The same reviewer observed MainGun launching TDFGauss01.
The turret at 1 yaws, the barrel at 2 pitches and recoils,
and 6 supplies the launch position. Keep the retained slider
on 2, with no additional action. At binary32 scale .07 use the
same local frame rules as above. Preserve the negative barrel
offsets and the small rotation terms at 0, 1 and 2.
The [T16](../reference/fixtures/T16/README.md) passenger calls in cases 003 and 007 select AttachPoint
at 5. T03 also uses both exhaust selectors at 3 and 4. Keep
the positive local X on Exhaust_Left.

| Game | Shooter | First unequal beat after the scout | Projectile | First unequal check |
| --- | ---: | ---: | --- | ---: |
| T07 | 33 | 1,726 | 10000043 | 2,000 |
| T03 | 11 | 2,056 | 10000000 | 2,500 |

For a targeted test identify the shooter directly. Its current
target can be absent on the launch tick, as in T07 at 1,726.
The observed muzzle positions follow the measured rest chain,
aim and the live slider. Both providers reproduced all 440
positions and forward vectors when evaluated with their own
inputs. No tank action was read during those observations.

Use a longer yaw housing between the rear pivot and the lower
barrel bearing. Keep weights on the same three mechanical slots
as the scout. Check visual clearance, the signed bind frames,
the launch at the current aim and the native replay stream.
Do not introduce any field, shooter or time conditions.

## Verification samples

The [launch table](../v2/data/vehicle-launches.tsv) covers five
scout shots, two tank shots and eight further tank recoil samples
from the same review. Use the [vehicle tests](../../tests/vehicle-mounts.test.mjs)
to check the parent chain and projectile origins. Across both
providers the scout survey covered 688 position and direction
pairs and the tank survey covered 440.

Each tick identifies the script sample. Read vector components as
space-separated binary32 words in hexadecimal, positions in XYZ
order and quaternions in WXYZ order. Aim angles are radians. The
slider moves along model Z before display scaling. Muzzle XYZ and
forward XYZ were observed directly. World WXYZ is a prediction.
For launch rows subtract the first velocity in world units per
beat from the first reported position. A dash marks an observation
without a launch. These samples serve only as test expectations.
