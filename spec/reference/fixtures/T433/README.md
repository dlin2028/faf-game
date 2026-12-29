# T433 · Ordered attacks on structures

Use [the scenario and intervention specification](../../../changes/2026-12-29-ground-targets.md).
Both approaches use the same four targets. Run the normal
[reference procedure](../../../../tools/differential/README.md#reference-reviewer)
with separate fresh directories for each family. Keep the pinned
original and candidate readers and their private files separate.

```powershell
$tool = 'tools/differential/main.mjs'
node $tool plan --family groundPilot --out C:/lab/east
node $tool plan --family groundReverse --out C:/lab/west
node --test tests/differential-ground-targets.test.mjs
```

The reference reviewer supplies the screened handoff for each
directory. For example, use the following command after verifying
the [east script and recording identities](east-native.tsv).

```powershell
$pin = '0a41d2c41afec743347e351e3ba21d85b1453c1c95e32bd726921faf447372bb'
node $tool run --cases C:/lab/east --work C:/ref/east --kit out/sim-97 --pin $pin --bin .tools-build/src --out C:/lab/east97
```

Repeat with [west](west-native.tsv). For a diagnostic run, use the
[listed replacements](layers.tsv) and the normal `--layer` and
`--digest` arguments. Independent reconstruction needs the
[local paths](target-paths.tsv), the two [opening bindings](uab1104-51-aim-inputs.tsv)
and their [component streams](uab1104-51-aim-values.tsv). The
printed digests check the reconstructed layer. Keep results from
each run in a fresh directory.

## Results

[Ordinary and probe arms](sim-97.tsv) agreed on both approaches
through state 200. The columns states, checks, views, entries,
native and ordered count differences. A dash in the layer column
denotes the installed sim-97 reader. A reported aim counts as
coincident only when it agrees with one measured named target
point on that body. The hidden selection rule remains unknown.

| Target | East slot and shots | West slot and shots | First live beat east, west | Differing states in four installed runs |
| --- | --- | --- | --- | ---: |
| UAB0101 | 18 × 28 | 18 × 24 | None | 0 |
| UAB1104 | 8 × 12 | 8 × 12 | 30, 64 | 132 |
| UEB2401 | 7 × 30 | 6 × 24 | 28, 50 | 348 |
| XRB3301 | 4 × 16 | 4 × 16 | 29, 50 | 616 |

The three isolated interventions each restored their intended
[east](east-shot-aim.tsv) pair. Rest alone made UAB1104 worse,
from 33 to 147 unequal states per run. The two opening channels
and the model together brought that to zero. The combined layer
also cleared [west](west-shot-aim.tsv). All 16 runs then agreed on
3,216 states, 80 checks and 37,364 ordered entries, recovering
1,096 states, 34 checks and 2,599 ordered observations. All 16
still differed after the live window on 129 view rows and 1,232
entries. Preserve the [east](east-through-cap.tsv) and
[west](west-through-cap.tsv) reader tails separately.

## Moving targets

Use [the timing procedure](motion.md), [the clock samples](motion-clocks.tsv) and [composition order](motion-stages.tsv).
Values use binary32 hex words, local parent positions, WXYZ
rotations and positive-Z directions. The saved completed frame
includes the next advance after the script read. At script tick
30 the UAB1104 weapon used phase word `41200001`. Completed
frame 30 shows `41300002`. Group 51 reaches phase 44 before a
Z-axis rotator acts on Axis. Let the runtime choose the goal and
advance it. Keep the contributing Ring below Axis. XRB3301 has a
constant group 327 root contribution and no track at slots 4 or 5.
Retain that root, including its directional difference from rest.

The [diagnostic comparisons](motion-comparisons.tsv) cover the
[measured paths](motion-paths.tsv). All 56 [reconstructed requests](motion-shots.tsv)
agree on world XYZ. Distinguish direct captured frames from the
constant-route calculations. Script observations do not establish
every possible action phase, heading, order, range or destruction
sequence. The ordinary jobs are capped, so they cannot establish
natural outcomes or service interoperability.
