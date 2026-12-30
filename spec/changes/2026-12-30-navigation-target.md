# T458 · Navigation to an animated target

A replay of S28 on sim-100 retains all 9,001 states through beat 9,000.
Of 181 checks, only 8,150 differs. At 8,110 XSL0201 entity 0020002b
begins with the same anchor in both runs. Its eight reference cells
end at 1441,1193. Sim-100 consumes a ninth cell at 1442,1193.
The goal rectangle begins at 1441,1193 on the reference and
1442,1192 on sim-100. The search reaches the lower X bound in
both. Keep the pathfinder and the checksum interval unchanged.

The XSL0104 targeted before its death has key 0070001c. Its death
proxy 3070001c uses group 411. The turret at slot 2 composes to
(1450.4849853515625, 18.32108497619629, 1201.542724609375)
on the reference and (1450.529296875, 18.45640754699707, 1201.4747314453125)
on sim-100. Rounding X and Z gives the observed centers (1450,1202)
and (1451,1201) respectively. Test this explanation in isolation.

## Diagnostic contract

Use the screened group 411 local values by channel digest. Preserve
the matching root, model and exact existing names. Append Torso at
slot 1 under 0 and Turret at slot 2 under 1. Keep the 53 sample
times spanning 1.7333333492279053 seconds. Preserve local XYZ and
signed WXYZ binary32 words in numeric slot order. Verify each
52-interval sequence against its digest over little-endian frames.
Reject a different selector, parent, nonfinite sample or timing.
Use the engine to apply interpolation, scale and parent motion.
Do not move the body, edit the goal or change an unrelated action.

Load just this action over installed sim-100. Verify its actual read.
Use the 71,369-byte prefix ending after the 9,001st Advance with
SHA-256 `97f7ac5cd34700a49d4ac8e97c39a3d6435ac9e0718c084cd900860b26659c0f`
and ordinary mounts. Check every state and scheduled digest against
the same uninstrumented reference interval. Require restoration
of the 8,150 check with zero other differences. Retain any EOF
tail separately. Exclude the [later death-action diagnostic](2026-12-30-s28.md)
from this run. A passing prefix alone does not establish recovery
of the complete recording.

## Discrimination

Repeat the identical interval using slot 1 only. At sampled
phases between 8,107 and 8,112 this recovers the turret point in
the horizontal plane. Slot 2 alone does not cross either grid
boundary. Check slot 1 separately to distinguish the inherited
position from the complete signed orientation. Retain both controls
for the measured pose if the comparison supports it.
