# T133. When did the two Outer Beacon requests occur?

[T130](../T130/findings.md) separated label, parent and rest point.
All changed histories first differed at beat 14,400. The
[ordered selectors](../T130/requests.tsv) identify a model and a
method, but do not date either request. Test whether the first
fourth-muzzle request had already occurred by the scheduled check.
Date successful and failing lookups independently of any warning.

## Record a clock on the same stream

Use the [pinned diagnostic](../T130/inputs.tsv) with the same query
recorder as T130. A fresh [test selector](../T121/method.md) with
a unique name should return false and write exactly one native
row. [IsValidBone](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/src/moho/entity/EntityLuaFunctions.cpp#L1132-L1175)
uses a different rule from the emitter and projectile requests.

Run one private [scenario task](../T64/observer.lua) from the
otherwise empty `OnStart`. Preserve army initialization. Wait
five ticks, verify the tick and advance by one-tick waits to
14,449 inclusive. Reject skipped or repeated ticks. Mark ticks
14,200 through 14,449, exactly 250. For each tick, do the following.

1. Visit brains 1 through 8 in order. Select the first living,
   fully built commander in the first matching list, using
   `GetListOfUnits(categories.COMMAND, false, true)` in the order
   returned. [The list](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/src/moho/ai/CAiBrainLuaGetters.cpp#L818-L847)
   alone cannot certify eligibility. Skip destroyed, dead or unfinished
   units. Check that construction has ended, the completed fraction is
   one and the army matches the brain. Require these same tests again
   at both markers. Stop if none exists. Keep the entity, its exact
   signed decimal ID string, brain number and lowercase blueprint.
   Never pass the ID through a Lua number.
2. Run marker A on that commander. Fork a single child with the
   same unit and the same expected tick. The child runs marker Z
   and returns without waiting. At each marker require a living
   unit with the same ID and blueprint, and sample
   [GetGameTick](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/src/moho/sim/SimLuaGetters.cpp#L465-L474)
   before and after the test. Log the phase, tick, brain, ID,
   blueprint and result. No game order, change to an entity,
   global override, callback replacement or added actor.
3. In the marked arm only, call `IsValidBone` once at each marker
   with `T133_A_14200` through `T133_Z_14449`, substituting the
   phase and the actual five-digit tick. Require exactly false.
   Neither marker identifies the actor using the fourth muzzle.

A [fork](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/src/moho/task/CLuaTask.cpp#L390-L449)
can join an ongoing [task walk](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/src/moho/task/CTaskThread.cpp#L1128-L1285).
Test the actual order. Require A followed by Z with equal ticks,
then A of the next tick. Z need not be the final task on a tick.
The [Lua stage](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/src/moho/sim/SimTick.cpp#L1698-L1720)
precedes the [scheduled check](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/src/moho/sim/SimTick.cpp#L1838-L1843).

## Bind observed ticks to beats

Add `--load-trace` to each reader. Preserve the raw
[version 2 records](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/src/headless/ReplayRunner.cpp#L194-L245).
Separate L, C and D. The [load sample](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/src/moho/sim/SimTick.cpp#L1557-L1610)
uses the advancing update's index, current beat and resulting tick.
The [opening sync](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/src/moho/sim/SimDriver.cpp#L1329-L1332)
[retires beat zero](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/src/moho/sim/SimTick.cpp#L929-L946).
The [L index](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/src/moho/sim/SimBeatTimes.h#L25-L34)
counts earlier advances. Check unique L indices from zero by tens
through 14,450. Expect beat and tick one at index zero. Require beat
equal to index plus one and continuous tick advances through the
marker window. In particular, bound **beat** 14,400 using **indices**
14,390 and 14,400. Require those two rows to report beats and ticks
14,391 and 14,401 respectively. Do not substitute a D index or
equate a load index with its beat.
An advancing update can increment the tick at most
[once](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/src/moho/sim/SimTick.cpp#L1620-L1632).
Infer intervening beats only between two verified samples ten beats
and ten ticks apart. Keep elapsed times, Lua heap sizes and other
counters separate from the clock. A pause, gap or uncertain
endpoint precludes interpolation through it.

## Run fixed controls before scoring

Use the original [T130 recordings](../T130/recordings.tsv),
[installations](../T130/arms.tsv) and framework. Retain the
eight AI seats, seed 4165, 3840 rules, ordinary hooks, 0x1F mask,
separate local profiles, focus −1 and untouched native files.
Use no live writer, network, additional provider or user settings.
Seal tool, installation, source, script and recording identities,
commands, order and negative checks before launching. Provide a
fresh four-file copy of the authored Outer Beacon map above each
private installation. Change only its script as described below.
Keep virtual paths and all other winners unchanged.

| Role | Scenario | Selectors expected |
| --- | --- | --- |
| O | Original script | Complete T130 trace |
| S | Same task and forks, log only | Complete T130 trace |
| M | As S with test lookups | T130 plus 500 known misses |

Read O on J then B, S on J then B and M on J then B. Have a second
checker reconstruct every control and compare measured intervals
before continuing. Reserve R and H in that order within each role
for the same protocol. R changes the parent from J, H changes the
point. No further variants in this series.

* Verify the exact recording and [delivery positions](../T130/reports.tsv).
  Keep the missing report at 14,450. Require exit zero, 14,454
  [states](../T130/streams.tsv) including all three tail states,
  290 computed checks, 289 matching reports, all 5,334 registrations,
  [ordered warnings](../T130/warnings.tsv) and no new fault.
  Keep the [access checks](../T130/access.tsv) with separate mount
  validation. Verify reads of the script and target model. Report
  repeated metadata or private mount changes separately. Reject a
  changed data source, content read or model on the shared path.
* For S and M compare all markers in order apart from the test
  result. On M require one matched row per marker with blueprint,
  its level-zero model, `cfunc_EntityIsValidBoneL`, argument 2,
  `test` rule, string selector, missing index and miss. No matching
  prefix on any other row. Remove only these matched rows on a
  comparison copy. Match the entire [T130 file](../T130/queries.tsv)
  including header, order, line endings and multiplicity against
  each resulting trace. Check every fourth-muzzle row in the
  projection. Keep its raw ordinal as well. Do not use column
  positions or ordinal offsets as elapsed time.

## Score the chronology

Take every natural `Turret_Muzzle04` attached-emitter and weapon
projectile request from UAA0203 using the [T130 rules](../T130/method.md).
Match the first three muzzle selectors separately as controls.
For each request record the nearest earlier and later markers in
native order. Between A and Z of tick t, the interval is [t,t].
Between Z of t and A of t+1, keep [t,t+1]. At an outer edge keep
only the available bound. Preserve absent requests as absent.
Report separate bounds per occurrence, method, arm and result.

Predict the first emitter error on B and the first emitter and
projectile resolutions on J, R and H by the 14,400 check. Also
predict the same intervals across J, R and H for both occurrences
of each target method. Credit the first prediction only with an
upper marker on or before the advancing beat 14,400, before the
check. A lower marker on a later beat refutes it. A bracket
crossing the check leaves it open, even with an apparent change in
that beat's published state. Score equal intervals only on two
finite bounds. Preserve all contrary or ambiguous observations.

Challenge admission with a skipped child, wrong tick, reversed
pair, duplicate selector, missing natural request, changed model,
changed status, altered tail and shifted load sample. Test a
same-tick pair, adjacent ticks, an outer bound, a lookup after
the check and a missing request as distinct outcomes. Stop at
the first invalid control and preserve unopened runs.

This can place a model lookup relative to a scheduled check in
a playback. It cannot identify the individual receiver, its
lifetime, a successfully created effect or projectile, a damage
event or the cause of a state difference. Keep all probes out
of the product. Preserve the separate [attribution requirements](../T130/method.md#what-this-evidence-cannot-date).
