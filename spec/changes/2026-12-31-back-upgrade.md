# T495 · Aeon commander back attachment

The [T494 shield pilot](2026-12-30-personal-shields.md) matched both
hits and all live checks on sim-105. Numeric slot 7 differed at tick
5 before any work. It differed in all 1,594 samples on both retry and
idle schedules. Comparing 21 local paths on five base actors identified
one unequal local. Recheck on the other four actors before treating the
set as complete.

Apply the [measured rest transform](../reference/fixtures/T494/shield-rest.tsv)
only to UAL0001 level-zero slot 7. Require the existing name
`Back_Upgrade`, parent 1, grandparent 0, no descendants and scale
`3c9374bc`. Local XYZ WXYZ in unscaled model units is
`b8940000 419419cc c164b998 3f800000 b5400000 00000000 00000000`.
Recalculate its bind under the existing torso. Keep its independently
authored surface, all other bindings and every clip unchanged.

At body XYZ (100,16,96) with identity orientation, expect world XYZ
`42c80000 418c1891 42bf730a` and forward
`00000000 b3ffffff 3f800000`. The derived WXYZ is
`3f7fffff 33800000 00000000 00000000`. No extra animation is
required for the measured stationary schedules. The actual shield
attaches at −1. Check that position separately, including the first
sample at the origin.

Run a one-model intervention on both pilot pairs. Require identical
health changes, shield creation and removal, callbacks, work, economy,
checks, states, direction and position. Include this correction in
sim-106 under the [T493 verification rules](2026-12-31-production-edition.md)
only after the intervention succeeds. Add all twenty T494 cases to the
installed replay comparison. Do not infer moving poses or shield
interception from these stationary direct-damage schedules.
