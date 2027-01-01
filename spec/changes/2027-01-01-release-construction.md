# T691 · Construction during support commander release

## Question

Does the build arm read a moving ancestor before the transport
animator finishes? The [T540 roster](../reference/fixtures/T540/roster.tsv)
flags the omitted moving slot 6 in groups 83 and 84. The
[T605 builder table](../reference/fixtures/T605/builders.tsv)
puts it on the UAL0301 construction path 0, 3, 6, 11, 13, 18.
These are structural leads. Require a consumer observation before
changing a generated action.

## Inputs and sequence

Use the T679 Syrtis field inputs, seed 9821, AREA_1, the same transport,
release site and two passive starting armies. At script tick 5 fund
army 1 with 30,000 mass and 3,000,000 energy after granting the same
storage. Spawn URA0104 at (274,45.890625,170) in air and UAL0301 at
(274,36.90625,174) on land. Hold fire. Request loading at 10 and
unloading onto (322,36.9140625,186) at 200. Measure the actual
transport callbacks, cargo and unit identities.

Let D be the first matching detachment callback tick. On D+1 give
the rider one unqueued UAB1101 construction order at (328,36.875,186)
only if the unit allows it and the brain accepts the site. Use D+13
as a separate late control. A denied or missing order remains
unobserved. Keep the original rate. Sample the focus, builder state,
product count and identity, health, fraction complete, layer,
resources and build rate through the last script tick 379.
The prior rider landed around tick 259. Do not hardcode the detach
tick, a construction time, or a particular result.

## Diagnostic pair

Keep the ordinary and observed cases separate at both timings.
Record the body XYZ and WXYZ, builder heading and pitch, transport
clock in seconds, duration, fraction and displayed rate. Follow the
T605 and T631 observation conventions. Record positions and forward
directions of the entire path during folding and release. At preparation,
start and build effects entry record the same data, preserving all
arguments, returns and ordering. At effects entry also measure the
actual declared source selectors and the product. Use world XYZ,
native units, 17 significant digits and Lua XYZW reordered to WXYZ.
An entry sample does not prove native beam creation. Keep an absent
controller distinct from a stopped one. Screen contributing local
transforms separately when a consumer overlaps a differing pose.

## Comparison

Compare the two installations at every live state, view, scheduled
report, ordered entry, event and outcome. Check ordinary and observed
behavior, distinguish a first probe difference from an ordinary
divergence and retain late reports separately. Reject missing or
duplicate detachments, substituted sites, duplicate products and
unearned coverage. If work starts only after release, record the
timing limit. If the probe changes live results, keep the ordinary
result and isolate the effect. Mutate an ancestor or a clock sample
to show the comparison can detect a change.
