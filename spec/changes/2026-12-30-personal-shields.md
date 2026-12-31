# T494 · Personal shields and interrupted enhancement work

Use the [T357 revised method](../reference/fixtures/T357/observations.md)
and the [T305 paired field](../reference/fixtures/T305/method.md).
Cover every T306 base actor that can install Shield on an empty Back
slot and remove it using ShieldRemove. Keep presets, other items and
projectile interception separate.

| Actor | Rate | Work | Mass | Energy | Hull | Shield | Shield regen | Energy/s |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| UAL0001 | 10 | 1300 | 1300 | 35000 | 11000 | 8000 | 30 | 150 |
| UAL0301 | 56 | 5040 | 1200 | 64950 | 15000 | 20000 | 40 | 300 |
| UEL0001 | 10 | 2100 | 2300 | 112500 | 12000 | 19000 | 30 | 250 |
| UEL0301 | 56 | 7200 | 2000 | 100200 | 16000 | 26000 | 50 | 500 |
| XSL0301 | 56 | 6720 | 1050 | 107500 | 15500 | 20000 | 22 | 300 |

The values are screened FAF 3840 requirements. Removal costs one
mass and one energy with work 0.1. The build time estimate is
ceil(10 × work / rate) script ticks. Use the observed transitions
to establish actual timing, including task cleanup.

## Operations

On flat ground with seed 9821, retain and hold both original commanders
before spawning. On tick 5 place the actor at (100,16,96) and the three
T357 suppliers at their original test positions. Hold fire. Keep the
same positions, hit schedule, cap and suppliers for the idle controls.

Use the ordinary enhancement order for Shield at 15, clear and stop at
100, retry at 130. Take the first hit at H = 200 + estimated build time.
Issue ShieldRemove at H + 30. Take the second hit at H + 60 and run
through H + 100. Idle actors receive neither enhancement nor cancellation
orders. Both hits deliver 1,000 Normal damage to the actor with the
original army 2 commander as source. Use the point (99,16,96) to give
a non-zero impact direction. Direct damage exercises personal absorption.
Keep collision, targeting, projectile and bubble interception uncredited.

Observe each hit immediately before, immediately after and on the next
script tick. Record current and maximum hit points of hull and shield,
enhancement presence, shield activation and up state. Use the current
pre-hit value to avoid attributing natural regeneration to protection.
In the active case the first hit should cost only shield health and
the second only hull. Both idle hits should cost only hull.

## Evidence and rejection

Run an ordinary and observed pair on each schedule. Extra measurements
record body XYZ WXYZ, the attached shield, work, resources and shield
status each tick. For the effect and visibility slots and their
ancestors in the screened T494 table, query numeric XYZ and forward
before the orders at each tick. These are diagnostic samples. Record
the owner's special anchor separately from numeric slot 0. The first
UAL0001 probe stopped at tick 5 because GetPositionXYZ requires a
numeric index from 0 to 23. The attachment interface supports −1.
Record that binding as metadata and observe the child entity's world
position and orientation when exposed. Distinguish absent shield,
unavailable position and unavailable rotation. Do not synthesize a
measurement by adding the anchor offset to the owner. Forward the
T357 begin, fail and create callbacks.
Leave work end untouched. Never turn a callback alone into successful
activation. Require partial work, a measured cancellation, new work,
installed shield, removal and the expected two damage branches.
Record missing or unexpected branches separately. Compare live states,
scheduled checks, ordered entries and common behavior before attributing
any extra observation to the ordinary arm. Preserve the first unequal
operation and the actual before and after values. Keep full reader tails
and unresolved outcomes separate.
