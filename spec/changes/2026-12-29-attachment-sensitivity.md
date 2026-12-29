# T417 · Sensitivity of docking and work controls

Use the existing [Y displacement](../../tools/differential/sensitivity.mjs)
only on isolated generated copies. Move a single local Y by 0.125
model units, rounded to binary32. Preserve the source, rotation,
inverse bind, parent, sibling paths and clocks. Check the generated
label at the numeric index. Reject any other new actor-slot pair,
wrong case or mismatched layer. Keep the same commands, engine, map,
settings, reference job files and recording in each arm. Confirm a
read from the diagnostic mount. Never count an unloaded mutation.

| Model | Slot | Binding | Test |
| --- | ---: | --- | --- |
| URA0302 | 0 | URA0302 | [Corrected docking layer](2026-12-29-staging-approach.md#ura0302-root-correction), URS0202 visit |
| UEL0208 | 13 | Turret_Muzzle_01 | [Interrupted work](2026-12-29-engineer-service.md), leaf |
| UEL0208 | 5 | Turret_Barrel | Interrupted work, shared ancestor of 13 and 14 |

For each mutation replay both ordinary and instrumented jobs. Use
the clean sim-96 service control and the successful diagnostic
rotation control for docking. Compare scheduled checks, live states,
ordered entries, pose events and other operations separately.
Record first detection by tick, entity, operation and field. Group
changed point samples by the affected branch. For the leaf compare
14 as a sibling control. For the parent retain 13 and 14 as descendant
checks. Retain root and yaw samples for both. Distinguish an actual
read with no detected change from an unobserved path or a failed
control. A pose difference alone cannot qualify as a live failure.
Preserve any survivor as an open coverage question within this
scenario. Never put the displaced points into a production recipe.

## Observed changes

Keep the [classification by arm](../reference/fixtures/T417/sensitivity.tsv)
and [affected point paths](../reference/fixtures/T417/branches.tsv)
together. The URA0302 Y perturbation displaced probe samples at
tick 5. Both arms diverged in live state at beat 93. Each lost
358 states and eight scheduled checks to the mismatch. This control
uses the corrected orientation, preserving the first trace for
the independent rotation defect.

Both UEL0208 mutations survived ordinary replay. In the probe, moving
13 changed all 1,182 readings on 13 and none on 14. Moving 5 changed
three readings per slot on 5, 6, 13 and 14. Both changed the first Y
reading at tick 5, before the first issued command. No live differences
were observed. Keep both ordinary survivors as open cases.

To repeat, use `writeCases` on the two source jobs selected by actor
and keep both arms. Require exact command file and job hashes against
the original screened run. Use `--actor ura0302 --mutation 0` with
the T410 root layer and the URS0202 visit, then `--actor uel0208`
with `--mutation 13` and `--mutation 5` separately on the T416 pilot.
Use a new directory for each [sensitivity comparison](../../tools/differential/README.md#controlled-sensitivity).
Keep the unchanged recorded controls and the detected changes.
