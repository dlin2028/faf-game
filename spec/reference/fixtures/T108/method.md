# T108. Can a single prop edit change a removal check?

[T103](../T103/findings.md) and [T105](../T105/findings.md) found
that the earlier update of one erased prop predicted a later
check change. A whole model substitution can change its label,
positions and bounds together. Separate those effects in a new
script and recording at the same authored site as [T97](../T97/plan.json).
Fix the [plan](plan.json) before observing play. This study uses
project-authored models only.

The initial design required the two [T91 queue scripts](../T91/recordings.tsv).
Their hashes survived. The exact pair and a complete reconstruction
recipe were unavailable. No game ran under that design. Treat
the [T91 timing](../T91/timing.md) as a prediction only. Leave
all older recordings closed.

## Build the new field

Use the [production sim-32 receipt](../../../forms/sim-32/edition.json)
specified in the plan and the [pinned tools](../../../reproduction/pins.json).
Keep the server, headless reader and companion outside the
installation. Preserve the usual hooks, FAF build 3840, simulation
fixes 0x1F and [ordered packages](../../dependencies.md). Check
the complete installation and the actual ordered mounts.
No original installation, external map, other model provider,
active player or service participates.

* Rebuild [Relay Plain](../../../atlas/desktop/relay.md) from the
  public [Atlas recipe](../../../atlas/reproduction/README.md).
  Use the 1,102,791-byte terrain and 5,088-byte save unchanged.
  Replace each `relay_plain` in the scenario descriptor with
  `relay_t108_q133` and the first `Relay Plain` with `T108 q133`.
  Keep the final LF. Expect 695 bytes. The new stem is
  `/maps/relay_t108_q133.v0001/relay_t108_q133`. Use the ordinary
  descriptor, save, script and terrain suffixes. Supply exactly
  these four files under a scenario mount above the installation.
* Use the [T11 match](../T11/README.md) fields in order. Encode
  the two assignments as compact Lua following the
  [project encoder](../../../../tools/combat.mjs). Use Seat1 and
  Seat2, human, factions 2 and 1, teams 2 and 3 and string owners
  1 and 2 respectively. Apply all 33 typed [defaults](../T01/settings.json)
  in order and seed 4165. Append `ScenarioFile` with the new stem
  and `_scenario.lua`. Keep both LF terminators. Expect 1,531 bytes.
  Verify the [fixed digests](plan.json) and reject an old name,
  changed faction or repeated owner.
* Publish the new scenario script, deterministic generator and
  exact input identities before observation. Only the observer
  flag may change between clean and observed. Use private copies,
  one worker and fresh profiles, tools, caches and outputs per role.
  Seal the program, installed inputs, variants, ordered commands,
  model origins, paths, controls and predictions before launch.

## Hold the queue fixed

Follow [T22](../T22/driver.lua) for army initialization. Set both
commanders to hold fire. Use the first as the only worker. Observe
the actual game tick of each action. Use a fresh thread with
an initial ten-tick wait and [one-tick steps](../T90/clock/DESIGN.md)
thereafter. Require the actual tick to equal the expected tick.
Emit markers for completed calls in both modes. Require a live
parent after creation. Never correct drift by changing a site
or retiming an event.

| Tick | Action |
| ---: | --- |
| 10 | Warp the worker to [105,16,136] using identity orientation [0,0,0,1]. |
| 92 | Create one `tund_pine01_group2` by `CreatePropHPR` at [105,16,153]. Use 157.5 degrees heading, zero pitch and roll. Derive the registered ID by replacing the T08 group model suffix `_lod0.scm` with `_prop.bp`. |
| 113 | Issue one `DamageArea` with nil instigator at the same anchor, radius 1, amount 3, type `TreeForce` and friendly damage enabled. |
| 133 | Use the [T28 whole-field query](../T28/method.md) on the 256 by 256 field. Require 14 live children of this group with unique IDs. Exclude the parent. Issue one ordinary `IssueReclaim` per child in ascending numeric public entity ID order. Keep the command queue. |
| 360 | Sample the last tick. Verify the separate native forced stop. |

Pass the one-worker list and one live child to each
[reclaim call](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/src/moho/sim/CCommandLuaFunctionRegistrations.cpp#L2866-L2905).
It returns no Lua values, including on normal completion. Count
completed calls and check their effects independently.
Query the same set at 133 in both modes. In observed mode take
one sample after any action on each integer tick 10 through 360.
Follow the [sample order](../T28/observations.tsv) from tick
onward. Count live group, S1, S2 and S3 separately from one
whole-field inventory. Keep only [registered family IDs](../T08/children.tsv)
and discard destroyed objects. A [nil inventory](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/src/moho/sim/SimLuaGetters.cpp#L771-L856)
counts as empty. Require the positive observations at creation,
split and request. Use the [signed decimal string](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/src/moho/entity/EntityLuaFunctions.cpp#L2106-L2118)
from each public entity ID. Check decimal syntax and uniqueness.
Sort numerically by sign, magnitude length and digits, reversing
magnitude order for negatives. Preserve digits even when conversion
to a Lua number would lose precision. In observed mode at 113 check
the full T08 order and log a success flag only. Expect counts
[0,4,4,6]. Store no child positions, poses, public IDs or routes.

Sum the mass and energy offers in sorted order. The worker's
`GetReclaimCosts` returns seconds, energy and mass. Record both
Moving and Reclaiming as 0 or 1. Read cumulative reclaimed mass
and energy from public army statistics and both stores separately.
Require finite quantities printed to nine significant digits.
Keep integer counts. Require all 351 rows.

Predict first movement at 134 and first work at 224. For each
integer j from 0 through 13 expect one erasure, one inventory
loss and a fall in each aggregate offer at 226 + 3j. Both credits
rise only one tick later. Require the [final credits and stores](plan.json)
at reported precision and no remaining children. Check the whole
schedule in both directions. A request alone cannot prove work.

## Change one property at a time

Make one ordinary clean live recording with no extra model.
Verify its bytes before and after every read. Compare clean then
observed for each arm in order. Use the same extra mount priority
above installed content every time. Place only the S2 path in
that mount when required. Generate each treatment directly from
the [sim-32 record](../../../forms/meshes.jsonl) and [encoder](../../../forms/README.md).

| Arm | Only change from the B file |
| --- | --- |
| E | Empty mount, S2 read from the installation |
| B | Byte-identical S2 on the extra mount |
| M | Replace its root label `TUND_PINE01_S2` with `TUND_PINE01_S1`. Only byte 77 changes from 50 to 49. |
| H | Add 0.125 model units to Y on vertices 138 through 173. |
| I, held | Add 0.125 to Y on vertices 102 through 137. |

Verify 174 vertices in five parts of 30, 36, 36, 36 and 36.
For zero-based vertex j the Y offset is 192 + 68j, little-endian
binary32. Each of H and I has exactly 36 differing bytes. Verify
each increment exactly, equality of every other field, structural
validity and the pinned digests. Recompute [size and bounds](../../models.md)
from positions with one identity root. Only H raises maximum Y
and the largest span, by 0.125. M and I retain all extrema. Keep
blueprint IDs and parent, bindings, selectors and poses fixed.
Reject a new reported lookup failure. Silent lookup effects remain
open.

## Establish the target before M

At 113 require parent deletion and 14 distinct births in both
readers. Require the order flag in the observed reader only.
Derive each type by a single inventory component falling
by one while the other three stay fixed. Require one and only
one corresponding army 0 child `x2` erasure at that beat.
Join by entry key to one `c2` birth and one `e2` update at
113. Verify all 14 lifetimes in both directions with stable
keys, no reuse, missing object or ambiguity. Compare the clean
and observed entries. Never equate a public ID with a packet
key or infer a type by removal ordinal.

An independent reviewer must reconstruct the same four S2 keys
and the key removed ninth at 250 from both E and B. Seal these
privately. A valid non-S2 target at 250 rejects the prediction.
An ambiguous join leaves it unresolved. Stop in either case.
Do not substitute another target.

## Blind the scheduled checks

Compare each treatment directly with B. Score two responses
separately. A split response changes exactly the four sealed
`e2` digests at 113, state 113 and zero-based field 9 of the
army 0 view at 113. A check response changes only the computed
check at 250. Zero means complete equality of that stream.
The same patterns are candidates for each response.

| Sensitivity | M | H | I |
| --- | ---: | ---: | ---: |
| Every edit | 1 | 1 | 1 |
| Root label alone | 1 | 0 | 0 |
| Both position edits | 0 | 1 | 1 |
| Outer extent | 0 | 1 | 0 |
| None of these edits | 0 | 0 | 0 |

For each of M, H and I keep checks, notices, exit status,
console, logs and other indirect signals closed. Use a separate
view of only the entry evidence needed for the split. Before
opening either result for an arm have an independent verifier
reconstruct the changed set from its clean entries. Seal one
prediction per arm of unequal check 250 exactly when that set
contains the erased key. Require the observed reader to repeat
the clean result. Keep contrary outcomes
even when they refute this transfer. Do not adjust the prediction.

Require independent admission of the first eight reads and
all 28 pairs before I. Seal every surviving prediction for I
separately for each response. Stop expansion if either has no
survivor. After I require independent reconstruction of all 45
pairs. Two changes relative to B need not equal each other.
Retain actual values in each comparison. A response on I rejects
a rule confined to changed bounds. H alone cannot distinguish
size, root bounds or a specific region. M cannot establish a
file checksum mechanism.

## Admit only controlled readings

* Check the server launch, log, input identities, recording,
  361 live states and eight checks through 350 by 50. Apply the
  [source rule](../T70/experiment.md) with silent seats 0 and 1
  and server source 2 selected in that order per Advance. Only
  source 2 may advance or report. No seat commands. Require one
  and only one stored report at each scheduled live beat including
  zero. Keep each position separate from its referenced beat. Verify
  stored payloads by beat, including any the reader ignored.
* Use the ordinary diagnostic [reader](../../experiments.md)
  with focus −1, disk trace, blueprint order, army 0 view
  packets and their entries. Require all 5,334 ordinals and IDs
  in [T02 order](../T02/registry.tsv) and verified roots before
  normalization. Require actual data
  operations on the group and three distinct child models at
  level zero. Only S2 may come from the extra mount, and must
  do so except on E. Compare normalized data accesses with
  multiplicity. Keep metadata, repeated stats, listings, scripts
  and reader-local operations separately. A stat alone cannot
  establish use.
* Require the Advance count plus three reader states, scheduled
  checks and [T91 packet boundaries](../T91/boundary.md). Match
  controls with live and each observed reading with clean.
  Require equality of E and B on all shared streams. Compare
  every shared tail, including any additional common packets.
  Keep one-sided rows and entries by side and first beat.
  Preserve ordered keys, army digests and all entries outside
  permitted differences. Require identical actions and samples
  across arms. Require exit 0 without a mismatch or exit 1 with
  the sole corresponding warning at 250.
* Challenge admission with a cross-type erasure swap, missing
  sample, changed shared tail, report position in place of its
  beat and an extra vertex edit. Stop on a failed control, input
  drift, changed clock or lifetime, new fault or unexpected
  response. Keep the first deviation and unopened arms visible.
  Separate a contrary prediction from an invalid observation.

Publish original work and screened aggregates only. Leave this
diagnostic out of the playable package. This forced study cannot
establish an original layout, a correction, a natural game end,
mixed play, service compatibility or replay exchange.
