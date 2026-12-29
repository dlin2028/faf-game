# T348 gradual shoreline

Keep [T347](2026-12-29-terrain-crossings.md) and its six script digests.
Add a beach pair using the [independent grade](../reference/fixtures/T348/method.md)
and its field digest and driver order. Reuse each T347 shore model, scale,
slot chain and selector. Replace only the positions, order times, cap and
field as specified. Retain the same Actor Lab seed and all non-height
bytes. The T347 dry and wet site choices apply at Z 120 and 156 respectively.

Apply T347 validation through the new end marker. Report the first sampled
Land to Water and Water to Land transitions separately from their reported
callback ticks. For entry require dry Land before the first move and
sampled Water with ground below surface before replacement, after progress.
For return require wet Water at replacement and subsequent dry Land after
progress toward the dry target. Record the actual layer callback names,
directions and ticks in order. A missing callback supplies no event credit.
Do not equate a terrain type change, geometric depth threshold or a single
water sample with an observed round trip. Classify an observed transition
in only one provider as a difference. Keep both providers' dry refusals
out of successful water transition coverage.

Test the encoded grid against the independent field pin and selected
heights. Retain all earlier script tests. Check a partial approach, a
missing layer callback and a complete return with differing callback and
sample ticks. Use the same paired replay checks with the beach plan.

## Reproduction

Use `node tools/differential/main.mjs plan --family beach --out NEW_DIR`
with the [paired runner](../../tools/differential/README.md). Check
`node --test tests/differential-crossings.test.mjs`. See the screened
[pins](../reference/fixtures/T348/pins.tsv), [observations](../reference/fixtures/T348/observed.tsv)
and [transition readings](../reference/fixtures/T348/transitions.tsv).
The latter give exact world XYZ WXYZ on the first sample where depth
and layer agree on each transition. The first depth, first sampled
layer and callback tick can all differ. In the reference both engineers
reported Land at script tick 260, sampled Land at 261 and reached dry
terrain at 262. Preserve these as three separate observations.
