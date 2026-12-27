# Account for playback relative to the model

The [silo specification](2026-12-27-docking.md) and [engineer specification](2026-12-27-engineering-pod.md)
require two corrections for the pinned scfa-re reader. These take
precedence over the earlier sampling and gait instructions.

* On the silo lift N use `u = i × binary32(1/50)`. Keep u and
  the smoothstep evaluation in binary64. Round the final Y once.
  The first version left the satellite and beam different on beats
  42–43 and 46–47. A specification reviewer checked scfa-re's relative
  playback. It applies the change from unscaled rest to scaled rest
  before world composition. Direct division missed two world heights
  at steps 4 and 8 in this calculation. The single rounded sampling
  interval matched all 51 world positions. Recheck live playback.
* Replacing P alone moved the torso origin vertically
  by over six model units while the generated walk still used the old
  height. This restored 16 live entries and lost 68. Reject that
  pairing. Keep all leg tracks. Apply the existing independent torso
  bob and yaw as deltas from the new neutral frame. Use the new local
  XYZ plus the existing vertical bob, and the new local WXYZ times
  the existing Y rotation. Use the original 31 frames, three-second
  duration and controller. Require the same no-loss comparison against
  the earlier result with both deployment groups and no pod change.

Both corrections apply at every playback position. Neither the input
recording nor any actor number, tick or target digest belongs in a
generator.

## Promotion targets

Group the two playback changes, the remaining deployment controls and
the [first six files](2026-12-27-attachment-frames.md) in opt-in
`sim-38`. The isolated pilots changed 16 files. Use the same comparison
on the complete installation. Keep sim-32 as the default. Require all
previous editions to remain selectable and reproducible. Check these
predictions before publishing the build.

| Output | Predicted SHA-256 |
| --- | --- |
| Historical | `fc50dc96d2aaa53d794b0bc8c60685e90bd62764679ae4cca226f7d320ecb989` |
| Local | `74876841d633747d3abb34845adaf9a1d2d8dcc0910cf7864d1bb1df02e468ed` |
| Native | `08ab8257c89a8f02534ed2b25ab557da86463b3880f3a4e03f32a08188c486a4` |
| Independent | `09472b4749d9c3f43ebc9393359dab948b460da6ae87e2c81a140b9d7fd950dc` |
| Independent file list | `639a16dda29950219cd67bd6c9675f57f741d8eab7bc6715e0711cb8653e119c` |
| 16 changed rows | `01379c5853bf2d3f0467e04c4c174813f62d389248cb94cca994883d02c69740` |

The combined result must match at least the improvements from the
separate pilots. At most 80, 42, 95 and zero live differences must
remain, in recording order. No formerly correct updates may change.
Use [T114](../reference/fixtures/T114/method.md), the active-water
comparison and full regression tests. Keep acquired targets, live hit
counts, damage and directions consistent with the independently observed
single-model control. The aft direction scores on that control are
below 0.99. Do not use the earlier generated ship as a source of truth.
