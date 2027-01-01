# T685 · Incoming fire during pickup

The [UEF support test](2027-01-01-support-assignment.md) selected a
head after its clock had reset. Check the Cybran support commander
earlier, as its carrier picks it up. Group 254 lists an omitted
head channel and unequal hip controls. Neither establishes a desync.

## Setup

Use base URL0301, the [same generated field and paired controls](2027-01-01-release-assignment.md)
and the T679 carrier at (274, 45.890625, 170). The rider begins at
(274, 36.90625, 174). Place the hostile URL0001 at (290, 36.9375, 174).
Keep the grant at 10, start its funded upgrade at 12 and replenish
through 40. Permit automatic fire at 18. Order loading at 25.
Do not issue a direct attack or supply a target slot. Retain the
unload check at 200 and the 380 limit. If the carrier was destroyed,
record a cargo count of -1 and skip the unload. The first ordinary
attempt lost its carrier at 60 and faulted at 200. Preserve that
incomplete run separately. Allow detachment before 200 on carrier loss. Use the same commands, seeds and settings for ordinary
and instrumented runs. Stop if loading fails or the target dies
before folding. The early attack destroyed the carrier before the fold reached its
last sample. To test the missing hold, shift only fire permission
from 18 to 68. Use a separate pair and stop after this variation.

## Measurements

Observe every tick from 6 through 115 and at each attachment,
assignment, launch, beam and contact. Retain the existing release
observations for comparison. Verify head 13 through torso 3 under
root 0. Capture targets 3 and 13 and both foot paths through 20
and 22. Include exact local and world positions, WXYZ, forward,
clock, phase, status, controller order and sequence at first change,
hold and reset. Compare all measured projectile goals and beam reads.

Report how often a weapon actually selects a moving slot, loses it,
or reads only a body. Retain all missed observations. Check neutral
instrumentation, live states, checks, stored reports, ordered entries,
events and both outcomes. Verify any divergence on the ordinary run.
Distinguish base behavior from the unobserved presets.
