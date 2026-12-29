# T249 · Engineer attachments

Use the pinned [T246](../T246/method.md) independent fields.
Compare completed states to isolate a first divergence. To diagnose,
end a private diagnostic replay after the observation window.
Retain the original seed, army list, commands and field. Verify
the shared prefix against ordinary playback and discard the
synthetic end-of-input tail from inference. Use one view at a
time. Resolve a differing radar contact to its actual source
before inspecting any attachment.

## Observed paths

| Case | First affected beat | Site |
| --- | --- | --- |
| A02 | 3493 | XSA0101 at the sinking object, see [T248](../T248/method.md) |
| A02 | 3694 | XSL0105 loading into XSA0107 after correcting the aircraft |
| A03 | 4580 | URL0105 loading into URA0107 |
| A05 | 3502 | XSL0105 passenger |
| A08 | 4002 | Factory updates after UAL0105's numeric effect |
| A29 | 2618 | XSL0105 construction of XSB1101 |

Check the carrier's existing seat and the passenger's control
independently. Preserve the matching carrier. For A29, compare
army 7 as well as the ordinary viewer. The building appears
one beat early on sim-85. [Turn](turn.tsv) records script
polls 2584–2628 of builder 0070000c. Each group supplies body
position, WXYZ, heading and pitch in radians, and measured world
XYZ and forward direction of the four contributing slots.
Values are binary32 words. Apply the arm's two rotations in
parent order. Verify the first construction beat independently.

On A08 the first diagnostic reported a dead engineer followed
by different factory draws. Observing the selected slot of
0060001e directly showed a water effect at script tick 4001.
The integer selector was 8 on each side. The reference drew
lifetime 141 while the pilot retaining the old wake skipped
that draw. Use [T250](../T250/method.md) to check the active
body at the read. The lifetime is an observation, never a
replacement for a random call. Changes are limited to the
[engineer controls](../../../changes/2026-12-28-engineer-attachments.md).
