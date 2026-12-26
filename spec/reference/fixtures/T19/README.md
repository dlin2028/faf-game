# T19 · Translated stations

Use [T17](../T17/README.md) with the same provider pair and diagnostic
reader. Take the four placements listed in [targets.tsv](targets.tsv)
from the T13 calibration set. Translate both participants by (−104, 0, −96)
at the beat-15 warp. The shooter is at (24, 16, 24). Keep the target Y at
16 and both initial orientations unchanged. Retain the same map, army
starts, attack beat and stop beat. Keep the case names local to this series.

A single translating rig should continue to give matching projectile
positions, whatever the magnitude of the map coordinates. The absolute
values in this smaller coordinate range allow finer steps between adjacent
single-precision positions. Compare each pair at its new location, without
subtracting a guessed offset from earlier flight data. Report all state,
entry, scheduled check, health and flight differences through 110. Record
observations only if the diagnostics leave their provider's output unchanged.
These tests guide calibration and are ineligible as independent validation
for subsequent models fitted with them.
