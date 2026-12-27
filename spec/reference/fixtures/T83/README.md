# T83 · Four inactive ship weapons

See the [results and design limits](findings.md) and [rotation check](direction.md).

## Scope

Use the [T78 gameplay observations](../T78/README.md) on final1.
In the [T76 isolation trials](../T76/interventions.md) replacing
only XES0307 changed four inactive gameplay objects, with 56
updates each. Keep the unaffected UEB0304 and all other inputs
fixed at the reference. Compare against the unmodified registered
reader and the sim-31 model, which is identical to the sim-30
control for this unit. Use the [T06](../T06/runs.tsv) fixed
recording and its two stored checks. Follow the existing
read-only FAF 3840 authorization and evidence boundaries. No
original art, control, geometry, clip, pose or source reads.

At ticks 5, 8, 43 and 50 require actor 81 and the four objects
1342177281 through 1342177284 to exist. Check that each has
parent and launcher 81 and reports disabled. Observe those
objects only through ordinary public gameplay queries. Keep
the tick 5 origin transient. Never infer a missing observation
from the name of a control. Require each observed replay to
match its plain control in all five files. Compare actual access
origins, reader and replay identities, 5,334 registrations,
warnings and all ordered entries, including the later tail.
Retain all rejected attempts. Use a fresh reference for every
changed field. A stored report on an earlier field has a
different role from a report computed under the new field.

## Independent starting model

Keep the independent ship's traversing controls, skin and movement.
Use the unweighted front terminal controls 14 and 15 under 4,
and the aft controls 17 and 18 under 6. Keep all public names and
the rest of the hierarchy. In the earlier design the two objects
in each pair coincide and both pairs face forward. At 8, ordinary
gameplay readings put the front pair about 0.205 world units
apart and the aft pair about 0.207 apart. The rear pair faces
aft. Both sit higher than the earlier controls. This test covers
idle orientations during ordinary movement. Actual firing and
turning under attack require a separate test.

Use the [binary32 frame calculation](../T82/frame.mjs) for
the independent model. For the first estimate, apply the
measured sim-31 object orientation at 8 as a common gameplay
pitch on that terminal's parent. Check its predictions at all
later measured times before relying on it. Use the same observed
.085 scale. For each terminal, subtract the predicted independent
pivot position from the reference object at identity heading.
Apply the inverse common gameplay pitch to that displacement
before dividing by .085. For the local orientation take the
product of the inverse unit gameplay pitch with the desired
world orientation normalized to unit length. Round the results
once to binary32. Apply the [full bind rule](../../../changes/2026-12-26-full-frame.md)
to the rest assembly. Keep runtime pitch out of the rest record.
Test front alone, rear alone and their union. Check object
identity and effects on unrelated components. Never vary controls
against opaque checks or use case-dependent constants.

If the simple proposal fails, distinguish visible position,
orientation, identity and timing differences. Use additional
ordinary poses only where independent units actually exist.
Before accepting an adjustment, write the revised specification,
keep its earlier misses, freeze it and repeat on an unmeasured
position or heading. Recheck an ordinary combined installation.
Do not infer a result on an active weapon, an original map or an
external peer from these short tests.
