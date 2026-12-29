# T349 ground contact corrections for sim-92

Use [T347](2026-12-29-terrain-crossings.md), [T348](2026-12-29-gradual-crossing.md)
and the [screened contact observations](../reference/fixtures/T349/method.md).
Keep earlier editions reproducible. Apply these changes after the sim-91
binding transfers. Keep the generated mesh surfaces, scale, joint names,
unrelated channels, clip durations, clocks and live controllers unchanged.
Only the paths with measured reads in [loads.tsv](../reference/fixtures/T349/loads.tsv)
are eligible. No new runtime file is required.

## Four walking clips

Join [inputs.tsv](../reference/fixtures/T349/inputs.tsv) to the slot and
generated selector in [channels.tsv](../reference/fixtures/T349/channels.tsv)
by model and clip using the load table. Check parent, rest XYZ WXYZ, scale,
frame count, duration and reference channel digest. Match case exactly.

| Unit | Group | Changed slots in ascending order |
| --- | --- | --- |
| XSL0202 | 421 | 3, 4, 8, 9, 10, 11, 15, 16 |
| UAL0401 | 95 | 1, 3, 4, 10, 11, 14, 19, 24 |
| URL0402 | 263 | 4 through 9, 13 through 18, 20 through 25 |
| XSL0401 | 437 | 9, 10, 13, 14, 19, 20, 27, 28 |

Expand [values.tsv](../reference/fixtures/T349/values.tsv) by refSha256.
Each column is a list of binary32 words or one constant over all frames.
Interleave local model-unit XYZ and WXYZ in frame order. Preserve signs and
signed zeros. Reject nonfinite components, a nonunit rotation, missing or
extra keys, an unexpected slot or duplicate binding, an incorrect clock
or a digest mismatch over the little-endian 28-byte keys. Replace the
40 existing tracks by generated name in place. Append Right_Foot then
Left_Foot for XSL0401 slots 27 and 28. Never use reference track numbers
as destination indices. Leave URL0402 slots 38 through 43 unbound.

The engine interpolates these inputs at the original fractional phase,
joins inverse model rest, scales the delta XYZ by the unit scale and
combines it with scaled rest before foot controls. Parent -1 is the
current body. For playback and contact checks use the signed phase,
post-control local poses and previous owner frame as specified in T349.
A positive displayed rate can accompany reverse travel. Script tick t+1
observes completed state t. Do not bake a sampled world pose, terrain
response or callback into a clip. Individual manipulator parameters
and previous masks remain unobserved.

## XEL0209 at rest

On the level-zero model use [anchors.tsv](../reference/fixtures/T349/anchors.tsv)
after the existing name transfers. Keep Lug3 and Lug4 under slot 0.
Place Dust02 under 3 and Dust01 under 4 at slots 11 and 12. Set the
four parent-local XYZ WXYZ values in model units before applying scale.
Recompose absolute rest and inverse bind in numeric slot order. Retain
the other local transforms and independent artwork. No active clip was
observed for this unit on the shore probe.

## Verification

Compare generated and independently encoded forms against sim-91. Expect
exactly four changed clips and one changed mesh. Check every key including
sign, absent bindings and unaffected entries. Exercise a changed key,
a wrong clock and a missing binding. Check onset on XSL0202 at state 15,
where Left_Exhaust emits at local Y bbf8f000. Compare all 227 flat and
222 slope contacts in order and require no remaining point differences.
Recheck the dry shore approach and gradual beach round trip separately.
Run ordinary and probe twins and preserve matching states, checks, views,
ordered entries and ordinary markers. The prior observed point and event
differences did not establish a state divergence. The capped replays leave
terminal outcomes open.
