# Replacing a lost satellite

Generate the [specified orders](../../../changes/2027-01-01-satellite-replacement.md) from the repository root.

```powershell
node tools/differential/main.mjs plan --family orbitalRecovery --out out/orbitalRecovery
```

The [reference](arms.tsv) and [sim-132 reader](readers.tsv) used seed
9821 and the same inputs within each pair. All 4 recordings matched through
their caps across 6,004 states and views, 124 computed and stored checks
and 96,220 ordered entries. Of 87,181 markers, 51,102 sampled slots.
The ordinary and instrumented scripts agreed on shared behavior. See
[loads](loads.tsv) and [post-cap differences](suffix.tsv). Each tail differed
and both armies remained unresolved. These local diagnostics used synchronous
reference logging and controlled map mounts. Hexadecimal poses use
binary32 XYZ WXYZ. Forward samples carry XYZ followed by forward XYZ.

Both branches launched XEA0002 at poll 57. In the permitted command branch
the countdown began at 180 and death occurred at 230. The direct loss
branch used scripted death at 180. The station requested replacement on
the death tick before impact. The replacement appeared at 231 or 181,
attached at 232 or 182, completed at 1224 or 1174 and released at 1276
or 1226. See the [paired timings](paired.tsv) and [orders](orders.tsv).

For the first 17 polls per branch, child 0 matched parent 5 and the child
body was offset by −0.000244140625 on X. For 1,044 attached replacement
polls per branch, the body matched 5 and child 0 was offset by
+0.000244140625. Join [body and animation inputs](pose-frames.tsv.gz)
to [controller stages](pose-stages.tsv.gz) and [rest](rest.tsv). Neutral
aim leaves 3,102 offline reconstruction gaps at 7, 11 and 17.

Separately, sim-132 [differed](differences.tsv) at 3,592 shell points on
slots 3–6, first at tick 57, row 973, entity 2, slot 3. The command
branch accounts for 1,804 and direct loss for 1,788. Both ordinary
recordings matched all events. The [observed consumers](pose-reads.tsv)
include death collider slot 0. Draws 105–107 yielded 1, 4, 4. No
simulation decision based on a shell position was identified. Preserve
the discrepancy and avoid inferring a changed outcome from it.
