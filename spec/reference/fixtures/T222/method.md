# T222 · Grouped prop damage and reclaim

Follow [T220](../T220/method.md) with the same T113 two-seat
field and seed. These synthetic trials cover the remaining
509 ordered children in the [creation register](../T08/children.tsv).
Use each script and its native recording. Play through beat 170
with focus −1 and view army 0. Include all 171 states and views,
four scheduled checks at multiples of 50 and all 5,334 registrations
per recording. Ignore later writer padding.

| Trial | Independent field script SHA-256 | Admission | Ordered entries |
| --- | --- | --- | ---: |
| Arid | `c8b1f3ff7b6df240fecec3ffb049c44c1f9fa8d54498f2febc453fec3d179ea9` | [Arid](admission-arid.tsv) | 1,683 |
| Canopy | `e6a25d3ac4cc597c709c173058b40b2e19db681d0fe32ecb1f1b70958a041323` | [Canopy](admission-canopy.tsv) | 1,710 |

Use [these independent placements](hosts.tsv). Arid splits 15
groups from 55 through 69. Canopy splits 16 from 55 through 70.
Observe each registration, callback exit, position immediately
after damage, next tick and last position before reclaim at 80.
Compare in creation order. Check the [73 model reads](access.tsv)
for each positive path. Both ordinary recordings reproduce across
two reference writers and their readers. The diagnostic trials
match their own ordinary controls.

For the neutral diagnostics put one test owner at zero. Observe
the split and remove the children before the next owner arrives
six ticks later. For the rotation trials shift X by −6, Z by +6
and add 53 degrees to the heading. Skip reclaim. None of the
1,018 children in the ordinary and rotated fields enters another
group's damage radius. The reviewer used the damage callbacks
without looking up original placements or group models.

The [event table](../../../v2/data/tree-extensions.tsv) uses the
T220 schema. [Child-root controls](child-roots.tsv) apply the
[earlier formula](../../../changes/2026-12-27-child-roots.md)
to 42 child types including two shared with T220. Its intermediate
zero signs describe that calculation. The independent encoders
use their own rest matrices. Compare every component after both
inversions, treating +0 and −0 as equal only for the intermediate
correction. Require strict signed equality on both event outputs
and the [1,018 final gameplay poses](aligned.tsv).
[Transfer counts](native-transfer.tsv) separate the stages.
Use [the map and interaction results](../../../reproduction/sim-79.md)
to assess the change independently of these observers.
