# T584 · Carrier water selections

Generate the [three carrier cases](../../../changes/2026-12-31-carrier-selection.md)
with `familyCases('carrierSelection')`. Run ordinary first, then probe.
The [release and clock conditions](trial.tsv) hold on the flat
Actor Lab field at native seed 9821. The two URA0104 ordinary
scripts match T422. In the XSL0101 case only the carrier changed.
[That substitution](ordinary.tsv) changes the simulation.

The six [native replays](receipts.tsv) reproduced 3,006 states
and 66 stored [checks](reports.tsv) on the reference reader.
The [probe controls](paired.tsv) agreed on 1,503 live states
and views, 33 checks, 14,252 entries and 34 common markers.
All runs retain one startup warning. Preserve the post-cap rows
and use the [identities](identities.tsv) and [loads](reads.tsv)
to distinguish reference requests from candidate reads.

## Selection and projection

All three [predictions](activation.tsv) occurred. The timers
consumed 12 of 18 numeric reads. All 12 points were above water.
The [call clocks](timer-order.tsv) distinguish the prior sample
from the [current one](selected.tsv). Flight group 192 holds
at the last key. Apply it before 191 on the two URA0104 routes.
UEA0104 group 120 reverses then holds at zero. Use the
[flight records](flight.tsv), [transitions](boundaries.tsv),
[controller order](stages.tsv) and the per-group timer inputs
and values to reproduce the [diagnostic profiles](../T585/README.md).

The first calculation reproduced 41 of 45 timer path points,
including all 16 on the four targeted reads. Keep those original
results. For the four remaining points, preserve the translation
after both animations and apply the saved local rotation on
17 at script tick 273 and 24 at 295. Use the [two WXYZ values](aim-controls.tsv)
from [T463 reference frame 9](../T463/pair/frames.tsv).
Compose each local under its parent, beginning with the measured
body. At 273 the rotation propagates to 25 and 57. The [new
calculation](aim-stages.tsv) reproduces all eight positions and
forward vectors across these two chains. The script did not read
slot WXYZ directly. The slot 24 pitch is inferred from the saved
local rotation. No new channel is required on these two paths.

[Original screened table hashes](screened-hashes.tsv) cover the
first 27 tables. The aim addendum is separate. All positions
use world units and all exact words use binary32. This local
water test leaves other headings and playback phases open.
