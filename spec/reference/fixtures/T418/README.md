# T418 · Indirect fire

All [24 automatic attackers](sim-96-weapons.tsv) launched at the
intended target. On installed sim-96 all [48 replays](sim-96-jobs.tsv)
agreed on 28,848 states, 624 computed and stored checks, 28,848
live views and 565,876 entries. All 24 observation pairs were
neutral. For [201 returned projectiles](sim-96-shots.tsv) the launch
selector, position, WXYZ and initial velocity matched. The muzzle,
sampled slot and birth XYZ were identical on every shot.

At least one lower health value was observed on 16 targets. Seven
targets died or disappeared from observation, including three of
those 16. UAB2303, UEB2303, URB2303 and URL0401 had no sampled
health loss or disappearance. This experiment does not classify
an individual miss or attribute a kill. All 48 recordings had
shutdown differences, totaling 361 view rows and 5,932 entries.

## Earlier failure and isolated correction

Of 2,586 point readings, [six differed](sim-96-differences.tsv).
The UEB2401 probe first differed on X at slot 4 at tick 50.
Its two shots still matched. The projected barrel and muzzle
positions differed at 50, 200 and 300. The [stage comparison](ueb2401-141-stages.tsv)
retains current and previous results separately. See the [measured
requirement](../../../changes/2026-12-29-indirect-fire.md#ueb2401--recover-the-moving-barrel-during-opening)
for the opening and slide order.

In a separate [diagnostic run](open-jobs.tsv), the three corrected
AOpen channels brought [all 769 readings](open-weapons.tsv) into
agreement on the 10 affected-batch pairs. The [42 births](open-shots.tsv)
remained exact. No projectile, map or engine change was required.
This result does not give the sim-96 installation credit for that
diagnostic. Check each later built edition independently.

## Repeat the experiment

Use Windows, Node 24, the [paired test procedure](../../../../tools/differential/README.md)
and empty output locations. The reviewer runs the ordinary and
observed scripts separately on the matched engine and hands off
the screened results privately. Use the corresponding directories
for each step. This example shows the pilot with a local install.

```powershell
$tool = 'tools/differential/main.mjs'
$pin = 'dbe39895fa63cda8ea67866655a66ec7cd7b3e0452a02aa78192c53b859a0198'
node $tool plan --family indirectPilot --out C:/lab/indirect
node $tool run --cases C:/lab/indirect --work C:/lab/indirect-ref --bin .tools-build/src --kit out/sim-96 --pin $pin --out C:/lab/indirect-run
node tools/differential/indirect-report.mjs C:/lab/indirect-report C:/lab/indirect-run C:/lab/indirect-ref
node --test tests/differential-fire.test.mjs tests/differential-indirect.test.mjs
```

Repeat with `indirectA` and `indirectB`, or generate all three as
`indirect`. Append further batch and work directory pairs to the
report command in pilot, A, B order. A diagnostic invocation uses
only A with the additional layer and digest identified in
[open-jobs.tsv](open-jobs.tsv). Keep the installed run separate.
The summary reopens verified inputs and recomputes the comparison.
The differences table uses zero-based row indices for point changes
with corresponding identities. A missing or reordered event remains
visible in the ordinary ordered marker report. Signed float columns
contain eight hexadecimal digits per binary32 value, most significant
byte first. All samples and claims are limited to these capped jobs.
