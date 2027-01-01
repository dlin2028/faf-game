# T644 · Mobile launcher during a damage transition

Use the [three paired cases](../../../changes/2027-01-01-mobile-launcher.md)
with the [differential runner](../../../../tools/differential/README.md).
For every arm run the same scenario, seed 9821, script, commands and
[engine inputs](identities.tsv) on the two providers. Preserve the
[reference pins](reference.tsv). The lab is a synthetic flat field.
Neither the ordinary arms nor the probes use a service session.

The [three baseline pairs](arms.tsv) have equal live states, checks,
ordered entries, health, RNG and projectile observations. They
first disagree at marker 115, slot 2 forward X on tick 11 in each
probe. Of 8,610 frame and slot samples, 3,293 differ. The nine
additional unequal point observations repeat parent and endpoint
samples at an actual [damage call](damage.tsv). Five of 15 selected
endpoint directions differ. Every selected position agrees. The
[packet and callback association](packets.tsv) gives births at
36/46/56 in the first salvo. Retain T137's earlier timing separately.

## Replay the measurements

The [sources](sources.tsv) match the unit, model and action paths.
Confirm both action reads in [loads](loads.tsv). Use the [local tree](inputs.tsv)
and [sample columns](channels.tsv) as described in the
[reconstruction procedure](../../../changes/2027-01-01-launcher-controls.md).
The [fractional phases](phases.tsv) retain local transforms before
and after each contributing controller. Each row in [clocks](clocks.tsv)
identifies one body and the observed stages. Join it to [stages](stages.tsv)
by pair and ordinal. Resolve s0 through s13 by key in [poses](poses.tsv).
The corresponding marker ordinal is the snapshot ordinal plus three
plus the zero-based slot. No normalization, angular tolerance or
quaternion sign adjustment applies.

The [thresholds](bands.tsv), [ordered draws](draws.tsv), [groups](groups.tsv)
and [launches](launch.tsv) are consumer evidence. [Windows](windows.tsv)
locate additional sampling opportunities. [Projections](projections.tsv)
are offline comparisons. The [interventions](layers.tsv) instead pin
the generated files tested in the native engine over sim-126. Damage
uses opening slots 3, 4 and 9. Missing drops opening 2 from the full
set. Both uses the two nine-slot actions. The respective residual probe
differences are 1,963, 597 and zero. Compare the [expanded trial](../T646/README.md)
for the effect of those corrections on real requests. No live
desynchronization was demonstrated.
