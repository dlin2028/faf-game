# T407 · Aircraft water timers

Exercise the [T406 selection](2026-12-29-aircraft-water-selection.md)
in the T305 harness. Use the [T348 beach](../reference/fixtures/T348/method.md)
and two idle commanders. Emit a deterministic ordinary arm and a probe
arm for each input. Keep the native seed and cap 450, generated family
seed 407, regular damage rules and default effects. Test XSA0303 only.
Require its [measured seven-slot hierarchy](../reference/fixtures/T396/S09-xsa-all.tsv).
Do not treat projections, emitter calls or contrail bindings as positive
timer reads.

## Pilot and input variations

At script tick 5 create a complete aircraft for army 1 in Air at
XYZ 128, 12.5, 192, identity XYZW. Require water Y 12 and ground
Y 4. Hold fire and kill normally before the next simulation advance.
Check observed layer and coordinates both before and at the kill.
Preserve ordinary impact, sinking callbacks, removal or survival and
the final marker at tick 449. A run with no timer read covers only
its observed operations.

For further choices use one through eight scouts, in order. Create the
aircraft first at the pilot position. At tick 5 create all the scouts
as in [T401](2026-12-29-contact-coverage.md) and kill each in creation
order that same tick before the aircraft. Require distinct returned
identities, Land at X 80+16n, Y 16, Z 64 for one-based scout n.
Do not insert a yield between aircraft creation and death. Keep all
other inputs fixed. Reject unknown actors, counts outside 0–8,
noninteger counts or a different field or seed.

## Measurement

Reuse the existing observer on the selected unit. Capture each numeric
position request, exact returned XYZ, body XYZ and WXYZ, any available
action clock, prefix points and forward vectors. Capture utility draws
with call bounds and order, effect offsets, projectile births and the
four monitored sinking stages. Only activate observations at kill.
The absence of a helper call leaves other random consumers unresolved.
Require an intact marker schedule in each arm. Compare both providers,
the ordinary and probe streams, actual selected slots, the first
unequal depth or wait, ordered events, the full live span and every
scheduled check. Keep after-cap differences separate. Test a
missing point, a changed layer and a changed numeric reading.

Record the completion fraction at spawn and require exactly 1 on
both arms. In the observer only, wrap the actor's OnImpact method.
At entry record the actor, the first argument after self and a 0 or
1 denoting the preceding GroundImpacted flag. Delegate exactly once
with the unchanged arguments and results. Credit the water path only
when the first invocation has exact kind Water and a clear flag.
Terrain is separate. Do not deduce a numeric request from this event.
