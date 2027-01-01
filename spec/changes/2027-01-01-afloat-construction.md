# T631 · Construction while XEL0209 is afloat

Use the [screened handoff](../reference/fixtures/T631/README.md) to check
the arm route that T605 exercised only on land. T355 measured the two
remaining constant translations on that route. The simulation reads
them through the held water transform.

## Paired test

On T113 beach use seed 9821 and limit 300. At tick 5 create three
XEL0209 builders at X 1.25, 10 and 64 with Y 16 and Z 128. Hold fire.
Issue a move to the same X at Z 156 at tick 12, using surface height.
Supply both resources from ticks 117 to 190. At 118 require positive
build and placement results for UEB2109 at (4, 12, 158), (13, 12, 156)
and (67, 12, 158). Clear commands and issue each mobile build in
builder order. At 190 interrupt with the move back to Z 120.
Require three active construction targets on Water and a return to
Land. Keep incomplete products distinct from completed ones.

Instrument only one arm. Record body, orientation, layer changes,
focus and progress. Record the fold clock, heading and pitch in
radians, XYZ and forward on 0 → 6 → 8 → 14, and the named build
socket at the start of effects. Map script tick N to completed
state N−1 for the native pose comparison. Measure attached beams
and their lifetimes separately. Keep focus zero effect diagnostics
out of the ordinary state comparison.

## Test the contributing channels

Start with the unchanged sim-123 action. Group 306 has five existing
tracks. Keep their order and bytes, the model and the controller order.
Apply the measured [T355 inputs](../reference/fixtures/T355/other-inputs.tsv)
and [values](../reference/fixtures/T355/other-values.tsv) at slots 6 and
14 independently, then together, before the arm control. Bind by
numeric slot and existing case-sensitive selector. Use scale word
`3d4ccccd`, binary32 interpolation and the existing inverse rest
composition. Do not add rest-valued channels to fill the action.

The sim-122 observations first differ at tick 104, entity 1, slot 6.
They first differ on the named socket at tick 122, entity 2. Check
all 3,528 periodic readings, three named calls, and the three native
beam operations. Require 202 emissions per view with identical operation
and timing. The effect log's rounded positions cannot establish exact
emission XYZ. Retain the ordinary agreement on 301 states and views,
seven scheduled reports and 6,326 ordered entries. A placement
disagreement alone does not establish a desync.
