# T70 · Group spacing changes the cost of reclaiming trees

**Keep the existing provider.** The [subsequent comparison on the historical sites](../T72/findings.md) did not recover a matching public sequence.
The two independent group designs changed movement and payment timing in
all six active split trials. They preserved every tested inventory and final
payment. At the primary site the new spacing also delayed full credit by
79 to 94 ticks. That is a substantial cost to a player who needs the next
build or move. No run in this experiment measures improvement against
an original product.

## Which differences need explaining?

[The historical join](history.mjs) pairs T29's two runs with T25's
sim-28 readings by recording digest and scenario, including all 54
openings. The affected 35 openings have the same first differing beat
and number of changed states across the isolated substitution in sim-9
and the later full sim-28 comparison. The equality concerns those counts
and first beats. It cannot establish identity of every later update.

* The isolated substitution changes 486 of 4,104 live states and 107,033
  ordered entries. All 108 scheduled checks agree. The first changed
  entries are prop updates. In the converse, all states, checks and
  entries agree with the historical reference.
* All 35 changed openings read both group and child products. Five
  matching openings did too. Another two read only groups. The other
  twelve read neither set. Reads establish exposure. They do not prove
  that a group split or that a marker affected reclaim.
* [T28](../T28/findings.md) substitutes the group, the children, or both.
  Each intervention changes state in 13 of 20 scenes and a scheduled
  check in ten. Child-only substitution preserves every public series.
  Group-only and combined substitutions both change play in the same
  five delayed orders. Empty mounts preserve all comparisons.

For the group-only reading the four startup cases give three changed
state sequences and no changed checks or public values. Delayed intact,
single, absent and passive controls all agree. Both quiet splits and
both blasts change state and checks without changing public samples.
All six delayed split orders change state and checks. Their final-credit
shifts in T28 are 0 and +1 ticks for D, −65 and −3 for O and −4 and −11
for the two reserved sites. Those particular results rule out a uniform
delay as an explanation or a fix.

## What the engine does with a model

Paths here name public scfa-re source below `src`. They describe current
code. No runtime probes of private state are required.

1. `moho/entity/Prop.cpp` in `Prop::Prop` sets the three scale components
   from `Display.UniformScale`. At creation a reclaimable prop occupies
   grid cells according to its starting location and footprint. The prop
   default scale is 1 in `moho/resource/blueprints/RPropBlueprint.cpp`.
2. In `moho/sim/SimLuaFunctions.cpp`, `cfunc_EntityCreatePropAtBoneL`
   creates a child at the selected group marker, then uses the child's
   own root for alignment and calls `Warp`. The distance from the group
   center to the marker depends on the group scale in `moho/entity/Entity.cpp`,
   `ENTITY_BoneLocalTransform` and `Entity::GetBoneWorldTransform`.
   A distinct native helper in `Prop.cpp` also splits props. This analysis
   follows the public creation API associated with the T08 slots. It
   does not identify which path ran for any particular T29 entry.
3. `moho/unit/tasks/CUnitReclaimTask.cpp` computes horizontal range to
   the current reclaim target and subtracts the larger footprint dimension
   of each participant. The ordinary preparation branch requests movement
   beyond the builder's maximum distance or within one raw unit. Other
   stages check range, set aim and query reclaim costs. Moving, Reclaiming,
   target disappearance and resource payment are distinct observations.
   Changing only a group can therefore affect an entire sequence of orders.
4. `headless/StateDigest.cpp` in `DigestPublishedState` includes current
   and previous spatial values in entity updates alongside health, scale
   and other fields. Matching public inventory and credit do not imply
   equal updates. A changed digest alone cannot name a field, prescribe
   an adjustment or explain an original model. The child-only differences
   in T28 remain an independent limit on exactness.

## A tested design rule for our own groups

The [survey](survey.md) used the public registered fields of seven
objects in standalone sim-29. Each clean and observed reader positively
read all seven products. The observed replay matched the clean reader
through both 92-state streams. All 76 live states and both checks matched
the server. The shared scale is about 0.06, well below the native default.

| [Measured family](metrics.tsv) | Horizontal size | Footprint | Spawn slots | Baseline maximum marker radius |
| --- | --- | --- | ---: | ---: |
| D group | 3.7 × 6 | 4 × 6 | 5 | 0.113 |
| O group | 7.25 × 9.75 | 8 × 10 | 8 | 0.143 |
| Five child types | 0.1 × 0.1 | 1 × 1 | 0 | — |

The last column is calculated from the **project** rule in
`generators/model/rig.mjs`, function `anchors`. For these products the
dimensions default to one. Multiply the radius `0.84 × √i` of slot i
by the measured group scale. Even the diameter of the resulting disk
is smaller than one child footprint width. This describes our model
in nominal simulation units before any effects of alignment or terrain.
It gives no information about another author's choices.

[The rule](experiment.md) takes the smaller measured horizontal span
on each axis, reserves half the widest child footprint at either edge
and converts the available half span back to project units. Keep the
generator's own angles. Use equal-area radial bands to spread markers.
The measured dimensions bound the design by choice. The engine does
not require those bands or guarantee distinct occupied cells.

To try a separately authorized group, use [plan](envelope.mjs) with
the group model token, expected spawn count, complete ordered T08 rows
and a table keyed by blueprint with the five public fields in
[metrics.tsv](metrics.tsv). It returns two radii per project slot.
In the generator's group plant branch use the matching pair for the
existing sine and cosine multipliers. This assumes the same unit
dimensions as these products. Restrict the rule to reviewed parents.
Reject missing or conflicting records, extra or missing slots, and
nonpositive available span. Preserve selectors and generate each mesh
with its existing surface writer. Verify unchanged child products and
all outputs against [the experiment pins](products.tsv) for D and O
before trying another family. Repeat the controls for that family.
In a separate rebuild the generic rule reproduced all seven baseline
and seven experimental hashes, including both parents used in these trials.

The existing `plant` routine in `generators/model/surface.mjs` also
uses these markers when drawing the group's plants. It draws the
root as well as the spawn slots. Our prototype changes marker spacing
only. Tree height, canopy coverage, root appearance, level-of-detail
transitions and visual consistency with the individual plants have
received no graphical evaluation. Only the two group level-zero
products changed. The five child products remain byte-identical.

## Standalone results

Ticks below come from [public activity](activity.tsv). An arrow runs
from unchanged sim-29 to the independently spaced group. A dash means
the flag never appeared during the order window. The two held trials
use the reserved site in this [experiment](experiment.md). Site labels
and recordings here are independent of T28.

| Case | First Moving | First credit | Last credit | Delay | Different live states | Different checks |
| --- | --- | --- | --- | ---: | ---: | ---: |
| D first | — → 132 | 126 → 126 | 138 → 222 | +84 | 233 | 6 |
| D quarter turn | — → 132 | 126 → 126 | 138 → 232 | +94 | 233 | 6 |
| O first | — → 131 | 126 → 125 | 147 → 226 | +79 | 239 | 6 |
| O quarter turn | — → 131 | 126 → 125 | 147 → 226 | +79 | 239 | 6 |
| D held | 121 → 121 | 262 → 262 | 274 → 310 | +36 | 102 | 3 |
| O held | 121 → 121 | 262 → 262 | 283 → 298 | +15 | 38 | 2 |

* All active splits created the expected inventory, issued all five
  or eight orders and finished by the stop. D paid 15 mass and 100
  energy. O paid about 12.8 mass and 128 energy. First Reclaiming
  remained at 121 in the primary cases and 259 in the held ones.
  All final stores were full. In O's primary cases the first inventory
  change precedes the first movement difference. A movement-only
  explanation would miss part of the effect.
* Both intact orders and both single-child orders matched throughout.
  The intact trials read the changed parent. The single-child trials
  read only member 1. Both quiet splits differed in exactly one state
  and one check at beat 100. Their public samples matched throughout.
* [Differences](delta.tsv) cover 1,086 of 3,932 live states, 31 of 88
  scheduled checks and 468 of 3,812 paired public ticks across the
  twelve interaction cases. In O held, the last changed state was 298
  but a scheduled check still differed at 300. The two measures answer
  different questions. [Intervals](intervals.tsv) preserve each run
  of changed states or checks, inclusive, in steps of one or fifty.

## Audit and decision

The [sim-29 manifest](../../../forms/sim-29/edition.json) and the three
[pinned tools](../../../reproduction/pins.json) were verified. The
[trial receipts](trials.tsv) include the survey and twelve fresh matches.
Two excluded setup pilots and the reason for each exclusion appear in
[the protocol](experiment.md). The 13 accepted recordings all reached
the configured stop without a match result. Every clean baseline replay
matched its server through the full live interval. No reader crashed.
All observers and empty mounts matched their corresponding clean readers
including the replay tails.

* [Roles](roles.tsv) distinguish server, baseline, observer, empty mount,
  spaced parent and its observer. State and check hashes cover full
  streams including reader tails. Positive model reads appear as bits
  in [T28 product order](../T28/products.tsv) for the relevant family
  or both families in the survey. The overlay bit records the replacement
  parent. A dash marks a field outside that role's instrumentation.
  The warning count includes preferences, other warnings and recorded
  check mismatches. Exit 1 occurs only in spaced readings with mismatches.
* [Reports](reports.tsv) retain scheduled report timing and match flags.
  [Samples](samples.tsv) start at tick 10 and carry forward until the
  next change for the same case and provider, inclusive of the stop.
  Inventory columns use T28's member order. Public values include
  total offers, flags, cumulative credit and current stores. No object
  locations or routes are retained.
* Run `node --test verify.test.mjs` from this directory to check the
  historical joins, screened table hashes, intervals, positive reads,
  role consistency, control outcomes, payment and adverse mutations.
  These checks operate on the screened evidence. Repeating the native
  comparisons requires the private recordings.

| Choice | Benefit | Risk |
| --- | --- | --- |
| Keep the existing provider | Preserves current recordings and avoids broad timing changes | Group spacing remains compressed |
| Test these two independent products privately | Directly measures a specific model choice against earlier cases | New movement can delay a build even where timing already matched |
| Enable the rule across families now | Consistent unit conversion | Most families lack the required evidence and behavior checks |

**Recommend the private two-product test only.** Compare the six T28
delayed orders and controls on the same historical inputs against both
the earlier baseline and the candidate. Track regressions in previously
matching trials separately from improvements. Keep the held cases
reserved, reproduce opening comparisons independently and retain all
mismatches. Neither aggregated totals nor one improved case establish
a safe default. Do not tune spacing to a particular recording.
