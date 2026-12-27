# Isolate three active opening tracks from the root

The [existing animation generator](../../generators/model/motion.mjs)
selects the root of an external model when slot zero is available.
That drives a whole assembly during an opening. In particular UES0401
also uses a slider on slot zero. [T76](../reference/fixtures/T76/interventions.md)
and [T87](../reference/fixtures/T87/README.md) identify two affected
production chains on final1. [T88](../reference/fixtures/T88/findings.md)
tried identity samples. A bound identity key can still replace an
input, as [T90](../reference/fixtures/T90/review.md) demonstrates.
Test a change of **which control receives the motion**. Keep all
three tracks active.

Use only the following [independently confirmed names](../reference/fixtures/T15/targets.tsv)
with sim-34. The choice of control per clip is an original design
hypothesis. Neither a correct neutral point nor a complete parent
relationship on the externally supplied model is known.

| Group | Existing path under /units | New track name | Confirmed slot |
| --- | --- | --- | ---: |
| D | uel0401/uel0401_aactivate.sca | Front_Core | 2 |
| E | ues0401/ues0401_aopen.sca | Back_Left_Panel | 5 |
| F | ues0401/ues0401_aopen02.sca | Front_Right_Panel | 7 |

Use both existing encoders and require identical files. Require
the single previously generated root track and replace its binding
only. Recompute the aligned name section, indices and offsets
according to the [format](../forms/README.md). Preserve duration,
frame count, sample order and every frame payload byte, including
the local translations and WXYZ rotations. Leave the model, rules,
weights, signatures, engine and all other inputs unchanged.
Reject missing or repeated files, wrong identity or prior binding,
a static track, a changed sample, a missing name hit or a changed
observation on an unrelated object. Do not load reference art,
poses or animation. Never choose a binding by field, time, actor
instance, or checksum.

Use the [ordinary T114 benchmark](../reference/fixtures/T114/method.md)
with new private profiles, sim-34 and a private overlay limited to
these files. Verify origin, recording and fixture identities before
and after. Compare unchanged final1, D, EF and DEF separately, then
repeat DEF and the unchanged control. The two groups cover 185 and
166 live rows respectively. Predict that changing a group only
changes entries within its group, and restores at least one such
entry relative to sim-34. Count exact restorations, new differences,
unchanged differences and changed values still unequal. Preserve
the first change, states, checks, reports, ordered entries including
later shared output, packet count, missing tail and every warning.
Recheck all four recordings with the combined design and the
unchanged provider. Do not combine it with the
[ship endpoint trial](2026-12-27-beam-pairs.md) when scoring it.

Keep the correction separate from a release until the four recordings
show a repeatable improvement and no loss. Before release also
check visible behavior, affected attachments, gameplay orders
and matched motion on independent starts. The experiment changes
no earlier edition or installed package.
