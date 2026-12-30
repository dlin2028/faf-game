# T463 · URA0104 rear turret at launch

Use [T444's unresolved samples](../reference/fixtures/T444/land/ura0104-192-unresolved-inputs.tsv)
and the [signed values](../reference/fixtures/T444/land/ura0104-192-unresolved-values.tsv)
for a paired firing test. The [timer fix](../reference/fixtures/T444/README.md)
left this path unchanged. Verify the original and installed readers
with the same T305 recording, scenario, seed and settings for each
case. Preserve ordinary and observer runs separately. No changes
to the original input provider or to weapon logic.

## Discriminator

Give weapon 2 an airborne target on the rear upper path during
the start of group 192. Retain the loaded ascent as a later control.
First use the recorded heading. Repeat with only the starting yaw
changed to +0.6 degrees. Compare through beat 160, including all
161 states and views, four checks, ordered entries, launches and
shared markers. A check-only comparison cannot detect the expected
short difference at beat 11. Preserve the complete reference and
sim-101 receipts before any substitution.

Compare body and parent transforms through 0, 5, 17, 25 and 57.
Record fractional phase, the aim contribution and its order,
and the world point at the actual projectile creation. On the
rotated case the reviewer measured a change of one binary32 step
in muzzle Z, from 108.52813720703125 to 108.52812957763672.
Verify the shot and all following states before claiming a repair.

## One-action test

Only use the generated URA0104 open action for the intervention.
Check all three preexisting selectors, parents and scaled rests
against the current model. At each of the 61 sample indices,
expand a singleton component across all frames or use the
corresponding component at that index. Decode XYZ WXYZ as
binary32 words, retain quaternion signs, and reject a length
other than 1 or 61. Verify each digest over interleaved
little-endian binary32 samples before binding.

Replace the three channels in place. Keep all remaining channels
bitwise equal, with the same frame rate, length, order, model
and load paths. Reject a missing, duplicate or reordered selector.
Compare both cases and both arms against their own original
recordings, including actual loads and launch positions. An
isolated pass is a candidate for a later edition. Verify the
ordinary installed version, all earlier carrier cases and longer
games before extending any claim.
