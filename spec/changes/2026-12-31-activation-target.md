# T594 · URL0402 target during activation

## Question

Does a real weapon use the final world position of Exhaust05 while the
walker opens? The T448 funded build finished at script tick 632. The
T447 composition order is group 265 before group 263. Suppress walking
for this test. The sim-117 control at slot 33 is under root 0 at scale
`3d947ae1` and lacks its own activation channel. Slot 31 is a positive
control with its channel. Slots 30, 32 and 34 have ambient uses only
in this review. Do not infer targeting from ambient effects.

## One paired test

Use the pinned 3840 engine, Actor Lab flat, native seed 9821 and the
T448 funded construction, resources, obstacle, assistance and victim
hold-fire orders. Retain both armies. Use label `locks` and trial IDs
`plant-594-locks-a` and `plant-594-locks-p`, kind plant, seed tag 594,
family `plantLocks`. Cap at 700. Omit the move order. At the first sample
where progress is at least one and construction is inactive, once,
spawn eighteen enemy UEL0201 on land at Y 16, orientation XYZW
(0,0,0,1), Z 100.5 then 102.5, X 104.5 to 120.5 by twos in each
row. Give each an ordinary entity attack on the completed URL0402
after creation and probe binding. Keep attack commands, their order,
actor identities and coordinates identical on both runs. Preserve
failure to reach a stage. Do not issue a second order to force a pick.

## Selected position

The screened selection review gives declared numeric slots in order
`0 10 3 2 5 8 27 29 26 28 33 31`. Include parent 1 for 10. Resolve
controls in [the roster](../v2/attachments/controls.tsv). Filtering by
water retains strictly higher or lower world Y as appropriate. Equality
does not pass. With N eligible points, a new selection uses zero-based
floor(u × N / 4294967296) for an unsigned simulation word u. All twelve
eligible would put 33 in d5555556..eaaaaaaa inclusive. The native draw
has no script trace here. Count no simulated picks from this formula.
A maintained lock can retain a selection. A changed target can repick.

Instrument only the probe. At every script sample from completion
through cap minus two and immediately before projectile creation,
record shooter and weapon, victim identity, the actual weapon target
XYZ, victim body XYZ WXYZ, and same-stage world XYZ and direction
for each declared slot and supporting parent. A single snapshot per
tick suffices for adjacent polls without yielding. Preserve setup
and launch order. Record exact clock values for the activation animator
if exposed, otherwise record missing. Include fractional time, rate,
duration and fraction when available. On return record shooter, shot
ordinal and projectile identity, XYZ, WXYZ, velocity and projectile
target XYZ or explicit absence. Return all original values in order.
Use finite decimal values reversible through 17 significant digits,
seconds for times and simulation coordinates, Lua XYZW reordered to
WXYZ. Never draw random numbers, change an aim or invoke an eligibility
test for instrumentation. Preserve the regular script ticks separately
from completed states and callback stages.

Attribute a selection only on a confirmed actor identity and exactly
one same-stage matching XYZ triple among the twelve. Keep misses and
ambiguities separate. Do not conflate a body, an explicit zero or a
ground order. Compare projectile target XYZ separately. Reject duplicate,
incomplete or reordered snapshots, invalid owners, forged slot numbers,
nonfinite coordinates, partial tuples and wrong shot linkage. Test that
changing a single binary32 ordinate can change the inferred selection
and yields the correct first field and path. Keep earlier T448 script
bytes unchanged. Separate observer-only errors, launches, live divergence,
report tails and unknowns. Compare instrumented and ordinary runs on
both providers, all states, checks, commands, events and outcomes.

## Prediction and decision

At the T448 completion body held still, applying the screened group 265
controls by the T447 delta rule projects world XYZ words
`42e1058e 41901950 42dcf921` for 33 at phase 72 and
`42e1058e 4190194f 42dcf921` with only that channel omitted. The
nominal script tick is 656. Neither the timing nor a selection has been
verified. An unavailable launch, a filter read and a projected pose are
insufficient to establish a gameplay divergence. Require a live consumer
before changing production. Reuse the screened controls and vary the
attacker formation once if necessary. Preserve the null result otherwise.
