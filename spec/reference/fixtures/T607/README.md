# T607 · Two complementary timer paths

The [plan](../../../changes/2026-12-31-additional-lift-timers.md) selected
13 and four scouts before capture. Generate the two ordinary/probe pairs
using `node tools/differential/main.mjs plan --family liftTimers --out <fresh-folder>`.
Use the T604 field, method, observer and signed local reconstruction.
The [screen](screen.tsv) and [predictions](proposed.tsv) are estimates.
Only the [verified reads](verified-targets.tsv) and clocked routes count.

Thirteen scouts reached 27 through 19 at tick 161. Four reached 37
through 22 and 30 at 169. In both trials the measured and generated
positions remain above the water. All 97 helper draws agree. Across
the four runs the pinned sim-119 build matches 2,004 live states, 44
checks and 21,672 ordered entries with seven differing observations.
No run matches strictly through shutdown.

Append just tracks 19 and 22 to restore the sampled positions. Two
forward differences remain. Appending all five local channels in
ascending order resolves them and preserves the eight [T604 controls](previous.tsv).
These are isolated interventions. Installation and roster-wide checks
are separate. Keep 33 through 36 unobserved under takeoff. Evidence
from landing 191 does not qualify takeoff 193.

Verify with `node --test tests/differential-lift-timers.test.mjs`.
