# T362 · Underwater upgrades

Run with `node tools/differential/main.mjs plan --family sonar --out NEW_CASES`.
Follow the same [paired workflow](README.md) and [private reference
instructions](REFERENCE.md) as the beach trials. Use T348 Actor Lab beach
map digest `73e25e948ce8befc74c45b2fb0c12bb74745f5a930c12d46c76825fd7214d769`,
seed 9821, both commanders stationary on hold fire and T305 settings.
T361 supplies the upgrade routes and controller measurements. Keep all
player commands, orders, spawn positions and resource inputs fixed between
ordinary and observed runs, with no command source outside the harness.

Start army 1 on Water at Y 12 over bed Y 4 with identity XYZW. At tick 5
spawn the following sites in increasing X at Z 192, on hold fire. The mixed
pair includes all four. A pair for each source alone omits the other two
sites. A fourth pair spawns only XSB3202 at X 104 and issues no orders.
Retain that negative control because it declares the shared opening path
without binding any of its six slots.

| X | Owner | Replacement | Intervention |
| ---: | --- | --- | --- |
| 64 | UAB3202 | UAS0305 | Pause |
| 104 | XSB3102 | XSB3202 | Pause |
| 144 | UAB3202 | UAS0305 | Clear and retry |
| 184 | XSB3102 | XSB3202 | Clear and retry |

Set additional energy storage to one million and supply the same amount
at tick 5. The storage setter replaces both extra banks. Leave the commander
mass capacity intact and supply 1,000 mass at 5 and every 20 ticks from 20.
This is a progress test under ample supply. Never force progress or rate.
At tick 12 issue one normal upgrade on each live source. At 37 pause the
first two sites. At 48 clear and then stop the other sites. At 62 unpause,
then at 83 repeat the interrupted upgrades. Keep commands to disjoint sets
in site order. Record a missed command separately if its owner has gone.
Record every order, progress at checkpoints, final census and end. Use the
960 cap and stop marking at 959. For the idle control use 100 and 99.

Read each diagnostic tick before commands. Record resource levels and use,
source and replacement IDs, current focus, build rate, layer, pause status,
work and completed fraction, sonar, body XYZ and WXYZ, and animator clock
including holds, discontinuities, disposal and retry. Sample the complete
measured paths in numeric order including all parents, using XYZ and
positive Z at each slot. Preserve world and local rotations separately
where snapshots provide them. A direction alone cannot establish rotation.
At retry the upgrading flag can precede replacement of a discarded
animator handle. Guard the complete clock read. Mark an unreadable handle
separately from an absent handle, use four -1 sentinels in either case and
award no clock credit. A skipped operation carries no positive credit.

Classify each source independently. Require increasing partial progress
before pausing, a positive-duration hold and renewed progress on the same
focus. Require an interrupted positive fraction, loss of the old focus and
animator, then a different focus making progress. Require a completed
replacement that survives its source. Check the order, target ID, first
positive progress and final result on ordinary runs. Compare every live
state, scheduled check, ordered stream and event. Reject any disturbance
from probing. Report tails, skipped work and unobserved operations. Distinguish
an action path read from an owner binding. Test a changed input and one
wrong slot to ensure first differences retain site, field and timing.
On the complete layer add 0.125 to the signed local Y of UAS0305 slot 16
in a disposable copy. Leave all other bytes alone. Expect its two
observed upgrade cases to catch the bad muzzle, and record ordinary
survivors separately from cases with no read.

Compare the installed baseline to isolated changes for replacement rest,
source rest, source rest with both actions and the combined provider.
Permit additions in this experiment only for the two declared T361
actions together, with their two installed owner models also present
in the diagnostic inventory. Pin the independently generated sizes and
hashes in the layer verifier. Reject other additions, partial pairs,
different bytes or unrelated scenario families. Keep the XSB3202 binding
set empty. Check T289 S11, S30, S51 and S52
with the ordinary installed provider.
