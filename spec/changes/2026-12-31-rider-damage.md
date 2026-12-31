# T617 · UAL0303 damage effects before and after a ride

Follow the [paired exercise](../reference/fixtures/T617/README.md).
Use the T113 flat field, seed 9821, cap 320 and two existing commanders.
Spawn three URA0104s and two UAL0303s per aircraft at tick 5. Use the
three specified approach offsets. Load at 10, issue ordinary unload
at 160 and move on the ground at 260. Disable each first rider's
personal shield at 8 and the other's at 248. Damage applied by the
opposing commander on consecutive ticks 24–27 and 276–279 takes
12, 24, 25 and 24 percent of each rider's original health. Require
actual hull loss, pickup, occupied seats, release and further travel.
Compare the paired scripts with the additional measurements disabled
and enabled. Keep random draws, effects, timed orders, health and
shield transitions unchanged.

For simulation, resolve a numeric emitter request against the
ordered controller stack at its call. A sampled slot that no emitter
uses remains a separate observation. Use the parent routes 0/2/7/11
and 0/3/8/12. At each contributing slot use actual controller start order.
Four approach observations apply walk 89 before fold 88. After
release, fold 88 precedes the restarted walk 89 in 100 observations.
After release at script tick 203 the fold clock
continues to report 2.5 s through 208 and then holds 0 s from 209.
Do not turn the displayed rate of −1 into intermediate reverse samples.
Script observation ticks do not identify a completed state by themselves.

## Intervention

Start from the seven changed files of [sim-120](2026-12-31-sim-120.md).
Leave the entire model and the fold action unchanged. Replace the six
existing group 89 tracks at numeric slots 2, 3, 7, 8, 11 and 12. Verify
case-sensitive names, parent slots, unscaled rest, scale 3f333333,
the model and action digests and each existing track digest against
the [controls](../reference/fixtures/T617/controls.tsv). For each
[measured channel](../reference/fixtures/T617/channels.tsv), expand
each component from a constant or 121 ordered binary32 words.
Use local XYZ and WXYZ, with signed zeros. Verify the frame-major
little-endian digest before replacing the existing sequence in place
in the new generated form. Retain duration 40800000, unchanged root
and [prior limb controls](../reference/fixtures/T444/README.md).
Preserve every other track. Use the existing runtime interpolation
and scale translation once. No geometry, timing, effect choice,
random draw or command changes.

Compare the unchanged candidate, individual limb families and
combined controls on the identical two recordings. Check all 7,949
observed slot positions and forward directions. Check the actual
22 emitter requests separately, including rider 8 at tick 25,
selection 7 and walk phase 67.5, and rider 9 at 279, selection 11
with the hold applied first. Any new mismatch in states, scheduled
checks, stored reports, ordered events, placement, random draws,
faults or outcomes rejects the change. Record the earliest unequal
observation before correcting it. Keep subsequent producer output
and missing end results visible.

This test covers moving damage effects and ordinary transfer.
Crash detachment, all controller combinations and Neroxis games
need their own evidence.
