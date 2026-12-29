# T361 | Proposed paired sonar exercise

This is a design for a future measurement. No new native run was
performed in T361.

Reuse the T348 Actor Lab beach field, SHA256
73e25e948ce8befc74c45b2fb0c12bb74745f5a930c12d46c76825fd7214d769
with seed 9821, both commanders stationary on hold fire, same pinned
reader, writer, order authority, assignments and settings. Use the
same script and field on both sides for each run. The diagnostic
observer is a separate pair. Keep it eligible only when it leaves
the common command, state, check and event stream unchanged.

Use army 1, orientation XYZW (0,0,0,1), Water, Z 192, surface Y 12,
ground Y 4. Spawn in ascending X. Require a valid water layer, stable
body and independent build sites. Use api.md to give army 1 an additional 1,000,000 energy
storage and supply that energy once. Add 100 mass every 10 ticks
from tick 5 through tick 955 to maintain the existing mass store. Report actual storage,
income, drain, stalls and build rates. Keep unassisted source build
rates 20 and 13. Do not force animation fraction or build completion.

| Script tick | Order or observation |
| ---: | --- |
| 5 | Spawn UAB3202, XSB3102, UAB3202 and XSB3102 at X 64, 104, 144 and 184. |
| 12 | Issue one upgrade per source in the same order. UAB3202 builds UAS0305 and XSB3102 builds XSB3202. |
| 37 | Set building paused on X 64 and 104. |
| 48 | Clear commands and issue stop on X 144 and 184. |
| 62 | Unpause the first pair. |
| 83 | Repeat the original upgrade orders on the interrupted pair. |
| 960 | End after sampling the completed states. Record unfinished actions as incomplete. |

Use IssueUpgrade with a single-source list and the replacement ID.
Record issue, acceptance, build start, original builder, focus entity,
first fraction, seek, pause, cancellation, failure handler, retry,
source destruction, replacement visibility, sonar changes and dive
order separately. Mark any rejected or skipped branch untested.
Require a positive fraction increase before pausing, positive hold
duration, progress after resume, animator disposal on failure,
and a new focus and seek after retry. Check the completed replacement
separately from any frame expected at fraction one.

During the action sample at each tick the script observation index
and completed state, source and focus IDs, source body XYZ and WXYZ,
target progress, animator presence, mask, rate, seconds and phase,
source slots 0–15 or 0–5, observed forward and actual consumer queries.
Use private snapshots across transitions for before and after locals
and final rotations. Record idle effects, target choices if made,
event and random draw order, army intel and resource deltas. Check
the original action member and generated path on both recordings.
Require group 389's six missing bindings to remain missing. A no-order
XSB3202 control can check whether its declaration alone loads the
shared clip. Keep that control separate from UAB3202.

Compare reference and candidate every state and scheduled check
through the common interval, plus the complete ordered operation
stream and effects. Report the first different entity, field, input,
operation and stage. Run the same ordinary pair on the baseline,
rest correction alone and rest plus action. Confirm any behavioral
difference without instrumentation and replay T289 S11, S30, S51
and S52 independently.


Run the replacement-only change separately from the source rest
and action changes. Verify the shared source-to-target rest boundary
in endpoints.tsv and the existing target muzzle under the root.
