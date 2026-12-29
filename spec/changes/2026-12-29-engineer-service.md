# T416 · Repair, reclaim and capture across the engineer roster

Use the [T330 service scenario](../../tools/differential/SERVICE.md),
its three UEB1101 sites and the T305 flat field. Keep army numbers,
coordinates, seed 9821, damage, storage withdrawal, start at script
tick 12 and cap 400. Keep the four [T330 jobs](../reference/fixtures/T330/pins.tsv)
byte-identical. The T416 inputs vary the engineer and when it stops.

## Actor and order selection

Filter [T306 capabilities](../reference/fixtures/T306/capabilities.tsv)
for registrations with all three enabled commands `RULEUCC_Repair`,
`RULEUCC_Reclaim` and `RULEUCC_Capture`. Keep each variant distinct.
Of 52 registrations, 12 are regular land engineers with prefixes
`ual`, `uel`, `url`, `xsl` and suffixes `0105`, `0208`, `0309`.
Require a land creation record at T06 ticks 5 and 9 in
[the flags table](../reference/fixtures/T306/flags.tsv). Keep
other actors without measured creation and reachability open.
Command eligibility alone does not establish work.

Generate ordinary then probe jobs in each pair. For each actor run a
completion case and an interruption case. Issue the three orders in
repair, reclaim, capture order. Clear all three after 14 ticks at
rate 5, 11 ticks at rate 13 and 6 ticks at rate 32.5. Keep a
34-tick idle interval and reissue to surviving sites. These timings
are test inputs. A faster engineer can finish before the clear.
Keep skipped reissues and failed orders visible. Use actual start,
stop and restart times to score interruptions.

Run `node tools/differential/main.mjs plan --family engineerPilot --out <new-dir>`
from the project root. The pilot covers UAL0105, UEL0208 and XSL0309
with interruptions and URL0309 without interruption. It includes
all four factions and all three rates. `engineerRest` covers the
other regular cases in T306 order, with completion before interruption
for each actor. Preserve the old URL0105 script bytes in this expansion.

## Measured paths

Resolve each [V2 build-emission binding](../v2/attachments/bindings.tsv)
in table order. Visit the [control chain](../v2/attachments/controls.tsv)
of each numeric slot, root first. Append the build aim, pitch and
yaw paths in binding order. Sample each slot once, on first use.
Reject a missing ancestor or a cycle. UAL0105, UAL0208 and UAL0309
have no resolved build emission in these rows. Sample root 0 and
keep beam origin open. Preserve local scaled XYZ and WXYZ from the
control table. A sampled declaration does not establish a beam call.

Observe the T330 script stages and fields unchanged. On probes
read body XYZ and WXYZ in world space after the tick's orders.
Sample world XYZ and forward at each numeric point every script
tick from 5 through 398. Preserve component signs, including
signed zero. Keep slot WXYZ, controller masks and fractional phases
open until measured. Distinguish script ticks from completed beats.

## Scoring

Require the original focus ID, the corresponding work flag and
actual progress before crediting work. Verify the repair site reaches
600 health, the reclaim target disappears and the capture site
returns under army 1. A replacement entity on the capture site is
valid. For interruption require work before the clear, an idle
interval and work after reissue on the correct target. Keep outcomes,
observed work, interruption, resource use and point reads separate.
Compare both providers and check ordinary and probe neutrality.
Detect an idle command, an incorrect owner, a skipped restart,
an omitted point and a changed forward component. Keep unresolved
coverage and failed comparisons distinct.

The ordinary census reports outcomes only. Credit an operation on
the probe only if it has the original target in focus, the matching
work flag, progress and the required outcome. Require productive
work before the clear, focus on the tick immediately before the
clear, stable health without work throughout the gap and renewed
progress after a real reissue. Idle orders receive no credit.

On XSL0309 the repair focus was active at 16 and 17 with health
300. The first health gain to 315.60000610351562 was visible at
18, after the clear had removed focus. Record this health change at
the clear separately when the previous sample was working on that
exact target. It cannot prove productive work before the clear.
Use `engineerTiming` to repeat this pair with clear at 20 and
reissue at 54. Keep the original jobs. UEL0208 first gained health at 22.
For the UEL0309 interruption trial allow 14 ticks for the turret
and work before clearing. The other tier 3 pilot timings stay fixed.

## Additional land actors

Use `engineerVariantsPilot` for UEL0001, URL0301, UAL0301_engineer,
XEL0209 and XRB0304, one interruption pair each. These registrations
have T06 land creation evidence. The trial checks whether ordinary
orders at the original four-unit separation actually reach a target.
The other 32 land registrations await observations from this pilot.
UEA0001, UEA0003 and XEA3204 have no measured T06 land creation.
Do not substitute an unrelated land actor for a drone.

These three construction pods have Air occupancy, elevation 3 and
class 5. Their measured owner links are UEL0001, UEL0301 and
XEB0104 or XEB0204 respectively. Their nominal rates are 5, 35 and
25. T114 final1 shows UEL0301 creating UEA0003 at builder slot 19
as measured in T76. This establishes a parent-created pod only.
Independent service commands for all three remain unobserved.

For the additional land rows, record the actual unit ID and build
rate for each engineer after all six spawns, before damage at
tick 5. Repeat these three readings immediately before orders,
including a reissue, and before clearing. Use markers
`actor|entity|lane|unitId|buildRate` in lane order in both arms.
Do not assume the nominal blueprint rate equals the rate after
enhancements. Keep these rows separate from T330 and the regular
engineers. Use 14 ticks before the clear for rate 10, 8 for 17.5
and 6 for rates of 32.5 or more. Preserve an early completion as
such even when the reissue is skipped.

In the XRB0304 pilot engineers 1 and 2 both focus on repair
target 4 at tick 7. That site's health has reached 492 by the
order at 12. Engineer 2 later reclaims site 5 and engineer 1 joins
at 17. During the gap, all three can repair site 5 again. Preserve
each continuous interval of pre-order, off-target or gap work by
entity, actual operation and actual focus. Read health from the
focused site's lane, even when the actor's assigned site differs.
Shared progress cannot identify the contribution of one turret.
Keep this work separate from issued commands. An existing focus
that continues across issue does not establish that order's effect.
Report a changed marker as a difference even if neither stream
proves order completion. Keep absence of positive evidence explicit.

All five additional pilot actors reached the three final outcomes.
URL0301 and UAL0301_engineer each reported rate 56 at spawn, repair focus
at 16 and the first repair gain at clear 18. Repeat these two and
use clear 20 for all remaining base and preset support commanders.
This permits an uninterrupted repair observation at 18. Keep the
remaining commanders at clear 26. In T306 order, generate
`engineerCommanders` for these eight pairs, `engineerPresetsA`
for the first twelve remaining presets and `engineerPresetsB` for
the last twelve. Use `engineerTurrets` for XRB0104 and XRB0204 at
clear 20 with the same coordinates as XRB0304. Preserve automatic
behavior when grading this shared setup. Check actual unit ID and
rate on every additional registration and every reissue.

UAL0301_engineer already reports rate 98 at issue 12 in both
timing trials. Its capture progress reached 0.83333331346511841
at 18 in the later-clear trial. The enemy entity disappeared at
19 and reissue skipped the original target at 54. The initial
trial with clear 18 supplies capture interruption evidence. Do
not transfer that result to other presets or to the later clear.

For URL0301_engineer, XSL0301_engineer and XSL0301_missile the
rate at issue was also 98 and capture completed before clear 20.
Repeat these presets at clear 18 and
reissue 52 in `engineerEarly`. As in the Aeon trial, count
repair and capture interruptions independently across attempts.

URL0301_cloak shares its progress reading with intel recharge.
It reports progress without any target before issue and in the
gap. Actor 3 reported 0.30000001192092896 at issue
12 and 0.34999999403953552 on first focus at 13. Its capture
reading at 14 was 0.090909093618392944. Require a positive increase
over consecutive samples of the same capture focus and flag.
For all three actors, record the service stop separately when
the focus and all work flags disappear and the target health
remains stable. All three actors reported 0.75 without focus at
21. Report any nonzero unfocused progress. Do not
credit strict idle interruption while this reading is present.
URL0301_stealth and XSL0301_missile also show unfocused progress.
For example, at tick 21 the first actor reports 0.75 on the former
and 0.1679999977350235 on the latter, with all service flags off.
Record the stop and reissue even when the strict idle test fails.

## Power controls for unfinished work

UAL0301_rambo reissued capture at 54. At 398 the target was still
on army 2 with 600 health. The actor remained in focus with zero
progress. Army 1 stored energy was 3002 at issue with income 12
and usage 180. At 398 it was zero with income 10 and usage
180.00006103515625. UAL0301_shieldcombat, UEL0301_bubbleshield
and UEL0301_rambo also had no observed
capture restart progress. Preserve these trials as observed
stalls. Do not infer a failed command or a specific unmet grant
from an army balance alone.

For confirmed stalls only, repeat the identical clear, reissue,
setup, actor and observer with two army 1 URB1301 generators.
Place them immediately after the six original spawns on land at
X 48, Y 16, Z 96 and 116 in that order. Keep the ordinary and
probe pairs. This adds two spawn markers before the first three
actor markers. Use the existing census for UEB1101 only. Record
the power condition and the signed army readings at setup, issue,
clear, reissue and final census. Distinguish a sustained stall
from an early completion, a skipped reissue and an idle engineer.
A stall requires active focus on the correct target at the end,
unfinished work and no observed progress after a real reissue.
Require the same positive-work and interruption criteria to credit
a new powered result. Keep the original outcomes in the ledger.

The measured guard scan radii and maximum build distances are 15,
20 and 25 for XRB0104, XRB0204 and XRB0304 respectively. To separate
the sites, use `engineerIsolated` on those three actors only. Keep
the original X offset of four and place each actor and its site at
Z 60, 96 or 132. Issue orders at 6 before the first observed automatic
focus at 7. Run to completion without a clear. Keep the original
shared-site results. The isolated trial tests focused work and
outcome. Timing alone cannot exclude autonomous work on the same
target. Do not use this trial to infer interruption support.

XRB0104 had a pre-existing repair focus at 12. It cleared at 20
and again raised health at 23 without any new order. By reissue 54
the target was already full. Keep all gap work in the automatic
observations. Exclude progress during the gap, after skipped
reissues and while the same work focus continues across either
issue boundary from the ordered-work totals.

## XEL0209 builder arm

The `service-416-xel0209-resume-p` probe recorded 1,182 samples
per point. Sim-96 matched root 0 but missed all 3,546 samples on
6, 8 and 14. At tick 5 actor 1 slot 6 X was 96 on sim-96 and
96.193000793457031 in the reference. Both ordinary and probe live
states matched. This is a point difference with no demonstrated
state divergence.

Use the 15-slot model in [the V2 roster](../v2/attachments/roster.tsv).
Take the exact unscaled local XYZ and WXYZ from the XEL0209 rows of
[the controls table](../v2/attachments/controls.tsv). Multiply XYZ
only by binary32 `3d4ccccd`, rounding each result to binary32.
Preserve WXYZ, including its sign, without normalization. The
required branch in numeric parent order at spawn is

| Slot | Parent | Selector | Scaled local XYZ | Local WXYZ |
|---|---|---|---|---|
| 0 | body | XEL0209 | 00000000 00000000 00000000 | 3f7fffff 33800000 00000000 00000000 |
| 6 | 0 | Arm02 | 3e45a2c2 3ee4dcdd 3ce5504a | 3f800000 00000000 00000000 00000000 |
| 8 | 6 | numeric | b78e3333 3d90ca8d 3e11113d | 3f800000 00000000 00000000 00000000 |
| 14 | 8 | Arm_Muzzle | b9bccccd bcb99d9a 3e43dec6 | 3f800000 00000000 00000000 00000000 |

Compose each local against its already composed parent in V2 order.
The [measured builder control](../v2/attachments/queries.tsv) uses
XEL0209 for yaw, Arm02 for pitch and numeric 0 for aim. Keep the
independent weapon chain 2, 7, 13 and antenna 1. No action clip
load was observed in this trial. Let the builder control act on
the measured hierarchy. The 5 to 6 transition changes the slot 6
forward Y bits from `b3ffffff` to `388d7ffe` with unchanged
position. All three actors turn at 14, hold through clear 20,
return during 21–30 and turn again at 56 after reissue 54.
Repair and capture hold their second aim through 90, reclaim
through 104. Their final holds begin at 100 and 114 respectively.

[The exact intervals](../reference/fixtures/T416/xel0209.tsv) record
body XYZ and WXYZ, then each point's world XYZ and forward in signed
binary32 hex. Ticks are inclusive script observations. Use these to
verify the controller result for all three lanes. Full controlled
slot WXYZ and intermediate controller stages remain unobserved.
Retain the measured rate 17.5, repair target 4, reclaim target 5 and
capture target 1048577. Require unchanged live states and ordered
events outside this branch on a fresh paired run.

## UEL0309 opening control

Both UEL0309 probes matched simulation state but differed at the
builder points. Each has 9,456 point samples. Completion differed
5,474 times and interruption 5,444 times. The first difference
in each is actor 1, script tick 6, slot 4 forward X with exact
position. At 5 all eight slots matched their signed rest
projections. At 6 the reference forward XYZ bits for 4, 5 and 6
become `b384c05a bf7746e4 3e8483fc`,
`33bbbd2b b3ffffff 3f800000` and
`b3f0a09d bf708fae beaf1d44` respectively. The three emitters
share slot 6's forward at this tick.

Keep the exact [rest controls](../v2/attachments/controls.tsv) of the
16-slot model. Scale XYZ only by binary32 `3dcccccd`. Traverse
0 → 3 → 4 → 5 → 6 then children 15, 14 and 13 in query order.
The [builder controller](../v2/attachments/queries.tsv) uses Turret
3 for yaw, Turret_Barrel 5 for pitch and numeric 0 for aim.
The three Turret_Muzzle selectors 01, 02, 03 have measured beam
calls in T03 and T16. Keep the successful root and yaw behavior.

The UEL0309 model and AOpen were read in both trials. Use the
[group 168](../v2/attachments/actions.tsv) opening control, 61
frames over 2 seconds. Its [six moving channels](../v2/attachments/channels.tsv)
are missing from the sim-96 action. Restore the constant channel
3 along with moving channels 4, 5, 6, 13, 14 and 15. Use the
[numeric bindings](../reference/fixtures/T416/uel0309-168-active-inputs.tsv)
and [signed keys](../reference/fixtures/T416/uel0309-168-active-values.tsv).
Repeat a singleton component for all 61 keys. Preserve component
signs and existing unrelated controls. Group 169 AWheels has no
positive read in these cases.

Using V2 binary32 composition in local, parent order, first compose
the key with inverse unscaled rest. Scale only XYZ in this delta.
Compose the scaled delta under scaled rest, then the result under
the composed parent. [The fitted cycles](../reference/fixtures/T416/uel0309-168-cycles.tsv)
give signed intermediate transforms and projected world WXYZ.
These are calculated fits to the measured body, world XYZ and
forward. The [intervals](../reference/fixtures/T416/uel0309-168-intervals.tsv)
use -1 for rest and a dash where no single integer key fits. Keep
those intervals, actual masks and internal clock readings open.
For repair, keys 15, 30, 45 and 60 fit at 14–17. Keys 45, 30, 15
and 0 fit at 53–56 on completion. Interruption reverses at 38–41,
opens at 62–65 and reverses at 95–98.

Measure both holds and transitions. At the first opening all three
actors hold through tick 13 and change at 14. The repair arm holds
the new pose from 20 through 41 in the completion trial, with its
final hold beginning at 56. During interruption the repair arm holds
through clear 26, returns to its initial controlled state at 41 and
changes at 62 after reissue 60. It holds from 68 through 83 and
settles at 98. Reclaim and capture have different transition times.
Compare the full ordered point streams for all three actors and both
trials. Require unchanged live comparisons and exact points at 0 and 3.

## Coverage report

Count each of the 52 registrations once across batches. For each
operation count at most one matched completion and one matched
interruption per actor. Require ordinary and probe agreement on
live behavior in both providers, equal site outcomes and matching
focused work on both sides. A signed point mismatch stays visible
separately even when the resulting state and work agree. Keep any
failed comparisons when another attempt succeeds. Report incomplete
pairs, changes caused by probes, no observed work, gaps in native
reports, automatic work and unobserved drone cases separately.
Keep costs and reclaim income as observations of the whole army.

Keep the screened script, recording, state, report and observation
pins. For every probed engineer and point retain signed world
XYZ and forward samples plus body XYZ and WXYZ. Index equivalent
time series once. Store held values as their first inclusive tick
and signed binary32 bits through the next change or tick 398.
Keep local rest values distinct from observed world results.
