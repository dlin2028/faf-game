# T465 · Weapon fire during transport deployment

A single exit changed the second missile's launch height at
tick 13. All three scheduled checks passed. Compare the [measured
path](pair/measurements.md) and [first two marker changes](pair/events.tsv)
with the live differences in [both arms](pair/state.tsv).

| Variant over sim-101 | Matching live states | Ordered entries equal | Matching observed births | Strict replays |
| --- | ---: | ---: | ---: | ---: |
| Unchanged | 192/202 | 3,338/3,348 | 55/56 | 0/2 |
| Turret and barrel 12, 20 | 192/202 | 3,338/3,348 | 55/56 | 0/2 |
| Exit 94 | 202/202 | 3,348/3,348 | 56/56 | 0/2 |
| All 35 measured differences | 202/202 | 3,348/3,348 | 56/56 | 0/2 |

Each variant matched six scheduled checks. All ordinary and
observed pairs were neutral through beat 100. The two successful
pairs each matched 1,311 ordered markers. No terminal game result
was collected. The [post-cutoff differences](tails.tsv) begin at
117 or 118 on views and ordered entries. The count of differing
ticks can be smaller than the count of differing rows.

## Reproduce

Generate the two plans from the [functional requirement](../../../changes/2026-12-30-opening-transport.md).
Use the [runner](../../../../tools/differential/README.md)
with the private work directory for this pair. The generated
scripts and jobs must match [these identities](pair/case-pins.tsv).
The [reference recording manifests](pair/native.tsv) identify the
capture. The [installed kit](pair/runtime.tsv) is the baseline
for all four comparisons.

```powershell
node tools/differential/main.mjs plan --family unfoldFire --out C:/lab/unfold-cases
node --test tests/differential-unfold.test.mjs
```

Rebuild each isolated intervention from the screened
[inputs](pair/all-inputs.tsv) and [values](pair/all-values.tsv).
Use the [measured selectors](pair/bindings.tsv) in their existing
generated positions. Keep the model, ten matching contributors,
other channels and shared takeoff action fixed. Verify each
[generated action and index](intervention.tsv). Repeat the
ordinary run with the corresponding layer and index digest in
an empty output directory. See [full counts](comparison.tsv)
and [projectile comparison](launches.tsv). The first attempt
retained both baseline runs after the reporter mistook the ground
target identifier for a ground attack order. Their live streams
agreed with the fresh baseline after scoping the reporter to
the correct order type.

The [local and world observations](pair/usage.tsv) cover every
named exit. Ten local differences were observed at firing time.
Only exit 94 changed a birth here. No conclusion about unsampled
phases or other target geometries follows from the equality of
the two successful variants.
