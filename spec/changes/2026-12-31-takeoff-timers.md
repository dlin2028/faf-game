# T606 · sim-119 carrier takeoff

Adopt the [T604](2026-12-31-carrier-lift.md) full diagnostic for the
registered URA0104 takeoff only. Reproduce sim-118 first. On action 193
verify the five existing bindings in order (1, 0, 6, 20, 28). Remove
the first track so the earlier controller on 1 remains in force, then
apply the seven T604 locals through the normal measured channel reader.
Require reference channel membership, exact rest transform and parent,
signed component digest, selector and clock. Slot 1 must lack a takeoff
channel. Preserve all other motion including open 192 and landing 191.

The controlled single-parent change restored both 11-scout runs to zero
live differences but left 318 ordered marker differences across the four
probes. The full proposal resolved all 318. Reject a different digest
from that proposed clip, any other changed model or action, or changes
to earlier editions. Keep the normal build and separate form encoder.
A clean installation must repeat all eight T604 runs and the existing
transport, combat, AI, replay and differential regressions. Report
missing reports, shutdown tails and unexercised paths separately.
This change confers no new public service or general compatibility claim.
