# T778 · Reclaim and capture with two commander pods

[Sim-132](readers.tsv) matched all 1,442 live states, 30 checks,
156,452 ordered entries and 78,458 markers on the [two recordings](arms.tsv).
The probes preserved all 15,179 common markers on each provider.
All 31,104 watched points agreed between providers. Each arm read
[the same four model paths](loads.tsv) once. [Three operations](service.tsv)
extend T706 and T771 coverage. These tests used the
[T731 Yard field](../T731/yard-inputs.tsv), seed 9821 and scripted
polls on ticks 5 through 718. Each writer and both reader profiles
had one startup warning per arm.

[Shutdown](shutdown.tsv) first differs at 735. Sim-132 has nine
extra views in the ordinary run and seven with probes, including
162 and 126 additional entries respectively. All 13 extra state
samples match. Neither army has a terminal result at the cap of 720.
Neither run qualifies as a strict replay pass.

## Commands and outcomes

Tick numbers in this section are script observations. Use entity and
serial together. Entity 2 was first a generator (serial 2), then
UEA0001 (serial 10). Entity 4 was the second friendly target (serial
5), then the replacement at the second hostile site (serial 12).

| Observation | UEA0003 | UEA0001 |
| --- | --- | --- |
| Owner and child | UEL0301_engineer 1, child 5 | UEL0001 3, child 2 |
| First child, first attached | 7, 32 | 418, 441 |
| Owner reclaim issue, target | 180, 2 | 460, 4 |
| Owner on that target | 181–191 | 461–521 |
| Child focused and reclaiming, HP decreasing | 183–191 | 463–494 |
| OnReclaimed credited to owner, removal | 192 | 522 |
| Autonomous prop 804257974 | 195 | 531–534 |
| Child capture issue, attachment | 240 attached | 560 detached |
| Capturing, first progress | 241–257, 242 | 561–685, 562 |
| OnCaptured and transfer | 258 | 686 |
| Army 2 to army 1 entity | 1048577 to 7 | 1048578 to 4 |
| Attached again | 293 | 713 |

LeftPod was requested at 15 and present at 418. Neither helper was
spawned or detached by the harness. Both owners were idle before
their reclaim order. The original friendly UEB1101 lost health during
each child's own focused reclaim interval. All 11 and 61 owner
readings and 9 and 32 pod readings of work progress remained zero.
Shared work is confirmed. Individual contributions are unknown.
UEA0001 stopped on the assigned generator at 495 and its owner
continued. Exclude the subsequent autonomous acquisition in both lanes.

Both direct captures preserved queue type 29. Type 21 was visible
on the issue tick, then the ordered child focused and captured the
original target. Both targets received OnCaptured with the assigned
child as instigator. Each site changed directly to one completed 600 HP
UEB1101 in army 1 at the same XZ. No empty or double census appeared
at those transfers. UEA0003 reclaim repeats the positive control.
The other three behaviors passed on the installed reader.

## Streams and instrumentation

Each reference arm retained 721 live states and views, 78,226 ordered
entries, and all 15 computed and stored checks. No reference pair
difference appeared in live streams, orders, outcomes or 15,179
common markers. Neither army resolved by the cap. The probe had
63,279 markers including 124 intercepted random calls. Both tails
agree on 13 additional states, 14 views and 264 entries, with no
further checks. See arms.tsv and tails.tsv. Keep report delivery
advance, scheduled beat and script observation tick separate.

Lanes, orders, links, services, health and money preserve the chronology
and economy. The callback table retains 44 callbacks with draw indices. The query table
records 13 reads. The two named owner reads at 6 and 418 agree with
slots 19 and 20 respectively. Nine unqualified reads agree with body
XYZ. The two OnReclaimed reads precede removal on the same tick and
have no remaining body poll. The effect table contains 36 beam attachments and
21 attached emitters. All 56 same-tick source comparisons agree exactly.
The UEL0001 emitter at 16 used AttachSpecial01, path 0/1/6/21. Its
source XYZ was measured but that path had no slot watch.

## Attachment measurements

The packed transform values use binary32 words in hexadecimal. The body table converts Lua XYZW
to XYZ/WXYZ. The point table retains XYZ and signed forward plus the probe row.
The local table uses T419, T771 and V2 control paths with translation scaled
exactly once. The clock table retains raw arm angles and exposure flags. No
opening or movement handle returned a sample and no unit reported
paused. Dashes preserve unavailable values.

The local and world XYZ/WXYZ columns in points are reconstructions.
The observed XYZ and forward take precedence. Forward alone cannot
identify twist or quaternion sign. Resolve parents in order using V2
float32 join and rotate. The following fits reproduce all 14,048
owner, helper and anchor watches and 17,040 of 17,056 structure
watches. These fits assess reference inputs only.

* Apply positive Y heading at UEL0301 slot 3 or UEL0001 slot 1 and
  negative X pitch at slot 16 or 15 respectively. Keep UEL0001
  pitch at zero on tick 461. Getter angles remain stale after release.
  From 198 or 537 respectively set pitch to zero and return heading
  towards zero by binary32 pi/10 or pi/20 radians per tick, stopping
  at zero. The clock table retains measured and applied angles separately.
* For each generator lifetime, the rotor table supplies inferred Y angles for
  slots 1 and 2 from their measured forwards. Slot 3 forward further
  constrains slot 2. All 4,264 fitted samples reproduce the observed
  directions. Slots 3, 4, 5 and 6 translate on local minus Z, plus X,
  minus X and plus Z. The fitted offset rises 0.02 world units per
  tick to 0.12 and holds. A transfer poll retains full extension,
  then starts again at 0.02 on the next poll.
* The initial four structure slot sets at tick 5 use the identity
  spawn orientation in the fitted basis. Body orientation is recorded
  separately. All eight watches on each of 4 and 1048578 are higher
  than the model by 0.0078125 on Y at that single tick. The origin
  of this residual remains open. All later structure polls agree.

## Repeat

Follow the [pod order protocol](../../../changes/2027-01-02-pod-orders.md).
Use the T731 field as `FAF_GAME_YARD_FIELD`. Generate a fresh pair and
follow T771's ordinary and probe procedure. Use separate empty output
paths for each arm. The comparator must track the lifetime at the
callback tick. Its first version rejected the second use of entity 2
during the reference check. Correcting the lookup preserved the
recordings and scripts. Test ownership, order delivery, stalled work,
entity reuse and transfer independently.

```powershell
node tools/differential/main.mjs plan --family pods778 --out out/pods778
node --test tests/differential-pod-orders*.test.mjs
```
