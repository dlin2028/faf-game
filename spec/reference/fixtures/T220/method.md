# T220 · Evergreen split and reclaim

Use the private [T113 field](../T113/inputs.tsv), match and save
of `40-urs0201-air-auto-34`. Use two human slots, seed 9821,
focus −1 and view source 0. Record ordinary play through beat
120, including all 121 live states and views and three checks.
Use the native reader with the final advance present and no
game-end marker. Compare the 5,334 registrations. Exclude later
writer padding. Use the script and recording for each test.

| Trial | Script SHA-256 | Admission |
| --- | --- | --- |
| Single group | `01212b454ebad8b638745a32743decf5cbd522509bda400cc2ed0bfb787ef412` | [Pilot](admission-pilot.tsv) |
| Nine groups | `dc0c54303da044e6f8856f0649f520cc1819b8762ab0fa2401b98317ee11018e` | [Grove](admission-grove.tsv) |

The pilot splits dc01_group1 at beat 35. Grove uses
[these synthetic poses](hosts.tsv) in the rows marked `grove`.
Create each group one tick before damage. Apply a radius-one
TreeForce event of strength three, without an instigator and
with friendly damage enabled. Split one group every tick
from 55 to 63. At tick 72 issue reclaim orders to the engineer
for the first eight children in increasing ID order.

The reviewers repeated the ordinary recordings and checked
[model reads](access.tsv). The [baseline splits](splits.tsv) use
sim-76. They also agree with the unmodified sim-77 comparison.
The callback can move a child up to terrain. The native alignment
that follows uses the original registration pose. Check the pose
after the synchronous damage call, on the next tick and before
reclaim. Use registration order. A spatial query visits a different
order and may include the destroyed group.

A private observer measured four sets of 146 child events.
[Registration and final alignment](native-transfer.tsv) use
binary32 XYZ and WXYZ. [Aligned poses](aligned.tsv) use the
host case, group stem and one-based ordinal. The neutral results
and inputs are in [tree creation](../../../v2/data/tree-creation.tsv).
All admitted observer trials matched their own ordinary streams.
Discard an earlier diagnostic that changed beat 54. These tests
use synthetic field data. They do not identify any stock map's
placement or establish complete behavior on a stock field.
