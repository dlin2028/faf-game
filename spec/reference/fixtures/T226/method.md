# T226 • Moving fire

Use the [same field](../T224/method.md) and hold commander
fire. After five ticks place UAL0101, UAL0103 or UAL0201 at
(112,16,42) and a UEL0105 spotter at (104,16,82). Place a
hostile UEB1301 at (116,16,82). Wait three ticks. Issue an
attack order and let the shooter close and fire through beat 220.

| Shooter | Heading first differs | Pitch first differs | First different state | Unequal states | Failed checks |
| --- | ---: | ---: | ---: | ---: | ---: |
| UAL0101 | 27 | 28 | 30 | 136 | 4 |
| UAL0103 | 58 | 65 | 64 | 157 | 3 |
| UAL0201 | 64 | 64 | 65 | 93 | 2 |

All three first shots occur in motion. The [ordinary admissions](admissions.tsv)
use matching reference repeats. The separate diagnostic reads
agreed with those live streams. The reference and sim-80 matched
body poses, target selection and launch times. Their muzzle XYZ,
forward, birth WXYZ and next-tick velocity differed on every shot.
The parent-local [controls](../../../v2/weapons/controls.tsv) with
native aiming reproduced 2,434 reference observations and 1,992
candidate observations using each provider's own transforms.

The [launch data](launch.tsv) uses the [T225 convention](../T225/method.md).
A dash for the UAL0101 target at tick 30 indicates target loss.
Acquisition resumes one tick later. Body pose, heading and pitch
come from the controller. Keep the target, aiming, spread and
flight rules in the engine. No shooter animation or new resource
was observed. Test all three groups with
`node --test tests/weapon-paths.test.mjs`.
