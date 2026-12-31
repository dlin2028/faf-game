# T585 · Separate carrier position, direction and held controls

Use the [six T584 recordings](2026-12-31-carrier-selection.md).
The installed sim-116 has one direction discrepancy at script
274 on URA0104 with URL0106. Its first field is forward X on
point 36. With XSL0101 the UEA0104 position read on slot 38
first differs on X at 265. This case has six unequal event rows.
The other probe and all ordinary recordings already match.

Use disposable layers on the same provider. Preserve all models,
track names, key counts, timing headers and prior channels. Add
only the following channels at the end of their respective
actions in ascending numeric slot order. Each group uses its
own T584 timer inputs and values.

| Profile | URA0104 landing 191 | URA0104 open 192 | UEA0104 reverse 120 |
| --- | --- | --- | --- |
| parent | 36 | — | 26 |
| child | 36 | — | 26, 38 |
| held | 36 | 36, 40 | 26, 38 |

Use the T444 rules. Check the group, model, parent, rest, scale,
slot and label before adding any channel. Use Lug36 on both
URA actions, Left_Exhaust on 192 only, Lug26 and Lug38 on 120.
Require both of the latter names to be absent on XEA0306, which
also reads the UEA action. Group 193 is inactive at these calls.
No intervention is authorized on the four unrelated projected
residuals.

Decode one word per component or one per key as defined by the
signed T584 tables. Expand singletons. Require each hash over
the interleaved little-endian binary32 XYZ WXYZ stream. Preserve
the action duration and order. Reconstruct the interpolated
local contribution as in T444, scaling only the translation,
applying URA group 192 before 191. The two group 192 contributions
change local numbers, but their effects round away at the tested
endpoints. Verify those differences in the local computation.
Only a measured endpoint difference may count as a recovered
position or direction.

Compare all six native recordings under each layer. The first
test should remove the URA discrepancy and restore the UEA
position. Keep any remaining 38 direction differences. The
second should also restore direction. In the last test require
the four sampled routes to agree at every measured stage and
on the directly observed world values. Check draw order,
surface classification, callbacks, removal and all live rows.
Do not infer causation for an earlier desync from a change
confined to numeric probes.
