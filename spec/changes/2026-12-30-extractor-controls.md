# T486 · Extractor and shield upgrade controls

Use the [T484 upgrade plan](2026-12-30-upgrade-remainder.md) on
[sim-104](../reproduction/sim-104.md). The ordinary mass and shield
trials match through their caps. In the probe arms the first unequal
readings are UAB1302 slot 1 Y at script tick 13 and UEB4202 slot 0
forward Y at 14. Separate world position and direction errors from
live state, order, work, pause, command and completion results.

## Rest controls

First test just the four positively loaded tier-three mass extractor
models. Use the [roster](../v2/attachments/roster.tsv) for scale
and count and the [numeric controls](../v2/attachments/controls.tsv)
for each local XYZ and signed WXYZ. Preserve the exact root and the
independent visual surface. Use each parent's composed frame when
recomputing descendant binds. Keep generated selector names and
the following parents in ascending numeric slot order.

| Product | Scale bits | Parents, including root |
| --- | --- | --- |
| UAB1302 | `3e19999a` | −1, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1 |
| UEB1302 | `3d75c28f` | −1, 0, 1, 1, 1, 1, 4, 4, 5, 5, 6, 8 |
| URB1302 | `3dcccccd` | −1, 0, 1, 1, 2, 2, 2, 3, 3, 3 |
| XSB1302 | `3d4ccccd` | −1, 0, 0, 0 |

Reject mismatched path, selector, scale, count, parent, root or
nonfinite components. Verify the 33 children and the 22 parent
changes against the installed edition. Keep the measured upgrade
sources' existing binds.

## Motion and verification

Compare the mass pair on the same recordings after just that change.
Distinguish UAB1202, UEB1202, URB1202 and UEB4202 source controls from
controls on their new products. Join the screened clocks and model
loads with measured action channels. Preserve existing exact channels
and active order. Include contributing parents and signed rotations,
including static tracks that mask lower-priority controllers. Use
screened measurements for any new bindings. Keep the same frame count,
duration, scale and numeric selector order.

Verify the two ordinary and two observed recordings again after motion
changes. Compare the complete pause window and first resumption, then
the transition to the finished product. Retain the earliest unequal
read, unresolved cases, missing reports and reader tails separately.
An isolated layer must be reproduced in a full installation before
it can count as a shipped correction.

### Screened action bindings

The rest correction alone leaves 2,976 product points and all 11,859
source points unequal. Use the following 61 bindings in numeric order.
Use [T388](../reference/fixtures/T388/values.tsv) for group 56 slot 6.
Verify all payload identities against the V2 channel table. Replace
existing channels in place, then append absent ones in slot order.
Leave all other bindings unchanged.

Preserve three measured quaternion sign changes. In zero-based frame
order, UAB1302 Lug1 crosses at 130 and URB1302 Lug2 and Lug3 cross
at 241. Accept each only on its pump action with the complete signed
channel digest from the [channel inventory](../v2/attachments/channels.tsv).
Reject altered samples and retain normal continuity checks elsewhere.

| Group | Actor | Slots |
| ---: | --- | --- |
| 54 | UAB1202 | 1, 6–10 |
| 56 | UAB1302 | 1, 6, 7, 9, 10 |
| 137 | UEB1202 | 0, 1, 3, 4, 6–11 |
| 138 | UEB1302 | 1–11 |
| 146 | UEB4202 | 0–2, 6–14 |
| 225 | URB1202 | 1, 4–9 |
| 226 | URB1302 | 1–6, 9 |
| 372 | XSB1302 | 1–3 |

Apply URB1202's group 224 before 225, including the pause. The
UEB4202 rotors precede 146. A reversed order must move 249 and
1,742 sampled points respectively. Check URB1302's held pump frame
from 14 through 1,946. The first observed advancing product phase
is 12 at tick 1,950. Do not fit a clock to the first sample.

### Signed world orientation

Keep the 61-binding result as a position and forward-vector control.
It leaves 25 unequal signed world orientations in the screened
projection. Include slot 2 on both groups 53 and 56, which share the
same sample identity. Require all 24,261 projected world transforms
to match, including the four pre-upgrade samples on UAB1202 and 21
post-completion samples on UAB1302. Do not claim direct rotation
observations from a forward vector. Report intermediate control
differences separately from final transforms.

## Separate scout release

Use the T484 support-land-2 pair. URL0101 first disagrees at tick 25
on the X coordinate of slot 14. Retain the model's existing scale
`3cdd2f1b` and parent path 0 → 7 → 14. Replace just the group 243
walk binding at slot 14, named Lug14, with the screened signed
channel. Do not infer a parent error from structural differences
on slot 7 alone. Require agreement at all 40 affected samples
through tick 64. Preserve the remaining points on the same order,
all factory and upgrade events and the unobserved script's result.

## Final local requirements

The 63-binding projection agrees in world space, but 1,788 active
locals still differ before the binary32 parent composition rounds
them to identical results. Add these twelve controls for the final
installation and retain the previous projections as diagnostics.

| Group | Additional slots |
| ---: | --- |
| 53 | 4 |
| 54 | 2, 3, 4 |
| 56 | 4, 8 |
| 137 | 2, 5 |
| 225 | 2, 3 |
| 226 | 7, 8 |

Require agreement at all 20,287 sampled controller stages and
24,261 world poses. Preserve the existing controller order. On
URL0101 restore the parent at slot 7 as well as slot 14. Its local
pose disagrees at 38 samples despite equal projected world values.
Use URB3103's shared model key only after matching the URL0101
model and scale, and retain the walk's URL0101 identity. Require all
120 projected local and world poses on that three-slot path to agree.
The walk phases are fitted to observed slots 0–13. Keep their status
distinct from a direct clock reading.
