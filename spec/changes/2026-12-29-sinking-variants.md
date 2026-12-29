# T395 · Alternate naval deaths

T370, T371 and T373 killed each of 42 mobile naval units once. In the
sim-94 T388 combined report the isolated URS0201 pair read group 271
and XRS0205 read 346. The [S50 difference](2026-12-29-air-steering-and-sinking.md)
involves 272. The T387 reviewer reported a positive XRS0205 group 345
read at S50 state 20,308. Group 344 remains a lead. The original generator
varies placement, heading and kill tick but keeps match seed 9821.
Those inputs alone have not demonstrated the other branches.

## Selection and evidence

Use completed differential batch directories for the same provider.
Read coverage.json (675 IDs and manifest pin), actions.jsonl and
report.json. Reject mixed pins, overlays, duplicate trials, wrong
case digests, incomplete or inconsistent action inventories. Select
T306 naval IDs with motion other than RULEUMT_None. List all their
[actions](../v2/attachments/actions.tsv), including A001. Match ID,
group and exact path. Use the declared Display.AnimationDeath.Animation
role, preferring Display.WaterAnimationDeath.Animation where present.
Retain land, other and possibly overridden declarations separately.
Include units with no action. Compare slot zero changes against
[moving root declarations](../v2/attachments/channels.tsv).

For each path record actual positive reads by side in isolated beach
ship jobs for that subject. Require the job in the corresponding
action read list and its exact positive read in the trial. Check the
reference provider in V2 and the candidate's generated content or the
retained provider for retained actions. A dash,
group witness, model load, unrelated operation or another clip cannot
count. Report an isolated paired read only when that single death
path was read on both sides of the ordinary and probe arms, the
probe left both live streams and common events unchanged and the
probe observed SeabedWatcher. Preserve unpaired reads, missing paths,
first differences and removal evidence separately. A load is evidence
of a request. Controller activation, exact fractional parent-local
XYZ and WXYZ, adjusted floor contact, reclaim and release still need
consumer evidence. Use [T315](../../tools/differential/SINK.md) for
the existing probes and [the measurement procedure](2026-12-28-simulation-attachments.md)
for follow-up. Keep completed states separate from script ticks.

Prioritize unresolved 272, 345 and 344 in order, then other unobserved moving
roots with a mismatch, other differences and remaining alternatives.
Break ties by a seeded order. Schedule one pair per actor with the
first unused prelude count from 1 through 3. Skip completed choices
in supplied feedback. Exhausted alternatives stay open. Use unsigned
32-bit generation seeds other than the original window seed 3840,
zero-based offsets and positive batch sizes. Default to seed 395,
offset zero and two actors. Save the selection with the jobs.

## Incomplete or contradictory captures

Count every positive read of a declared subject death path before
using the expected provider and the action index. Require one path
per side in both runs. A second path, an unexpected provider or an
unindexed positive read blocks isolation and must be reported.
Retain ordinary and observer records without their partners as
incomplete. They cannot exhaust a prelude. Repeat both scripts with
a new, deterministic pair identifier if their usual name is already
taken. Replaying both keeps the observer control with the repeat.
Never combine halves from different captures to award a pair.

## Commands

Preserve the T370 ship generator, ordinary and probe scripts, match
seed, engine, two seats and beach. Add the following only for new
ship jobs with an explicit prelude. Use the seeded X, heading and
kill tick, and Z 164, 156 or 176 respectively for counts 1, 2 and 3.
The surface is Y 12 and nominal depths are 5, 3 and 8 world units.
S50 reached contact at about 4.66 units below the surface. The first
depth tests a comparable threshold. Use the observed terrain in
each case. Do not predict the removal tick from terrain alone.

At tick 5 create the ship as usual, then army 1 UEL0101 scouts
in index order at (80 + 16 × index,16,64), indices starting at 1,
identity orientation on land and hold fire. At tick 6 kill the scouts
in order. For each completed kill call emit a common prelude marker
with entity, ID, layer and actual XYZ taken just before the call.
Require a distinct positive runtime entity for each scout, separate
from the ship. Entity numbers need not be consecutive. XSS0303
receives scout 4 on both providers. Match observed numbers across
providers, including the ordinary and probe control checks.
Let ordinary death handling vary the draw order. Never draw or set
random values, select a clip directly or modify a controller.
Leave the ship kill at its generated tick and the cap at 450.

From the project root use a fresh output directory.

    node tools/differential/water-variants.mjs --feedback BASE --out JOBS
    node --test tests/differential-water.test.mjs tests/differential-water-variants.test.mjs

Use the existing T305 reference and installed candidate runners on JOBS.
Only a specification reviewer may collect the reference. Repeat the
planner with both --feedback BASE and --feedback NEW to assess the
actual paths and skip tried choices. Verify all original T374 hashes.
Reject invalid counts, rider preludes and missing or reordered commands.
Test misleading witnesses, different paths between arms, disturbed
probes, provider changes and stable slices. Compare every live state,
check, view, ordered entry and event, retaining tails separately. A
different observation alone cannot confirm a live divergence.
