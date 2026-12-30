# T446 · Beacon pickup and second flight

[T445](../reference/fixtures/T445/README.md) measured the loaded
aircraft with a single position. It could release a rider and
remain near that position. Test two queued ferry points and an
independent order given to a waiting rider. A positive result
requires the second rider to be directed to the origin beacon.
Never direct that rider to the aircraft or move it by script.

## Inputs

Use T445's field, setup, script timing, match seed and initial
load. Use plan seed 446. Generate `ferryRoute` as an ordinary and
a probe run of UAA0107 with IDs `route-446-uaa0107-a` and
`route-446-uaa0107-p`. For `ferryRoutes` use the remaining
carriers in capability order. Include all failures. Hold fire on
the original scout and the additional scout. Require the earlier
T445 script digests to remain unchanged. Reject a forged ID,
unsupported carrier or a plan that changes the tick sequence.

1. At 100 issue two separate `IssueFerry` orders to the loaded
   aircraft. First target (112,16,84) then (160,16,96). Retain
   the actual queue. Do not edit the orders if one replaced the
   other or the origin remained unresolved.
2. From 101 identify live army 1 units of category FERRYBEACON.
   Record count, entity, type and position every tick. Only use a
   unique beacon within eight horizontal units of the origin.
   Record both first command types and queue length on the carrier.
3. At 140 create a second army 1 Land UEL0101 at (110,16,84)
   with identity orientation and issue one `IssueTransportLoad`
   on this scout targeting the selected unit. If selection failed,
   record an unavailable target. Record whether the API ran and
   read the scout's first command and WaitForFerry state independently.
   An unavailable state must remain unknown.
4. Clear the carrier at 950. End at 999 and compare completed
   state 1000 inclusively. Use the normal paired reader and
   reference protocol. Keep engine warnings and later tails.

## Evidence

Before the orders record the carrier's XYZ, cargo size and queue,
then each existing rider's XYZ, parent, attached flag, cargo
membership, layer and queue. Retain the actual attach and detach
callbacks including the rider ID and seat. Only in the probe sample
each confirmed occupant with its carrier and T445 seat route.
Record body XYZ WXYZ and each slot's XYZ and forward vector.
Preserve exact fractional phases, parent order and held frames
where observed. An extra unit ID or callback is evidence, never
a reason to rewrite the case.

Check the loaded start, two queue type 17 entries, first movement
of four units, arrival within eight, detachment, empty carrier and
released Land rider within eight separately. Record the first
empty return within eight of the origin after the delivery.
Check for reattachment of the distinct second scout, then loaded
movement, delivery and a further return. Keep a second pickup
separate from arrival at the origin. A delivery on either leg
requires movement with that rider confirmed aboard, arrival,
the matching release and an empty Land observation within the
test radius. Report a successful API call, travel and attachment
even when no delivery qualifies. Preserve unmatched outcomes
and differences in order, entity, first tick, stage and field.
Give probes coverage only on successful common comparisons.

## Pilot thresholds

For UAA0107 compare the first loaded displacement to the position
at dispatch and the second to the first confirmed second-seat
position. The second scout's first order type is 22. Keep
WaitForFerry distinct from attachment. It can remain true after
release. A return requires an empty carrier observed within eight
horizontal units of the first point after the corresponding
delivery. Capture each intermediate fact even for an unfinished
second trip. Queue clearing and beacon disappearance can occur
on different ticks.
