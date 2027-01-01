# T685 · Fire during Cybran support commander pickup

Use the [pickup procedure](../../../changes/2027-01-01-support-pickup.md)
on Syrtis Plateau. Keep seed 9821, AREA_1, the [reader and map](identities.tsv)
and synchronous logging. Use `incomingPickup` at 18 and `incomingHeld` at 68.
Change only the fire permission. Include one ordinary and one observed
recording per timing. An initial preflight lacked a server. A separate
ordinary run faulted at 200 when the carrier had already died.
Neither is among the four [accepted recordings](reference.tsv).

| Observation | Early permission | Delayed permission |
| --- | ---: | ---: |
| Attach | 56 | 56 |
| Full fold | Unobserved | 68 |
| Detach following carrier loss | 59 | 79 |
| First dead health samples | 60 | 80 |
| Reset, rate −1 | 66 | 86 |
| [Target slot](selection.tsv) | 3, torso | 13, head |
| Selected readings | 251 | 59 |
| [First launch](shots.tsv) | 26 | 75 |

All 1,524 live states and views, 32 [stored checks](checks.tsv),
49,912 entries and 154 common markers agree within each pair.
The [stop limit](outcomes.tsv) leaves both army outcomes unresolved.
Keep [later differences](tails.tsv) separate.

## Actual reads

The first fold reading occurs on an early [contact](contacts.tsv)
at 51, before the regular poll at 52. The early launch at 56 reads
torso 3 after attachment. The delayed [assignments](assignments.tsv)
at 70 and 71 both read head 13. Its position changes again before
launch at 75 while the clock remains held. Neither pair exercises
a head assignment on an advancing fold.

Use the [test](../../../../tests/support-pickup.test.mjs) to expand
the [12,038 ordered markers](events.tsv). The [stage index](stages.tsv)
joins [local transforms](local.tsv) to [world reads](world.tsv) for
eleven points on each of 329 available frames. A route entry gives
the local row followed by the world row. Use [these identities](evidence.tsv)
to check every expanded table. Signed binary32 words preserve zeros.

World XYZ and forward were observed directly. World WXYZ was computed
from the sampled transforms and checked through XYZ and forward. Match
the point to the body used by its controller. At regular ticks 48–55,
use the preceding regular body with the current clock. Later contact,
damage and detach callbacks can require the following regular body.
Use the recorded sequence for each [transition](transitions.tsv).
The body sequence changes on 43 frames and its words change on 42.

[T687](../T687/README.md) compares the local corrections.
