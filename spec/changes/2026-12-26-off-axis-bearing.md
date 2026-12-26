# Fixed seat for the URL0001 bearing, 26 December 2026

The existing generated mount places its setback on a rotating lens. In the published synthetic construction observations the error changes direction with a turn. The two opposite quarter turns put the beam at approximately the same forward distance and separate its lateral positions by twice the F6 setback. Treat the setback as a fixed offset to the yaw axis. Keep the collar's forward reach on the yawing side.

Use the two existing small pitch corrections on the fixed side in their previous order, at the base and the torso. A local turn now rotates about the pitched vertical. This couples the transverse components of the beam's quaternion to the amount of turn even for a stationary commander. Folding the two corrections into one produces different binary32 answers on the earlier zero-turn headings.

Keep the chain 0, 2, 5, 7. The table expresses local translations in world units, each divided by 0.16 and rounded to binary32 on export. Rotations have scalar component 1 and only an X component in units of 2⁻²⁵.

| Slot | X | Y | Z | X trim |
| --- | ---: | ---: | ---: | ---: |
| 0 | 0 | 1.32288 | 0 | 8 |
| 2 | −0.0000004 | −0.15688351 | −0.05862623 | −5 |
| 5 | −0.00329401 | 0.48700339 | 0.08614575 | 0 |
| 7 | 0 | 0.091053434 | 0 | 0 |

For a small X pitch p, the changes to Y and Z are −pZ and pY to first order. First rotate the old lens vector by twice the old collar trim. Assign its X and Z to the fixed seat, compensate for the base pitch and keep the vertical lift on the lens. Compensate the collar reach for the combined pitch. Round in model coordinates and check the result after scaling back. The collar Y needs one additional model step at this scale, since the lower choice loses an output step at higher elevations. The lens is vertical in its parent's coordinates. Its remaining horizontal correction at zero turn is below two hundred-millionths of a world unit.

Keep the construction origin at the existing height. Rebase the other direct torso children to keep their neutral attachment positions. Carry accumulated pitch through the inverse bind matrices. Keep the original visible vertex positions, triangle order, skin assignments, names, parents and clip bytes. A clip that writes an absolute torso transform can override the fixed seat during movement. No motion behavior is inferred here.

Validate both detail levels against every prior stationary sample in T27 training, supplement and angles, the helper heights in T30 primary and level, and the unchanged T34 beam rows. For the twenty changed T34 samples use the published F6 horizontal direction relative to the commander as a conditional yaw input. Count exact signed words separately for position and orientation, with full failures retained. This is a geometry test. Public direction has already been rounded, and a changed pivot can also change the aim selected by a controller. Only independent native trials can decide whether the same directions occur and whether the native controller composes yaw on this side of the authored trim.
