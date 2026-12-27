# T135. What construction continues after the AI placement warning?

[T132](../T132/findings.md) linked five operand warnings to a missing
key. The fault might leave an existing build running, stop it, or
coincide with a new build. A message about a placement cannot tell us
which. Observe the work in the original [six games](../T132/cases.tsv).
Keep order counts, focus, visible construction and completed structures
as different observations.

## Keep the six controls intact

Use the [T132 second attempt](../T132/default.md) as the comparison.
Use precisely the [T128 recordings](../T128/runs.tsv), authored private
field versions, seed, normal hooks, settings, six armies, nine FAF
3840 packages, pinned sim-34 build, reader and Lua companion, focus
−1, flags and 233 live limit from its ordinary arm. This series has
no writer, service, new launch protocol or input command. Give each
reader a new directory, isolated profile, tools, init file and its
own four-file scenario above the installation. Check the installation
and mounts before and after. Keep every input and output private
apart from independent code and screened measurements.

* O uses the untouched script. W changes only that private script,
  preserving initialization and adding one observation task from
  `OnStart`. Repeat W once as D on the first case using identical
  bytes in a new directory. Never combine W with the placement
  observer, intercept a method, write a command, patch a return,
  change category membership or alter a unit.
* Seal inputs, program, run order, controls, comparisons and expected
  outcomes before launch. In the first two cases run O on both,
  then W on both, then D. Require an independent recount before
  opening the last four cases. Read those four in table order on O,
  then in the same order on W. Use one worker. Keep all attempts.
* For **each** reader require exit zero, the exact recording before
  and after, the same [history](../T132/readers.tsv) including tail
  and all five checks, the earlier report values and positions, the
  six archetypes in order, registered identifiers in order, and the
  ordinary diagnostics in order. This includes the original nil
  faults and both build warnings per target. Compare the normalized
  access keys, multiplicities, all data reads and mount winners.
  Isolate the intended script change, per-reader operations and
  repeated metadata lookups. Reject a new warning, changed shared
  content access, unresolved source, changed outcome, unexpected
  probe or change of state even after the measured interval.
  Separate the 234 states through 233 from 11 more on EE02-00 and
  12 on each other case. A stopped replay does not prove an outcome.

| Case | Home assignment | Earlier target army, home, tick, energy type |
| --- | --- | --- |
| EE02-00 | 00 | 2, 2, 131, `urb1101` |
| R-00 | 00 | None |
| EE02-S | S | None |
| R-S | S | 6, 2, 131, `urb1101` |
| EE16-00 | 00 | 5, 5, 127, `ueb1101` |
| U-00 | 00 | 5, 5, 127, `ueb1101` and 2, 2, 131, `urb1101` |

The [earlier calls](../T132/targets.tsv) identify armies and ticks.
The warnings on O or W do not independently identify either. Do not
transfer ownership or a timestamp from the position of a warning
in a different log.

## Count the living units, orders and work

Apply the [T133 clock pattern](../T133/clock.lua) after waiting five
ticks. Take one sample per tick from 5 through 233, using one-tick
waits between samples. Require `GetGameTick()` at both boundaries
to equal the expected tick. Check the complete sequence, including
229 samples for each army and 1,374 army samples per observed read.
Require D to repeat W's full ordered observation stream.

1. Visit brains 1 through 6 in order. Require their indices and
   [start positions](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/src/moho/ai/CAiBrainLuaGetters.cpp#L882-L900)
   to match the [T128 centers](../T128/method.md), swapping 2 and
   6 on S. Visit `GetListOfUnits(categories.ALLUNITS,false,false)`
   in its returned order. The [filter](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/src/moho/ai/CAiBrainLuaGetters.cpp#L818-L849)
   alone does not establish eligibility. Count destroyed and dead
   entries separately, with destroyed taking precedence. Never
   inspect a destroyed entry further. Account for all list positions.
2. For every surviving unit keep [the signed decimal entity ID](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/src/moho/entity/EntityLuaFunctions.cpp#L2106-L2117)
   as a string, army, lowercase unit ID and [position XYZ](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/src/moho/sim/SimLuaFunctions.cpp#L2402-L2434).
   Require the expected owner and no duplicate living ID on that tick.
   Log `IsBeingBuilt` and [fraction complete](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/src/moho/entity/EntityLuaFunctions.cpp#L1665-L1675).
   Use nine significant digits for finite position and progress
   values. Keep `Building`, `Moving`, `IsIdleState` and
   [focus unit](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/src/moho/unit/core/UnitLuaGetters.cpp#L398-L418)
   separate. Distinguish absent, invalid and living focus. Check
   a living focus against the inventory for that tick, retaining
   unresolved references. Do not assume a focused unit contributed
   work. The [T30 example](../T30/findings.md) shows why an inventory
   can miss an actor.
3. Verify [blueprint categories](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/src/moho/sim/SimLuaFunctions.cpp#L421-L445)
   before counting orders. For each of `ueb1101`, `urb1101`,
   `ueb0101` and `urb0101` require the [unit list](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/src/moho/entity/EntityCategoryReflection.cpp#L529-L556)
   of `ParseEntityCategory(id)` to contain that ID alone. The
   latter two are factory controls from the fixed placement calls
   at tick 59. Require membership of all four in `ALLUNITS`.
   Use [GetNumBuildOrders](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/src/moho/unit/core/UnitLuaGetters.cpp#L2180-L2224)
   with each category and `ALLUNITS` on every living unit. Require
   nonnegative integers with the four disjoint counts summing to
   at most the total. This counts multiplicity of eligible
   `BuildMobile` and `BuildFactory` entries for a builder. Keep
   repeated samples of the same count distinct from new commands.
   Avoid [GetCommandQueue](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/src/moho/unit/CUnitCommand.cpp#L1230-L1257),
   which writes into a command's Lua object.

## Score separately at each home

Follow a continuous run of identical ID, owner and blueprint as
one observation. Break on any gap or change. Report first and last
sight, site, initial and final fraction, first strict increase
between consecutive samples, any drop, first completed sample
(fraction one and construction ended), loss of sight, and unfinished
work at 233. Keep first sight of an already completed unit distinct
from a transition. Record the intervals of nonzero order counts
and the actors showing them. Tabulate live commander states and
focus alongside the work. Record construction even if no matching
order was sampled. Require a positive factory count in the pilot
before interpreting zero counts. Report a missing positive control
for each specific category separately.

Use tick 131 for every home-2 comparison and 127 for every home-5
comparison. Treat the target sample separately. It cannot order
events within the tick. There are 102 or 106 strictly later samples
respectively. For homes 1, 3, 4 and 6 retain both cutoffs as context.
Compare the same army in EE02-00 and EE02-S, and in R-S and R-00,
as well as the same home across those games. Compare EE16-00 and
U-00 at home 5 with the four earlier reads. Retain the four
unaffected homes on U-00. Keep changes in start, requested AI and
selected archetype visible. These controls do not randomize a fault.

* **Existing work.** Predict that at each of the five affected
  army and home pairs, an unfinished land factory visible on the
  target tick and earlier has a strict fraction increase between
  two consecutive, strictly later samples on that same unit. Preserve
  a missing factory, cessation, drop, completion, gap and replacement
  as different outcomes. Test the alternative of no observed
  construction progress on any unit there.
* **New work.** Predict no first sight of the requested energy type
  after the target through 233 on those five pairs. Independently
  count earlier energy work, positive orders at or after the target,
  later changes in those counts, new units of other types and every
  later fraction increase. Test a conditional schedule as well.
  If an immediate request followed the [T06](../T06/orders.tsv) and
  [T65](../T65/findings.md) delays, first sight would be at 130 or
  134, progress at 132 or 136 and completion at 256 or 260. Only
  the first two can be scored here. A sampled positive order
  provides neither the issue tick nor a queued site.
* **Position.** Only compare a site to a relative candidate after
  verifying the paired origin, builder presence, relative flag and
  two values in the original T129 record. Retain the [candidate](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/src/moho/ai/CAiBrainLuaGetters.cpp#L1097-L1155)
  as the binary32 sum per horizontal coordinate. Compare exact X
  and Z after binary32 conversion. Report missing origin, no
  matching structure, exact site and other site separately. The
  [issued order](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/src/moho/ai/CAiBrainLuaFunctions.cpp#L29-L69)
  can resolve elsewhere. No site match proves an order's cause.

Test admission against a reordered case, changed recording, missing
tail, moved report, missing warning, wrong script, skipped tick,
wrong start, duplicate unit, imprecise ID, nonfinite position,
inconsistent count, changed focus, missing singleton and shifted
repeat. Test the scoring on a same-tick increase, a later increase,
a gap, a replacement, progress without a sampled order, an order
without sight, an already finished structure and a withheld
completion. On failed admission retain the first refusal and keep
unopened trials closed. Never count the repeat twice. These
observations cannot demonstrate absence of transient work or
identify a repair for the missing key.
