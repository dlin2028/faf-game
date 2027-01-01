# T644 · Mobile launcher during opening, reload and repack

Follow [the T137 dart contract](2026-12-28-active-mounts.md) on the
flat diagnostic field with seed 9821. Leave existing editions and
reference trials unchanged. Test the T137 expectation that the launcher
holds the same pitch every time a projectile is actually created. Determine
which other positions are used while opening, reloading and reversing.

At script tick 5 hold both commanders. Create XEL0306 at 112,16,64,
a held UEB1301 at 112,16,112 and a held friendly UEL0105 at
104,16,108. Use identity heading. Attack at 8. Expect three launches
at 35, 45 and 55 in an uninterrupted salvo. Use three separate pairs.

* During opening, request 510, 425 and 425 points of normal damage to
  the launcher at 15, 19 and 23. This should move its 1,700 health below
  the three damage thresholds. Log health before and after each request.
* During reload repeat the same requests at 63, 72 and 81 on a fresh
  launcher. Do not heal, teleport, or substitute a different unit.
* For repack, destroy the target after the first salvo at 56, stop orders
  and withhold automatic acquisition. At 132 restore the target and issue
  a fresh attack. Apply damage at 128, 132 and 136. Classify the actual
  direction and phase from observations. A timing choice alone cannot
  prove that a reversal took place.

Keep the script active through tick 198, record the terminal observation
at 199 and cap playback at 200. Both arms log placement, orders, damage
and terminal health. In the probe record actual attachment requests,
contributing slots and body frames as in T622, random draws in order,
health transitions and selected damage bands. Record opening and
available reload clocks with signed rate, time in seconds, duration and
fraction, XYZ and forward vectors on the numeric model slots and at
launch, plus the birth position, signed WXYZ rotation and velocity.
Use Lua quaternion order XYZW at the boundary. Keep script ticks separate
from completed beats and mark unavailable clocks. Keep the activation
samples separate from the actual read, projectile and damage comparisons.

Require unchanged scripts, field, settings and seed within each
reference and candidate pair. Check no observer effect in each arm,
every live state, scheduled check, view, ordered entry, marker and
native report. Compare shutdown suffixes separately. Reject a missing
order, hit, birth, partial record, changed parent or ambiguous slot.
A point difference without a gameplay difference is a measurement
gap only. Require screened signed local transforms and controller
order before modifying any provider. Classify unobserved branches,
shots and controller phases separately from confirmed failures.

## Observed timing on 1 January 2027

In this script the first positive launch callbacks and first projectile
entries occur at 36, 46 and 56, one tick later than T137's separate
trial. Preserve both records. Removal at 56 precedes the third callback
and it still creates a projectile. The second launch sequence occurs
at 136, 146 and 156 during uninterrupted play, and at 153, 163 and
173 after release and reacquisition. Observe reverse travel from 127
through 134, positive travel at 135 and terminal phase at 142.

Of 8,610 samples in the three probes, 3,293 differ on sim-126. Nine
repeated parent or endpoint observations during damage also differ.
These nine rows refer to the same snapshots. Of 15 actual damage
requests, five endpoints have different forward vectors. All 15
positions and all 18 projectile births agree. The ordinary and probe
arms match live state and checks.
