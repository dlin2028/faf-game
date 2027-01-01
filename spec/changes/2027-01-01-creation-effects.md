# T636 · Creation and damage effects on rotating structures

Use the T113 flat scenario, seed 9821, both ordinary and observed
runs and a limit of 62. Retain the [T429](../reference/fixtures/T429/README.md)
opening at tick 5. Place a passive URL0001 at (118,16,120) for army
two before XSL0402 at (112,16,112) for army one. Leave XSL0402
invulnerable. Keep automatic fire. Check effect creation before spawn
returns, including each named Outer_Tentaclebase request. For that
name read path 0 → 1 before forwarding the unchanged arguments. Count
actual requests separately from a single sample after creation.

Spawn eight UEB4203 and eight XSB1104 in that order for army one,
at X = 18 + 10i with i from 0 to 7. Use Y = 16 and Z = 45 and 55
respectively. Use the [T622](../reference/fixtures/T622/README.md)
normal damage sequence with the army two commander as source. Strike
each unit at 7 + i mod 2, 9 + i, 18 + i and 43 + i. UEB4203 starts at
225 and takes 27, 54, 56 and 54 damage. XSB1104 starts at 360 and
takes 43, 86, 90 and 86. Record applied hits, health, callbacks,
random draw order, ordinary effects and the last state at tick 60.
A destroyed or missing subject invalidates the schedule.

## Attachment observations

Install the probe before spawning. Preserve all returns and the order of
the underlying calls. Record the name or numeric selector and each
actual damage group. For damage capture the requested numeric slot and
its parents as in T622. On spawn and at an effect call, sample each
structure's root and slot 1, body position and orientation and the
available rotation fields. Keep a missing controller or getter distinct
from zero. Report a directly observed rotator creation separately from
a controller obtained on an entity. Distinguish fixed offsets and any
discarded selector from a selected slot. Compare XYZ and forward at
each stage using the engine's reported binary32 values. Convert a
Lua body quaternion from XYZW to WXYZ. A direction cannot establish
roll. Preserve random calls outside groups as well.

Run each recording on the unmodified installed candidate and compare
all live streams, ordered markers, health and launch behavior. Require
equal live outcomes across ordinary and instrumented cases before
attributing a probe discrepancy. Test for changed slot, position,
orientation, lost name lookup, missing hit and reordered draw. Preserve
older script digests. Only change generated inputs for demonstrated
consumers with a screened functional recipe.

## Measured three-model intervention

Use the [screened local frames](../reference/fixtures/T636/inputs.tsv)
and [model identities](../reference/fixtures/T636/pins.tsv) for
XSL0402, UEB4203 and XSB1104. At slot 1 require the named child
of root 0 with no generated descendants. Replace only its unscaled
local position and orientation from restXYZ_WXYZ. Read seven
finite binary32 words in XYZ, WXYZ order, preserving signed zero.
Recompose absolute bind fields with the existing parent and the
frame routine. Keep model scale, root, all other slots, mesh
design, clips, slot order and caller behavior unchanged. The
scaled fields describe engine results, never rescale the inputs.

Check all three changes together and each separately on sim-124.
A single change must restore only the requested unit's differing
observations. Count exactly six named emitter placements, 22
UEB4203 and 24 XSB1104 affected selections separately from root
controls, spawn samples and repeated point observations. Keep
controller angles in degrees and identify calculated rotations
separately from directly measured forward vectors. Reject a
different parent, selector, starting frame or child count. Neither
a different uncontrolled slot nor the potential XSL0401 death
sequence establishes a discrepancy in this test.
