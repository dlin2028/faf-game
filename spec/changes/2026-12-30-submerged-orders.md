# T480 · Follow submerged deployment before issuing fire

Retain the [T478](2026-12-30-coastal-defence.md) XRB2308 source
failure. The reference discarded the original handle. The entity
spawned in Water at script tick 5 has been replaced before the
first attack. Calling the original handle again fails even with
the ordinary writer. Both ID variants share a model and a
six-exit weapon. Only the successor can supply firing evidence.

## Input and observation order

Use family `coastalDeploy` with both T478 approaches, keeping
their initial heading, sites, target, order ticks and cap.
At tick 5 create XRB2308 held as before. Retain its entity
number and Water layer. At tick 6 enumerate live army-one
entities once, including incomplete units. Require exactly one
XRB2309 with a different number at the identical X and Z.
Do not assume the next sequential number, query the discarded
unit or teleport the successor. Reapply hold on the new entity.
Record both numbers, owner, type, current XYZ, layer and health.
Reject missing, ambiguous, wrong-owner or displaced replacements.

Use the actual successor for all further readings. Count live
mounts and start the sampled pose series at tick 6. Preserve
the layer before the order and at every observed launch. Keep
observations independent from branch decisions. Track waterline
transition and deployment of group 326 on slots 0–5. The six
muzzles of weapon one traverse 0, 1, 5 then respectively
6, 7, 10, 11, 9, 8. Measure the selected exit, victim and birth
using the same observer as T478. No muzzle-local animation has
been identified. Do not change provider behavior from the
declared path alone.

Compare both recordings for each approach through state 200,
including all checks and orders. Report actual timing and layer
transitions, missing launch or damage, signed world differences,
and any live divergence separately. Test that a stale unit, an
ambiguous handoff or an attack issued to the entry identity
does not receive credit. Preserve the old failed script digest
and its unreduced plan for reproduction.
