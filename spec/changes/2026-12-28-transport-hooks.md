# UEA0104 transport hooks

Use the existing [model](../reference/model-limits.tsv) and
[AnimationLand clock](../reference/animation-timing.tsv).
The [transport controls](../inventory/uea0104-transport.json)
describe the physical interface between the carrier and its cargo.
They apply only to the LOD0 aircraft and its takeoff action.
Keep the existing simulation responsible for selecting and reserving
hooks, including during construction. Keep the independent hull,
engine movements, weapon controls, effects and passenger actions.

## Selection

The aircraft has 76 slots. Three large hooks, six medium hooks and
fourteen small hooks share the bay. A medium reservation covers two
small positions. A large one covers four. Use the exact case and
numeric slot of each hook. Spare labels must not introduce extra
choices. Retain all parents on the path to the carrier origin.
[T03](../reference/fixtures/T03/model-queries.tsv) exercises medium
slot 44 and small slot 52.

Slots 2 and 3 are the sliding parents. While the aircraft is under
construction the simulation targets +15 and −15 respectively on
the local model Z axis. Completion sets both targets to zero at
speed 10. Immediate completion can replace the targets before the
first advance. Never add construction travel to the takeoff action.

## Placement

For the 40 named path controls read each row as slot, parent,
name, local XYZ in world units and rotation WXYZ. Divide distances
by decimal 0.059 and round once to binary32. Round rotation
components directly. Composition uses the model's parent order.
Keep the existing mesh dimensions. Use the unit's own scale once
at placement.

The completion action uses precedence zero. Vertical Down requests
rate −1 and Up requests +1. The 37 frames have a duration of
3.5999999046325684 seconds. For the whole action these paths
are stationary in the completed carrier. At every update add
only the indicated XYZ corrections to the rounded rest values
in model units and round once. Keep all rotation components
unchanged. Leave the static model at rest. The root's Y correction
of 10.030536651611328 model units lifts the whole hook hierarchy
by approximately 0.592 world units.

On 28 December 2026 a separate specification reviewer checked
the winning model, active action and FAF 3840 transport declaration
read-only. The static measurements reproduce 280 components.
Across the action all 280 had zero span. Thirty-three translation
components on 29 controls differed from model rest. No measured
movement sequences, mesh surfaces or controller code enter the design.

## Verification

Use the same [single-passenger orders](2026-12-28-moving-passengers.md#orders)
with UEA0104 and one class 1 passenger. Play the XRL0302 recording
first. Hold URL0106 for confirmation after freezing the design.
Both must board once on small slot 52 through 0 → 2 → 11 → 52,
travel on board, and release once. XRL0302 supplies socket 10.
URL0106 uses the existing Land fallback. Neither needs a change
to its fold. Compare through beat 420 including 421 states,
421 views, 3,577 ordered entries and nine checks per trial.

On the uncorrected carrier the first ride differs on 380 states
from beat 41. Distinguish the effect of the hook geometry from
that of the action. Preserve the 24 earlier boarding cases,
ordinary and longer replays, AI settings and weapons tests.
