# T626 · Automatic torpedo fire as URS0201 enters water

Generate the [ordinary and observed scripts](../../../../tools/differential/torpedo-crossing.mjs)
from the [water-entry specification](../../../changes/2026-12-31-water-entry.md).
Use the [paired runner](../../../../tools/differential/README.md) with the
T113 beach, seed 9821 and limit 252. The [recording identities](reference.tsv)
include the admitted script hashes. Keep the references private.

```powershell
node tools/differential/main.mjs plan --family waterEntry --out $cases
node --test tests/differential-water-entry.test.mjs
```

At script tick 5 the ship starts on land facing +Z at (112, 14, 136).
At 50 it heads for (112, 12, 158). The UAB0103 target appears at
(112, 12, 172) at 160. The third weapon fires automatically.

## Clock and measured paths

At 183 the actor reports Water. The group 274 walk holds its previous
time at zero rate. At 184 the reverse group 273 transition is at time
`40d9999a` with rate −2. It retains time `36120000` at 218, reaches zero
at 219 and is absent at 220. The first disagreement occurs on slot 11
at 184, [marker 161](observations.tsv).

| Tick | Path | Frame bits | Birth on sim-122 |
| ---: | --- | --- | --- |
| 187 | 0 → 11 → 30 | 42780002 | Different |
| 195 | 0 → 9 → 29 | 42380006 | Different |
| 227 | 0 → 11 → 30 | Rest | Exact |
| 235 | 0 → 9 → 29 | Rest | Exact |

Join [91 observations](clocks.tsv) and [455 point readings](stages.tsv)
by script tick and sample. Zero denotes a periodic reading, positive
serials denote entry and negative serials denote return. Compose each
[measured parent](controls.tsv) using the [T431 inputs](../T431/urs0201-273-other-inputs.tsv)
and [motion](../T431/urs0201-273-other-values.tsv) at the recorded
phase. Intermediate world rotations are derived. Compare the reported
XYZ and forward with each stage. A [returned projectile](launch.tsv)
adds the signed WXYZ and instantaneous velocity. Lua returns XYZW.

## Native isolation

[Both readers](arms.tsv) agree on all 73 common markers within each arm.
The table gives counts per recording. Each recording includes 253 live
states and views, six scheduled reports and 2,069 ordered entries.

| Parent change | First unequal state | Unequal states | Failed checks | Unequal entries |
| --- | ---: | ---: | ---: | ---: |
| None | 187 | 66 | 2 | 151 |
| 11 | 195 | 58 | 2 | 130 |
| 9 | 187 | 21 | 1 | 21 |
| 9 and 11 | None | 0 | 0 | 0 |

[Restoring both parents](layers.tsv) recovers 76 parent readings, 76 exit
readings and both unequal [projectile births](births.tsv). It also
recovers the target health at 220. All 692 probe markers agree. The
[stream counts](streams.tsv) retain eight and nine different views
after playback, respectively. No terminal army outcome is inferred.

Use [model and action identities](pins.tsv), [reference loads](loads.tsv)
and [candidate reads](reads.tsv) to check resolution. Keep the fixed
input [projection](projection.tsv) separate from the [observed errors](points.tsv).
The paired test checks the consequences of the altered paths.
