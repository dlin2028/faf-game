# T410 · Air staging with ordinary loading orders

The sim-95 T405 coverage inventory has no positive docking
comparison. Use the two-arm T305 setup and T348 beach. Record
ordinary movement, attachment, repair and departure independently.
The pilot uses UEB5202 and one UEA0102 class-1 aircraft. No forced
docking, fuel setter, repair call, teleport or explicit unload.

## Order stream

Use the two idle commanders with hold fire and native seed 9821.
Use family identifier 410. At script tick 5 create the complete
army 1 pad at XYZ 128,16,96 on Land with identity XYZW. Create
the aircraft at 128,30,66 in Air facing positive Z. Hold fire.
Log IDs, actor types, positions and layers. At 9 record current
health and maximum, apply 100 normal damage using the pad as source
and the aircraft position and actor as target. At 10 send one
IssueTransportLoad with the aircraft list first and pad target
second. Keep natural steering and release. Use a 450 tick live cap
and final marker at 449. Count approach, docking and repair only
when witnessed.

On both arms record each transport attach and detach callback on
the pad in arrival order with the two entity IDs and exact seat
selector. Each script tick from 5 through 449 record aircraft
health, maximum, fuel fraction, attachment and refueling flags,
cargo count and layer. Keep the sample after that tick's orders.
The pilot's maximum is 295. The nominal automatic release condition
is full health and fuel above 0.99. Verify observed behavior before
using a flag change to classify a departure. An empty pad, missing
callback or survival to cap is not evidence of a completed visit.

## Geometry and comparison

Only on the observer, record body XYZ and WXYZ for pad then rider.
Use the V2 hierarchy, parents first, deduplicated in physical seat
order. For UEB5202 sample root 0 then seats 3,4,5,6 and for the
aircraft sample root 0. Capture world XYZ and forward at numeric
slots every tick. The first available seat is Attachpoint01 at 3.
Record all callbacks even when the selector is unexpected. A
different selector is a comparison result. Preserve ordered samples
by tick, stage, actor and slot. Require numeric finite data, correct
actor ownership, command order, complete monitored paths and a full
live stream. Reject a duplicate or missing sample. Keep unobserved
slots and full per-point rotations separate from measured forward
vectors. Use screened consumer observations for changes to gameplay
inputs, including any moving parents, holds or transitions.

Replay both jobs on the same pin and compare all states, checks,
entries, views, markers and outcomes. Verify absence of observer
effects on each provider. Report the first differing order, field,
entity or numeric slot with the test input. Require earlier loss and
subsequent health gain while docked to credit repair. Test a changed
seat, absent callbacks, altered position and a false repair claim.

## First extension

The [pilot observations](../reference/fixtures/T410/stages.tsv)
show zero cargo during a successful visit. Do not use cargo as
the staging criterion. The attach callback at 171 and aircraft
position on the pad at 172 have separate clocks. Full fuel was
observed at 172, health 245 and 295 at 173 and 174, then detachment
at 181. The refueling flag outlasted detachment. Count attachment
and departure against both actor registrations and retain each
operation's evidence. Count health recovery only with an earlier
loss and an attachment callback or a positive attachment flag.

Pair the pilot aircraft with UAB5202 at the same site, then
URS0202 on Water at (128,12,192) with the aircraft at (128,26,162).
Repeat both with UAA0102, health 285, then use that aircraft at
UEB5202. Keep all previous controls. Use stable IDs that include
the rider on new jobs. Use [numeric seat order](../reference/fixtures/T410/pads.tsv)
1 through 5 under 0 on UAB5202, and 10 under 0 on URS0202. Sample
aircraft root 0 in all cases. Report the first pose that actually
coincides with a measured seat. Capture the physical seat index
even where a label uses a different sequence.

## Reproduce the complete staging batch

Run these commands from the project root. Use a fresh output directory.

```powershell
node tools/differential/main.mjs plan --family dockComplete --out $jobs
node --test tests/differential-dock.test.mjs
```

The batch combines `dockPilot`, `dockVariants`, the four filtered
expansions below and the two longer UEL0401 groups, in that order.
It contains 47 pairs with ordinary and probe jobs. The separate
families reproduce the same scripts in smaller batches. Use the
[reference procedure](../../tools/differential/REFERENCE.md) and
[installed comparison procedure](../../tools/differential/README.md)
on matching plans. Keep each batch's reference directory paired
with its installed run. The test compares generated inputs with
screened observations and exercises the comparator on altered
streams. It does not launch the simulation.

## All registered staging actors

Use the screened FAF 3840 [aircraft](../reference/fixtures/T410/riders.tsv)
and [seat pools](../reference/fixtures/T410/class-seats.tsv) from the
T410 specification review. The 42 aircraft and six providers account
for 48 registrations. The `gate` column identifies the measured aircraft
eligibility group. Keep XSC9011 blocked for this order. It is
invulnerable and unselectable. UEA0203 must be empty. On both arms
record `empty|aircraftEntity|cargoCount` immediately before its load
request. Reject the setup unless this count is zero. Do not add riders.
Use the integer `trialDamage` in health points. The four scouts with
less than 100 health take 10. All other eligible aircraft take 100.
Record actual health and compare the initial maximum with `maxHP`.
The elevation column describes flight behavior. Keep the same initial
14 world units of vertical separation for every aircraft.

Use the land site for URB5202, XSB5202 and stationary UEL0401.
Read the aircraft class, then the provider's physical order for that
class. Preserve the order even where hook counts, class names and
numeric suffixes differ. UEL0401 uses one generic pool for all classes.
Record all ancestors once, root first in order of first use. Include
XSB5202's intervening pods and UEL0401's path 0, 1, 11, 39, 76.
An observed point alone does not prove seat selection. Resolve callback
selectors against the provider, retaining unknown names and out-of-pool
selections. Compare callback order, tick and selector on both arms.
Report the first and last tick the aircraft body XYZ exactly equals a
sampled berth XYZ, per matching slot, independently of the callback.
Record exact root XYZ matches separately. Keep every component
disagreement, even a one-bit difference. In the screened empty
UEA0203 trial, the UEB5202 attachment callback occurred at script
tick 66. At 67 the seat Z was 95.240127563476562 and the root Z was
95.240135192871094. The aircraft body Z was 95.237251281738281.
Neither coordinate establishes a failed attachment.

The [additional providers](../reference/fixtures/T410/pads-extra.tsv),
[larger seats](../reference/fixtures/T410/pads-large.tsv) and
[aircraft roots](../reference/fixtures/T410/aircraft-roots.tsv)
extend the pilot table. Hexadecimal words preserve binary32 component
bits. Apply each scale to the local translation and compose XYZ and
WXYZ through the listed parents. The proposed world poses assume
the stated initial body. They cannot replace observations on a moving
body. The [sampled stages](../reference/fixtures/T410/stages.tsv)
record the actual body XYZ and WXYZ, point XYZ and forward in world
space at selected script ticks. Per-slot WXYZ and controller
contributions remain open. Use the [per-actor bindings](../reference/fixtures/T410/bindings.tsv)
for reads, slots and callback times. These supersede the provisional
counts in `coverage.tsv`, which mixed both actors.

Run `node tools/differential/main.mjs plan --family dockProviders --out <new-dir>`
for the first expansion. Use URB5202 with URA0102, XSB5202 with
XSA0103, UEL0401 with UEA0304, UEB5202 with UEA0203, UAB5202 with
UAA0101 and URS0202 with UAA0304. These cover the three new providers,
both larger classes, an empty transport and the reduced damage case.
Use `dockClasses` to fill uncovered provider and class pairs in seat
table order. Choose a new eligible aircraft of that class in registry
order, then the least-used one when all have appeared. For each
remaining eligible aircraft in registry order, choose the least-used
provider, breaking ties in seat table order. Use `dockRosterA` for
the first half rounded up and `dockRosterB` for the rest. Preserve
each pair's ordinary job before its probe. This samples each eligible
actor and each pool. Other combinations and occupied pools stay open.

The six pilot pairs are the positive controls. Match the recorded
[visits](../reference/fixtures/T410/visits.tsv), job inputs and
[script hashes](../reference/fixtures/T410/native.tsv). Require
one service row per tick and a final marker at the cap minus one.
An increase before a loss, or one while the aircraft is free,
cannot establish repair. A missing callback must leave that event
unobserved or different even when the seat and both body poses match.

In a comparison report, `summary.dock` counts registered actors,
blocked aircraft and the distinct provider and class combinations
attempted by ordinary jobs. Count actual attachment, release, damage
and recovery separately on each side. List the jobs missing either
callback and those whose selector differs from the first physical
berth. Flag an unexpected initial maximum separately. On probes count
coincidences against the slot named by the actual attachment callback.
List attached probes without any such body or root match. Keep agreement
on these behaviors separate from agreement on the native simulation
streams. The block for XSC9011 applies only
to this damage and order setup.

The [expanded visits](../reference/fixtures/T410/expanded-visits.tsv)
add separate root and body match intervals and sample counts.
[Contact measurements](../reference/fixtures/T410/contact.tsv)
preserve the signed XYZ of the seat, body and root at the first
script sample following attachment. The nearest tested point
can still differ in any component. [Ancestor measurements](../reference/fixtures/T410/ancestors.tsv)
compare each sampled world point and forward to the local rest
chain composed with the observed body at that tick. Agreement in
that check only validates this reconstruction for those readings.

Keep all computed checks distinct from reports present in the
native recording. Read `missing` in `native.tsv` as a comma-separated
list of scheduled beats. A dash means none. The UEB5202 and UEA0103
probe had ten equal computed checks and eight reports. Reports for
400 and 450 were absent. Its report coverage remains incomplete.
The [ordinary and probe comparisons](../reference/fixtures/T410/paired.tsv)
count the interval before the cap. The [expansion checks through the cap](../reference/fixtures/T410/cap.tsv)
include the last requested beat.

Use `dockReportRepeat` in fresh directories to repeat only that
UEB5202 and UEA0103 pair with identical jobs, IDs and script bytes.
Compare computed checks, actual native report beats and live streams
against the first run. Keep both recordings and their receipts
separate. A complete repeat cannot fill missing reports in the first.
The [repeat receipts](../reference/fixtures/T410/repeat.tsv)
show no live stream or marker changes on either arm and all 20
[native reports](../reference/fixtures/T410/repeat-native.tsv)
were present in the two new recordings.

## UEL0401 observation window

The original [450-tick UEL0401 trial](../reference/fixtures/T410/blocked.tsv)
failed reference validation. UEA0304 attached at tick 95 and had
full fuel at 96. It was still on Attachpoint03 with 3900 of 4000
health at script tick 449. Only the writer recorded a detach at
463, after the end marker. The cause of that callback and the eventual
service result remain open. Exclude this failed pair from comparison.
Do not infer a release or a repair from the recording tail.

Append `Complete` to the four expansion family names to reproduce
the jobs without UEL0401. Keep their exact IDs and script digests.
Use `dockLongPilot` to repeat UEL0401 with UEA0304 and
`dockLongRest` for the other UEL0401 pairs. Insert `-long` before
the arm suffix. Keep the orders, initial conditions and samples.
Set the live cap to 900 ticks for these jobs. Close both callback
observers immediately before the final marker at 899. Leave the
simulation callbacks active. Report measured health and attachment
through the new cap, including any incomplete visits.

### UEL0401 held poses

The [observed AActivate load](../reference/fixtures/T410/actions.tsv)
is V2 group 170. All eight [local tracks](../reference/fixtures/T410/activation.tsv)
are constant across 432 samples. The [held poses](../reference/fixtures/T410/held-poses.tsv)
record two intervals. At script tick 5 use rest. From tick 6 through
899 use the active values. This describes the measured stationary
setup. It does not specify a general activation clock.

Use V2 binary32 `join(local,parent)`. Let `K` be the signed key
and `R` the unscaled rest transform. Let `S` scale only XYZ by
`3e5c28f6`. Compute `join(S(join(K,inv(R))),S(R))` locally.
Join each result to its composed parent, starting with the body.
Scaling the absolute keys directly gives the wrong forward at
slot 11. Keep reconstructed WXYZ separate from measured world
XYZ and forward. At slot 11 the composed world WXYZ is
`3f3504f3 bf3504f3 00000000 00000000` and the measured forward
is `00000000 3f7fffff 33800000`. At state 20,782 T365 S53
measured all 83 mask bits enabled at phase 431, rate 5 and
14.366666793823242 seconds. The T410 observer did not read the
mask or clock. The constant keys cannot distinguish fractional
playback from a hold.

## Aircraft that approach without docking

On XSB5202 the [UAA0302 and UEA0302 trials](../reference/fixtures/T410/pending.tsv)
requested refueling and remained airborne through script tick 449. Neither
recorded an attachment callback. Health stayed at 950 of 1050
and 1050 of 1150 respectively after the hit. Keep these jobs in
`dockComplete`. A positive refueling flag alone does not establish
a visit or a fuel gain.

Run `dockApproach` separately. Pair UAA0302 then UEA0302 with
URS0202 at the water site. Keep the same health, relative spawn
offset, timing, fuel behavior, commands and cap. Its first berth,
slot 10, faces positive Z. XSB5202 slot 7 has forward XYZ about
0.1294, 0.9659, -0.2241 before horizontal projection. The comparison
varies both platform and site. It tests whether either rider can
complete the same service request under another measured setup.
It cannot establish the cause of the first approach result.
On the two reference controls slot 10 attached at 93. The aircraft
gained health at 95 and 96 and detached at 103. Both cleared the
refueling flag at 109.

## UEL0401 supply control

If the longer trial leaves the aircraft damaged, use `dockPower` for
two additional UEL0401 and UEA0304 pairs. Keep the 900-tick inputs,
closed observers and separate baseline recording. Record `grid`
without a generator and `generator` with one. In the second
condition create a full army 1 URB1301 on Land at (48,16,96)
with identity orientation and hold fire. Create it at tick 5 after
the plane, preserving the first two entity IDs. Use the existing
[generator placement](../../tools/differential/enhancement.mjs).
Reject a missing, duplicate, misplaced or unexpected third spawn.
Do not force an economy balance or resource grant.

On both jobs of each pair record the army 1
[energy readings](../../tools/differential/barrier.mjs) each tick
after `service` and before any pose sample. The `supply` fields are
pad entity, stored energy, income, request and usage. Keep the
numeric values in the native economy API units. Report the readings
at the first attachment, first health gain and final sample.
Compare them and the full per-tick sequence between providers.
The screened generator rating is 2500 energy per second. UEL0401
maintenance is 600 per second. Neither rate proves a repair grant.
Observe the actual storage, requests, usage and health increments.
The nominal grant requires 30 energy and no mass for 50 health.
Credit recovery only while docked after a measured loss. Leave
grant internals open. Record detachment independently.

On both reference arms, the [power history](../reference/fixtures/T410/power.tsv)
for the `grid` condition accompanied the same live streams and
common markers as the baseline. The
[generator condition](../reference/fixtures/T410/support.tsv)
changed only the additional spawn in the inputs. With
URB1301, tick 96 had 5000 stored and income 252. Without it, the
readings were 0 and 2. Both requested 90. The powered aircraft
reached 3950 and 4000 health at ticks 97 and 98, then detached at
105. Without the generator it stayed attached at 3900 through 899.
This supports the supply explanation on this setup.

Run `dockFundedRest` for the seven `dockLongRest` aircraft in
their existing order. Keep their original jobs. Use the
`generator` condition above for the new jobs with their own
aircraft, damage and maximum health. Replace `-long-` with
`-generator-` in the new IDs. Count health gain and release only
when measured on each recording.
The seven additional reference pairs kept the same attachment
times as the original jobs. With the generator, each aircraft
gained 50 health twice and detached ten ticks after attachment.
Without it all seven remained damaged and attached through 899.

## URA0302 root correction

For URA0302 slot 0, parent -1, use the [screened local rest pose](../reference/fixtures/T410/aircraft-roots.tsv).
The scale word is `3eb33333`. Use positive zero for all three XYZ
components. Set WXYZ to `3f7fffff 33b504f3 00000000 00000000` in
binary32. Preserve these bits. Do not normalize or replace the
rotation with identity. Keep all children in their own local frames.
Use the aircraft root fallback for the absent passenger socket.

Neither arm read an animation clip for this aircraft. The V2
[actions](../v2/attachments/actions.tsv) and
[weapon masks](../v2/attachments/masks.tsv) have no URA0302 row.
There is no observed masked channel or animation contribution to
apply here. Compose the unchanged local pose with the moving body
every tick. This reproduces all 445 observed root XYZ and forward
samples. [Root stages](../reference/fixtures/T410/root-stages.tsv)
separate measured body WXYZ and world forward from reconstructed
world WXYZ. At script tick 92 before attachment, world XYZ is
`43000000 414e787a 433c834c`, forward is `ae927964 baf5227c 3f7fffe3`,
and composed WXYZ is `3f7ffff9 3a752283 ae355fa8 3211c8f6`.
The same root sample persists at the tick 93 callback. Body
orientation first differs on the next script sample.

Run both `dock-410-urs0202-ura0302` arms. The first sim-96
probe difference is root forward Y at tick 5, reference `b43504f2`
and candidate zero. All provider slots match. Both recordings first
differ at completed beat 93 on entity 2. Change only this local root
for the initial test. Require agreement on both ordinary and probe
streams as well as the root observations. Preserve the callback at
93, health gains at 95 and 96 and departure at 103.

The [diagnostic run](../reference/fixtures/T410/root-diagnostic.tsv)
applied only the slot 0 rotation to sim-96. The layer SHA-256 was
`2755d3ffd5226a7ac17b26cfb110992788e443d05937fafed8be7c9cdcfb3ccd`.
Both affected arms recovered. All 18 `dockRosterAComplete` jobs
matched 8,118 live states, 180 checks and 28,925 point samples.
View and entry tails still differed after the cap. Keep this layer
separate from the installed sim-96 result.

## Installed evidence

Run [the fixture exporter](../reference/fixtures/T410/results.mjs)
on a combined differential report. Pass the path to `report.json`
first and a new output directory second. To regenerate
`root-diagnostic.tsv`, pass the diagnostic report third.
To export the separate `repeat-96.tsv`, pass the repeat report fourth.
Use the unmodified sim-96
installation. Match each trial's job, native recording, reference
manifest and script to the screened tables. Reject duplicate or
missing jobs, mixed editions and mutations. Export tab-separated
measurements with one row per job in `sim-96.tsv` and one row per
registration in `actors-96.tsv`.

For each actor count ordinary attempts and matching visits. A visit
requires an attachment followed by detachment at the same physical
slot, matching live streams and event sequence in both arms and
no observed change caused by the probe. A visit does not require
repair. Count health and fuel gains separately. Record attempted
jobs with no attachment and visits without release. Any unequal
live or event result takes precedence over a positive sample.
Report a probe effect separately. Distinguish an untested actor
from an approach without attachment. Include XSC9011 as blocked.
Retain the number of missing native reports and the reader tail
differences independently. Never promote a bounded visit into
proof of a complete replay or coverage of every provider pairing.

The [116 installed jobs](../reference/fixtures/T410/sim-96.tsv)
use sim-96 digest
`dbe39895fa63cda8ea67866655a66ec7cd7b3e0452a02aa78192c53b859a0198`.
The 58 pairs cover six providers and all 41 eligible aircraft.
The reference recorded 56 attachments and 47 completed visits,
including one completed visit per eligible aircraft or more.
There were two approaches without attachment and nine visits that
ended the sample still attached. Recorded points covered 248,185
samples. All 445 unequal points belonged to URA0302 slot 0.

All 58 pairs preserved ordinary live behavior with the probe.
114 jobs matched the live simulation and 115 matched every marker.
The two URA0302 jobs accounted for 716 unequal states out of 67,616
and 16 unequal computed checks out of 1,466. Only two jobs matched
all post-cap tails. The [actor grades](../reference/fixtures/T410/actors-96.tsv)
credit 45 registrations with a matching visit. They mark both
participants in the divergent pair as different and XSC9011 as
blocked. A different result on URS0202 does not assign fault to
its model. The [separate installed repeat](../reference/fixtures/T410/repeat-96.tsv)
matched both live streams and all 20 scheduled reports.
