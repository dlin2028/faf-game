# T131. Can a hydrocarbon move change the first build fault?

Only homes 2 and 5 had a [short energy location with a builder](../T129/findings.md)
in the six-adaptive U control. They are also the only two homes
farther than 102 cells from every hydrocarbon marker, farther
than 170 cells from the center, and east of 80 percent of map width.
The cutoffs describe this control. The [two other fields](../T127/findings.md)
already caution against a general rule. Test the three predictions
on Ferryman Steps with local interventions.

## Change one site at a time

Follow [T128](../T128/method.md) exactly for the map identity,
starts, scripts, ordered inputs, baseline, terrain, tools, rules,
speed, focus, checks and 233 cap. Use only the authored terrain
and private copies of 00. Each process gets a separate directory,
profile, initialization file and copy of its four map files,
retaining the T128 virtual path. Change only the listed position
tuples in the save. Keep Y at 22.5. Never change an installed
resource or test on a network. A moved resource can leave its visual
mark behind. This study supplies no playable field.

| Map | Single change to 00 | New center or start X, Z |
| --- | --- | --- |
| 00 | None | Same as [T128](../T128/method.md) |
| H2 | Hydrocarbon 001 by (+2,0) | 335.5, 257.5 |
| H3 | Hydrocarbon 000 by (0,+2) | 215.5, 195.5 |
| C3 | ARMY_3 and Mass 008–011 by (+3,−9) | 241, 86 |
| E5 | ARMY_5 and Mass 016–019 by (−6,0) | 405, 168 |

Each shifted home keeps its four nearest mass centers at all
combinations of ±9.5 per axis. Check the six starts, 42 mass
and three hydrocarbon markers independently. Require at least
eight cells of Chebyshev separation between all centers, exact
positions, every integer terrain vertex within 3.5 on both axes
at 22.5 for each moved resource, and a level ten-cell disk around
each moved start. Check boundaries and retain all routes, other
markers and terrain bytes. Reject any unrelated edit.

Compute minimum squared center distance to the three hydrocarbon
sites using the start and marker coordinates. Use squared Euclidean
distance to (256,256) for the central rule. For east compare X with
409.6. Use strict greater-than tests. No fitted replacement
threshold after launch. In the control the limiting squared
hydrocarbon distances are 10,208.5 at home 3 and 10,480.5 at
home 2. H2 lowers home 2 to 10,166.5 and H3 raises home 3 to
10,606.5. These two changes test every threshold that separates
the original two groups in that direction. C3 raises home 3 to
29,125 from the center in squared cells. E5 keeps home 5 above
both distance thresholds.

## Score calls and faults separately

Use the six adaptive requests, factions, teams and seed of U.
Predict the following sets of homes, one target fault and two
build warnings per home on both live server and ordinary reader.
Predict exactly one builder-present `T1EnergyProduction` placement
with two numeric keys and a nil third key per listed brain through
tick 233 on the corresponding observed playback, zero elsewhere.
Score the sets as well as counts. A log without the army cannot
supply a missing attribution.

| Map | Farther from hydrocarbon | Farther from center | Eastern strip | Unchanged |
| --- | --- | --- | --- | --- |
| 00 | 2, 5 | 2, 5 | 2, 5 | 2, 5 |
| H2 | 5 | 2, 5 | 2, 5 | 2, 5 |
| H3 | 2, 3, 5 | 2, 5 | 2, 5 | 2, 5 |
| C3 | 2, 3, 5 | 2, 3, 5 | 2, 5 | 2, 5 |
| E5 | 2, 5 | 2, 5 | 2, 5 | 2, 5 |

Hold back the [EE18 and DD63 rosters](../T128/method.md).
Use 00, H2 and H3 in that order on each. For these two rosters
score only requested home 2 and 5 membership in each column.
Expect no short energy result with a builder from another home.
Report any such case and any extra fault. Test actual AI selections
for stability within each roster. Never infer a decision by the AI
from a proximity rule.

## Verify the resources in play

For every case record an ordinary server and read its recording
twice, once ordinary and then with the [corrected observer](../T129/bindings.md).
Reuse its exact arity, method, argument, result, slot, phase and
sequence checks. Add one read-only sample at the first forwarded
method entry, before the native call. Collect `GetDepositsAroundPoint`
at (256,256), radius 512, once for type 1 and once for type 2.
Log the tick, query, ordinal, four rectangle bounds, type and
reported distance for every result, with an explicit count per
query. Preserve the native order. The [Lua interface](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/src/moho/sim/SimLuaGetters.cpp#L1214-L1269)
exposes rectangles and the [native search](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/src/moho/resource/CSimResources.cpp#L511-L554)
uses their midpoints. Require a sample after tick zero and no later
than the first build choice or placement. Require each expected
half-integral midpoint exactly once with its matching type, 42 and
three rows respectively. Recalculate distances from the rectangles
and the six planned starts. Preserve raw observations privately.
A present deposit cannot establish that any player can use it.
Record a failed query, an unexpected center or an absent method
separately. Make no new calls on builders, no extra build query and
no change to a returned entry or template.

## Admission and order

Seal the four map hashes per variant and script, 11 cases in the
stated order, launch program and both observers' provenance before
running. Use one worker. First run U on 00, then H2 and H3,
then C3 and E5. Then run the two held rosters. For every 00
require the same controls as [T128](../T128/findings.md) and the
[T129 calls](../T129/calls.tsv) through tick 233. Before changing
the map qualify the U-00 playback using the unchanged T129 observer
too. On that file require all three readers to match and the two
instrumented readers to emit exactly the same call stream.

For every case require all 234 live states, five computed checks,
native report order, positions, identities, full player setup and
unchanged inputs on replay. Compare ordered calls, warnings, AI
choices, registry and the entire ordinary reader, including its
tail, with the instrumented reader. Preserve overlaps and unmatched
rows when comparing different recordings. Compare all live rows
and physical recording equality against 00 within each roster.
Distinguish changed delivery from changed check content. Retain
every script fault and prediction failure. Stop on a failed control,
observer, ownership, identity or admission check. A contrary admitted
prediction leaves the other sealed cases open.

Require an independent recount with corruption tests for wrong home,
coordinate, moved marker, deposit class, missing or duplicate entry,
early or late sample, false caller, altered result, changed warning,
report, state, registration and reader tail. Report every surviving
prediction and every counterexample. Keep unobserved cases explicit.
This study cannot establish an exact decision threshold, faulting
instruction operand, resource availability, full outcome or
compatibility on another field.
