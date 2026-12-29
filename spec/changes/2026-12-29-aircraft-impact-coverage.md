# T421 · Repeated water reads on XSA0304 and URA0401

The T415 stock observations positively identify
XSA0304 slots 4 and 1 and URA0401 slot 2. Other slots can be selected
on later loops. Compare them under controlled variations before
assuming that the three recorded points suffice. In sim-96 the
XSA0304 structure differs at 1, 2, 4 and 5. URA0401 has initial
differences at 1 through 6 and at 28 and 29. Include descendants,
common exact controls, and all slots returned at runtime.

Reuse the [aircraft water experiment](2026-12-29-air-water-trials.md)
on Actor Lab beach, seed 9821. Use the T421 case number for the
variation key. At tick 5 create one fully built, held air unit
in army 1 at (128,12.5,192) over surface 12 and bed 4, heading zero.
Keep both commanders held. Kill the aircraft on the creation tick.
For each actor start with zero and one prelude scouts. Run both
ordinary and observed arms to 450. For successful launches, vary
the number of scouts from 2 to 16 inclusive, in order, as for
T407. The first eight use X values 96 through 208 by 16, Z 64,
then reuse X at Z 80. Use UEL0101 at Y 16, army 1, held. Create all
scouts before killing them in their creation order immediately
before the aircraft kill. Never inject, suppress or replay random
values. Distinguish a verified water impact from an attempted one.

Reject the wrong ID, parent count, prelude bounds, map, unit or
variant. Validate the [V2 parent chains](../v2/attachments/controls.tsv)
including 6 slots on XSA0304 and 41 on URA0401. Keep T407 scripts
and manifests unchanged. Capture the call order and integer selectors
including repeated numeric reads. Retain the body XYZ and WXYZ,
selected point and contributing parents, exact XYZ and forward,
water depth, stage, random input and output, offsets, branches and
projectile observations where available. Verify actual aircraft
model and action reads before proposing corrections.

Measure every life tick, scheduled check, ordered entry and event.
Compare each provider's ordinary and observed jobs for neutrality
and keep trailing rows and missing reports explicit. Report first
unequal beat and event separately. Compare an isolated intervention
with every case it affects. Keep an unselected path open. A lack of
desync on a particular branch does not prove it irrelevant on other
loops. Preserve separate evidence for stock match behavior.

## XSA0304 pilot

Both probe arms positively select slot 5 at tick 11, with the same
side of the waterline even though the position is unequal. Without
scouts the next timer read at tick 16 selects 2. With one scout
the read at tick 15 selects 4. The reference positions are above
surface 12. In sim-96 the second read in each job is below. Both
ordinary and observed recordings first change at completed state
19. The four XSA0304 jobs differ at 700 states and 12 checks.

First check the stock-window intervention limited to 1 and 4.
Then add 2 Left_Projectile and 5 Right_Exhaust under root 0,
same actor scale `3da3d70a`. Use the measured unscaled local values
from [V2 controls](../v2/attachments/controls.tsv), XYZ then WXYZ.

| Slot | XYZ | WXYZ |
| ---: | --- | --- |
| 2 | `c0db2c90 3ff18978 bfdc545a` | `3f3504f5 3f3504f1 00000000 00000000` |
| 5 | `4143e060 3fedf3f7 bfc5e98f` | `347ffffe b3a22174 3f800000 b4a8885a` |

Keep 0 and 3 unchanged. Compare the same pilot, scout variations
and the affected stock recording. Count model corrections separately
from action reads. The four pilot URA0401 jobs have independent
point differences and remain separate controls.

## URA0401 pilot and observed descendants

All eight pilot probes and ordinary recordings made model reads
without an aircraft action. Keep the held landing correction separate
from this new rest-only check. The zero-scout recording selects 13,
18 and 16 at 11, 15 and 25. The one-scout recording also selects 18.
Scouts 4, 6 and 7 reach 17, 14 and 15 at 27, 27 and 18 respectively.
Scout 3 reaches 28 at 26. These are actual numeric position reads.

Use [V2](../v2/attachments/controls.tsv) unscaled local XYZ then WXYZ
for 1 through 6 under 0 and 13 through 18 under 1 through 6
respectively. All six parent relationships are required. Also
apply the measured local for 28 under 0. Preserve scale `3e4ccccd`,
slot order, generated numeric labels and unrelated weapon controls.
The selector count remains 41. Check the older sim-96 layout and
the full set of six new relationships as distinct valid layouts.
Do not accept partial reparenting. Recheck both skins on the S29
landing sample and repeat the timer queries at rest.

### Additional slot at ten scouts

The URA0401 probe with ten scouts reads slot 29 at tick 37 and
draw 21. The observed point is (128.874755859375,14.781866073608398,
188.41928100585938). Include slot 29 under 0, generated label
Lug29, scale `3e4ccccd`, with unscaled local XYZ WXYZ words
`408c861f c04b5410 c18e49a6 342ffffe 345110b2 bf800000 345110b2`.
This completes the 14 confirmed rest or parent differences on this
model. Keep these measurements distinct from the positive landing
action in S29.
