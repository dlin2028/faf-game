# T372 · Two sensor upgrades with independent controls

Run `node tools/differential/main.mjs plan --family sensors --out CASES`.
Use the paired T305 procedure. Retain the eight historical T362 jobs
and all original digests. Reuse its command, progress, power, queue,
clock and numeric slot checks. The T369 source controls are measured
separately from the moving dishes and spinner.

Schedule one ordinary and one observed run for each route. Spawn at
tick 5 with identity XYZW, army 1, hold fire, X 64, 112, 160 in
order. Use this placement and the indicated inclusive slot maxima.

| Source | Product | Field | Y | Z | Layer | Sensor | Last slots |
| --- | --- | --- | ---: | ---: | --- | --- | --- |
| URB3102 | URB3202 | beach | 12 | 192 | Water | Sonar | 25, 24 |
| URB3201 | URB3104 | flat | 16 | 112 | Land | Radar | 11, 11 |

Keep the T362 energy grant and 20-tick mass grants. Stop at 1,600
ticks and record any incomplete work. At 12 issue the upgrade at
the first two sites. At 37 pause both. At 52 resume the first and
cancel the second by clearing, stopping and unpausing in that order.
At 83 retry the second. Issue no construction at the third site.
There set RULEUTC_IntelToggle true at 62 to disable and false at 126
to restore. Only a measured change in intel confirms a toggle effect.
Record each order before submission. Retain skipped orders separately.

Observe work and stages just before issuing orders. Use checkpoints
12, 37, 48, 52, 62, 83, 126 and the final sampled tick. Require a
partial product, the same focus and fraction held, an increasing
fraction after resume, and a finished product with its source gone.
For the second site verify disappearance of the old product and
identity change after reissue. A probe must observe the 15 samples
at 38 through 52 with a held clock and pause, then the empty focus
before reissue on the second route. Separate missing clock reads.
Record the enabled state and range whenever the unit is built.
Keep source and replacement positions, rotations, numeric slot XYZ
and forward vectors at each sampled tick. Record each differing
stage by entity, field, site, inputs and tick. A moving child while
paused does not disprove a held upgrade clock. The dish controller
caches its random function. Do not replace a global after loading
and credit it as a draw observation. Track unobserved draws separately.

Compare every state, view, scheduled check and ordered entry. Require
common markers to agree between probe and ordinary on the same
provider. Compare every event across providers. Use the two positive
T369 action reads and exact bindings to construct an isolated layer.
Check the earlier stock games and the original T360 exposures with
the installed build. A read alone does not verify an animation phase.
