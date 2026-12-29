# T407 · Water timer selection

Run the [pilot and scout procedure](../../../changes/2026-12-29-air-water-trials.md)
as paired families `airWaterPilot` and `airWaterScouts` through
the [differential runner](../../../../tools/differential/README.md).
Keep the generated commands, two arms and input digests fixed.
[Native](native.tsv) and [paired](paired.tsv) receipts cover the pilot.
The [variations](scouts/native.tsv) introduce one through eight scouts
before the kill. [Pair checks](scouts/paired.tsv) and
[reads](scouts/coverage.tsv) establish exposure. Record probe values at
the call before advancing the simulation. [Selected reads](scouts/selected.tsv)
give the body and exact composed attachment values for the eleven
calls involving 2, 3 or 6. Other slots still participate in the trials.

[Results](comparison.tsv) distinguish the installed sim-95 manifest
from two diagnostics. Model layers 2 and 236 refer to the
[XSA0303 interventions](../T406/S09-xsa236-results.tsv).
The pilot has nine matching points. Four of sixteen scout jobs
diverge in live comparisons and eight differ in ordered observations.
The first unequal observation is at tick 11 and the first unequal
live state is 19. Slot 2 alone leaves two live failures and 374
differing states. The combined intervention recovers all 76 scout
point observations and all live and ordered comparisons. Retain the
pilot as a control. No job has an entirely matching shutdown tail.

On the full S09 recording the first difference moves from 18,719
to 21,785 with [2](../T406/layer-xsa2-sim-95-screened.tsv).
With [2, 3 and 6](../T406/layer-xsa236-sim-95-screened.tsv) it clears
through the last state at 26,303. This arm also matches the
[results](../T406/layer-xsa236-sim-95-timed.tsv) and warning counts.
Only 526 of 527 computed checks have a stored packet. Preserve the
gap at 26,300. Both interventions require an independent installation
test before crediting an edition.

## Installed comparison with sim-96

The [18 paired-arm results](installed.tsv) use the same package
identities and [recheck procedure](../T408/README.md#comparing-two-installations)
as T408. Four live failures on sim-95 accounted for 374 differing
states and 26 unequal checks. Eight jobs had unequal observations.
All 18 matched on the installed sim-96 build across 8,118 live
states, 180 checks, 52,482 entries, 634 events and 85 contact
observations. Neither package matched a complete shutdown tail.
