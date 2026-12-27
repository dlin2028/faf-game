# Split the commander launcher and gun transforms

The neutral approximation in [the launch requirement](2026-12-27-counted-launch.md)
restored the ammunition changes and kills. It failed every update of each
missile. Of 37,204 live entries on the UEF case, 79 differed on beats
2116–2194. Of 37,197 on the Seraphim case, 71 differed on 2115–2185.
Both missed the scheduled check at 2150. The observed UEF outlet was
one binary32 step above and one step forward of the reference.
The Seraphim outlet agreed at the sampled precision. Matching a sampled
position alone cannot establish the complete firing transform.

Use the following chain instead of compensating the final points.
It supersedes the restriction to changing two terminal controls, the
earlier neutral fit and the previous recommendation on Body.
A specification reviewer reverified all 19 [pinned inputs](../reference/fixtures/T01/pins.tsv)
and isolated the active parent relationships, orientations, translation
subdivisions and actions. These are gameplay constraints. Retain the
independent artwork, parts and motion design.

## Composition

Rows give the slot, parent, local displacement in world units and WXYZ
rest orientation. Divide XYZ by the stated decimal scale and round once
to binary32. Round each quaternion component once, without normalizing
the serialized quaternion. Use `e = 2⁻²⁴` and identity for blank rotations.
Follow the [linked frame rule](2026-12-27-attachment-frames.md) for
composition and inverse binds. Preserve intermediate additions, including
very small translations. The engine supplies all targeting and action.
No replay, shot, time, heading or world position selects a correction.

### UEL0001 at 0.105

| Slot | Parent | Displacement | Rotation |
| ---: | ---: | --- | --- |
| 0 | −1 | .0012378569, 1.1673814, −.0045090495 | 1−e, e, 0, 0 |
| 1 | 0 | .0003132912, .14287046, .01317038 | 1, 8e, 0, 0 |
| 7 | 1 | .001174126, .4202352, −.2444373 | 2.211221e−12, 1.2675908e−6, −1, 1.744428e−6 |
| 22 | 7 | .0014874083, −.016680222, .074758487 | 3.0908566e−8, 1.3767874e−7, −.7071067, −.7071068 |
| 6 | 1 | −.30264006, .51494707, .018656899 | 1−e, 1.4305115e−6, −.0002229214, −3.188916e−10 |
| 11 | 6 | −.2086384, −.17433413, −.014214287 | 1, −1.9947715e−6, −4.0531013e−6, −8.743086e−8 |
| 16 | 11 | −.15165097, −.37271577, −.010695691 | |
| 26 | 16 | .00059966326, −.00032774448, .9123094 | 1−e, −2.384186e−7, .0002269745, −5.4114945e−11 |

The [T14 contacts](../reference/fixtures/T14/targets.tsv) also see
the following points. Use the same units and rotation convention.
Use the parent's axes for these origins. A contact's own orientation
does not affect its position.

| Slot | Parent | Displacement |
| ---: | ---: | --- |
| 2 | 0 | −.22972522616, .0032083511353, .078653168678 |
| 3 | 0 | .22973999619, .0032083511353, .078653168678 |
| 4 | 1 | 0, .58577812672, .12657444656 |
| 5 | 1 | .30326000333, .51494706631, .018656908572 |

Keep the hatch slider at 12, a sibling of the socket. The right gun
needs the separate elbow support at 11. Omitting it and rebasing the
shorter chain loses a step in the upright Y coordinate. Its neutral
position at (64,16,80) should be within one binary32 step of
(63.3388176,17.2778225,80.9145508).

### XSL0001 at 0.05

| Slot | Parent | Displacement | Rotation |
| ---: | ---: | --- | --- |
| 0 | −1 | −7.806535e−10, 0, 0 | 1−e, e, 0, 0 |
| 1 | 0 | 1.561307e−9, 1.438, −6.2856975e−8 | |
| 3 | 1 | 0, .04383011, −8.940697e−9 | |
| 19 | 3 | −.015454102, .51910963, −.27854888 | .7071067, −.7071068, 0, 0 |
| 8 | 3 | −.46209993, .4187007, −.032876757 | |
| 12 | 8 | −.0021038055, −.28536835, .026566362 | |
| 21 | 12 | −.039761448, −.09114666, 1.0265891 | 1, 4e, 0, 0 |

Replace the first unused lug with Body. Keep the visible upgrade on 6
separate from the firing path. Keep the left construction arm on its
existing side as in [T37](../reference/fixtures/T37/x1-play.md).

### URL0001 at 0.16

[T11](../reference/fixtures/T11/README.md) attack3 first changes the
parked collision beam and the gun during a stationary engagement.
The torso drives yaw, 15 pitches, and 22 gives both aim and release.
Use the [stationary base and pitch trims](2026-12-26-stationary-trim.md)
on 0 and 2. Keep the construction reference at 0 and the independent
construction arm. The parked beam is a child of 2, beside the head.
Keep the original independent collar geometry off the beam path.

| Slot | Parent | Displacement | Rotation |
| ---: | ---: | --- | --- |
| 0 | −1 | 0, 1.32288, 0 | 1, −5e/2, 0, 0 |
| 2 | 0 | −3.93320879e−7, .0320626831, −.0586262941 | 1, 4e, 0, 0 |
| 7 | 2 | −.00329402775, .389110718, .0861457729 | |
| 10 | 2 | −.31659477, .53589996, −.1427993 | |
| 15 | 10 | −.20001883, −.4380452, −.018277569 | 1, −3.2584137e−7, 0, 0 |
| 22 | 15 | −.0012712097, .08651947, 1.1308162 | |

Check the 176 [T27](../reference/fixtures/T27/bearing.md) stationary results.
The direct path also needs a movement test. A diagnostic prefix of
T07 isolated the first change to this unit moving from tick 60 to
102, then building. Its beam changed at 62 and two helpers at 107.
The model alone changed the beam. The walk also changed helpers.
Of the tested model and walk pairs, only replacing both reproduced
the entire measured difference in the combined provider. Do not
infer moving agreement from the stationary fix.

### UAL0001 at 0.018

The right gun uses torso yaw and pitches the rack at 15. It fires
from 23 through 17. Native low-arc targeting supplies direction.
Use `c = cos(π/36)` and `s = sin(π/36)`. The following expressions
give **model units** directly. Apply no division before rounding.

| Slot | Parent | XYZ | WXYZ |
| ---: | ---: | --- | --- |
| 0 | −1 | 0, 60.48706, 0 | 1−e, e, 0, 0 |
| 1 | 0 | −4.3711314e−8, 5+128e, −1+133e | 1, 12e, 0, 0 |
| 6 | 1 | −14.5+16e, 24.5−128e, −3+64e | |
| 11 | 6 | −4.5+16e, −2.5+128e, −24e | c, 0, 0, −s |
| 15 | 11 | −192e, −16+640e, 1−12e | c, −6.205878e−8, 5.429439e−9, s−e/4 |
| 17 | 15 | 64e, −2432e, 25+128e | 1, 0, −1.776384e−15, 0 |
| 23 | 17 | 6112e, 512e, 22−416e | 1, −13e+16e², −1.7763499e−15, 1.376423e−21 |

## Other geometry and movement

Only change level zero. Keep names, slot order, existing required
misses and all parents outside the named changes. Reject a different
slot count, an occupied replacement lug, malformed parent, binding
or attachment. Check both encoders independently.

For each unchanged child just below a changed parent, use the
generated child's prior neutral position and orientation. Express
it relative to its new parent by the inverse unit rotation and
subtraction of the parent position before the rotation. Round the
new local vector and orientation components once. Keep all lower
unchanged local frames. This includes the left builder on UAL0001.
Keep each walk's independently authored stride, clock, active
channels and rotation law. Use the new hip and torso base vectors
in the same gait solver. Apply the torso rest orientation before
the independent swing. Do not sample or fit reference movement.

## Acceptance

Repeat both counted launches. At the tested upright launch, the
UEF socket should give (64.001236,17.7138062,79.6894608) and the
Seraphim socket (63.9845467,18.0009403,79.7214508) rounded to
binary32. Require every projectile update and check, including
the failed check at 2150.

Run all four stationary holds and attacks, near, short and oblique
placements from [T11](../reference/fixtures/T11/README.md) and T12.
Check every publication and scheduled report, view and ordered entry
through 110. Sim-41 failed attacks 2, 3 and 4 on 40, 80 and 40 states
from 32, 31 and 36 respectively. The first of these passed all
scheduled checks. Preserve [T37](../reference/fixtures/T37/x1-play.md)
and the ordinary movement comparisons on T03, T07 and T114. Preserve
the prior edition and any observed failures.
