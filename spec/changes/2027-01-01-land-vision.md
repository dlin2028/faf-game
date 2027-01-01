# T655 · Army-specific land vision on the Syrtis field

## Eligibility

Select the 41 base variants with layer Land, motion RULEUMT_Land
and exactly VisionRadius,WaterVisionRadius in the [T306 capabilities](../reference/fixtures/T306/capabilities.tsv).
Use the existing [measurements](../reference/fixtures/T306/behaviors.tsv)
for the declared land radius. Reject a changed ID list, duplicate
ID or changed radius. The groups with radii 18, 20, 22, 24 and 26
contain 11, 12, 4, 2 and 12 observers respectively. Movement is
covered and intel is untested for these units in [T639](../reference/fixtures/T639/operations.tsv).
A pass will cover stationary land observation in this case only.

## Pair

Reuse the [T637 generated field](2027-01-01-storm-replacement.md)
with its two armies, held commanders, AREA_1 and seed 9821. Cap at
1,500 ticks. At script tick 5 create three held army-two UEL0103s
at X 340, 350 and 360, Y 36.9453125 and Z 342. Use the Land layer
and identity orientation WXYZ (1,0,0,0), passed to Lua as XYZW
(0,0,0,1). At 20 + 36i create one held army-one observer in
ascending ID order at (328,36.953125,342). Destroy it 18 ticks later.
Repeat for i from 0 through 40. End at tick 1,499. Record actual
creation identifiers, arrivals, removal and completion on both arms.
Reject any overlapping observer, missing target or early end.

The observed arm also reads each target's body and army-one
intelligence every script tick, including the initial interval
and the clearance interval after each removal. Record actual
position and orientation, blip presence, current sight and radar
independently. Capture the active observer's body, vision-enabled
state and vision radius. Intel uses body position. This test does
not claim an animated attachment read. Distinguish a retained blip
from current direct sight. Check both the approach to the first
sample and the last sample after loss. Preserve the occupancy of
the 22-unit boundary empirically. Do not infer it from a radius
comparison.

Require each observer to acquire the near target, leave the far
target unseen and lose direct sight of the near target before
the next observer. No other observation may carry into the next
interval. If a case misses an opportunity or has radar contact,
identify the affected observer and leave that operation open.
Attribute coverage only after confirming both readers agree on
the ordinary and observed behavior without changing the simulation.
Count sight acquisition and loss once per verified unit.

## Sensitivity and comparison

In an isolated sensitivity test set the initialized vision radius of
only the first observer (DALK003) to 4 instead of 26. Measure the
first radius change at tick 20 and the first missed sight transition.
Preserve all other inputs. Keep this result separate from installed
comparisons. Never use mutated recordings as ordinary inputs.

Compare every live state, scheduled check and stored writer report,
ordered view, entry and marker, and all outcomes. Compare equivalent
recording inputs on both providers. Retain the earliest changed
operation, target, army, body and radius when present. Require a
separate verdict on any extra output. Leave coverage of movement
during sight, radar, cloak, sharing and the water radius open.
