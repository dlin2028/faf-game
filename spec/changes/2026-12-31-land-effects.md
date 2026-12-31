# T610 · Land exhaust and damage effects

Run one ordinary and one observed trial on T113 flat, FAF 3840,
seed 9821 and cap 180. Put both commanders on hold fire. At script
tick 5 create four complete Land actors for army 1 in this order,
at Y 16 with identity rotation. Hold fire. Issue only URL0402 a
move order to (168,16,112) at 10. At each of 30, 31, 32 and 33
apply one Normal hit per living actor in order using its current
position, with the other commander as source. Observe status, health
and XYZ through tick 178. End at 179.

| ID | X | Z | Initial HP | Four hits |
| --- | ---: | ---: | ---: | --- |
| URL0402 | 72 | 112 | 45000 | 5400, 10800, 11250, 10800 |
| URL0401 | 72 | 72 | 17000 | 2040, 4080, 4250, 4080 |
| XSL0401 | 112 | 72 | 67000 | 8040, 16080, 16750, 16080 |
| UAL0205 | 152 | 72 | 1000 | 120, 240, 250, 240 |

## Consumers

The specification review of the pinned FAF rules found two traversals
of Exhaust01, Exhaust02, Exhaust03, Exhaust06 and Exhaust05 in that
order for a finished URL0402 on land. These resolve to 30, 31, 32, 34
and 33 under 0. Allow the ambient task to wait, clean up and choose
its own delay. Distinguish travel group 263 from activation group 265.
An activation on a newly built actor is a separate experiment.

A transition down from health bands 0.75, 0.5 and 0.25 triggers
three groups on each experimental, one on UAL0205. No group starts
on the first hit. Within a group record the variant in 1–2 and the
one-based draw up to the observed slot count, respectively 44, 35,
31 and 17. Subtract one to obtain the requested numeric point.
Record actual boundaries. Several calls may use the same selector.

The observed arm forwards the calls, argument lists and returns.
It registers effect types by first use without copying asset data.
Record the actual selector, army actor, callback, sequence number,
draw order, body XYZ and WXYZ, clocks, parent path and world XYZ
and forward at use. Query the selected numeric point and any named
equivalent. Use the [screened parent table](../v2/attachments/controls.tsv).
Preserve float32 signs and keep unobservable twist separate from a
projected quaternion. An emitter request alone does not prove an
actual render or a change to gameplay.

## Rejection and scope

Require the 718 common events in order, all 181 live states and
views, four scheduled and stored checks and 2,436 ordered entries
per arm. Require zero additional faults. Check the 30 groups and
all draw and pose rows against the reference. Reject a swapped
exhaust pair, displaced parent, changed draw or missing call even
if live checks match. Keep failures and post-limit tails separate.
Only a selected slot and its measured contributing ancestors on a
demonstrated path may support a correction. Preserve other controls,
including the T245 opening and held aim. No claims about chrono,
firing, recoil, death or unvisited slots follow from this case.

## Rest controls after the first comparison

On sim-119 the first probe discrepancy is the X coordinate at tick 5,
row 19, entity 1. Request 6 selects Exhaust01, numeric 30. The three
coincident placeholders 30, 32 and 34 each disagree twice numerically
and twice by name. The controls at 31 and 33 already match. The
remaining 23 unequal readings belong to URL0401. No live failure
occurs in this pair.

For URL0402 use [the signed controls](../reference/fixtures/T610/controls.tsv)
at just those three exhaust slots under root 0. For URL0401 retain the
existing slot labels. Apply the signed local at 1 directly below 0.
Set 12 under 6 and 18 under 12. Set 13 under 7, 19 under 13 and 30
under 19. Set 17 under 11, 23 under 17 and 34 under 23. Read local
XYZ followed by WXYZ in the stored units. Apply the model scale once
for the simulation. Recompose the absolute bind frames in increasing
slot order. Leave authored geometry, root, pitch and muzzle controls
and all unobserved siblings alone. Reject a partial parent change.

Test the two models independently and together. The exhaust-only arm
must retain the 23 battery observations as a positive control. The
battery-only arm must retain the 12 exhaust observations. Require the
combined arm to match all points, including the ten named reads, all
ordered events and all live criteria. Verify the opening, activation
and real firing controls separately before promotion.
